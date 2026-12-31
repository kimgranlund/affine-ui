// The jig's own kit: the define file of <block-jig>, which brings the define file of every ui-* tag the jig uses, and `registerIcons`. scripts/build/bundles.mjs bundles this into the page as window.AffineUI.
import '../kit/blocks/jig/jig.define.js';
import './count.js';
export { registerIcons } from '../kit/components/icon/icon.js';
