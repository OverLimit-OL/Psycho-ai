# PsychoAI identity kit

## Logo

Prefer the transparent SVGs. PNGs are included for tools that require raster files.

- Use `logo-ink` on white, paper or lavender.
- Use `logo-dark` on ink for the lavender symbol and white lettering. Use `symbol-lavender` on its own for compact dark surfaces.
- Use the black and white versions for single-color applications.
- Keep the original proportions. Leave at least the diameter of the dot in the symbol clear on every side. Below 112 px wide, use the symbol alone.

## Palette

| Color | Hex | Use |
| --- | --- | --- |
| Ink | `#212043` | Primary text, logo and dark surfaces |
| Periwinkle / Lavender | `#C0BEFF` | Dark-surface symbol, accent and light panels with ink text |
| Paper | `#FBFBF9` | Light background |
| White | `#FFFFFF` | Reversed lettering |
| Black | `#000000` | Monochrome reproduction |

Keep `tokens.css` beside the `Web` directory. It defines the palette and loads both Arabic font weights locally.

## Typography

**Amiri** is the PsychoAI Arabic typeface. Its Naskh curves pair with the Fraunces lettering. Use Bold (700) for navigation and headings and Regular (400) for reading. Keep Arabic letter spacing normal and allow room for diacritics. The included WOFF2 files cover Arabic. The English wordmark is outlined artwork based on Fraunces and needs no installed font. Use the supplied artwork to preserve its spacing.

```html
<link rel="stylesheet" href="tokens.css">
<nav lang="ar" dir="rtl">
  <span>يومياتي</span>
  <span>تسجيل الدخول</span>
</nav>
```

```css
:lang(ar) { font-family: var(--psychoai-arabic); }
nav:lang(ar) { font-size: clamp(18px, 2vw, 23px); font-weight: 700; line-height: 1.7; }
p:lang(ar) { font-size: 20px; font-weight: 400; line-height: 1.9; }
```

## Web assets

- `Web/favicon.ico` contains 16, 32, 48, 64 and 256 px icons.
- `Web/apple-touch-icon.png` is an opaque 180 × 180 icon.
- `Web/og-image.png` is a 1200 × 630 link preview.

Adjust the paths to match your hosting directory. Replace the example domain with the public HTTPS origin before sharing a link.

```html
<link rel="icon" href="Web/favicon.ico">
<link rel="apple-touch-icon" sizes="180x180" href="Web/apple-touch-icon.png">
<meta property="og:image" content="https://example.com/Web/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="PsychoAI">
```

## Font licenses

See `Web/fonts/Amiri-LICENSE.txt` and `Fraunces-LICENSE.txt`. Keep the applicable license with any redistributed font files.
