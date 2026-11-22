# docs/loops/

One folder per run of the build-loop, written by its orchestrator on the loop's branch and merged with it. It is the run's record: what a later session, or the next goal, needs from it.

```
<slug>/plan.md     the planner's plan, and each replan under a dated heading
<slug>/log.md      one line per node left: step, node, verdict, round, minutes
<slug>/probes/     the reviewers' probe scripts, unedited, in a folder per review
```

- **The log** is for tuning the loop: which steps needed rounds, where reviews failed, how long a node takes. Read it before changing a cap or an agent's effort.
- **Probes** are scratch quality and `npm run check` does not run them. Their paths are stale. Read one for its scenarios; a step may turn a probe into a test.
- The two runs before this folder existed kept nothing here. The probes of the second, "no native controls", are in `kit/test/probes/`.
