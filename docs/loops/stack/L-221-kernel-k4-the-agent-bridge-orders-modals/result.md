# L-221 result: K4, the agent bridge orders modals and drops unreachable controls from subscribe

Status: record.

Built: `isInert` is `!!el.closest('[inert]') || behindModal(el)` (modal.js, L-218); the header names it. `subscribe`'s `onBefore` adds `!isShown(el)`; a `commits` interaction starts only from a shown beforechange, nothing is rechecked at `change`.

Tests (`kit/test/agent.test.js`, four new, five lines with the two DOM orders), each red without the fix in chromium, firefox and webkit except the last:
- two separate modals, both DOM orders: top control acts and `act` changes it; lower and page read disabled, lower fails; after closing the top one, the lower acts.
- two modals, focus on the body: all disabled (pinned; green before too).
- subscribe: closed-dialog and `hidden` controls not heard (red without `isShown`), a control behind a modal heard.
- subscribe reads reachability at the beforechange: a dialog closed by the page's `input` listener still reports. It guards a wrong implementation (reading at the microtask); it is green on the old code too.

Picks: the filter is `isShown` alone, as the plan says; the body-focus test also covers K3's safe side. Left: the orchestrator corrects STATE and agent-demo's "Not covered".
