// @ts-check
/** Registers <shell-app>. */
import { define } from '../../core/element.js';
import './components/sidebar/sidebar.define.js';
import { ShellApp } from './app.js';
define('shell-app', ShellApp);
