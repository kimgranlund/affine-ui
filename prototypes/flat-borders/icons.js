// The one icon the page draws, registered with no source, so nothing is fetched.
import { registerIcons, setIconSource } from '../../kit/components/icon/icon.js';
registerIcons({ dot: 'M128,24a104,104,0,1,0,104,104A104,104,0,0,0,128,24Z' });
setIconSource(null);
