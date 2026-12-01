// <ui-treegrid> before and after its script (kit/test/preupgrade.js says what each list holds).
export const EXTRA = [
  { title: 'Every level open', markup: '<ui-treegrid aria-label="Files" expanded="r1 r2 r3 r4 r5 r6 r7"><table><thead><tr><th>Name</th><th>Size</th></tr></thead><tbody><tr aria-level="1"><td>r1</td><td>1</td></tr><tr aria-level="2"><td>r2</td><td>2</td></tr><tr aria-level="3"><td>r3</td><td>3</td></tr><tr aria-level="4"><td>r4</td><td>4</td></tr><tr aria-level="5"><td>r5</td><td>5</td></tr><tr aria-level="6"><td>r6</td><td>6</td></tr><tr aria-level="7"><td>r7</td><td>7</td></tr><tr aria-level="8"><td>r8</td><td>8</td></tr></tbody></table></ui-treegrid>' },
  { title: 'One parent open and one closed', markup: '<ui-treegrid aria-label="Files" expanded="src"><table><tbody><tr><td>src</td></tr><tr aria-level="2"><td>grid.js</td></tr><tr><td>docs</td></tr><tr aria-level="2"><td>model.md</td></tr></tbody></table></ui-treegrid>' },
  { title: 'A row deeper than level 8', markup: '<ui-treegrid aria-label="Files" expanded="r8"><table><tbody><tr aria-level="8"><td>r8</td></tr><tr aria-level="9"><td>r9</td></tr></tbody></table></ui-treegrid>' },
  { title: 'An empty expanded, and a first row below level 1', markup: '<ui-treegrid aria-label="Files" expanded=""><table><tbody><tr aria-level="2"><td>An orphan</td></tr><tr><td>src</td></tr><tr aria-level="2"><td>grid.js</td></tr><tr aria-level="3"><td>deeper</td></tr></tbody></table></ui-treegrid>' },
];
export const MOVES = [
  { title: 'One parent open and one closed', shape: 'block', reason: 'ui-treegrid: which rows the keys in expanded unfold is a comparison no selector makes: with any key every row is drawn until the script runs' },
  { title: 'One parent open and one closed', shape: 'hug', reason: 'ui-treegrid: which rows the keys in expanded unfold is a comparison no selector makes: with any key every row is drawn until the script runs' },
  { title: 'A row deeper than level 8', shape: 'block', reason: "ui-treegrid: a row deeper than level 8 takes level 8's indent by data-level, which the script writes; before it, level 1's" },
  { title: 'A row deeper than level 8', shape: 'hug', reason: "ui-treegrid: a row deeper than level 8 takes level 8's indent by data-level, which the script writes; before it, level 1's" },
];
