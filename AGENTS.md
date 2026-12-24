<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Importing Dead Herd singles

Work from the repository root. Use the supplied recordings and keep the release order and existing URL fragments stable. A complete import includes the player, artwork and interactive concert.

1. Choose a unique, short lowercase ID. Copy the supplied master unchanged to `public/audio/<id>.mp3`. Leave the source file intact. Apply the concert filters to the analysis copy. Only change the playback mix if the user asks.
2. Use Python with NumPy, SciPy, miniaudio and ONNX Runtime. Keep the local models and analysis cache in ignored `.audio-review/` outside the Next.js build directory. If migrating an older checkout, preserve `.next/audio-review/` there before building. See the model filenames and sources in `scripts/rave_cues.py`. On this workstation set `$env:PYTHONPATH = ".audio-review/lib"` in PowerShell to use the installed packages.
3. Run `python -B scripts/waveform.py <id>`. Append an entry to `data/tracks.ts` with the decoded seconds and 180 waveform bars, exact title, ID, audio path, artwork paths, descriptive cover alt text and lyrics transcribed from the master. Omit production notes. Set `vocals` to `seven`, `bassist` or `duet` for the browser fallback.
4. Add the lead, intro/outro boundaries and any genuine laughter intervals to `SHOW` in `scripts/rave_cues.py`. Run `python -B scripts/rave_cues.py --song <id>` for each song **sequentially** because the jobs share the CSV. This runs six-source HT-Demucs separation and EfficientAT tagging. For local review, add `--export-stems` to write the six WAVs to the ignored `stems/<id>/` folder. Keep these files out of Git.
5. Listen to the master and any exported isolated parts. Mark live phrases in `SEVEN`, low replies in `BASSIST` and eligible layered sections in `HARMONIES` using seconds on the media clock. Keep rests intact, send loops and sampled voices to keys, and reserve the electronic drummer's headset for genuine backing vocals. Check guitar and drum bleed, one-shots, cymbals, pads and quiet sections. Add song-specific staging in `components/rave/recording.ts` when the performance calls for it.
6. After adjusting filters, rerun the command with `--reuse` only if the master and models are unchanged and all four cached arrays exist. Include the resulting 50 Hz `public/audio/<id>.cues` and updated `data/rave-parts.csv`. The CSV groups brief gaps. Check precise handoffs, samples and rests in the cue frames.
7. Add three WebPs in `public/images/`. Use a 3:1 `<id>-hero.webp` with dark space for text at left and the subject at right, a 2.5:1 `<id>-title.webp` with the exact white brush-lettered title on black, and a 2:1 orange and black screenprint `single-<next unused number>.webp`. Save generation prompts in `scripts/<id>-art-prompts.txt`. Inspect spelling, mobile crops and thumbnail legibility.
8. Update the README direct links and add timestamp checks in `tests/recording.test.ts`. Verify master integrity, stem lengths (if exported), artwork, CSV coverage, direct links, lyrics, queue, seeking and concert routing. Run `npm run typecheck`, `npm test` and `npm run build`. Keep the Next.js managed instructions above intact.
