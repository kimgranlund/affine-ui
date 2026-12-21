# L-318: the two tests green-128 refused

Built by the orchestrator. The batch at 0baaf005 was red on two tests, three engines each, which asserted the look before L-315 and L-316 and lay outside both layers' scopes: the jig's pinned hero markup (`kit/test/block-jig.test.js`, HERO_BASE and HERO_ALT) now holds the `aria-hidden="true"` an unnamed `ui-icon` writes on itself (L-316); the materials test's Flat text box (`kit/test/materials.test.js` ~26) paints `--color-field` (D146, L-315), its message saying so. Proof: `stack.mjs done L-318 --only block-jig,materials` and the batch.
