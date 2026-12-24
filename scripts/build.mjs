// Builds the whole site into dist/: the map in two languages, a page per described
// empire or people, a page per era, sitemap and robots.txt. No dependencies.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const root = path.resolve(import.meta.dirname, '..');
const src = f => path.join(root, 'src', f), json = f => JSON.parse(fs.readFileSync(src(f), 'utf8'));
const cfg = JSON.parse(fs.readFileSync(path.join(root, 'site.json'), 'utf8'));
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const URL_ = (process.env.SITE_URL || cfg.url || (vercel ? 'https://' + vercel : 'http://localhost:3000')).replace(/\/$/, '');
const GA = process.env.GA_ID ?? cfg.ga;
assert.ok(!GA || /^G-[A-Z0-9]+$/.test(GA), 'ga must look like G-XXXXXXXXXX');

const texte = json('texte.json'), M = json('d/momente.json'), fise = json('d/fise.json'), en = json('d/en.json'), ist = json('d/istoric.json'), culori = json('d/culori.json'), rang = json('clasament.json');
const PAL = JSON.parse(fs.readFileSync(src('app.js'), 'utf8').match(/PAL=(\[.*?\])/)[1].replaceAll("'", '"'));
const ERE = [-5000, -1000, 500, 1500, 1800], USCAT = 135e6;
const MARE = ['#2a1b04', '#330d07', '#0b1a4d', '#06291e', '#05070b'], GOL = ['#6f5626', '#7a4035', '#41589c', '#3f6f5c', '#3b4351'];
const POZE = ['papyrus', 'babylon', 'idrisi', 'ortelius', 'bluemarble'];
const FUND = { 0: '#eaa92f', 1: '#b0301d', 2: '#1f45b5', 3: '#17694d', 4: '#12151c', r: '#ffd23f' };
const eraDe = y => ERE.findLastIndex(e => y >= e);
const DATA = {
  ro: { nume: n => n, fise, momente: Object.fromEntries(M.map(m => [m.an, m])) },
  en: { nume: n => en.nume[n] || n, fise: en.fise, momente: en.momente },
};
assert.deepEqual(Object.keys(texte.ro), Object.keys(texte.en), 'texte.json: the two languages have different keys');

const out = path.join(root, 'dist');
fs.rmSync(out, { recursive: true, force: true });
const write = (f, s) => { const p = path.join(out, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const fill = (s, v) => s.replaceAll(/\{(\w*)\}/g, (_, k) => (k && typeof v === 'object' ? v[k] : v));

// ---------- static maps (SVG) ----------
const M3 = Math.sqrt(3) / 2;
function equalEarth([lon, lat]) {
  const l = Math.asin(M3 * Math.sin(lat * Math.PI / 180)), a = l * l, b = a * a * a;
  return [lon * Math.PI / 180 * Math.cos(l) / (M3 * (1.340264 + 3 * -.081106 * a + b * (7 * .000893 + 9 * .003796 * a))), -l * (1.340264 - .081106 * a + b * (.000893 + .003796 * a))];
}
const W = 1200, [xl] = equalEarth([-168, 62]), [xr] = equalEarth([179, -38]), yt = equalEarth([0, 83])[1], yb = equalEarth([0, -56])[1];
const K = W / (xr - xl + .06), H = Math.round((yb - yt) * K);
const shapes = {};
function load(an) {
  if (shapes[an]) return shapes[an];
  const t = json(`d/${an < 0 ? 'bc' + -an : 'ad' + an}.json`), { scale: s, translate: o } = t.transform;
  const arcs = t.arcs.map(a => { let x = 0, y = 0; return a.map(([dx, dy]) => { x += dx; y += dy; const [px, py] = equalEarth([x * s[0] + o[0], y * s[1] + o[1]]); return [Math.round((px - xl + .03) * K), Math.round((py - yt) * K)]; }); });
  const ring = r => {
    const p = r.flatMap((i, j) => { const a = i < 0 ? arcs[~i].toReversed() : arcs[i]; return j ? a.slice(1) : a; });
    const q = p.filter((c, i) => !i || c[0] !== p[i - 1][0] || c[1] !== p[i - 1][1]);
    return q.length > 3 ? 'M' + q.map(c => c.join(' ')).join('L') + 'Z' : '';
  };
  return shapes[an] = t.objects.m.geometries.filter(g => g.type).map(g => ({
    g: g.properties.g || g.properties.n, d: (g.type === 'Polygon' ? [g.arcs] : g.arcs).flat().map(ring).join(''),
  })).filter(x => x.d);
}
function harta(an, ales) {
  const S = load(an), E = eraDe(an), path_ = (d, fill_, extra = '') => `<path fill="${fill_}" fill-rule="evenodd" ${extra}d="${d}"/>`;
  const col = g => (g ? PAL[culori[g]] : GOL[E]);
  const body = ales
    ? path_(S.filter(x => x.g !== ales).map(x => x.d).join(''), GOL[E], `stroke="${MARE[E]}" stroke-width=".8" `) + path_(S.filter(x => x.g === ales).map(x => x.d).join(''), col(ales), 'stroke="#fff" stroke-width="1.5" ')
    : S.map(x => path_(x.d, col(x.g), `stroke="${MARE[E]}" stroke-width=".6" `)).join('');
  const f = `harti/${an < 0 ? 'bc' + -an : an}${ales ? '-' + slug(ales) : ''}.svg`;
  write(f, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><path fill="${MARE[E]}" d="M0 0H${W}V${H}H0z"/>${body}</svg>`);
  return '/' + f;
}

// ---------- shared pieces ----------
const baza = { ro: '/', en: '/en/' }, alta = { ro: 'en', en: 'ro' };
const urlImp = (l, n) => `${baza[l]}${texte[l].dirImperii}/${slug(DATA[l].nume(n))}/`;
const urlEp = (l, e) => `${baza[l]}${texte[l].dirEpoci}/${slug(texte[l].ere[e])}/`;
const pagini = [];

const fmt = l => {
  const T = texte[l], nr = (v, d) => (l === 'en' ? v.toFixed(d) : v.toFixed(d).replace('.', ','));
  return {
    an: y => (y < 0 ? fill(T.iHr, -y) : y < 1000 ? fill(T.dHr, y) : '' + y),
    km: a => (a >= 1e6 ? fill(T.milKm, nr(a / 1e6, 1)) : fill(T.miiKm, Math.max(1, Math.round(a / 1e3)).toLocaleString(l))),
    pop: m => (m >= 1000 ? fill(T.miliarde, nr(m / 1000, 2)) : fill(T.mil, m)),
    proc: a => fill(T.uscat, nr(a / USCAT * 100, a / USCAT < .01 ? 2 : 1)),
  };
};
function head(l, { titlu, descriere, urls, firimituri, era = 1 }) {
  const T = texte[l], u = URL_ + urls[l], d = descriere.length > 158 ? descriere.slice(0, 157).replace(/\s+\S*$/, '') + '…' : descriere;
  const ld = firimituri
    ? { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: firimituri.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item: URL_ + item })) }
    : { '@context': 'https://schema.org', '@type': 'WebSite', name: T.site, url: u, inLanguage: l };
  return `<!DOCTYPE html>
<html lang="${l}" data-e="${era}">
<head>
<meta charset="utf-8">
<title>${esc(titlu)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="description" content="${esc(d)}">
<meta name="theme-color" content="${FUND[era]}">
<link rel="canonical" href="${u}">
<link rel="alternate" hreflang="ro" href="${URL_}${urls.ro}">
<link rel="alternate" hreflang="en" href="${URL_}${urls.en}">
<link rel="alternate" hreflang="x-default" href="${URL_}${urls.en}">
<meta property="og:type" content="website">
<meta property="og:url" content="${u}">
<meta property="og:site_name" content="${esc(T.site)}">
<meta property="og:locale" content="${T.locale}">
<meta property="og:title" content="${esc(titlu)}">
<meta property="og:description" content="${esc(d)}">
<meta property="og:image" content="${URL_}/og${l === 'en' ? '-en' : ''}.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/schibsted-2.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css">
<script type="application/ld+json">${JSON.stringify(ld).replaceAll('<', '\\u003c')}</script>`;
}
const consent = l => { const T = texte[l]; return GA ? `<div id="cookie" data-ga="${GA}" role="region" aria-label="${T.cookieuri}" hidden><p>${T.cookieText} <a href="${baza[l]}${T.dirConfid}/">${T.confid}</a></p><div><button id="nu">${T.refuz}</button><button id="da">${T.accept}</button></div></div>
<script defer src="/consent.js"></script>` : ''; };
const url = (l, k) => `${baza[l]}${texte[l][k]}/`;
const CREDITE = '<a href="https://commons.wikimedia.org/w/index.php?curid=42131230">Babylonian map</a>, Osama Shukir Muhammed Amin FRCP(Glasg), <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>; <a href="https://commons.wikimedia.org/w/index.php?curid=69421576">Tabula Rogeriana</a>, Konrad Miller, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>; <a href="https://commons.wikimedia.org/wiki/File:Turin_Papyrus_(geological_map)_-_Museo_Egizio_Turin_C_1879_1969_1899_p01.jpg">Turin papyrus</a>, Museo Egizio, CC0; <a href="https://commons.wikimedia.org/wiki/File:Theatrum_Orbis_Terrarum,_by_Abraham_Ortelius,_World,_1572.jpg">Ortelius</a>; <a href="https://commons.wikimedia.org/wiki/File:The_Earth_seen_from_Apollo_17.jpg">The Blue Marble</a>, NASA; <a href="https://commons.wikimedia.org/wiki/File:Ulm_Ptolemy_world_map.tif">Ptolemy, Ulm</a>; <a href="https://commons.wikimedia.org/w/index.php?curid=98593667">Imperial Federation Map</a>, CC0. Wikimedia Commons.';
const subsol = (l, era = 4) => { const T = texte[l]; return `<footer class="w" data-e="${era}"><a class="marca" href="${baza[l]}">${T.site}</a><nav><a href="${baza[l]}">${T.harta}</a><a href="${url(l, 'dirRang')}">${T.rang}</a><a href="${url(l, 'dirImperii')}">${T.imperii}</a><a href="${url(l, 'dirEpoci')}">${T.epoci}</a><a href="${url(l, 'dirConfid')}">${T.confid}</a>${GA ? `<button class="setari-cookie">${T.cookieuri}</button>` : ''}</nav><p class="small">${T.credite}: ${CREDITE}</p></footer>`; };
const meniu = (l, alt) => { const T = texte[l]; return `<nav class="sus w"><a class="marca" href="${baza[l]}">${T.site}</a><a href="${url(l, 'dirRang')}">${T.rang}</a><a href="${url(l, 'dirImperii')}">${T.imperii}</a><a href="${url(l, 'dirEpoci')}">${T.epoci}</a><a href="${alt}" hreflang="${alta[l]}" lang="${alta[l]}">${T.altaLimba}</a></nav>`; };
function pagina(l, o, corp) {
  pagini.push(o.urls[l]);
  write(o.urls[l] + 'index.html', `${head(l, o)}
</head>
<body>
${meniu(l, o.urls[alta[l]])}
<main>
${corp}
</main>
${subsol(l)}
${consent(l)}
</body>
</html>
`);
}
const doua = f => ({ ro: f('ro'), en: f('en') });
const top = (an, k) => Object.entries(ist).filter(([, h]) => h[an]).sort((a, b) => b[1][an] - a[1][an]).slice(0, k).map(([n]) => n);
const leg = (l, n) => (fise[n] ? `<a href="${urlImp(l, n)}">${esc(DATA[l].nume(n))}</a>` : esc(DATA[l].nume(n)));
const rand = (l, eticheta, a, mx, n) => `<div class="rand"><u style="width:${(a / mx * 100).toFixed(1)}%;background:${PAL[culori[n]]}"></u><b>${eticheta}</b><b>${fmt(l).km(a)}</b></div>`;
const poza = (i, l) => `<img src="/img/${POZE[i]}.webp" alt="${esc(texte[l].epPic[i])}" loading="lazy">`;
const benzi = l => texte[l].ere.map((e, i) => { const T = texte[l], ms = eraAni[i], f = fmt(l); return `<a class="banda w" data-e="${i}" href="${urlEp(l, i)}"><div><h3 class="t">${e}</h3><p>${f.an(ms[0].an)} – ${f.an(ERE[i + 1] ?? ms.at(-1).an)}</p><p>${esc(T.epPic[i])}</p></div><div class="cadru">${poza(i, l)}</div></a>`; }).join('\n');
const lista = (l, ns) => `<ul class="lista">${ns.map(n => [DATA[l].nume(n), n]).sort((a, b) => a[0].localeCompare(b[0], l)).map(([, n]) => `<li>${leg(l, n)}</li>`).join('')}</ul>`;

// ---------- ranking ----------
// Eight parts, equal weight: six ratings (1-10) plus size and lifespan on a square-root scale to 10.
const SL = ['overall', 'size', 'population', 'lifespan', 'army', 'trade', 'building', 'science', 'government', 'legacy'];
const RG = rang.map(e => {
  assert.ok(fise[e.key], `ranking: no page for ${e.key}`);
  assert.ok(e.note.length === 6 && e.note.every(n => n >= 1 && n <= 10) && ['nume', 'perk', 'fact', 'dark'].every(k => e[k].length === 2 && e[k].every(Boolean)), `ranking: incomplete ${e.id}`);
  return { ...e, ani: e.pana - e.din - (e.din < 0 && e.pana > 0 ? 1 : 0) }; // there was no year 0
});
const mxKm = Math.max(...RG.map(e => e.km2)), mxAni = Math.max(...RG.map(e => e.ani));
for (const e of RG) {
  const tot = (e.note.reduce((a, b) => a + b) + 10 * Math.sqrt(e.km2 / mxKm) + 10 * Math.sqrt(e.ani / mxAni)) / 8;
  e.v = [+tot.toFixed(1), e.km2, e.pop, e.ani, ...e.note];
}
RG.sort((a, b) => b.v[0] - a.v[0] || b.km2 - a.km2);
const rgDupa = Object.fromEntries(RG.map(e => [e.key, e]));
const locul = e => RG.findIndex(x => x.v[0] === e.v[0]) + 1;
const culoareR = e => PAL[culori[e.key]];
const valori = (l, e) => { const T = texte[l], nr = v => (l === 'en' ? '' + v : ('' + v).replace('.', ',')); return e.v.map((v, k) => (v == null ? T.nec : k === 1 ? (v < 1 ? fmt(l).km(v * 1e6) : fill(T.milKm, nr(v))) : k === 2 ? fill(T.omenire, v) : k === 3 ? fill(T.ani_, v.toLocaleString(l)) : k ? '' + v : nr(v.toFixed(1)))); };
const note = (l, e) => `<ul class="note">${e.note.map((n, k) => `<li><span>${texte[l].cat[k + 4]}</span><i style="--v:${n}"></i><b>${n}</b></li>`).join('')}</ul>`;
const trei = (l, e, lat = '') => { const T = texte[l], j = l === 'en' ? 1 : 0; return `<div class="trei${lat}"><div><h3>${T.perk}</h3><p>${esc(e.perk[j])}</p></div><div><h3>${T.fapt}</h3><p>${esc(e.fact[j])}</p></div><div><h3>${T.umbra}</h3><p>${esc(e.dark[j])}</p></div></div>`; };

// ---------- pages ----------
const NI = Object.keys(fise);
const varf = Object.fromEntries(NI.map(n => { const h = ist[n], mx = Math.max(...Object.values(h)); return [n, +Object.keys(h).find(y => h[y] === mx)]; }));
const img = Object.fromEntries(NI.map(n => [n, harta(varf[n], n)]));
const eraAni = ERE.map((a, e) => M.filter(m => m.an >= a && m.an < (ERE[e + 1] ?? 1e9)));
const eraHarta = [-2000, 200, 1279, 1700, 1914], eraImg = eraHarta.map(y => harta(y));
const lung = n => (n.length > 20 ? ' lung' : '');

for (const l of ['ro', 'en']) {
  const T = texte[l], D = DATA[l], f = fmt(l), j = l === 'en' ? 1 : 0;
  assert.equal(new Set(NI.map(n => urlImp(l, n))).size, NI.length, 'two empires share an address');
  const urlR = url(l, 'dirRang');

  const paginiImp = Object.fromEntries(NI.map(n => [n, urlImp(l, n)]));
  const castig = []; // on a tie, show an empire that is not in the list yet
  for (const k of [1, 2, 3, 7, 0]) { const m = Math.max(...RG.map(e => e.v[k] ?? 0)), c = RG.filter(e => e.v[k] === m); castig.push([k, c.find(e => !castig.some(x => x[1] === e)) ?? c[0]]); }
  const ascuns = ['note', 'epText', 'confidText', 'epPic', 'met', 'cat', 'expl', 'primC', 'popText', 'rangD'];
  const acasa = {
    ...T, head: head(l, { titlu: T.titlu, descriere: T.descriere, urls: baza }), baza: baza[l], altUrl: baza[alta[l]], altLang: alta[l], urlRang: urlR, urlEp: url(l, 'dirEpoci'),
    note: T.note.map(p => `      <p>${p}</p>`).join('\n'), consent: consent(l), json: JSON.stringify({ ...Object.fromEntries(Object.entries(T).filter(([k]) => !ascuns.includes(k))), pagini: paginiImp, eraUrl: T.ere.map((_, e) => urlEp(l, e)) }).replaceAll('<', '\\u003c'),
    prim: `  <section class="w sec" data-e="r"><h2>${T.primT}</h2><div class="prim">${castig.map(([k, e], c) => `<a href="${urlR}${k ? '#' + SL[k] : ''}"><b class="t">${esc(e.nume[j])}</b><span>${T.primC[c]}: ${valori(l, e)[k]}</span></a>`).join('')}</div><p class="mt"><a class="btn" href="${urlR}">${T.primB}</a></p></section>`,
    benzi: benzi(l), listaImp: lista(l, NI), subsol: subsol(l),
  };
  pagini.push(baza[l]);
  write(baza[l] + 'index.html', fs.readFileSync(src('index.html'), 'utf8').replaceAll(/\{\{(\w+)\}\}/g, (_, k) => { assert.ok(typeof acasa[k] === 'string', 'missing text: ' + k); return acasa[k]; }));

  const urlsR = doua(q => url(q, 'dirRang'));
  const optiuni = ales => [...RG].sort((a, b) => a.nume[j].localeCompare(b.nume[j], l)).map(e => `<option value="${e.id}"${e.id === ales ? ' selected' : ''}>${esc(e.nume[j])}</option>`).join('');
  pagina(l, { titlu: `${T.rangTitlu} | ${T.site}`, descriere: T.rangD, urls: urlsR, era: 'r', firimituri: [[T.site, baza[l]], [T.rang, urlR]] },
`<div class="w erou"><h1 class="mare lung">${T.rangH1}</h1><p class="lead mt">${T.rangD}</p>
<div id="cat" hidden>${T.cat.map((c, k) => `<button aria-pressed="${!k}">${c}</button>`).join('')}</div>
<p id="expl">${T.expl[0]}</p>
<ol id="rang">${RG.map(e => { const V = valori(l, e); return `<li data-id="${e.id}" id="e-${e.id}"><details><summary><u style="width:${e.v[0] / RG[0].v[0] * 100}%;background:${culoareR(e)}"></u><span class="loc">${locul(e)}</span><span><span class="et nm">${esc(e.nume[j])}</span></span><b class="et">${V[0]}</b></summary><div class="fisad">${trei(l, e)}<div>${note(l, e)}<dl class="dl mt"><dt>${T.cat[1]}</dt><dd>${V[1]} (${f.an(e.varf)})</dd><dt>${T.cat[2]}</dt><dd>${V[2]}</dd><dt>${T.existat}</dt><dd>${f.an(e.din)} – ${f.an(e.pana)}, ${V[3]}</dd></dl><p class="fapte"><button class="btn" data-cu="${e.id}">${T.compara}</button><a class="btn" href="${urlImp(l, e.key)}">${fill(T.pagina, esc(D.nume(e.key)))}</a></p></div></div></details></li>`; }).join('\n')}</ol></div>
<section class="w sec" id="duel" data-e="1" hidden><h2>${T.duelT}</h2><div class="alege"><label>${T.duelA}<select id="a">${optiuni('rome')}</select></label><label>${T.duelB}<select id="b">${optiuni('mongols')}</select></label></div><div id="rez"></div><p id="scor" aria-live="polite"></p></section>
<section data-e="3"><div class="plin"><img src="/img/federation.webp" width="1600" height="1183" alt="Imperial Federation, 1886" loading="lazy"></div></section>
<section class="w sec split text" data-e="4"><h2>${T.metT}</h2><div>${T.met.map(p => `<p>${p}</p>`).join('')}</div></section>
<script type="application/json" id="d">${JSON.stringify({ cat: T.cat, expl: T.expl, slug: SL, scor: T.duelScor, imp: RG.map(e => ({ id: e.id, n: e.nume[j], c: culoareR(e), v: e.v, t: valori(l, e) })) }).replaceAll('<', '\\u003c')}</script>
<script defer src="/rang.js"></script>`);

  const urlsI = doua(q => url(q, 'dirImperii')), urlsE = doua(q => url(q, 'dirEpoci'));
  pagina(l, { titlu: `${T.indexImp} | ${T.site}`, descriere: fill(T.indexImpD, NI.length), urls: urlsI, era: 3, firimituri: [[T.site, baza[l]], [T.imperii, urlsI[l]]] },
    `<div class="w erou"><h1 class="mare lung">${T.indexImp}</h1><div class="split"><p class="lead">${fill(T.indexImpD, NI.length)}</p><p><a class="btn" href="${urlR}">${T.rangH1}</a></p></div></div><div class="plin"><img src="/img/ptolemy.webp" width="1600" height="1171" alt="Ptolemy, Ulm, 1482"></div>
<div data-e="3">${T.ere.map((e, i) => { const ns = NI.filter(n => eraDe(varf[n]) === i); return `<section class="w an" data-e="${i}"><h2>${e}</h2>${lista(l, ns)}</section>`; }).join('')}</div>`);
  pagina(l, { titlu: `${T.indexEp} | ${T.site}`, descriere: T.indexEpD, urls: urlsE, era: 4, firimituri: [[T.site, baza[l]], [T.epoci, urlsE[l]]] },
    `<div class="w erou"><h1 class="mare lung">${T.benziTitlu}</h1><p class="lead mt">${T.indexEpD}</p></div>${benzi(l)}`);

  for (const n of NI) {
    const nume = D.nume(n), h = ist[n], ys = Object.keys(h).map(Number).sort((a, b) => a - b), vf = varf[n], mx = h[vf], loc = top(vf, 1e4).indexOf(n) + 1, E = eraDe(vf), rg = rgDupa[n];
    const urls = doua(q => urlImp(q, n)), an = f.an(vf), sus = top(vf, 8), legHarta = `${baza[l]}#${vf}/${encodeURIComponent(nume)}`;
    let mom = ys; if (ys.length > 8) mom = [...new Set(Array.from({ length: 8 }, (_, i) => ys[Math.round(i * (ys.length - 1) / 7)]).concat(vf))].sort((a, b) => a - b);
    const ere = T.ere.map((e, i) => i).filter(i => eraAni[i].some(m => h[m.an]));
    const V = rg && valori(l, rg);
    pagina(l, { titlu: `${fill(T.impTitlu, nume)} | ${T.site}`, descriere: fill(T.impDesc, { n: nume, d: D.fise[n] }), urls, era: E, firimituri: [[T.site, baza[l]], [T.imperii, urlsI[l]], [nume, urls[l]]] },
`<div class="w erou"><h1 class="mare${lung(nume)}">${esc(nume)}</h1><div class="split"><p class="lead">${esc(D.fise[n])}</p><p class="fapte" style="margin:0"><a class="btn" href="${legHarta}">${T.deschide}</a>${rg ? `<a class="btn" href="${urlR}#${rg.id}">${T.locCl.replace('{}', locul(rg))}</a>` : ''}</p></div></div>
<figure class="plin"><img src="${img[n]}" width="${W}" height="${H}" alt="${esc(fill(T.impMap, { n: nume, y: an }))}"><figcaption class="w">${esc(fill(T.impMap, { n: nume, y: an }))}. ${T.evolutieNota}</figcaption></figure>
<section class="w sec"><dl class="cifre"><div><dt>${T.apogeu}, ${an}</dt><dd>${f.km(mx)}</dd></div><div><dt>${T.loc}, ${an}: ${f.proc(mx)}</dt><dd>${loc}</dd></div><div><dt>${T.peHarta}</dt><dd>${f.an(ys[0])}${ys.length > 1 ? ' – ' + f.an(ys.at(-1)) : ''}</dd></div></dl></section>
${rg ? `<section data-e="r" class="w sec"><h2>${T.locCl.replace('{}', locul(rg))}</h2><div class="mt2">${trei(l, rg, ' lat')}</div><div class="mt2"><div class="split" style="align-items:center"><div class="plin" style="padding:24px">${note(l, rg)}</div><dl class="dl lead"><dt>${T.cat[0]}</dt><dd>${V[0]}</dd><dt>${T.cat[1]}</dt><dd>${V[1]}</dd><dt>${T.cat[2]}</dt><dd>${V[2]}</dd><dt>${T.cat[3]}</dt><dd>${V[3]}</dd></dl></div></div><p class="mt"><a class="btn" href="${urlR}#${rg.id}-vs-${rg.id === 'rome' ? 'mongols' : 'rome'}">${T.compara}</a></p></section>` : ''}
${ys.length > 1 ? `<section class="w sec"><h2>${T.evolutie}</h2><div class="mt">${ys.map(y => rand(l, f.an(y), h[y], mx, n)).join('')}</div></section>` : ''}
<section class="w sec split" style="background:var(--s)"><div><h2>${T.intreTimp}</h2><dl class="crono">${mom.map(y => `<dt>${f.an(y)}</dt><dd>${esc(D.momente[y].text)}</dd>`).join('')}</dl></div><figure><div class="cadru" style="background:var(--d)">${poza(E, l)}</div><figcaption>${T.epCap}. ${esc(T.epPic[E])}</figcaption></figure></section>
<section class="w sec"><h2>${fill(T.contemporani, an)}</h2><div class="mt">${sus.map(x => rand(l, leg(l, x), ist[x][vf], ist[sus[0]][vf], x)).join('')}</div>
<p class="mt">${T.epoci}: ${ere.map(e => `<a href="${urlEp(l, e)}">${T.ere[e]}</a>`).join(', ')}</p></section>
<section class="w sec" data-e="4"><h2>${T.altele}</h2>${lista(l, NI.filter(x => x !== n && ist[x][vf]).slice(0, 18).concat(NI.filter(x => x !== n && !ist[x][vf]).slice(0, 4)))}
<p class="mt">${T.nota}</p></section>`);
  }

  T.ere.forEach((e, i) => {
    const urls = doua(q => urlEp(q, i)), ms = eraAni[i], a = f.an(ms[0].an), b = f.an(ERE[i + 1] ?? ms.at(-1).an);
    pagina(l, { titlu: `${fill(T.epTitlu, { e, a, b })} | ${T.site}`, descriere: T.epText[i], urls, era: i, firimituri: [[T.site, baza[l]], [T.epoci, urlsE[l]], [e, urls[l]]] },
`<div class="w erou"><h1 class="mare">${e}</h1><p class="t mt">${a} – ${b}</p><div class="split"><div><p>${T.epText[i]}</p><p class="mt"><a class="btn" href="${baza[l]}#${eraHarta[i]}">${T.deschide}</a></p></div><figure><div class="cadru">${poza(i, l).replace(' loading="lazy"', '')}</div><figcaption>${esc(T.epPic[i])}</figcaption></figure></div></div>
<figure class="plin"><img src="${eraImg[i]}" width="${W}" height="${H}" alt="${fill(T.epMap, f.an(eraHarta[i]))}" loading="lazy"><figcaption class="w">${fill(T.epMap, f.an(eraHarta[i]))}</figcaption></figure>
<div>${ms.map(m => { const q = D.momente[m.an]; return `<section class="w an"><h2><a href="${baza[l]}#${m.an}">${f.an(m.an)}</a></h2>
<p class="lead mt">${esc(q.text)}</p><p>${fill(T.populatia, f.pop(m.pop))}${m.interpolat ? ` (${T.interpolat})` : ''}</p>
<div class="reg">${q.lume.map((x, k) => `<div><h3>${T.regiuni[k]}</h3><p>${esc(x)}</p></div>`).join('')}</div>
<p style="max-width:none">${T.ceiMari} ${top(m.an, 5).map(n => leg(l, n)).join(', ')}.</p></section>`; }).join('\n')}</div>
<section class="w sec" data-e="${i === 4 ? 'r' : 4}"><h2>${T.epImp}</h2>${lista(l, NI.filter(n => ms.some(m => ist[n][m.an])))}
<p class="mt">${T.nota}</p></section>`);
  });

  const urlsC = doua(q => url(q, 'dirConfid'));
  pagina(l, { titlu: `${T.confid} | ${T.site}`, descriere: T.confidText[0], urls: urlsC, era: 2, firimituri: [[T.site, baza[l]], [T.confid, urlsC[l]]] },
    `<div class="w erou"><h1 class="mare lung">${T.confid}</h1><div class="text mt2">${T.confidText.filter((p, i) => GA || (i !== 1 && i !== 2)).map(p => `<p>${p}</p>`).join('')}</div></div>`);
}

for (const f of ['app.js', 'rang.js', 'style.css', 'consent.js', 'favicon.svg', 'og.png', 'og-en.png', 'googlec5f8042ca352dc47.html']) if (fs.existsSync(src(f))) fs.copyFileSync(src(f), path.join(out, f));
for (const d of ['d', 'img', 'fonts']) fs.cpSync(src(d), path.join(out, d), { recursive: true });
write('404.html', `<!DOCTYPE html><html lang="en" data-e="1"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>404</title><link rel="stylesheet" href="/style.css"></head><body><main class="w erou"><h1 class="mare">404</h1><p>${texte.en.n404} <a href="/en/">${texte.en.site}</a></p><p lang="ro">${texte.ro.n404} <a href="/">${texte.ro.site}</a></p></main></body></html>`);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${URL_}/sitemap.xml\n`);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pagini.map(p => `<url><loc>${URL_}${p}</loc></url>`).join('\n')}\n</urlset>\n`);

// ---------- self-check: every internal link and image must exist, nothing left unfilled ----------
const gasite = p => fs.existsSync(path.join(out, p, p.endsWith('/') ? 'index.html' : ''));
for (const p of pagini) {
  const h = fs.readFileSync(path.join(out, p, 'index.html'), 'utf8');
  for (const [, u] of h.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) assert.ok(gasite(u), `${p}: broken link ${u}`);
  assert.ok(!/\{\{|undefined|NaN|\{[any]?\}/.test(h.replace(/<script type="application\/json"[\s\S]*?<\/script>/, '')), `${p}: unfilled text`);
}
console.log(`dist/: ${pagini.length} pages for ${URL_}, analytics ${GA ? 'on (' + GA + ')' : 'off'}`);
