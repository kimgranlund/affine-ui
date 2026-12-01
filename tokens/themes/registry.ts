/** Every theme (D75, D76), Affine first. Add a theme here when you add its file `<id>.theme.ts`; `npm run check` fails on a file that is missing. Each builds into tokens/tokens.theme-<id>.css. */
import affine from './affine.theme.ts';
import mauveViolet from './mauve-violet.theme.ts';
import sageTeal from './sage-teal.theme.ts';
import squareDense from './square-dense.theme.ts';
import softRoomy from './soft-roomy.theme.ts';
import editorial from './editorial.theme.ts';
import glass from './glass.theme.ts';

export const themes = [affine, mauveViolet, sageTeal, squareDense, softRoomy, editorial, glass];

export default themes;
