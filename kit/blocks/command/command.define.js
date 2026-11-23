// @ts-check
/** Registers <block-command>. */
import { define } from '../../core/element.js';
import '../../components/combobox/combobox.define.js';
import '../../components/option/option.define.js';
import '../../components/button/button.define.js';
import { BlockCommand } from './command.js';
define('block-command', BlockCommand);
