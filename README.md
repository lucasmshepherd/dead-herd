# Dead Herd

A single-page Next.js App Router project with strict TypeScript, React, and responsive CSS. The project includes eleven singles with lyrics, waveforms, artwork and performance cues. Follow the [song import workflow](AGENTS.md#importing-dead-herd-singles) when adding a recording.

## Run locally

Install Node.js 24 LTS with npm. From the extracted folder containing `package.json`, run the following commands.

```sh
npm ci
npm run dev
```

Open [localhost:41737](http://localhost:41737). Both `npm run dev` and `npm start` use port 41737. No API keys, accounts or environment files are required. The first install needs internet access.

## Production and checks

```sh
npm run typecheck
npm test
npm run build
npm start
```

The tests use Vitest and jsdom with mocked media playback. They cover the wordmark, links, player controls, seeking, queue order and lyrics. Run `npm run format` to format the source with Prettier.

## Make changes

- Edit track metadata, lyrics, artwork paths, durations and waveform amplitudes in `data/tracks.ts`. IDs are public URL fragments. Keep them stable so shared links continue to work.
- Each track has a panoramic background and a white-on-black title graphic. Edit `background` and `headline` in `data/tracks.ts`. In `components/Featured.tsx`, `intervalMs` controls the seven-second rotation. Visitors can pause it, swipe or select a slide without changing the audio. Reduced motion disables automatic rotation by default.
- Edit navigation, sharing, the About copy and the track list in `components/MusicPage.tsx`. The footer is in `app/page.tsx` and the document metadata is in `app/layout.tsx`.
- The player uses a single audio element. `hooks/usePlayer.ts` manages playback, track links and the fallback for hosts without byte ranges. `components/Waveform.tsx` handles dragging, clicks, taps and keyboard seeking.
- Keep recordings in `public/audio`, images in `public/images` and font files and licenses in `public/fonts`. Assets use root-relative paths.

## Interactive concert

Select **Enter rave** to continue with the selected track or start the first single. **Open audio** plays a local file on this device. Leaving the concert releases local audio. Use a WebGL 2 browser and a format supported by both its media player and Web Audio decoder.

Use **1–9** to choose cameras, **WASD** to walk, drag to turn, scroll or pinch to zoom, and **H** to hide the controls. Tap to send a wave through the crowd. The sun button reduces motion and lighting effects.

Choose **6** for the electronic drummer’s pads, one-shot effects and headset vocals. Choose **7** for the robot’s four drums, keys and four-arm laser dance during longer breaks. The robot alternates sticks through fast fills. Its cymbal cues require both a cymbal or hi-hat tag and a sustained high-frequency attack on the drum stem. Heavy sub-bass and drum-machine accents go to the pads. Synths, loops and processed voice samples go to the keyboard.

Choose **9** or tap **Guests** repeatedly to visit all 20 guest artists, starting with the featured lineup. **3** follows the current vocalist.

Choose **8** to follow the horse mask through the crowd. Dancers jump and rebound harder during drops. Reduced motion disables the lasers, roaming and physics. Seeking resets the dance floor.

Seven raises the horns during loud passages and heavy guitar sections. The Director frames her fire performance during breaks of at least 5.3 seconds in her vocals, leaving at least 45 seconds between bursts. Reduced motion also disables fire and the horns gesture.

The singles use 50 Hz performance cues in `public/audio/*.cues`. The player samples these files at the current playback time, including after a seek. The DH03 format appends one normalized midrange level per frame to drive the speaker domes. DH02 files still play. The electronic drummer joins in when the vocal stem contains a second sustained harmonic series. Laughter takes over the stage screen and silences the vocalists. The Director camera cuts to the screen while manual cameras retain the selected view.

On “Nobody Move”, Seven sings lead and the bassist answers the low calls. The keyboard takes the processed repeat at 1:36. The singer and crowd follow “left, right, side to side” together unless reduced motion is enabled.

`components/rave/expressions.ts` blends ten poses and controls each performer's gaze and blink timing. The resident portraits and the 16 guest portraits share an eye shader with individual landmarks. Guest eye and mouth locations are in `guest-head.ts`. The four robots have independent optics and grilles. The jaw, brows, cheeks and lip corners move on the face mesh. If you replace a portrait, update its eye landmarks and the texture coordinates in `portrait.ts`.

The five resident artists share the stage with guests listed by song in `components/rave/cast.ts`. Guests take the stairs at staggered times and at individual speeds, stay through rests, and leave in a different order at the end of the song. Other guests dance in the audience. Guitarists and bassists keep their instruments through the full set of verses, breaks and solos. Only the opening and closing transitions use their stands. Other players can set their gear down during long rests. Gear for artists in the crowd stays on the side shelves. The pickup and release animations follow playback time, including after a seek. Local files have no assigned cast, so all guests dance in the crowd.

Each vocal entry gives a guest index, the original voice channel, and start and end times in seconds. These are editorial assignments. Zia and Knox take the rap verses and Rivet only takes the deep male growls on Born to Break, I Thought the End Would Be Louder, High on the Low End, Black Snake Rattle That Tail and Hotbox. Seven keeps the female screams. Look for Zia at 0:46 in Hush Money and Rivet at 2:10 in Born to Break. In Mama Six Stories Tall, Knox hands the verse to Zia at 2:14. The original cue amplitudes still drive the mouths. Update the assignments when a master changes.

Run `python scripts/rave_cues.py --song ride` to regenerate the performance cues for “Ride Slow”. Substitute the track's URL fragment for `ride`. The optional `--export-stems` flag writes six WAVs to `stems/<id>/` for local review. Git ignores this folder. Lyrics were transcribed from the recordings. Banner, title and cover prompts for recent singles are in `scripts/<id>-art-prompts.txt`.

[The part log](data/rave-parts.csv) lists approximate sections in seconds, grouping gaps up to one second within a part. The cue files retain individual hits and rests. The parts were estimated from the stereo masters, so layered synths, drum samples and vocal chops can be ambiguous. Local uploads and unavailable cue files use the less precise browser worker.

To regenerate the cue files after replacing a master, run `python scripts/rave_cues.py` from the project root with the packages and model files listed in the script. It uses [HT-Demucs](https://huggingface.co/StemSplitio/htdemucs-6s-onnx) for source separation and [EfficientAT](https://huggingface.co/arnoldatse/volutora-sound-models) for instrument tags. Review the song timings and laughter intervals in the script when changing the recordings. Only the resulting cue files are needed at playback.

The concert uses `public/images/band/Faces.webp` for Seven and the electronic drummer. The [built-in image generation prompt](scripts/face-texture-prompt.txt) used `hero.webp` and `drummer.png` as references. The original site artwork stays separate.

The wardrobe and face coordinates in `components/rave` use the supplied artwork and the 556 × 695 band photos in `public/images/band`. The stage paths and leg animation live in `movement.ts`. The camera and shadow positions follow those paths.

## Direct links

- [Who Taught the Sheep to Bite?](http://localhost:41737/#bite)
- [The Floor Hits Back](http://localhost:41737/#floor)
- [I Thought the End Would Be Louder](http://localhost:41737/#louder)
- [Dead Till The Drop](http://localhost:41737/#drop)
- [Nobody Move](http://localhost:41737/#move)
- [Born to Break](http://localhost:41737/#break)
- [Everybody Say Cheese](http://localhost:41737/#cheese)
- [Ride Slow](http://localhost:41737/#ride)
- [Mama Six Stories Tall](http://localhost:41737/#mama)
- [Cost Too Much To Be Broke](http://localhost:41737/#broke)
- [Hush Money](http://localhost:41737/#hush)
- [High on the Low End](http://localhost:41737/#low)
- [Black Snake Rattle That Tail](http://localhost:41737/#snake)
- [Three Deep](http://localhost:41737/#deep)
- [Hotbox](http://localhost:41737/#hotbox)

Opening a track link selects the song and waits for the visitor to press Play. Clicking a cover starts playback immediately.

## Hosting

Import the folder containing `package.json` into Vercel as a Next.js project, or run the production commands on a Node.js host. Serve it at the domain root. Enable HTTP byte ranges on any separate media host for efficient seeking. The MP3s under `public` are directly accessible to anyone with access to the site.
