# token-blocks: the run's log

The build-loop on the goal "a token block in every component stylesheet", 2026-11-22, branch `loop/token-blocks`, from `main` at 187d255. Run by the coordinating session while the user was offline. The first run on the skill as changed on 2026-11-22 (the look node, the replan at a third failed review, the brief templates).

| Step | Node | Verdict | Round | Minutes |
|---|---|---|---|---|
| plan | plan | 11 steps, no question | 1 | 17 |
| S2 | build/test | built, 678 passes | 1 | 9 |
| S2 | merge | clean | 1 | 2 |
| S1 | build/test | built, 677 passes, paint 0 differences | 1 | 19 |
| S1 | merge | clean, 678 passes with S2 | 1 | 5 |
| S2 | review | pass, 8 notes | 1 | 19 |
| S3 | build/test | built, green, over the plan's 30 s limit: to plan | 1 | 21 |
| S3 | plan | replanned: a reach part of its own, bounded per component | 1 | 13 |
| S1 | review | fail: the selected claim cannot fail; 6 notes | 1 | 37 |
| S3 | build/test | built as replanned, 687 passes, reach part 6 to 8 s | 2 | 15 |
| S3 | merge | clean | 1 | 3 |
| S4 | build/test | built, 691 passes, paint 0 differences | 1 | 10 |
| S4 | merge | clean | 1 | 3 |
| S1 | build/test | fix 1 built | 2 | 16 |
| S1 | merge | clean, 691 passes, paint 0 differences | 2 | 9 |
| S3 | review | fail: the hold-still wait; fixed inline with a 20 ms floor | 1 | 33 |
| S5 to S9 | build | five builders in one worktree, in parallel, 38 to 61 s each | 1 | 2 |
| S10, S11 | build | written by the orchestrator | 1 | 15 |
| S5 to S11 | gate | build, check 707 passes, paint 0 differences, first run | 1 | 10 |
