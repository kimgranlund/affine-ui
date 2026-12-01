# L-118: Painted borders: the lit rim is the border itself (variant D), a two-tone border where border-area is missing

Status: done.

Built: variant D. A lit surface's rim is its border, one background layer clipped to border-area, two-tone where that is missing; a painted-pixel line holds one stroke per material, scheme and engine.

## Picks, not confirmed

- text fields are not painted: they keep their opaque edge.
- solid buttons use white 0.6 and black 0.3 with no glow.
- Physical light's shade is 0.05.
- in a join the tones do not blend.

## Left

- ticks under 2px at a join's joints.
- the bottom-left arc stays lit longer than the top-right.
- drawer and sidebar one-sided borders take one tone.
