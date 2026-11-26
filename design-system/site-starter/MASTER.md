# Site Starter: design system (MASTER)

Direction: **Bento blocks + receipt.** Blends the "No-code / Low-code Builder" row (bento grid, live preview always on screen) with "Home Services" (flat, accessible, contact never hidden).

## Color tokens

| Token | Value | Use |
|---|---|---|
| `--bg` | `#EEF0F3` | Page |
| `--card` | `#FFFFFF` | Tiles, panels, receipts |
| `--ink` | `#121417` | Text, dark tiles, dark receipt |
| `--muted` | `#4B5160` | Body text on white (8.3:1) |
| `--subtle` | `#6A7080` | Captions, the lightest text allowed (5.0:1 on white) |
| `--line` | `#DADDE3` | Borders |
| `--accent` | `#FF5A36` | Coral. **Always with `--ink` text (6.5:1), never white** |
| `--accent-text` | `#C2410C` | Coral used as text on white (5.2:1) |
| `--success` | `#12805C` | "Open now", saved |
| `--danger` | `#B42318` | Delete, cancel |
| `--ring` | `#2563EB` | Focus ring, 3px |

## Type

- **Outfit** (600 to 800) for headings, **Inter** for body, and **Space Mono** for receipts and anything priced.
- Scale: 13 · 15 · 16 · 17 · 22 · 26 · 44 · 84. Body text is 16px, inputs are 16px so phones don't zoom in.

## Shape

- Radius: 26px for tiles, 14px for inputs, 16px for buttons, 999px for chips.
- Spacing: a 14px gap between bento tiles, and 22–26px of padding inside them.
- Depth is flat. Only the tilted receipt and dialogs get a shadow.

## Rules

- **One coral button per screen.** The others are outlined or dark.
- **Touch targets are at least 44px.** Switches are 52×32, with a 44px tall row around them.
- **Pro** always shows as the ★ star plus the word "Pro", never color alone.
- **Receipts:** mono font, dashed dividers, dotted leaders, a torn bottom edge and a barcode. Use them for anything that adds up (the site summary, pricing).
- **Sample content is always labeled as an example. No testimonials, ever.**
- The call button on generated sites is always on and pinned to the bottom of the screen on phones.
- `prefers-reduced-motion` turns off all animation.
