# L-092 group 4: agents (checkbox-group, combobox)

Status: record.

- Checkbox-group, disabled test: a test expectation was wrong. A disabled form control is not submitted, so `FormData` read [] for a disabled group; the test now reads `g.values` (still ['a']), which is what "takes no press" means.
- Agent route (code fix, `kit/components/checkbox-group/checkbox-group.js`): the group cancelled every box beforechange, so the agent saw a refusal on a box's `setChecked` and `toggle` (c9 to c11). Now a press is taken over as before, but a box change with reason `imperative` is let through once the group has accepted the new list (cancelled only if the group refused: disabled, past max, unchanged). The box's own input and change stop at the group, which fired them. Header comment updated.
- Agent-demo `ACTIONS`: wrong expectation, the descriptors are right: `checkbox-group: setValues`, `combobox: setValue, clear, setValues`.
- Combobox multiple geometry at 22px: wrong expectation. At 9em (198px) the text's least width 2H leaves the chevron no room after the last chip, so it wraps to a line of its own; the box is H + 6(S + M) with 7 lines. The test now counts the chevron among the lines. Not a component defect, but a chevron alone on a line looks odd; left for the user.
- Check (`--only`): the three target groups pass in chromium, firefox and webkit. One FAIL remains, `site: ... /materials specimen ...`, in another group's files.
