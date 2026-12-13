/** Every token group, in load order. Add a group here when you add its folder; `npm run check` fails on a folder that is missing. */
import control from './control/control.manifest.ts';
import radius from './radius/radius.manifest.ts';
import type from './type/type.manifest.ts';
import small from './small/small.manifest.ts';
import levels from './levels/levels.manifest.ts';
import tiers from './tiers/tiers.manifest.ts';
import color from './color/color.manifest.ts';
import materials from './materials/materials.manifest.ts';
import layout from './layout/layout.manifest.ts';
import popup from './popup/popup.manifest.ts';
import page from './page/page.manifest.ts';
import elevation from './elevation/elevation.manifest.ts';
import motion from './motion/motion.manifest.ts';

export const tokenGroups = [control, radius, type, small, levels, tiers, layout, popup, page, elevation, color, materials, motion];

export default tokenGroups;
