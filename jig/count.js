// @ts-check
/** The jig's own page on the public site counts that a change set was copied, if the site was told yes (D262): it asks nothing, counts no page view, and loads nothing before that. In a frame it is silent: the page around it counts (site/consent.js). */
import { count, isPublic, setPage } from '../site/analytics.js';

if (isPublic && window.parent === window) {
  setPage('/jig/', document.title);
  document.addEventListener('copied', (e) => { if (e.target instanceof Element && e.target.localName === 'block-jig') count('theme_copy'); });
}
