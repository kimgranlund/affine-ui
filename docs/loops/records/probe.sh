#!/bin/bash
# Probes for the `records` section of scripts/check.mjs.
# usage: probe.sh <worktree> <scratch-dir>
# Clones the worktree's HEAD into <scratch-dir>/clone on a branch named `main` (the "In progress" line only looks on main),
# links the worktree's node_modules, then applies one mutation at a time and prints the records lines and the exit code.
set -u
WT="$1"; SC="$2"; C="$SC/clone"
if [ ! -d "$C/.git" ]; then
  git clone -q "$WT" "$C" && git -C "$C" checkout -q -B main "$(git -C "$WT" rev-parse HEAD)" && ln -s "$WT/node_modules" "$C/node_modules"
fi
cd "$C" || exit 1
run() { # name
  out=$(node scripts/check.mjs --static 2>&1); code=$?
  echo "=== $1  (exit $code)"
  echo "$out" | awk '/^records$/{p=1;next} /^entry files$/{p=0} p && NF' | sed 's/^/    /'
  echo "$out" | grep -E '^(FAIL|skip)' | grep -v -E 'docs|registry' | sed 's/^/    other: /'
  git checkout -q -- . ; git clean -qfd -e node_modules
}

ed() { perl -0pi -e "$1" "$2"; } # in-place edit, whole file as one string
want="${3:-all}"
t() { [ "$want" = all ] || [ "$want" = "$1" ]; }

# ---- A. the five failures STATE.md claims, and the stale line ----
t base && run "baseline"
t A1a && { printf '# New\n\nStatus: maintained.\n' > docs/new.md; run "A1a a new docs/new.md, not in the registry"; }
t A1b && { ed 's/\n    \{ file: "model.md"[^\n]*//' docs/registry.ts; run "A1b model.md row removed from the registry"; }
t A2a && { ed 's/Status: maintained\./Status: record of 2026-11-22, waits for x./' docs/model.md; run "A2a model.md third line says record, registry maintained"; }
t A2b && { ed 's/\nStatus: maintained\.\n//' docs/model.md; run "A2b model.md status line deleted"; }
t A2c && { ed 's/(file: "model.md", status: )"maintained"/$1"draft"/' docs/registry.ts; run "A2c registry status 'draft'"; }
t A2d && { ed 's/(file: "model.md", status: )"maintained"/$1"superseded", by: "docs\/nope.md"/' docs/registry.ts; run "A2d superseded by a missing file"; }
t A2e && { ed 's/, waitsFor: "the agent bridge goal"//' docs/registry.ts; run "A2e a record without waitsFor"; }
t A3a && { ed 's/\z/\nSee Q99.\n/' docs/decisions.md; run "A3a Q99 in docs/decisions.md"; }
t A3b && { ed 's/\z/\nSee Q99.\n/' kit/CLAUDE.md; run "A3b Q99 in kit/CLAUDE.md (may also trip the line budget)"; }
t A3c && { ed 's/\n- \*\*Q7\*\*[^\n]*//' docs/STATE.md; run "A3c Q7 entry deleted (answered) while Next item 2 still names Q7"; }
t A3d && { ed 's/\n- \*\*Q5\*\*[^\n]*//' docs/STATE.md; run "A3d Q5 entry deleted while decisions.md D25 names Q5"; }
t A4a && { ed 's/\(asked 2026-11-22; blocks the App Shell[^)]*\)/(asked 2026-11-22)/' docs/STATE.md; run "A4a Q2 head without 'blocks'"; }
t A4b && { ed 's/\*\*Q2\*\* \(asked 2026-11-22;/**Q2** (asked last week;/' docs/STATE.md; run "A4b Q2 head without a date"; }
t A4c && { ed 's/- \*\*Q6\*\* /- **Q5** /' docs/STATE.md; run "A4c two entries with id Q5"; }
t A4d && { ed 's/\n## Open decisions[^\n]*/\n## Open questions/' docs/STATE.md; run "A4d the register heading renamed"; }
t A5a && { ed 's/\n## Not verified/\n## In progress\n\n- S1 building.\n\n## Not verified/' docs/STATE.md; run "A5a '## In progress' in STATE.md, branch main"; }
t A5b && { ed 's/\n## Not verified/\n## In progress\n\n- S1 building.\n\n## Not verified/' docs/STATE.md; git checkout -q --detach; run "A5b the same on a detached HEAD (as a reviewer's worktree is)"; git checkout -q main; }
t A5c && { ed 's/\n## Not verified/\n## In progress (loop\/x)\n\n- S1.\n\n### In progress\n\n## Not verified/' docs/STATE.md; run "A5c '## In progress (loop/x)' on main"; }
t A6a && { ed 's/published: "725b9292f6a2aaef"/published: "725b9292f6a2aaee"/' docs/registry.ts; run "A6a demo's recorded hash off by one digit: expect stale, exit 0"; }
t A6b && { ed 's/published: ""/published: "654a70ce8eba33e8"/' docs/registry.ts; run "A6b jig's hash recorded as the stale line prints it: expect no stale line"; }
t A6c && { ed 's/source: "demo\/dist\/demo.html"/source: "demo\/dist\/nope.html"/' docs/registry.ts; run "A6c a generated page whose source is missing"; }
t A6d && { ed 's/kind: "live"/kind: "dashboard"/' docs/registry.ts; run "A6d an unknown kind"; }
t A6e && { ed 's/, asOf: "2026-11-22" \},\n    \{ title: "Affine UI Agent/ },\n    { title: "Affine UI Agent/' docs/registry.ts; run "A6e a snapshot without asOf"; }

t A6f && { ed 's/<\/body>/<!-- probe -->\n<\/body>/' demo/index.html; node scripts/build.mjs >/dev/null 2>&1; run "A6f the demo's source really changed and rebuilt: expect stale for the demo, exit 0"; }

# ---- B. holes: each of these is expected to be caught if the sentences in STATE.md and scripts/CLAUDE.md are true ----
t B1a && { printf '# X\n\nNo status.\n' > docs/loops/x.md; run "B1a docs/loops/x.md, no status, not in the registry"; }
t B1b && { mkdir -p docs/sub; printf '# Y\n\nWhich colour should the edge be? Not decided.\n' > docs/sub/y.md; run "B1b docs/sub/y.md, not in the registry"; }
t B1c && { printf 'Open question: which?\n' > docs/z.txt; run "B1c docs/z.txt, not in the registry"; }
t B2a && { ed 's/(\n- \*\*Q7\*\*[^\n]*)/$1\n- Which face does the kicker take at Brand tier? Not asked yet./' docs/STATE.md; run "B2a a plain bullet with no id inside the register"; }
t B2b && { ed 's/(\n- \*\*Q7\*\*[^\n]*)/$1\n\nStill open: which face the kicker takes at Brand tier./' docs/STATE.md; run "B2b a paragraph with no id inside the register"; }
t B2c && { ed 's/(\n- \*\*Q7\*\*[^\n]*)/$1\n- **Q8** (asked whenever) which face the kicker takes./' docs/STATE.md; run "B2c '- **Q8** (asked whenever) text': no date, no blocks, no '): '"; }
t B2d && { ed 's/(\n- \*\*Q7\*\*[^\n]*)/$1\n- **Q8** (asked 2026-11-22; blocks the shell (App Shell) goal): which face?/' docs/STATE.md; run "B2d a well-formed head that holds a ')'"; }
t B2e && { ed 's/(\n- \*\*Q7\*\*[^\n]*)/$1\n- **Q8**: which face the kicker takes./' docs/STATE.md; run "B2e '- **Q8**: text' with no head at all"; }
t B2f && { ed 's/(\n- \*\*Q7\*\*[^\n]*)/$1\n* **Q8** which face the kicker takes./' docs/STATE.md; run "B2f an entry bulleted with '*'"; }
t B2g && { ed 's/\n## Known gaps/\n## Known gaps\n\n- Open question for the user: which face does the kicker take? Nobody has asked.\n/' docs/STATE.md; run "B2g an open question, no id, under Known gaps"; }
t B2h && { ed 's/\z/\nOpen question for the user, not in the register: should refusal be an event or a return value?\n/' docs/agent-bridge.md; run "B2h an open question, no id, in docs/agent-bridge.md"; }
t B3a && { ed 's/(\n### Settled[^\n]*\n)/$1\n- See Q99 and Q3.\n/' docs/STATE.md; run "B3a Q99 inside the register's Settled sub-section"; }
t B3b && { ed 's/\nConfirmed by the user on 2026-11-22 and no longer open: /\nConfirmed by the user on 2026-11-22 and no longer open (Q99): /' docs/STATE.md; run "B3b Q99 in the Confirmed paragraph of the register"; }
t B3c && { ed 's/(\n- \*\*Q1\*\* [^\n]*)/$1 See Q99./' docs/STATE.md; run "B3c Q99 inside an open entry's own text"; }
t B4a && { ed 's/\z/\nSee Q99.\n/' .claude/skills/build-loop/SKILL.md; run "B4a Q99 in the build-loop SKILL.md"; }
t B4b && { ed 's/\z/\nSee Q99.\n/' .claude/skills/build-loop/briefs.md; run "B4b Q99 in briefs.md"; }
t B4c && { ed 's/\z/\nSee Q99.\n/' .claude/agents/planner.md; run "B4c Q99 in agents/planner.md"; }
t B4d && { ed 's/\z/\n\/\/ waits for Q99\n/' kit/components/button/button.manifest.ts; run "B4d Q99 in a manifest"; }
t B4e && { ed 's/\z/\nBlocked on Q99.\n/' docs/loops/token-blocks/log.md; run "B4e Q99 in a run's log.md"; }
t B4f && { ed 's/\z/\n\/\/ Q99\n/' docs/registry.ts; run "B4f Q99 in docs/registry.ts"; }
t B4g && { ed 's/\z/\nSee open decision 8, question 99 and Q-99.\n/' docs/decisions.md; run "B4g 'open decision 8', 'question 99', 'Q-99' in decisions.md"; }
t B5a && { ed 's/\n    \{ title: "Affine UI Roadmap"[^\n]*//' docs/registry.ts; run "B5a the Roadmap page's row deleted (STATE.md still gives its address)"; }
t B5b && { ed 's/pages: \[.*?\n  \],/pages: [],/s' docs/registry.ts; run "B5b no pages at all"; }
t B5c && { ed 's/kind: "generated", source: "jig\/dist\/jig.html", published: ""/kind: "snapshot", asOf: "2026-11-22"/' docs/registry.ts; run "B5c the jig page declared a snapshot (wrong kind)"; }
t B5d && { ed 's/, published: "725b9292f6a2aaef"//' docs/registry.ts; run "B5d a generated page with no 'published' field"; }
t B6a && { ed 's/(file: "manifest-review.md", status: )"record", date: "2026-11-22", waitsFor: "the manifest schema goal"/$1"maintained"/; ' docs/registry.ts; ed 's/Status: record of 2026-11-22, waits for the manifest schema goal\./Status: maintained./' docs/manifest-review.md; run "B6a a record relabelled maintained in both places"; }
t B6b && { ed 's/(file: "model.md", status: )"maintained"/$1"superseded", by: "docs\/decisions.md"/' docs/registry.ts; ed 's/Status: maintained\./Status: superseded by docs\/decisions.md./' docs/model.md; run "B6b superseded by an existing file, both places"; }
t B6c && { ed 's/Status: maintained\./Status: maintained.\r/' docs/model.md; run "B6c status line with trailing CR"; }
exit 0
