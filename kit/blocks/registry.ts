/** Every block of the kit (kit/blocks/CONTEXT.md). Add a block here when you add its folder; `npm run check` fails on a folder that is missing. */
import type { LayerManifest } from '../manifest.ts';
import jigManifest from './jig/jig.manifest.ts';
import triggerManifest from './trigger/trigger.manifest.ts';
import indexManifest from './index/index.manifest.ts';
import commandManifest from './command/command.manifest.ts';
import navMenuManifest from './nav-menu/nav-menu.manifest.ts';
import dialogManifest from './dialog/dialog.manifest.ts';
import composerManifest from './composer/composer.manifest.ts';
import transcriptManifest from './transcript/transcript.manifest.ts';

export const blocks: LayerManifest[] = [
  jigManifest,
  triggerManifest,
  indexManifest,
  commandManifest,
  navMenuManifest,
  dialogManifest,
  composerManifest,
  transcriptManifest,
];

export default blocks;
