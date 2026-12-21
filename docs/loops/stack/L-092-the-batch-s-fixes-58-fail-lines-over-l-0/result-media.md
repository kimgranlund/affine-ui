# L-092 group 5: text, media, image, video, audio

Status: record.

- ui-text "a property changes a variant": the test was wrong. `mount()` replaces the stage, so the second mount (the 40px heading) detached the first element, whose computed weight read "". The 40px mount now comes last. Element correct.
- media "megabytes long": the test was wrong. `mediaUrl(' ' + big) === big` compares strings by content, so it is true for a trimmed copy; that the result is a copy cannot be observed. The assertion now says true (same text); the length assertion stays.
- ui-image "a refused URL is never requested": the test was wrong, not the element. The resource-timing buffer (250 entries) was full from earlier tests, so the kept request was not listed. The test clears it and sets the size to 2000 first.
- Reach lines: element and CSS right (the ring is read on `:focus-visible`), the cases had no focused state. Added a `focus-visible` example to `kit/patterns/video/video.manifest.ts` and `kit/patterns/audio/audio.manifest.ts` (a layer's examples become cases).

Check: `node scripts/check.mjs --only text,media,image,pattern-video,pattern-audio`: the four lines pass in Chromium, Firefox and WebKit, with both reach lines. Four static FAILs remain, none in my files: two `kit/catalog.json reads` lines (ui-field reads `--text-edge`, a stale build) and two site lines (`/components/field`, `/materials`), other groups' work.
