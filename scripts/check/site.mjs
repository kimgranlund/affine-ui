// check.mjs's section "site": run(S) is called by scripts/check.mjs in the order the sections print. S carries what an earlier section declared that a later one reads.
import { siteStatic } from '../site-check.mjs'; // site: the site's lines (site/CONTEXT.md)
import { analyticsStatic } from '../analytics-check.mjs'; // what the public site may count (D262)
import { section, check } from './shared.mjs';

export default async function run(S) {
// site: site/dist/site.html is current, every registry entry has a page, its tables equal the manifests, its specimens validate (scripts/site-check.mjs)
section('site');
await siteStatic({ check, derived: S.derived });
await analyticsStatic({ check });
}
