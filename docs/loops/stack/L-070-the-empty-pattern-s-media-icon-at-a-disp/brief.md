# L-070: The empty pattern's media icon at a display size

Status: record.

Why: the user, 2026-11-27, pointing at the empty pattern's specimen on the site: "Icons are way too small". The media `ui-icon` took an icon's own default, a row's md glyph (16px at 14px text).

Built by the orchestrator: `--pattern-empty-media-size` (2H, two control heights: 28, 60 and 124px at 10, 14 and 22px) sizes the media icon's box and its glyph, and `--pattern-empty-media-fg` (muted) colours it. The empty pattern sizes the icon by `width` and `height` on the icon and its glyph, since a pattern may not declare another component's public properties (`check`). Seen on the site at the three sizes in Chromium, dark. Picks, not confirmed: 2H, muted, the regular weight (the md registration; `size="lg"` would give light).

Scope: `kit/patterns/empty`.
