import { definePattern } from '../../manifest.ts';

/** <video class="video" controls>. Authoring and consuming rules: ../CONTEXT.md */
export default definePattern({
  id: "video",
  summary: "A native video player as wide as its container, in a 16 to 9 box on the track ground (the poster area), with the surface corners and the browser's own controls, seeking included.",
  use: "For a video the person plays, pauses and seeks in, from a URL: A2UI's Video.",
  avoid: [],
  status: "experimental",
  element: "video",
  selector: "video.video",
  css: "video.css",
  script: null,
  exports: [],
  children: [],
  tokens: ["--radius-surface"],
  colors: ["--color-track"],
  properties: [
    { name: "--pattern-video-bg", default: "var(--color-track, gainsboro)", note: "Shows until the poster or the first frame is drawn." },
    { name: "--pattern-video-radius", default: "var(--radius-surface, 1.1875em)" },
    { name: "--pattern-video-aspect-ratio", default: "16 / 9", note: "A ratio of two numbers, not a length." },
    { name: "--pattern-video-fit", default: "contain", note: "The object-fit of the picture inside the box." },
    { name: "--pattern-video-focus-ring", default: "var(--color-focus-ring, 2px solid steelblue)", note: "Drawn at no offset." },
  ],
  a11y: { role: null, name: "The native video element has no role of its own: give it aria-label or a figcaption, and a track element for captions. The browser's controls name and operate play, seek and volume.", keys: [] },
  example: "<video class=\"video\" controls preload=\"none\" aria-label=\"Product tour\"></video>",
  examples: [
    { title: "A player with keyboard focus", markup: "<video class=\"video\" controls preload=\"none\" aria-label=\"Product tour\"></video>", state: "focus-visible" },
  ],
  notes: [
    "The pattern runs no script and sets no src. A renderer validates the URL with mediaUrl from kit/core/media.js (the shared media URL check of ui-image) and writes src only when it returns a string.",
    "Write the poster as the poster attribute; the same check applies to it.",
    "A2UI Video: url is src; the width is the container's.",
    "Chromium draws its own controls over the box with a dark wash (a grey ground fading to black) until a frame or a poster is shown, so its white icons stay legible; the track ground shows there only through a poster. Firefox and WebKit, with no source, draw the ground with their play button (after a source fails, Firefox dims the box and Linux WebKit paints it black). The kit leaves Chromium's wash: taking it off leaves white icons on a light ground (seen 2026-12-15, the screenshot pass).",
  ],
});
