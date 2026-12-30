// @ts-check
/** Registers <block-composer>. */
import { define } from '../../core/element.js';
import '../../components/textarea/textarea.define.js';
import '../../components/button/button.define.js';
import '../../components/icon/icon.define.js';
import '../../components/menu/menu.define.js';
import '../../components/menu-item/menu-item.define.js';
import '../../components/popover/popover.define.js';
import '../../components/slider/slider.define.js';
import '../../components/option/option.define.js';
import { BlockComposer } from './composer.js';
define('block-composer', BlockComposer);
