/** Every prototype (prototypes/CONTEXT.md): a trial of an idea on the kit, never part of the system. Add an entry when you add its folder; `npm run check` fails on an entry with no `<id>/index.html` and on a folder with no entry.
 *  The type is declared here and imports nothing, so the folder can move outside the repo with no edit. */

/** Where a prototype stands. A closed list:
 *  - `example`: shows the shape of a prototype and tries no idea; the seed, so that the folder is never empty and never pretends.
 *  - `trial`: an idea being tried, not decided.
 *  - `promoted`: the idea became a registry item of a layer; `became` names that item's folder.
 *  - `dropped`: tried and not taken; kept for its findings. */
export type PrototypeStatus = 'example' | 'trial' | 'promoted' | 'dropped';

export type Prototype = {
  /** The folder's name, lowercase words joined by hyphens. */
  id: string;
  /** What a reader calls it. */
  name: string;
  /** One sentence: what it tries. */
  summary: string;
  status: PrototypeStatus;
  /** The day it was made or last changed status, YYYY-MM-DD. */
  date: string;
  /** For `promoted` only: the folder of the registry item it became, from the repo root (`kit/components/<id>`). */
  became?: string;
};

export const prototypes: Prototype[] = [
  {
    id: 'example',
    name: 'Invite card',
    summary: 'An example of the shape: one kit card with a button on a page of its own, linking the kit by relative paths and trying no idea.',
    status: 'example',
    date: '2026-11-26',
  },
  {
    id: 'end-cells',
    name: 'End cells',
    summary: 'Controls as three columns, start cell, label and end cell, with a full H cell for an end that holds an affix and an H/2 cell for one that does not, shown beside today\'s kit at 10, 14 and 22px.',
    status: 'promoted',
    date: '2026-12-01',
    became: 'kit/components/button',
  },
  {
    id: 'painted-borders',
    name: 'Painted borders',
    summary: 'A surface\'s border painted by a gradient through background-clip: border-area, lit from the top left, instead of a clear border with an inset ring, beside today\'s kit under each material.',
    status: 'promoted',
    became: 'kit/components/button',
    date: '2026-12-01',
  },
  {
    id: 'densities',
    name: 'Densities',
    summary: 'A theme\'s margin inputs on the kit\'s button, from the border to twice Affine\'s, in a pill and a square at 10, 14 and 22px; capitals and ends wider than the height, shown beside them, are now theme inputs, read by the button.', // since L-135 (D94)
    status: 'promoted',
    became: 'kit/components/button',
    date: '2026-12-02',
  },
  {
    id: 'agent-chat',
    name: 'Agent chat',
    summary: 'An agent chat page built only from kit parts (the App Shell, the composer, disclosures, a hover card, alerts, an empty state and a skeleton) to find which parts a chat needs that the kit does not have.',
    status: 'promoted',
    date: '2026-12-12',
    became: 'kit/blocks/transcript',
  },
  {
    id: 'social-preview',
    name: 'Social preview',
    summary: 'GitHub\'s 1280 by 640 social preview for the repo, made of real kit components in light and dark: the claim, one button at six font sizes, and an invite card at 16px, with its two renders as PNGs beside it.',
    status: 'trial',
    date: '2026-12-14',
  },
  {
    id: 'chat-canvas',
    name: 'Chat and Canvas',
    summary: 'A design tool in three panes over one Compose session (an outline with properties, a canvas to select and drag on, and a chat whose answers run as the agent caller); the one prototype that may load compose/.', // D215, the option the user chose after two rounds of exploration
    status: 'trial',
    date: '2026-12-15',
  },
  {
    id: 'token-editor',
    name: 'Token editor',
    summary: 'Every constant of the token groups in one editable list, as pasted JSON or changed by a floating chat whose model has one tool over the same keys and one that shows places on the page, with a theme, a scheme and F, and every example of every component, pattern and block drawn beside it.',
    status: 'trial',
    date: '2026-12-27',
  },
  {
    id: 'flat-borders',
    name: 'Flat borders',
    summary: 'One small app drawn three ways under Flat (every border, as before, transparent borders on the surfaces that sit on the page, and none on popups either over a darker light page), with a shadow and a step up to try, and a table of what still marks each edge.',
    status: 'promoted',
    became: 'kit/components/card',
    date: '2026-12-24',
  },
];

export default prototypes;
