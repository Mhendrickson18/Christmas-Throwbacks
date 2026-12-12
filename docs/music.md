# Christmas Throwbacks · Watch party

Both recordings feature the Airmen of Note, The United States Air Force Band. The United States Air Force made the recordings. No government endorsement is implied.

| Start | Performance | Recording and arrangement | Original file |
| --- | --- | --- | --- |
| 0:00 | [Good King Wenceslas and His Merry Band](https://commons.wikimedia.org/wiki/File:Good_King_Wenceslas_and_His_Merry_Band_-_Airmen_of_Note_-_United_States_Air_Force_Band.mp3) | Traditional, arranged by SMSgt Mike Crotty. *Christmas Time Is Here*, 1998. | [Good.mp3](https://upload.wikimedia.org/wikipedia/commons/a/a8/Good_King_Wenceslas_and_His_Merry_Band_-_Airmen_of_Note_-_United_States_Air_Force_Band.mp3) |
| 3:59 | [O Christmas Tree](https://commons.wikimedia.org/wiki/File:O_Christmas_Tree_-_Airmen_of_Note_-_United_States_Air_Force_Band.mp3) | Traditional, arranged by MSgt Rich Sigler. *A Holiday Note From Home*, 2005. | [O.mp3](https://upload.wikimedia.org/wikipedia/commons/5/5c/O_Christmas_Tree_-_Airmen_of_Note_-_United_States_Air_Force_Band.mp3) |

The linked Wikimedia Commons records identify these arrangements and recordings as U.S. public domain and cite the [Air Force public domain collection](https://www.music.af.mil/Multimedia/Music/Public-Domain-Music/). The collection page was not accessible from the build environment. The original files both carry the generic metadata field “ASCAP, BMI”. The basis for selection is the track-specific Commons documentation for these two traditional tunes. No conclusion about the rest of either album or rights outside the United States is implied. See also the [1998 album credits](https://commons.wikimedia.org/wiki/File:USAF_Band%27s_Airmen_of_Note%27s_%22Christmas_Time_is_Here%22_liner_notes_(1998).pdf).

## Build and listening notes

The masters are edited for background use. The preparation script trims the lead-in, applies slow linked stereo gain changes and peak limiting, fades the ends and encodes one 128 kbps stereo MP3. No tempo or pitch changes. The 583.5-second program loops with a natural pause between tracks. The old filename remains for existing shared links. The app adds a version query so a browser can distinguish it from the previous score.

The embedded, mono excerpt uses the first 27 seconds of the opening performance with a two-second fade. It follows the app script in the HTML. The native player requests the full set only after a sound gesture. On a failed or stalled stream the app can play the excerpt without another request. Use **Retry full set** to try the main recording again. Only the globe and watched-light effects use generated notes.

To regenerate, save the two source MP3s under the filenames shown above in a temporary folder outside the repository. Run the following with Python, NumPy, SciPy, FFmpeg with libmp3lame, Node and Playwright. The script checks the original downloads by SHA-256 and selects only the audio streams. It excludes embedded art, malformed non-audio metadata and trailing padding. Encoder versions can affect the compressed bytes.

```sh
python tools/prepare-score.py /path/to/originals assets
node build.cjs
node tests/music.cjs
python tests/music-browser.py chromium
python tests/music-browser.py webkit
```

Keep the changeover time in src/sound.js and duration checks in the browser test aligned with the edit. Recheck a full loop, both titles, mute, restart and a blocked recording before replacing either asset.
