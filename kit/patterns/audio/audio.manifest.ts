import { definePattern } from '../../manifest.ts';

/** <audio class="audio" controls>. Authoring and consuming rules: ../CONTEXT.md */
export default definePattern({
  id: "audio",
  summary: "A native audio player as wide as its container, with the control radius and the browser's own controls, seeking included.",
  use: "For a sound or recording the person plays, pauses and seeks in, from a URL: A2UI's AudioPlayer.",
  avoid: [],
  status: "experimental",
  element: "audio",
  selector: "audio.audio",
  css: "audio.css",
  script: null,
  exports: [],
  children: [],
  tokens: ["--radius-control"],
  colors: [],
  properties: [
    { name: "--pattern-audio-radius", default: "var(--radius-control, 0.625em)" },
    { name: "--pattern-audio-focus-ring", default: "var(--color-focus-ring, 2px solid steelblue)", note: "Drawn at no offset." },
  ],
  a11y: { role: null, name: "The native audio element has no role of its own: give it aria-label. The browser's controls name and operate play, seek and volume.", keys: [] },
  example: "<audio class=\"audio\" controls preload=\"none\" aria-label=\"Interview\"></audio>",
  examples: [
    { title: "A player with keyboard focus", markup: "<audio class=\"audio\" controls preload=\"none\" aria-label=\"Interview\"></audio>", state: "focus-visible" },
  ],
  notes: [
    "The pattern runs no script and sets no src. A renderer validates the URL with mediaUrl from kit/core/media.js (the shared media URL check of ui-image) and writes src only when it returns a string.",
    "A2UI AudioPlayer: url is src; the width is the container's; its height is the browser's.",
  ],
});
