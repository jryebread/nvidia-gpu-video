# How a GPU is built

A 66.5-second vertical film (1080x1920, 24 fps), drawn entirely in code with three.js and
Remotion in the [realistic-3d style](https://github.com/jryebread/cstack/tree/main/skills/animated-video/styles/realistic-3d/README.md)
of the animated-video skill. Every model, texture and light is procedural, every motion follows
the voiceover, and the last frame lands back on the first so it loops.

The finished video isn't in here yet. Rendering it takes one command, below.

The card is an original design made for this film. It is not a real product and carries no brand marks.

## Render it

**On a Mac with nothing installed:** open Terminal in this folder and run `bash render-on-mac.sh`.
It fetches Node.js into this folder if you don't have it, saves a test picture, then renders the
film to `out/how-a-gpu-is-built.mp4` at 16 samples a frame. `bash render-on-mac.sh 24` is cleaner and slower.

**Anywhere else:** Node 22.6 or newer. A graphics card is strongly recommended.

```bash
npm install
npm run studio   # scrub through it live
npm run draft    # out/draft.mp4: half size, 4 samples a frame
npm run render   # out/how-a-gpu-is-built.mp4: full size, 24 samples a frame
```

`samples` is the quality dial: each frame is that many complete renders averaged together, with
the time, lens position, light position and sub-pixel offset moved a little for each one. That is
where the motion blur, depth of field, soft shadows and smooth edges come from. 8 is good, 24 is clean.

Without a graphics card, Remotion still works, slowly, with `--gl=swangle`. `tools/render.mjs out/frames --w 1080 --n 8 --scale .5`
is the other way: it writes frames to disk, can be stopped and picked up again, and averages 8 samples a frame, each at half size.

## What each shot shows

| Time | Line | Shot |
| --- | --- | --- |
| 0:00 | one pixel, the GPU, how do you build one | One glowing pixel, a pull back through the monitor, the card, then its parts coming apart |
| 0:06 | a core | One small calculator mixes red, green and blue into a single pixel |
| 0:11 | the GPU chip | A wall of refreshing pixels, then the core doubles until it fills a die |
| 0:20 | the VRAM | Brushes crowding one bucket, then 16 memory chips land around the GPU, each side with its own supply |
| 0:29 | the VRM | Wall power arcs across the board until rows of converters step it down |
| 0:36 | the vapor chamber | A cracker toasts on the chip, then a hollow copper plate opens up to show liquid boiling and condensing |
| 0:45 | the graphics card | Pipes, fins and three fans build up and blow the heat out |
| 0:51 | DLSS | One drawn pixel, 15 guessed ones, spreading across the whole picture |
| 0:59 | the price, and the loop | The price tag, then a dive back into the pixel from the first frame |

## Change it

- **Timing:** `src/words.json` holds every word's start and end. Shots, captions and sounds all look
  their moments up by phrase, so a new recording needs new word times and little else.
  The times in there come from `tools/align.py`, which matches the script to the pauses in the
  recording. Pauses are measured; word times inside a phrase are estimates.
- **Sound:** `npm run mix` rebuilds `public/mix.m4a` (Python 3 with numpy and scipy, plus FFmpeg).
  The voiceover it uses is `audio/vo.mp3`.
- **Shots:** one file per part of the story in `src/shots/`, models in `src/models/`, the renderer in
  `src/engine/lens.ts`.
- **Quick checks:** `node tools/snap.mjs out/a.jpg 12.5,29,44 --w 432` makes a contact sheet at those
  seconds. Set `CHROME` to a Chrome or Chromium binary.

## The facts behind it

The chip follows the GeForce RTX 5090: 21,760 cores (the film's die is a 170 x 128 grid),
16 GDDR7 memory chips, 575 W and a vapor chamber. Some lines are simplified on purpose:

- A core doesn't own a pixel. Thousands of cores share the work of many pixels.
- Wall power reaches the card as 12 volts from the power supply. The converters on the card take it from there to about 1 volt.
- "One pixel, and AI guesses the next 15" is NVIDIA's figure for DLSS 4 with 4X frame generation. Newer modes guess more.
- $1,999 is the list price. The note under the tag, about $7,000, is the lowest new US listing on [videocardprices.com](https://videocardprices.com/card/nvidia-rtx-5090/) on December 24, 2026. It lives in `NOTE` in `src/captions.ts`.

Sources: [RTX 5090 specs](https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5090/),
[DLSS 4](https://www.nvidia.com/en-us/geforce/news/dlss4-multi-frame-generation-ai-innovations/).

## Credits

- Sound effects: CC0 Freesound recordings in `audio/sfx`, from [the video-edit skill](https://github.com/jryebread/cstack/tree/main/skills/video-edit/assets/sfx/README.md), plus tones made in `audio/mix.py`.
- Typeface: [Inter](https://rsms.me/inter/) by Rasmus Andersson, SIL Open Font License 1.1.
- The game picture on the monitor is a procedural landscape from `tools/game.ts`.
