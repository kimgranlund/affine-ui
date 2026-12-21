/** The private components of <shell-app> (kit/shells/CONTEXT.md). Add one here when you add its folder; `npm run check` fails on a folder that is missing. */
import type { ComponentManifest } from '../../../manifest.ts';
import sidebarManifest from './sidebar/sidebar.manifest.ts';

export const components: ComponentManifest[] = [
  sidebarManifest,
];

export default components;
