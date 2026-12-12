"""Build the background set from the two original MP3 downloads. No synthesis."""
import hashlib
from pathlib import Path
import subprocess
import sys

import numpy as np
from scipy.interpolate import PchipInterpolator

RATE = 44100
BAND = "The United States Air Force Band, Airmen of Note"
songs = [
    ("Good", "9ba51ebf4d3e547f0656834a138df2c74dc176827835183d82ee16e4509ff9bb", 3.015, 239,
     [(0, 9.3), (3, 8), (6.4, 5.5), (12, 4.2), (21, 3.3), (27, 2.7), (34, 0),
      (39, -.6), (42, 1.2), (48, -1.8), (53, -2.5), (59, -2.8), (63, .2), (66, -1.8),
      (69, -4.8), (74, -2), (79, 3), (93, 2.2), (108, 2.8), (117, 1.5), (126, .2),
      (132, 2.4), (144, -1), (153, -4), (160, -3.6), (167, -.5), (174, -1.1),
      (185, -4), (193, 1), (200, 2), (209, -2), (215, -5.2), (222, -2.4), (228, -6),
      (239, -6)]),
    ("O", "d6cf1534cec5573481c38ad52de3c5e50954a06f3f1055bf37a7d0f22bd08e92", .46, 344.5,
     [(0, 5.9), (12, 5.3), (25, 2), (55, .8), (74, -1.1), (109, -1.7),
      (127, .3), (171, -2.3), (201, -3), (221, -.3), (245, -1.4),
      (259, -2.4), (282, -4.1), (308, -4.4), (329, -3.5), (344.5, -3.5)])
]


def take(folder, name, digest, start, length, curve):
    path = folder / (name + ".mp3")
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(f"Expected the original {name}.mp3 from the source ledger")
    pcm = subprocess.check_output([
        "ffmpeg", "-v", "error", "-nostdin", "-i", str(path), "-map", "0:a:0",
        "-af", f"atrim=start_sample={round(start*RATE)}:end_sample={round(start*RATE)+int(length*RATE)},asetpts=PTS-STARTPTS", "-ac", "2", "-ar", str(RATE), "-f", "f32le", "-"
    ])
    samples = np.frombuffer(pcm, dtype="<f4").reshape(-1, 2).copy()
    assert len(samples) == int(length*RATE)
    # Gradual, linked stereo fader moves. Lift the quiet opening on phones
    # without flattening the individual notes or the ensemble swells.
    env = PchipInterpolator(*zip(*curve))(np.arange(0, length + .01, .01))
    for i in range(0, len(samples), RATE):
        block = samples[i:i+RATE]
        envelope = env[i//441:i//441+101]
        gain = np.interp(np.arange(len(block))/441, np.arange(len(envelope)), envelope)
        block *= (10**(gain/20))[:,None]
    samples[:441] *= np.linspace(0,1,441)[:,None]
    samples[-RATE:] *= np.linspace(1,0,RATE)[:,None]
    return samples


def encode(samples, dest, title, rate):
    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(RATE), "-ac", "2", "-i", "pipe:0",
        "-af", "alimiter=limit=0.80:level=false:latency=true:attack=7:release=220",
        "-metadata", "artist=" + BAND, "-metadata", "title=" + title,
        "-metadata", "album=Christmas Throwbacks", "-metadata", "comment=Holiday jazz. Edited for background listening. No government endorsement.",
        "-c:a", "libmp3lame", "-b:a", rate, str(dest)
    ], input=samples.tobytes(), check=True)


if __name__ == "__main__":
    src, dest = map(Path, sys.argv[1:])
    a,b = (take(src, *args) for args in songs)
    # Preserve the published audio permalink. The title and performers are in the ID3 tags.
    encode(np.concatenate((a, b)), dest / "window-seat-december.mp3", "Good King Wenceslas and His Merry Band / O Christmas Tree", "128k")
    subprocess.run([
        "ffmpeg", "-v", "error", "-y", "-i", str(dest / "window-seat-december.mp3"),
        "-t", "27", "-af", "afade=t=out:st=25:d=2", "-ar", "24000", "-ac", "1",
        "-map_metadata", "-1", "-metadata", "artist=" + BAND,
        "-metadata", "title=Good King Wenceslas and His Merry Band (excerpt)",
        "-c:a", "libmp3lame", "-b:a", "48k", str(dest / "jazz-excerpt.mp3"),
    ], check=True)
