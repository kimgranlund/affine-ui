// @ts-check
/**
 * <shell-app-sidebar> <div data-part="head">…</div> <nav data-part="body">…</nav> <div data-part="foot">…</div> </shell-app-sidebar>
 * The private sidebar of <shell-app> (level region). Its layout is sidebar.css's. Its one behaviour is its landmark: where the shell
 * is the page's frame it is a `complementary` landmark (through ElementInternals, so an author's own role wins), so its head and
 * foot are inside a landmark as well as the nav in its body. The rule is the one a native <header> follows to be the page's
 * banner: inside an article, aside, main, nav or section (or an element with one of their roles) it has no role, so a shell drawn
 * inside a page's own landmark (a specimen in a site's main) adds none. Read each time it is connected, a move in one task too.
 */
import { UIElement } from '../../../../core/element.js';

/** The elements, and roles, a native header inside which is not the page's banner (HTML-AAM): the sidebar follows the same rule. */
const SCOPED = 'article, aside, main, nav, section, [role="article"], [role="complementary"], [role="main"], [role="navigation"], [role="region"]';

export class ShellAppSidebar extends UIElement {
  connectedCallback() {
    super.connectedCallback();
    // Here, not in connected(): a move to another parent in one task runs no connected() again.
    const role = this.parentElement?.closest(SCOPED) ? null : 'complementary';
    if (this.internals.role !== role) this.internals.role = role;
  }
}
