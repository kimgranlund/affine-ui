// Every story of the site, in sheet order (N-01, N-02, …). A new file under site/stories/ is a page, a row of the stories index and a sheet number once it is listed here.
import everyLength from './every-length.mjs';
import manifest from './manifest.mjs';
import start from './start.mjs';
import installAndTheme from './install-and-theme.mjs';
import colourByRole from './colour-by-role.mjs';
import threeTiers from './three-tiers.mjs';
import nesting from './nesting.mjs';
import sizeByState from './size-by-state.mjs';

export const stories = [everyLength, manifest, start, installAndTheme, colourByRole, threeTiers, nesting, sizeByState];
export default stories;
