# L-093 group D: the review's notes on L-087 and L-079

Status: record.

Each test was proven by mutating a copy of the files (Chromium, the kit suite page) and reading the one failing line.

1. `|| !done` in checkbox-group.js: dropped, `b.setChecked(true)` in a group the page refuses returns true and checks the box. Test: "a refused imperative change is refused to the caller".
2. The box's own input and change stopping at the group: the listener's `stopPropagation` removed, the form hears `input:ui-checkbox` and `change:ui-checkbox`. Same test, second half.
3. A scheme starts with a letter: `1a:b.png` and `-x:y` are kept as relative paths (KEPT in media.test.js). With the first character allowed any scheme character, `1a:b.png` is null.
4. The allow-list alone: `blob://example.com/1`, `file://example.com/a.png` (two slashes and a host, so no other rule refuses them) and `file:///a.png`. With blob and file added to the allow-list the blob case fails.
5. Code fix in media.js: the authority (to the first slash, "?" or "#", dropped characters left out) is read; the host is after the last "@" and before a ":port" (a bracketed address whole); an empty host is null. Refused: `https://:80/x`, `https://@/x`, `https://user@/x`, `https://user@:80/x`, `https://user@<tab>/x`. Kept: `https://user@example.com:8080/a.png`, `user:pw@`, `host:` and `[::1]:8080`. The old host check fails the first. The header comment says it.
6. Wording: "kept, the same text"; "Written, not yet run." dropped from text.test.js line 1.
