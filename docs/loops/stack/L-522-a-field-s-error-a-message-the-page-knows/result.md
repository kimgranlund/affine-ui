# L-522: result

Status: record.

`ui-field` takes `error` (D240, its picks confirmed by the user 2026-12-19). The code review found two faults, fixed here with a test red first: a removed field left its control marked; a control moved between two fields with an error lost its mark.
The independent review (Sonnet, its own clone) found the behaviour right and one guard untested, an author's `aria-invalid="true"`; the test was added and shown red with the guard deleted. A manifest sentence was corrected: a checkbox, a switch and a radio group announce the state and draw nothing for it.
