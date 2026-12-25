# Page ruler

A scrollbar shaped like a ruler. It is one JavaScript file and needs no libraries. I use the same idea on my portfolio, [laspidis.com](https://laspidis.com).

## What it does

- Shows a scale from 0 to 100% on the right edge of the page, with a line and a number for your position.
- Hover over it, and the whole page shrinks to fit the ruler, with your section names on it.
- Click a spot to go there, or drag to scroll.
- Takes its colours from the page and follows a light or dark theme.
- Can be reached with the Tab key, and turns its animations off for visitors who ask for less motion.

To see it, open the [live demo](https://laspidis.github.io/page-ruler/) on a computer.

## How to use it

Put `ruler.js` next to your page and add this line just before `</body>`:

```html
<script src="ruler.js" defer></script>
```

The section names come from your menu. A link such as `<a href="#about">About</a>` inside `<nav>` or `<header>` puts "About" on the ruler, at the place of the element with `id="about"`.

## Settings

All settings are optional. Write them as attributes on the script tag.

| Attribute | Default | What it does |
|---|---|---|
| `data-top` | `60` | Free space above the scale, in pixels. Use the height of a fixed header. |
| `data-bottom` | `12` | Free space below the scale, in pixels. |
| `data-min-width` | `900` | The narrowest window that gets the ruler, in pixels. |
| `data-labels` | `on` | `off` hides the section names. |
| `data-pad` | `on` | `off` stops the page from making room for the ruler. |
| `data-accent` | from the page | The colour of the position line. Without it, the ruler uses the page's `--accent` colour, or its link colour. |
| `data-always` | `off` | `on` shows the ruler on every screen, phones too. |

## From your own code

| Call | What it does |
|---|---|
| `pageRuler.refresh()` | Reads the menu, sections and colours again. Use it after the page changes. |
| `pageRuler.always(true)` | Shows the ruler on every screen. `false` goes back to the normal rule. |
| `pageRuler.isOn()` | Tells you if the ruler is showing now. |

## Good to know

- The ruler measures the whole page. It does not work for a box that scrolls inside the page.
- On phones, tablets and narrow windows the browser keeps its own scrollbar.
- If your `<main>` has no `id`, the script gives it one (`pr-page`), so screen readers know what the ruler controls. A page without `<main>` gets it on `<body>`.
- It needs Chrome or Edge 111, Firefox 113, Safari 16.2, or newer.

## Credit

The idea comes from the ruler on [getartcraft.com](https://getartcraft.com).

## Licence

[MIT](LICENSE)
