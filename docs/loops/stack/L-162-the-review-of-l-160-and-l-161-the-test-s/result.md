# L-162: the schematic test's comment

Status: done.

The review of L-160 and L-161 found the comment at `kit/test/block-jig.test.js` saying the bands stay on the label's span, which nothing reads. It now says what the lines below hold, in the reviewer's words: the inside height is drawn as the cell's height, and two end cells are drawn. No assertion changes.
