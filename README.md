# Time World Map

An interactive historical atlas in English and Romanian (*Harta popoarelor lumii*): 7,000 years of peoples, empires and states on one map, from 5000 BCE to 2010.

![Preview of the map](src/og-en.png)

## What it does

- **Time slider** with 48 maps, plus autoplay and shortcuts to each era
- **Fact card** for any territory: a short description for the best-known ones, its area, share of the world's land, peak extent and how it grew or shrank
- **Follow an empire:** a selected territory stays selected as you change the year
- **Around the world:** what was happening in Europe, Asia, Africa, and the Americas and Oceania at each step
- **Search** for a people or state; the map jumps to the year of its greatest extent
- **World population** for each step, with a clickable chart
- **Shareable links**, for example `/en/#1279/Mongol%20Empire`
- **Pages for search engines:** 84 empires and peoples and 5 eras, each in both languages, plus a sitemap
- **Empire ranking** (`/en/ranking/`): 30 empires on 10 measures, with perks, fun facts, a dark side and a head-to-head comparison
- **Google Analytics**, optional and loaded only after the visitor accepts

## Run locally

You need [Node.js](https://nodejs.org).

```bash
npm start
```

This builds the site into `dist/` and prints the address to open.

## Deploy to Vercel

1. Go to [vercel.com/new](https://vercel.com/new) and import `time-world-map` from GitHub.
2. Click **Deploy**. `vercel.json` already holds the settings, so there is nothing to fill in.

Every push to `main` then updates the live site. The build uses your Vercel production domain in the sitemap, page addresses and preview images. To use another address, set `url` in `site.json`, for example `"https://example.com"`.

## Google Analytics

1. In [Google Analytics](https://analytics.google.com), create a property and a **Web** data stream for the site's address.
2. Copy the **Measurement ID**, which looks like `G-XXXXXXXXXX`.
3. Put it in `ga` in `site.json`, then commit and push.

While `ga` is empty, there is no Analytics and no cookie banner. Visitors who decline are not counted, so real traffic is higher than the reports show.

## Getting on Google

Add the site in [Google Search Console](https://search.google.com/search-console) and submit `sitemap.xml`. It can take days or weeks for pages to appear.

## Project structure

| Path | Contents |
| --- | --- |
| `site.json` | Site address and Analytics ID |
| `src/index.html`, `src/style.css`, `src/app.js` | The interactive map |
| `src/consent.js` | Cookie banner and Analytics |
| `src/texte.json` | Interface and page texts in both languages |
| `src/clasament.json` | Ranking data: published areas, dates, population shares, our own 1-10 ratings and texts |
| `src/rang.js` | Ranking sort and comparison |
| `src/img/`, `src/fonts/` | Period maps (credits in the page footer) and the self-hosted Schibsted Grotesk font (OFL) |
| `src/d/bc*.json`, `src/d/ad*.json` | Borders for each year (TopoJSON) |
| `src/d/momente.json` | Year, population, and Romanian captions and regional facts |
| `src/d/fise.json` | Romanian descriptions; each one also gets its own page |
| `src/d/en.json` | English names, captions, facts and descriptions |
| `src/d/culori.json` | Territory name to palette index (`PAL` in `src/app.js`) |
| `src/d/istoric.json` | Generated: area of every territory in every year |
| `scripts/istoric.mjs` | Generates `istoric.json` and checks the data |
| `scripts/build.mjs` | Builds every page into `dist/` and checks the links |

Territories are keyed by their Romanian name. To add a page for another empire, describe it in both `fise.json` and `en.json`.

After changing anything in `src/`, run:

```bash
npm run check
```

It fails if a year or translation is incomplete, a territory has no colour, a description matches no territory, or a link is broken.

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
