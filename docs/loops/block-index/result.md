# block-index: result

Lane L8 of `docs/loops/pages/plan.md`: `<block-index>` (`kit/blocks/index/`) and the `preview` recipe (`kit/recipes/preview/`).

## The markup the site writes

```html
<block-index>
  <ui-input data-part="search" type="search" aria-label="Filter"></ui-input>
  <table class="index table" data-part="table" data-table="index" aria-labelledby="site-index"><thead>…</thead><tbody>
    <tr><td><a href="#/components/button"><code>button</code></a> <span data-part="summary">…</span><template data-part="preview">SPECIMEN</template><ui-button data-part="preview-button" tabindex="-1" size="sm">Preview</ui-button></td>…</tr>
  </tbody></table>
  <div class="preview" data-part="preview" popover="manual"></div>
</block-index>
```

- The search is optional and comes first. The table must be a direct child, and each row's link must be the first `a[href]` of its first cell.
- Every other link or control in a row needs `tabindex="-1"`. The preview div is optional and written empty; the block makes one if missing.
- The page links `text`, `input`, `button`, `recipes/index`, `tag`, `status`, `count`, `recipes/preview`, then `blocks/index/index.css`. It imports `kit/blocks/index/index.define.js`, plus the define files of the tags in its specimens.

## Picks beyond the plan

- **Class file.** It is `block-index.js`. `check` refuses any `index.js` under `kit/` as a barrel, and the tag must be `block-<id>`.
- **The stop.** The roving item is the row's link, so Enter is the link's own. The ring is drawn 2px inside the `tr` (`tr:has(:focus-visible)`); screenshots show it painted in WebKit and Firefox.
- **Keys.** Up on the first row goes back to the search. The filter's count is announced politely (`core/live.js`). `count` and `previewRow` are read-only properties.
- **Focus.** Focus from a key or a script opens the preview at once. Focus given by a press opens nothing, so a preview cannot open over the link between press and release and take its click. A mouse at rest opens it after `delay`.
- **Pointer.** Leaving the row and the preview closes a preview the pointer opened, after `delay`, so the gap can be crossed. The last of focus, pointer and button wins. After Escape the same row does not reopen until the pointer leaves it or focus moves.
- **Escape.** The block takes Escape in the document's bubble phase, with dismissable's `escape` off. A `ui-select` list open inside the preview stops its Escape at the box, and dismissable's capture listener would close the whole preview first.
- **Touch.** A touch `pointerover` opens nothing. The preview button is not drawn under `@media (hover: hover)`.
- **Recipe padding.** The surface padding has the 1px border inside it, as in `ui-popover`. Out of a popover the preview sits in flow, one gap down, so the reach lines see `--recipe-preview-gap` and `--recipe-preview-max-height`.

## What the plan or core got wrong

- **`flip-start` is wrong for this box.** It swaps width and height as well as the margins, so the folded preview lost its 9H width. Where the swapped height did not fit (a 400px frame), it did not fold at all.
- **The fallbacks used instead.** The fallbacks are `@position-try --recipe-preview-below`, then `--recipe-preview-above`, inside `@layer kit`. They were measured in the current engines, not at the floor. `core/popup.js` names `flip-block` only. Anchoring to a `tr` works in all three engines.
- **When nothing fits,** the engines slide the preview over its row (as `popup.js` says); the press rule above keeps the row's link clickable.
- **The touch proof cannot be run.** `drive` has no touch step and no media emulation, so the button is tested with `click()` and its media rule against `matchMedia`.
- **The keymap is not run.** It covers two of the six `keys` lines, and no `check` line runs a layer's keymap.
- **Enter is tested in the page, with the hash put back after,** not in an iframe.
