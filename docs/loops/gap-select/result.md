# gap-select: the recorded faults of `ui-select`'s value

The lane fixed the "Known gaps" of `docs/STATE.md` about `ui-select`'s value and its tests. It changed `kit/components/select/select.js` (the code and its header comment) and `kit/test/select.test.js`. It did not edit the manifest, a registry or a shared file.

## For the orchestrator: manifest sentences the fixes leave incomplete

`check` does not hold `behaviour` prose, so none of these is red. Each is now false for the case named. The proposed words are only a suggestion.

- **Line 158, "Of two options with one value the first is the chosen one."** Proposed: "Of two options with one value the first is the chosen one; a pick chooses the first enabled one, so a pick never marks a disabled twin (the attribute or a write may still name a disabled option)."
- **Line 158, "or the chosen option leaving or changing its own value does"**, and line 151, "when the chosen option leaves the list or its own value changes". Add: "An option with no value attribute, whose value is its text, keeps the choice when it is relabelled, and the value follows the text. A value written to it, or a value attribute removed from it, is its own value changing."
- **Line 151, "(none with a placeholder, else the first enabled one then, never a disabled one)", and line 158, "the chosen option leaving".** Add: "A chosen option that leaves while an option with its value arrives in the same observer delivery (a list rebuilt with fresh elements in one task, by `replaceChildren`, `innerHTML` or a replaced list part) hands the choice to that option. Across tasks it is the option leaving, and so is a twin that was already there."
- **Line 158, "an option enabled or disabled … change nothing".** Add: "except that when no option could be chosen (every option disabled) and there is no placeholder, the first option that can be chosen, enabled or added, is chosen. With a placeholder, none stays; removing the placeholder then changes nothing."
- **Line 151, the attribute clause.** Add: "the form's value follows a change of the attribute at once, so `FormData` and `value` read in the same task agree."
- `docs/STATE.md`, "Known gaps": strike the five value faults (the last two sentences of the "`ui-select`, the value" line), the "`ui-select`, tests" line, and "the select's `toggle` listener and an option's own text observer" from the "Lines no test guards" line. Add the leftovers below.

## Items

Evidence: "red" is the new test on HEAD's `select.js`, and "green" is the same test after the fix. Both came from a scratch Chromium runner that loads the suite page (`kit/test/?only=select`, the page `check` loads), not from `check` itself. The script is `run.mjs` in the session scratchpad and is not in the repo. Mutation proofs used the same runner, and each file was restored byte for byte (`cmp`) afterwards. The per-engine results are under "Last run".

1. **Done: a click on a later duplicate whose first twin is disabled.** Test: "a pick of a later duplicate whose first twin is disabled chooses the first enabled twin and never marks the disabled one; with the first twin enabled, the first is chosen".
   - Red: `a click on the third twin …: expected ["x",[false,false,true,false],"X2","x",["x"]], got ["x",[false,true,false,false],"X1","x",["x"]]`. Green after the fix.
   - Fix: `#pick` chooses the first enabled option with the picked value (`#keep`), in both branches. It does this in the write of the change path, and also when the value is already equal: the attribute names the disabled twin and the enabled twin is clicked, so the mark moves and no event fires. The Enter key takes the same path.
   - Held: both twins enabled still chooses the first (the settled pick). The attribute naming a disabled option still chooses it (table row).
   - Left: with `multiple`, options are marked by value, so a disabled twin of a chosen value is marked too. This is not fixed, since `multiple` keeps its choice by value as `ui-listbox` does.
2. **Done: relabelling a chosen option that has no `value` attribute.** Test: "a chosen option with no value attribute keeps the choice when it is relabelled, …".
   - Red: `relabelled: … expected ["Deux",[false,true,false],"Deux","Deux"], got ["One",[true,false,false],"One","One"]`. Green after the fix.
   - Fix: a choice records whether its value was the text (`text`: no value attribute). `#resolve` keeps such an option when only its text changed and re-wraps it with the new text, and `#settle` stores that.
   - Held: a value written to the chosen option still counts as gone, and so does a value attribute removed from it. The table's `revalue` rows are unchanged.
3. **Done: a list rebuilt with fresh elements in one task.** Test: "a list rebuilt with fresh elements in one task keeps a chosen value its new options have; across tasks, or a twin that stays, it is the option leaving".
   - It covers `replaceChildren`, `innerHTML` and a replaced list part, each with and without a placeholder, after a pick and after a write.
   - Red: all 12 combinations ended on `a` or on the placeholder. Green after the fix.
   - Fix: the observer collects the `ui-option`s its delivery added. If the chosen option is gone and an added option has its value, `#settle` chooses that option.
   - Held: a new b one task after the old one left does not bring the value back (finding 5). Removing the chosen option while an older twin stays falls back as before (pinned in the test).
4. **Done: all options disabled, then one enabled.** Test: "with every option disabled and no placeholder nothing is chosen until an option can be: …".
   - Red: `no placeholder: b enabled is chosen: expected ["b","B","b",[false,true]], got ["","","",[false,false]]`. Green after the fix.
   - Fix: a choice of none made for want of an enabled option with no placeholder is now a distinct value (`WANT`), recorded when the choice is made. `#resolve` turns it into the first enabled option once there is one, whether one is enabled or an enabled option is added.
   - Held and pinned: with a placeholder, none stays. Removing the placeholder from a select that has nothing chosen still changes nothing. Once a choice is made, enabling another option changes nothing.
5. **Done: after an attribute change `.value` was one microtask ahead of the form's value.** Test: "after a change of the value attribute .value and the form's value agree in the same task: in the document, in a form out of it, and with multiple".
   - Red: `no await: the value and the form agree: expected ["c","c"], got ["c","b"]`. Green after the fix.
   - Fix: `attributeChangedCallback` publishes again after it opens the choice. The publish that runs inside `super` came before the reset.
   - Left: a list change made after the attribute in the same task still leaves `.value` (read live) ahead of the form until the observer delivers. The same is true of a chosen option removed by script. Only a MutationObserver sees those changes, so that window remains.
6. **Done (tests only).**
   - **The `#seen` guard.** New test: "a select never connected reads live after a change of the value attribute: an option with the value that arrives after it is chosen when it connects".
     - Mutation: `if (this.#seen && !this.isConnected)` changed to `if (!this.isConnected)`.
     - Red: `an option with it arrives: still read live …: expected "zzz", got "a"`. Restored, green.
   - **The detached test's assertion that could not fail alone.** "and nor does disabling it" disabled the prepended `n`, which reads `a` whether or not a choice was made. The test now also disables the chosen `a` while `n` is enabled: read live it would be `n`. The test then puts the state back, so the rest of it is unchanged.
     - Mutation: a disabled chosen option counts as gone in `#resolve`.
     - Red: `and nor does disabling the chosen option, …: expected "a", got "n"`. The earlier assertions in the same test stayed green. Restored, green.
   - **An `await` between the attribute and a list rebuild.** New test: "an await between a change of the value attribute and a list rebuild splits them: …". It pins today's split: after the await, the rebuild counts as the chosen `a` leaving, and the select ends on `x`, not on the attribute's `y`.
     - Mutation: `'value'` dropped from the select observer's `attributeFilter`.
     - Red: `expected ["x","X","x"], got ["y","Y","y"]`. Restored, green.
7. **Done (tests only).**
   - **The select's `toggle` listener.** New test: "the list hidden with no beforetoggle the select hears closes it: open follows the toggle event". A page capture listener on `document` stops the list's `beforetoggle`, then the page calls `hidePopover()`.
     - Mutation: the `toggle` listener line deleted.
     - Red: `hidden by the page: … expected [false,false,"false",false], got [false,true,"true",true]`. Restored, green.
   - **An option's own text observer.** New test: "an option's own text observer: an end part or an icon added to an option later is marked".
     - Mutation: the `observe(...)` line deleted from `kit/components/option/option.js`. That file is not this lane's and was restored byte for byte.
     - Red: `expected [true,"true",true], got [false,null,false]`. Restored, green.

## Last run

- `npm run build`, then `node scripts/check.mjs --only select`: exit 0, 0 FAIL, 0 skip.
  - Chromium, Firefox and WebKit: 65 passes each, including all 54 select tests.
  - It printed `stale` lines for the published pages (site, demo, jig, roadmap, agent system) and the Runs board. Those are for `/publish`: `select.js` is in the bundles.
- `npm run check:static`: exit 0, 751 passes, "all checks passed".
- `git status --short`: only `kit/components/select/select.js`, `kit/test/select.test.js` and this file changed (plus the untracked `node_modules`).
