"""Render the site's original three-chorus score for native HTML audio.
Optional asset regeneration only. Requires Python Playwright, Chromium and FFmpeg.
"""
import os
from pathlib import Path
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
dest = root / "assets" / "window-seat-december.mp3"

# Drive the existing score scheduler in virtual time, without shake sounds.
render = """
async () => {
  const rate = 32000, seconds = 3 * 64 * 4 * 60 / 80;
  const graph = new OfflineAudioContext(2, seconds * rate, rate);
  let now = 0, tick;
  window.setInterval = fn => { tick = fn; return 1 };
  window.AudioContext = function () {
    return new Proxy(graph, {
      set(target, key, value) { return Reflect.set(target, key, value, target) },
      get(target, key) {
        if (key === 'state') return 'running';
        if (key === 'currentTime') return now;
        const value = target[key];
        return typeof value === 'function' ? value.bind(target) : value;
      }
    });
  };
  let seed = 20261212;
  Math.random = () => ((seed = Math.imul(1664525,seed) + 1013904223 >>> 0) / 4294967296);
  /* SCORE */
  jazz.effects(false);
  jazz.play();
  // Render in short batches so thousands of future notes don't have to be
  // visited on every audio frame. Keep the effects tails across batches.
  let rendering;
  for (let end = 12; end <= seconds; end += 12) {
    for (; now < end; now += .112) tick();
    const pause = end < seconds && graph.suspend(end);
    if (rendering) await graph.resume();
    else rendering = graph.startRendering();
    if (pause) await pause;
    if (!(end % 96)) console.log('Rendered through', end, 'seconds');
  }
  const audio = await rendering;

  const samples = new Int16Array(2 * audio.length);
  let peak = 0;
  for (let c = 0; c < 2; c++) {
    const channel = audio.getChannelData(c);
    for (let i = 0; i < audio.length; i++) {
      peak = Math.max(peak, Math.abs(channel[i]));
      samples[2*i+c] = Math.round(channel[i] * 32767);
    }
  }
  if (!(peak > .04 && peak < 1)) throw Error('Unexpected peak ' + peak);
  for(let i = 0; i < samples.length; i+=1024*1024) {
    await fetch('/output', {method:'POST',body:samples.subarray(i,i+1024*1024)});
  }
}
"""
with tempfile.TemporaryDirectory() as temp:
    raw = Path(temp) / "score.raw"
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        page = browser.new_page()
        page.on("console", lambda msg: print(msg.text, flush=True))

        def local(route):
            if route.request.url == 'https://render.test/output':
                with raw.open("ab") as part:
                    part.write(route.request.post_data_buffer)
            route.fulfill(body="<html></html>", content_type="text/html")

        page.route("**/*", local)
        page.goto("https://render.test/")
        page.evaluate(render.replace("/* SCORE */", (root / "src/sound.js").read_text()))
        browser.close()
    if raw.stat().st_size != 576 * 32000 * 4:
        raise ValueError("Incomplete render")
    # Gently compress the piano transients and leave headroom for the chimes.
    subprocess.run([
        "ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", "32000", "-ac", "2",
        "-i", str(raw), "-af",
        "volume=14dB,acompressor=threshold=0.39:ratio=3:attack=4:release=150,"
        "alimiter=limit=0.84:level=false:latency=true,afade=t=out:st=575.65:d=0.35",
        "-metadata", "title=Window Seat, December", "-metadata", "album=Christmas Throwbacks",
        "-codec:a", "libmp3lame", "-b:a", "96k", str(dest)
    ], check=True)
    print(dest, dest.stat().st_size, "bytes")
