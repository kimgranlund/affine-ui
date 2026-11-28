# L-084 result: video and audio patterns

Status: record.

Built (uncommitted): `kit/patterns/video/` and `kit/patterns/audio/` (CSS and manifest each), both in `kit/patterns/registry.ts` (section a2ui-parity), `kit/test/pattern-video.test.js` and `pattern-audio.test.js` (written, never run) in `kit/test/suite.js`, a "Video and audio" section and two links in `demo/index.html`.

Checks not run, by the user's word (one batch at the end): `npm run check:static`, `check --only`, every test, mutations, screenshots. Only `npm run build` ran, and it built. The tests have not been seen to fail first.

## Picks, not confirmed (A2UI property each answers)

- `video.video` on `<video controls>`, `audio.audio` on `<audio controls>`: A2UI Video and AudioPlayer; `url` is the element's `src` (a renderer writes it, after `mediaUrl` from `kit/core/media.js`; the manifests name that function, the patterns run no script).
- Width: 100% of the parent, both. Video's box is 16 / 9 (`--pattern-video-aspect-ratio`), the ground the track role (poster area), radius `--surface-radius`, `object-fit: contain` (`--pattern-video-fit`). Audio's radius is `--control-radius`; its height is the browser's.
- Focus ring `--focus-ring`, `outline-offset: 0`, as properties `--pattern-<id>-focus-ring`.
- Poster: the native `poster` attribute (noted in the manifest, same URL check).
- No `avoid` and no `kit/choices.ts` entry: no choice between kit elements fits (shared file left alone).
- Not listed in `tokens`: `--focus-ring` (as in other patterns).

## Found

- The audio player's chrome varies by engine; its test reads width, radius and outline offset only.
- Whether the keymap rows apply: none written (native controls, `keys: []`).
