# Site Starter

Snap together a website for a local business from simple blocks, like hours, a call button, a price list and a map, then download it as one HTML file that works on any phone.

A demo of a future site by mist, hosted on GitHub. Premium can't be charged.

## Try it

Open `index.html` for the landing page or `app.html` for the editor. There's no build step and nothing to install. Any static host works (GitHub Pages: Settings → Pages → Deploy from a branch → `main`).

## How it works

- **Blocks:** header, call button, price list, hours (with an automatic "Open now · closes 9pm", or when the business next opens), about, map link, and the Pro blocks: reviews, photo gallery, booking button and FAQ.
- **Live preview:** the site updates as you type, in desktop or phone size.
- **Receipt:** a running receipt adds up the blocks on your site and your plan.
- **See it as:** shows the preview roughly as it looks with each type of color blindness. Hover a choice to try it.
- **Color schemes:** site themes for red, green, blue-yellow and total color blindness, previewed on your site as you hover.
- **Accessibility panel:** on every page. A color scheme for each kind of color blindness, contrast, text size, readable spacing, underlined links and reduced motion, saved in your browser. It changes Site Starter only, not the sites you make.
- **Export:** downloads one standalone `.html` file with no outside fonts, scripts, cookies or trackers. The top button is worded for the trade (for example "Book a chair" or "Call to order").
- **Free vs Premium:** Free gets 1 site and the basic blocks, plus a small footer badge. Premium (planned at $5/month; it **can't be charged** in this demo) adds unlimited sites, Pro blocks, the QR code flyer and no badge.

## Files

```
index.html          landing page
app.html            the editor
privacy.html        privacy policy
terms.html          terms (plans, cancelling, real reviews only)
css/base.css        shared design tokens and components
css/app.css         editor layout
css/fonts/          Young Serif and Atkinson Hyperlegible, self-hosted, with their licenses (OFL)
og.png              1200×630 image for link previews
js/store.js         data: blocks, themes, presets, saving to localStorage
js/generator.js     turns a site's data into a safe, standalone HTML page
js/a11y.js          accessibility panel and the shared dialog
js/app.js           editor logic: blocks, uploads, export, QR flyer, settings
js/vendor/qrcode.js qrcode-generator 1.4.4 by Kazuhiko Arase (MIT), bundled
design-system/      colors, type and rules the UI follows
```

## Legal checklist

Each of these is a common reason small apps get into legal trouble. Here's how Site Starter handles every one:

| # | Risk | How Site Starter handles it |
|---|---|---|
| 1 | No privacy policy | `privacy.html`, linked from the landing page, the editor and Settings. |
| 2 | Not saying what data you collect | The policy lists every field you can type and says it's saved only in your browser. |
| 3 | Not saying you use AI | Site Starter uses no AI. The policy and landing page say so outright. |
| 4 | Third parties not named | The policy names GitHub Pages and Google Maps, and when each one is used. The fonts and the QR tool are bundled so they need no outside server. |
| 5 | Uploads still in storage | Photos live only in the browser. Deleting a photo, a site, or "Delete everything" erases them for good. |
| 6 | Public storage bucket | There's no server or cloud storage at all, so there's no bucket to leave open. |
| 7 | Fake testimonials | The landing page has no testimonials. The Reviews block stays hidden until the owner confirms the reviews are real and shared with permission. The example business is labeled as made up. |
| 8 | Hard to cancel | "Cancel Premium" is one click in Settings, next to the plan. |
| 9 | Free trial with no reminder | There are no free trials. The terms promise a reminder before any renewal if real payments are ever added. |
| 10 | AI chatbot with no self-harm response | Site Starter has no chatbot. If one is ever added, it needs crisis resources first. |

This is a demo, not legal advice. Have a lawyer review the policy before taking real payments.

## Security

Everything a user types is escaped before it goes into a page, and links must start with `https://`. Images are re-encoded through a canvas before they're saved, and the preview runs in a sandboxed frame.
