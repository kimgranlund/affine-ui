// @ts-check
/**
 * <shell-app>
 *   <shell-app-sidebar> <div data-part="head">…</div> <nav data-part="body">…</nav> <div data-part="foot">…</div> </shell-app-sidebar>
 *   <header>…</header>
 *   <main>…</main>
 * </shell-app>
 * The frame of an application page (level page). It has no behaviour: its three regions, an optional sidebar first, an optional author <header> and the author's <main>, are laid out by app.css.
 */
import { UIElement } from '../../core/element.js';

export class ShellApp extends UIElement {}
