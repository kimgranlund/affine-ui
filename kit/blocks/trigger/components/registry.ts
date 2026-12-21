/** The private components of <block-trigger> (kit/blocks/CONTEXT.md). Add one here when you add its folder; `npm run check` fails on a folder that is missing. */
import type { PrivateManifest } from '../../../manifest.ts';
import handleManifest from './handle/handle.manifest.ts';

export const components: PrivateManifest[] = [
  handleManifest,
];

export default components;
