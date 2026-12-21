# L-357: result

In WebKit the site line "from 1280px up no specimen is wider than the whole line" FAILed on `/patterns/code`: "A long line, 14px (20px more than it shows)". L-350 was gated with WebKit owed, so this was not seen; L-355's alone run found it once the screen was unlocked. The example's line drops "narrow " (seven characters, about 59px at 14px monospace). The pattern's own test proves the sideways scroll with a longer line of its own. Gated with L-355.
