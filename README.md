# Harta popoarelor lumii

An interactive historical atlas, in Romanian: 7,000 years of peoples, empires and states on one map, from 5000 BCE to 2010.

![Preview of the map](og.png)

## What it does

- **Time slider** with 48 maps, plus autoplay and shortcuts to each era
- **Fact card** for any territory: a short description for the best-known ones, its area, share of the world's land, peak extent and how it grew or shrank
- **Follow an empire:** a selected territory stays selected as you change the year
- **Around the world:** what was happening in Europe, Asia, Africa, and the Americas and Oceania at each step
- **Search** for a people or state; the map jumps to the year of its greatest extent
- **World population** for each step, with a clickable chart
- **Shareable links**, for example `/#1279/Imperiul%20Mongol`

## Run locally

You need [Node.js](https://nodejs.org).

```bash
npm start
```

Then open the address it prints. Opening `index.html` directly from disk does not work, because the page loads its data with `fetch`.

## Deploy to Vercel

1. Go to [vercel.com/new](https://vercel.com/new) and import `time-world-map` from GitHub.
2. Click **Deploy**. `vercel.json` already holds the settings, so there is nothing to fill in.

Every push to `main` then updates the live site. Some social networks need a full address for the preview image: once you know your domain, change `og:image` in `index.html` from `/og.png` to `https://your-domain/og.png`.

## Project structure

| Path | Contents |
| --- | --- |
| `index.html`, `style.css`, `app.js` | The whole site, with no build step |
| `d/bc*.json`, `d/ad*.json` | Borders for each year (TopoJSON) |
| `d/momente.json` | Year, caption, population and four regional facts for each step |
| `d/fise.json` | Descriptions shown in the fact cards |
| `d/culori.json` | Territory name to palette index (`PAL` in `app.js`) |
| `d/istoric.json` | Generated: area of every territory in every year |
| `scripts/istoric.mjs` | Generates `istoric.json` and checks the data |

After changing anything in `d/`, run:

```bash
npm run check
```

It fails if a year is incomplete, a territory has no colour, or a description matches no territory on the map.

## Accuracy

- Borders are approximate, especially before 1800, and errors in the source carry over. For example, Bantu and Austronesian peoples appear too early in some areas.
- Colours separate peoples, cultures and states. They do not show race or physical traits.
- Areas are computed from the map. A state that changes name between maps is split across several cards.
- Old population figures are rough estimates. Years missing from the source are interpolated and marked as such.
- The captions, regional facts and descriptions were written with AI help and have not been reviewed by a historian. Corrections are welcome.

## Sources and licence

- **Borders:** [historical-basemaps](https://github.com/aourednik/historical-basemaps) by André Ourednik and contributors, GPL-3.0. Simplified, converted to TopoJSON, names translated and some labels corrected.
- **Population:** [Our World in Data](https://ourworldindata.org/grapher/population), based on HYDE 3.3, Gapminder and UN World Population Prospects.
- **Libraries:** [D3](https://d3js.org) and [topojson-client](https://github.com/topojson/topojson-client), both ISC.

This project is under the GPL-3.0 licence; see [LICENSE](LICENSE).
