# L-455: The compose CLI runs as its own entry when started through a link (npm's node_modules/.bin): it compares its URL with the real path of argv[1], where a link's path never matched and the bin printed nothing

Status: record.

Scope: `compose/doors/cli.mjs`.
