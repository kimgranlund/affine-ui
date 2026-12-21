# L-352: result

The row-preview line's `drawnAfter` counted the cells of every table in the block-index, the preview on its stage included. When L-350 added a pattern row, the "middle" row landed on `#/components/grid`, whose preview is a table, and the line FAILed "the list draws 8 cell(s) after the names". The count now reads only the list's own table (the first in the block-index, the one the line already measures as `t`). Gated together with L-350.
