# BeatBench

A dependency-free browser drum sequencer for trying a rhythm without opening a DAW. It synthesizes all four sounds locally and never sends your patterns anywhere.

## Run it
From this folder, run `npm start` (Node 22+ and Python 3) or just `python3 -m http.server --bind 127.0.0.1 8080` (Python only). Open http://127.0.0.1:8080. Test with `npm test` (Node 22+). No install or API key needed.

## Two-minute demo
1. Press **Play** to hear the 104 BPM starter loop. Turn up **Swing** and compare the hi-hat with straight time.
2. Tab into a drum row. Use arrow keys and Space to move and toggle a step while the pattern plays.
3. Select **2 bars** and write a fill in bar 2. Reload to check local saving.
4. **Export JSON**, clear the pattern, then **Import JSON** to bring it back. Badly shaped or oversized files leave the current pattern unchanged.

## Design
```
Controls → pattern model → scheduler → Web Audio envelope + oscillator/noise
                   ↓           ↓
            local/JSON      playhead (animation frame)
```
- `src/model.mjs` is a pure, tested module for timing and the versioned pattern schema.
- `src/app.mjs` owns UI, persistence and synthesized instruments. Each transport session owns its own gain bus so Stop silences even previously queued hits.
- The timer wakes every 25 ms to queue up to 100 ms ahead with **AudioContext.currentTime**. The audio clock times notes, not the timer or animation frames. A long stall reschedules from the next step without catching up in an audible burst.
- Swing makes the first interval of a pair longer and the second shorter. The pair still lasts exactly two sixteenth notes.
- Small lookahead trades limited resilience to main-thread delays for responsive edits. Already queued notes may retain the old pattern or tempo for up to about 100 ms.
- No mic or network access is needed. Local storage is browser-and-origin specific; JSON is the portable copy. This is a sketch tool, not a DAW; it has no recording, WAV export or cross-device sync.

## Interview walkthrough
Run the demo, show the delayed-timer test and explain why a timer is suitable for waking the scheduler but not for sounding the drums. Then show the pair-length test and the invalid-import test: they prove different kinds of correctness.

To make this project yours before listing it, implement **per-track accents** with a test (e.g. add an optional velocity layer behind schema version 2 and migrate version 1). Be ready to explain what you changed and how you tested it. Initial scaffold and implementation were AI-assisted; describe your own changes and contributions accurately.

## WAV export

In the browser, choose 1–4 repeats and use **Export WAV**. It renders mono 16-bit PCM at 44.1 kHz from the pattern, plus a short decay tail. JSON remains the editable project format.

Both playback and export use the same synthesized drum sample generator and swing-duration function. The browser's audio clock schedules transport events ahead of playback; the animation clock merely paints the playhead. WAV export does not use timers or capture computer audio. It calculates each event on a sample grid and mixes in memory before writing the RIFF length fields. The seed makes export repeatable in a given runtime; playback at a different hardware sample rate can differ slightly. Edits made during playback affect future scheduled steps, not nodes already queued in the lookahead window. The exported file renders the snapshot without the live transport’s late-timer recovery.

Try a 120 BPM beat with hits on steps 2 and 3: at 50% swing, step 2 shifts while step 3 stays anchored. The regression tests check that across two repeats and verify the actual PCM stays silent before a swung hit. The repeat limit keeps export bounded; streaming would be a better fit for long arrangements.
