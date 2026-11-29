# L-092: the batch fixes

Status: record.

Why: the first full check over L-078 to L-089 (2026-11-28, at f2e9bd7) had 58 FAIL lines; the whole output is `full-check.txt` beside this brief (ignored by git if large). Six builders fix them in parallel, one group each, files not shared; each writes `result-<group>.md` here.

Rules: the root `CLAUDE.md` and the guides of the folders touched; each fix with the failing line seen green after; a test that fails first where a fix adds one; no generated file edited; never `.env`; no commit.
