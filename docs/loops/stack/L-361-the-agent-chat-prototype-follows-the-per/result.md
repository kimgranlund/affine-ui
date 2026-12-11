# L-361: result

The prototype opens with no `data-theme`, so the tokens follow `prefers-color-scheme`. The Look group's Dark button shows the scheme in force at load and follows a system change while nothing is forced. A press that matches the system clears `data-theme`; one that differs forces it.

Driven in the browser pane (Chromium):
- With dark emulated, it opened dark with Dark pressed and `data-theme` absent; with light emulated, light.
- With the system dark, pressing Dark off forced light (`data-theme="light"`), and pressing it on again cleared the attribute and showed dark.

Not shown: the toggle following a live system switch. The pane's scheme emulation fires no media `change` event, so even a fresh listener counted 0; a real system switch fires it.
