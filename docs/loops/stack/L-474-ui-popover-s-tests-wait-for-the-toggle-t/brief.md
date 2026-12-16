# L-474: ui-popover's tests wait for the toggle the browser queued after its own close (Escape, a press outside) before they read open: WebKit ran that task 46ms after the hide in a serial full check, after calm's two frames, so the modal select line read open true (the coordinator's 'find the root cause'; a late toggle now forced in that line)

Status: record.

Asked, in these words: "Find the root cause and fix it per project rules (red first, stack layers). Failing line: webkit: ui-popover: a ui-select's list open inside it takes the first Escape (inside a modal dialog, which stays open)"

Scope: `kit/test/popover.test.js`.
