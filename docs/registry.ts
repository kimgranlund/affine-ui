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
    { file: "HANDOFF.md", status: "record", date: "2026-12-17", waitsFor: "the next session to pick the work up" },
  ],
  pages: [
    { title: "Small Control Sizes", local: "artifacts/small-control-sizes/index.html", url: "https://claude.ai/artifact/Fai2N8tbutZHkxnHbbDrRS", kind: "snapshot", asOf: "2026-11-23", note: "an answered design round: built as D35 and L-039; its embedded token copy is of that day" },
    { title: "Affine Page Structure", local: "artifacts/page-structure/index.html", url: "https://claude.ai/artifact/Wrrk7TW6ffjEdWzHHhyp2K", kind: "snapshot", asOf: "2026-11-23", note: "an answered design round: built as D37, D43, D44 and D72; the floating trigger it proposes was dropped (D43)" },
    { title: "Affine UI Runs", local: "artifacts/runs/index.html", url: "https://claude.ai/artifact/4VBSsBcDCc2mbuFjGsESXn", kind: "live" },
    { title: "Affine UI Roadmap", local: "artifacts/roadmap/index.html", url: "https://claude.ai/artifact/Hg15aeXP3MCxsRp6g23RRF", kind: "generated", source: "docs/dist/roadmap.html", published: "8eb0ed33760c2465" },
    { title: "Affine UI Agent System", local: "artifacts/agent-system/index.html", url: "https://claude.ai/artifact/JVxc6bMopXDcrqHS55dBbJ", kind: "generated", source: "docs/dist/agent-system.html", published: "cee00ca31b6a67fb" },
    { title: "Affine UI Open Decisions", local: "artifacts/open-decisions/index.html", url: "https://claude.ai/artifact/JjY3h9jujV3hjWTBE11DDX", kind: "snapshot", asOf: "2026-11-24", note: "answered 2026-11-24: D49 to D67; the register ids it cites are deleted" },
    { title: "Affine UI Picks Review", local: "artifacts/picks-review/index.html", url: "https://claude.ai/artifact/4Xgi7YRDLhHUAk19mAWc9b", kind: "snapshot", asOf: "2026-11-24", note: "answered 2026-11-24: D69 to D71; the list with the user's words is docs/loops/picks-review/result.md" },
    { title: "Affine UI (the site)", local: "artifacts/site/index.html", url: "https://claude.ai/artifact/YQHG7Lmo7DaF3DGorPE8EP", kind: "generated", source: "site/dist/site.html", published: "07aaa9a6484b4714" },
    { title: "Affine UI Components", local: "artifacts/demo/index.html", url: "https://claude.ai/artifact/C7LEBjeuu7TXdmX6p64vph", kind: "generated", source: "demo/dist/demo.html", published: "6fe1206f8051169e" },
    { title: "Affine Geometry Jig", local: "artifacts/jig/index.html", url: "https://claude.ai/artifact/989MgeDZE77Cw2jgWUMo2g", kind: "generated", source: "jig/dist/jig.html", published: "0228f68a6e4a9236" },
  ],
};
