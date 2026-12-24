# Harta popoarelor lumii

Static site: `index.html` plus one TopoJSON file per map year in `d/`. No build step.

## Run locally

    npx serve .

Opening `index.html` directly from disk does not work, because the page loads its data with `fetch`.

## Deploy

    npx vercel          # preview
    npx vercel --prod   # production

Framework preset: Other. No build command, output directory is the project root.

## Where things are

- Years, captions and population: the `Y` array in `index.html`
- Colours: the `PAL` array in `index.html`, and `d/culori.json` (territory name to palette index)
- Borders: `d/bc*.json` and `d/ad*.json`

## Data and licence

- Borders: https://github.com/aourednik/historical-basemaps by André Ourednik and contributors, GPL-3.0 (see LICENSE). Simplified, converted to TopoJSON, names translated, some labels corrected.
- Population: Our World in Data, from HYDE 3.3, Gapminder and UN WPP. Years missing from the source are interpolated.
