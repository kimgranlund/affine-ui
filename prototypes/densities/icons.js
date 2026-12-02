// Icons the page draws, registered with no source, so nothing is fetched: a filled dot (a circle, drawn here) and the kit's own caret mark.
import { registerIcons, setIconSource } from "../../kit/components/icon/icon.js";
import { CARET_DOWN } from "../../kit/components/icon/marks.js";
registerIcons({
  "dot": "M128,24a104,104,0,1,0,104,104A104,104,0,0,0,128,24Z",
  "caret-down": CARET_DOWN,
});
setIconSource(null);
