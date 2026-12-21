/** Every shell of the kit (kit/shells/CONTEXT.md). Add a shell here when you add its folder; `npm run check` fails on a folder that is missing. */
import type { LayerManifest } from '../manifest.ts';
import appManifest from './app/app.manifest.ts';

export const shells: LayerManifest[] = [
  appManifest,
];

export default shells;
