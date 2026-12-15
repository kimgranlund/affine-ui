// Every document directly under docs/, with docs/loops/README.md and docs/loops/board.synced.json (a run's folder under docs/loops/ is a record by `docs/loops/README.md`, with no row of its own), and every published page that tracks this repo. `npm run check` reads it (the "records" section).
// A document's status is repeated on its own third line; a JSON document (docs/vocabulary.json) holds it in its top-level "status" field. A record is deleted when the goal it waits for is done.
// Every page's bytes are committed at its local path, artifacts/<id>/index.html (D213): the publish source, uploaded from there. A generated page stores the first 16 hex digits of the SHA-256 of its source file as published; `check` prints a `stale` line when the file has moved on.
export default {
  docs: [
    { file: "STATE.md", status: "maintained" },
    { file: "STATE.digest.md", status: "maintained" },
    { file: "model.md", status: "maintained" },
    { file: "decisions.md", status: "maintained" },
    { file: "loops/README.md", status: "maintained" },
    { file: "loops/board.synced.json", status: "maintained" },
    { file: "vocabulary.json", status: "maintained" },
    { file: "code-rubric.md", status: "maintained" },
    { file: "language-rubric.md", status: "maintained" },
    { file: "lineage.md", status: "record", date: "2026-11-23", waitsFor: "the derivations it lists as gaps" },
  ],
  pages: [
    { title: "Small Control Sizes", local: "artifacts/small-control-sizes/index.html", url: "https://claude.ai/artifact/SndZsxLSRcRnGh82Ky139P", kind: "snapshot", asOf: "2026-11-23", note: "an answered design round: built as D35 and L-039; its embedded token copy is of that day" },
    { title: "Affine Page Structure", local: "artifacts/page-structure/index.html", url: "https://claude.ai/artifact/PHEYQsFcSGG1BzhaeLJfzm", kind: "snapshot", asOf: "2026-11-23", note: "an answered design round: built as D37, D43, D44 and D72; the floating trigger it proposes was dropped (D43)" },
    { title: "Affine UI Runs", local: "artifacts/runs/index.html", url: "https://claude.ai/artifact/3J8GqoN3Zk9QkAiyZ7XjAL", kind: "live" },
    { title: "Affine UI Roadmap", local: "artifacts/roadmap/index.html", url: "https://claude.ai/artifact/WJpxbEedxcvggvV5RKEx4r", kind: "snapshot", asOf: "2026-11-26", note: "republished at the user's word from the repo at b8dea52 (figures of green-31); republished only at the user's word" },
    { title: "Affine UI Agent System", local: "artifacts/agent-system/index.html", url: "https://claude.ai/artifact/MvPmv8xzshicFA17j1LrTr", kind: "snapshot", asOf: "2026-11-26", note: "republished at the user's word from the repo at b8dea52: lanes, the layer stack (D48), the orchestrator agent, green-31's figures" },
    { title: "Affine UI Open Decisions", local: "artifacts/open-decisions/index.html", url: "https://claude.ai/artifact/Tmf6K4tHW27SK9rV1tskjj", kind: "snapshot", asOf: "2026-11-24", note: "answered 2026-11-24: D49 to D67; the register ids it cites are deleted" },
    { title: "Affine UI Picks Review", local: "artifacts/picks-review/index.html", url: "https://claude.ai/artifact/VuBmrizDjRH3CennSXW9sQ", kind: "snapshot", asOf: "2026-11-24", note: "answered 2026-11-24: D69 to D71; the list with the user's words is docs/loops/picks-review/result.md" },
    { title: "Affine UI (the site)", local: "artifacts/site/index.html", url: "https://claude.ai/artifact/MzEMetgscCcBxdAF5pH3kY", kind: "generated", source: "site/dist/site.html", published: "ce9dea4e5e539beb" },
    { title: "Affine UI Components", local: "artifacts/demo/index.html", url: "https://claude.ai/artifact/X2vnQqZqGa9kiHx31AUmDR", kind: "generated", source: "demo/dist/demo.html", published: "8ded4924cb92a220" },
    { title: "Affine Geometry Jig, the older page (another account's)", local: "artifacts/jig-older/index.html", url: "https://claude.ai/artifact/WZAH2ymPoseJqyaB5Wi6DD", kind: "snapshot", asOf: "2026-11-21" },
    { title: "Affine Geometry Jig", local: "artifacts/jig/index.html", url: "https://claude.ai/artifact/2o1h3SiPRbUYhgMPcCZsDM", kind: "generated", source: "jig/dist/jig.html", published: "0646fa1406378ed0" },
  ],
};
