# Site Starter: design system (MASTER)

Direction: **Snap-together blocks.** The hero shows a real generated site. Page sections are open, and only things you can act on get a box. Contact is never hidden.

## Color tokens

| Token | Value | More contrast | Use |
|---|---|---|---|
| `--bg` | `#EEF0F3` | | Page |
| `--card` | `#FFFFFF` | | Editor blocks, receipts, dialogs |
| `--ink` | `#121417` | | Text, dark receipt, section rules |
| `--muted` | `#4B5160` | `#2B3040` | Body text |
| `--subtle` | `#5A6070` | `#3D4352` | Captions, the lightest text allowed (6.3:1 on white, 5.5:1 on bg) |
| `--line` | `#DADDE3` | `#5A6070` | Dividers only |
| `--line-strong` | `#838999` | `#3D4352` | Control borders (3.5:1 on white, 3.1:1 on bg) |
| `--accent` | `#FF5A36` | | Coral. **Always with `--ink` text, never white** |
| `--accent-text` | `#C2410C` | | Coral used as text on white |
| `--success` | `#12805C` | | Good status |
| `--danger` | `#B42318` | | Delete, cancel |
| `--ring` | `#2563EB` | | Focus ring, 3px |

The off switch track is `#7A8090`.

### Color schemes

Chosen in the accessibility panel. Each also swaps `--on-accent`, `--accent-hover`, `--accent-text`, `--accent-on-dark`, `--ring`, `--note-bg` and `--note-ink`.

| Scheme | For | Accent | Success | Danger |
|---|---|---|---|---|
| `protan` Blue and gold | Protanopia, protanomaly | `#0A5FB4` | `#0A5FB4` | `#8A5A00` |
| `deutan` Navy and orange | Deuteranopia, deuteranomaly | `#F59B00` | `#1F4E9C` | `#A84300` |
| `tritan` Crimson and teal | Tritanopia, tritanomaly | `#C4123F` | `#00605C` | `#B00020` |
| `mono` Black and white | Achromatopsia, achromatomaly | `#3A3F4B` | `#2B2F38` | `#121417`, dashed |

Site themes with the same four names live in `THEMES` (`js/store.js`), next to **Clear**.

## Dropdowns

Color lists use the shared dropdown in `js/a11y.js`: a listbox that animates open, previews on hover and keyboard focus, and restores the saved choice when closed.

## Type

- **Outfit** (700, 800) for headings, **Atkinson Hyperlegible Next** for body, **Atkinson Hyperlegible Mono** for receipts.
- Sizes are in rem (16px = 1rem) so the text size setting scales them. Borders, radii and touch targets stay in px. Inputs are at least 1rem so phones don't zoom in.
- Generated sites keep their own system fonts and sizes.

## Shape

- Page sections have no card. Separate them with space or a 2px ink rule.
- Interactive objects (editor blocks, presets, pricing) get an 18px radius and a 2px border.
- Radius: 14px for inputs, 16px for buttons, 999px for chips.
- Depth is flat. Only toasts get a shadow.

## Placement

- The skip link is the first focusable element on every page. The **Accessibility** button is next, beside the logo, with an icon and the word. The landing footer has an Accessibility link too.
- Editor top bar: logo, Accessibility, site picker and New site on the left; Desktop/Phone and See it as in the center; plan, Settings and Export site on the right.
- QR flyer lives in the Export dialog.

## Rules

- **One coral button per screen.** In the editor's top bar it's Export site.
- **Touch targets are at least 44px.** Switches are 52×32, with a 44px tall row around them.
- **Status always has a shape, glyph or word**, never color alone.
- **Pro** always shows as the ★ star plus the word "Pro".
- **Receipts** are only for pricing and the editor's running receipt: mono font, dashed dividers, dotted leaders, a torn bottom edge.
- **Sample content is always labeled as an example. No testimonials, ever.**
- The call button on generated sites is always on and pinned to the bottom of the screen on phones.
- Reduced motion (system or panel) turns off all animation.
- Accessibility settings never change the preview or exported sites.
