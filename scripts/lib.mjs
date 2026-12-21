// What a caller that cannot move still imports from here. site/format.test.mjs (outside scripts/) reads `siteData`; scripts/validate.mjs, which the catalog package ships byte for byte as bin/validate.mjs,
// reads `catalog` and tells the repo from the package by this file's presence. Everything else of the old lib.mjs lives in scripts/build/ (the generators), scripts/fs.mjs and scripts/check/ (the rules).
export { siteData } from './build/site-data.mjs';
export { catalog } from './build/catalog.mjs';
