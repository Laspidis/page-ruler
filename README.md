# Page ruler

A scrollbar shaped like a ruler. It is one JavaScript file and needs no libraries. I use the same idea on my portfolio, [laspidis.com](https://laspidis.com).

[![The demo page in its light theme, with the ruler and the section names on the right edge](screenshots/start.jpg)](https://laspidis.github.io/page-ruler/)

## What it does

- Shows a scale from 0 to 100% on the right edge of the page, with a line and a number for your position.
- Shows your section names beside it. They wait in a list at the bottom, ride along with their section, then fly letter by letter into a list at the top, where the name of the current section is big. Click a name to go there.
- Hover over it, and the whole page shrinks to fit the ruler, with the section names on it.
- Click a spot to go there, or drag to scroll.
- Takes its colours from the page and follows a light or dark theme.
- Can be reached with the Tab key, and turns its animations off for visitors who ask for less motion.

To see it, open the [live demo](https://laspidis.github.io/page-ruler/) on a computer.

![The pointer is on the ruler: the scale shows the whole page from 0 to 100% with every section name at its place](screenshots/whole-page.jpg)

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
| `data-labels` | `move` | How the section names look: `move`, `still` or `off`. See below. |
| `data-pad` | `on` | `off` stops the page from making room for the ruler. |
| `data-accent` | from the page | The colour of the position line. Without it, the ruler uses the page's `--accent` colour, or its link colour. |
| `data-always` | `off` | `on` shows the ruler on every screen, phones too. |

## Section names

There are two styles, and you can try both in the [demo](https://laspidis.github.io/page-ruler/#try).

- **Moving** (`move`) is the default. The names fly from the bottom to the top as you scroll.

![The demo page in its dark theme: the letters of the next section name fly up beside the ruler](screenshots/moving-names.jpg)

- **Still** (`still`) keeps the names small and half transparent beside the ruler:

```html
<script src="ruler.js" data-labels="still" defer></script>
```

Both show in windows from 1400 px wide. In narrower windows, the names appear only while you hover over the ruler. The moving names also need free space between the ruler and your content. If there is too little, if the menu is very long, or if the page is very short, the ruler uses the still names instead.

## From your own code

| Call | What it does |
|---|---|
| `pageRuler.refresh()` | Reads the menu, sections and colours again. Use it after the page changes. |
| `pageRuler.labels('still')` | Changes the section names to `move`, `still` or `off`. |
| `pageRuler.always(true)` | Shows the ruler on every screen. `false` goes back to the normal rule. |
| `pageRuler.isOn()` | Tells you if the ruler is showing now. |

## Good to know

- The ruler measures the whole page. It does not work for a box that scrolls inside the page.
- Names in scripts whose letters join or run from right to left, such as Arabic, Hebrew or Hindi, move in one piece.
- On phones, tablets and narrow windows the browser keeps its own scrollbar.
- If your `<main>` has no `id`, the script gives it one (`pr-page`), so screen readers know what the ruler controls. A page without `<main>` gets it on `<body>`.
- It needs Chrome or Edge 111, Firefox 113, Safari 16.2, or newer.

## Credit

The idea comes from the ruler on [getartcraft.com](https://getartcraft.com).

## Licence

[MIT](LICENSE). The demo page uses the fonts Outfit and IBM Plex Mono, which have their own licence, the [SIL Open Font License](fonts/OFL.txt). `ruler.js` does not need them.
