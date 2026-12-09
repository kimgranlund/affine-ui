# L-261 result

Status: done.

A check line holds the validator's `locale-not-between` clause against the built catalog: a `ui-locale` inside `ui-select` holding only its phrases script is not between, and one holding a `ui-option` is. The fixture catalog does not know `ui-locale`, so the line reads `kit/catalog.json`.

Proof: with the clause's script exception removed (`some((x) => true)`), the line is red; restored, the static check passes.

Built by the orchestrator. No pick.
