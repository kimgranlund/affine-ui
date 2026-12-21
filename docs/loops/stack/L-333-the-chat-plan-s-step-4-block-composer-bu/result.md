# L-333: the composer, busy, Stop, disabled and a queued message (chat plan step 4)

Built in `kit/blocks/composer/` and `kit/test/block-composer.test.js`.

## Picks (each the builder's, to confirm)
- **Stop** sits last in the bar (after send), written `hidden`; it shows while busy and send and voice hide, so it takes the box the shown one had. It is not watched by the model button's fit.
- **Queue (D159):** Enter while busy with text sets `:state(queued)`, keeps the text (italic), announces the phrase `queued` ("Message queued", a manifest phrase, so `consumes: LocaleContext`). A second Enter does nothing. Any `input` event in the text cancels. When busy ends one `submit` fires with the text, only if the text is still the queued one (a script's write that changed it drops the queue silently). Stop leaves the queue.
- **Disabled holds the queue:** busy ending while disabled sends nothing; the text is sent when disabled ends.
- **Disabled** writes the `disabled` attribute on the text area and each direct `ui-button` of the bar and removes only those it wrote. Its look: `color: var(--color-disabled)` and `cursor: default` on the box (new property `--block-composer-disabled-fg`); the children dim themselves. A fieldset's disabled is not read (the block has a prop only).
- **Focus:** stop is shown and focused before send/voice hide; off, the button then shown, else the text. Focus elsewhere is left alone.
- **No keymap row for Enter on stop:** `stop` has no effect the keymap's `expect` can see, so such a row would hold before its keys. The test proves it; a KEYS line says it. The row for Enter in the text while busy exists (queued).

## Mutations, red (Chromium and Firefox; WebKit owed, the screen was locked)
In a snapshot copy, all at once: removed both focus moves; made the flush send nothing; removed the disabled guard in the click handler; made `#lock` a no-op; let busy leave send alone. Red in both engines: the swap test, the focus test, the stop-event test, the queue test, the disabled test, and the keymap line. The fit test ("compact unchanged under busy") stays green: it is a guard, no mutation of mine broke it.

## Check
`node scripts/stack.mjs test L-333 --only block-composer,pages`: green, 790 passes, WebKit a skip (owed).
