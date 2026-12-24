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
const GA = process.env.GA_ID || cfg.ga;
assert.ok(!GA || /^G-[A-Z0-9]+$/.test(GA), 'ga must look like G-XXXXXXXXXX');

const texte = json('texte.json'), M = json('d/momente.json'), fise = json('d/fise.json'), en = json('d/en.json'), ist = json('d/istoric.json'), culori = json('d/culori.json');
const PAL = JSON.parse(fs.readFileSync(src('app.js'), 'utf8').match(/PAL=(\[.*?\])/)[1].replaceAll("'", '"'));
const ERE = [-5000, -1000, 500, 1500, 1800], USCAT = 135e6;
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
  const S = load(an), path_ = (d, fill_, extra = '') => `<path fill="${fill_}" fill-rule="evenodd" ${extra}d="${d}"/>`;
  const col = g => (g ? PAL[culori[g]] : '#44636c');
  const body = ales
    ? path_(S.filter(x => x.g !== ales).map(x => x.d).join(''), '#44636c', 'stroke="#2c4a54" stroke-width=".6" ') + path_(S.filter(x => x.g === ales).map(x => x.d).join(''), col(ales), 'stroke="#fff" stroke-width="1.5" ')
    : S.map(x => path_(x.d, col(x.g), 'stroke="#12394a" stroke-width=".6" ')).join('');
  const f = `harti/${an < 0 ? 'bc' + -an : an}${ales ? '-' + slug(ales) : ''}.svg`;
  write(f, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><path fill="#0b2833" d="M0 0H${W}V${H}H0z"/>${body}</svg>`);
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
function head(l, { titlu, descriere, urls, firimituri }) {
  const T = texte[l], u = URL_ + urls[l], d = descriere.length > 158 ? descriere.slice(0, 157).replace(/\s+\S*$/, '') + '…' : descriere;
  const ld = firimituri
    ? { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: firimituri.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item: URL_ + item })) }
    : { '@context': 'https://schema.org', '@type': 'WebSite', name: T.site, url: u, inLanguage: l };
  return `<!DOCTYPE html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<title>${esc(titlu)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="description" content="${esc(d)}">
<meta name="theme-color" content="#12394a">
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
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Alegreya+Sans:wght@400;500;700&family=Alegreya:wght@600&display=swap">
<link rel="stylesheet" href="/style.css">
<script type="application/ld+json">${JSON.stringify(ld).replaceAll('<', '\\u003c')}</script>`;
}
const consent = l => { const T = texte[l]; return GA ? `<div id="cookie" data-ga="${GA}" role="region" aria-label="${T.cookieuri}" hidden><p>${T.cookieText} <a href="${baza[l]}${T.dirConfid}/">${T.confid}</a></p><div><button id="nu">${T.refuz}</button><button id="da">${T.accept}</button></div></div>
<script defer src="/consent.js"></script>` : ''; };
const subsol = l => { const T = texte[l]; return `<footer><div class="w"><a href="${baza[l]}">${T.harta}</a><a href="${baza[l]}${T.dirImperii}/">${T.imperii}</a><a href="${baza[l]}${T.dirEpoci}/">${T.epoci}</a><a href="${baza[l]}${T.dirConfid}/">${T.confid}</a>${GA ? `<button class="setari-cookie">${T.cookieuri}</button>` : ''}</div></footer>`; };
function pagina(l, o, corp) {
  const T = texte[l];
  pagini.push(o.urls[l]);
  write(o.urls[l] + 'index.html', `${head(l, o)}
</head>
<body>
<nav class="sus w"><a href="${baza[l]}">${T.site}</a><a href="${baza[l]}${T.dirImperii}/">${T.imperii}</a><a href="${baza[l]}${T.dirEpoci}/">${T.epoci}</a><a href="${o.urls[alta[l]]}" hreflang="${alta[l]}" lang="${alta[l]}">${T.altaLimba}</a></nav>
<main class="w art">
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
const rand = (l, eticheta, a, mx, n) => `<div class="rand"><span>${eticheta}</span><u style="width:${(a / mx * 100).toFixed(1)}%;background:${PAL[culori[n]]}"></u><span>${fmt(l).km(a)}</span></div>`;
const lista = (l, ns) => `<ul class="lista">${ns.map(n => [DATA[l].nume(n), n]).sort((a, b) => a[0].localeCompare(b[0], l)).map(([, n]) => `<li>${leg(l, n)}</li>`).join('')}</ul>`;

// ---------- pages ----------
const NI = Object.keys(fise);
const varf = Object.fromEntries(NI.map(n => { const h = ist[n], mx = Math.max(...Object.values(h)); return [n, +Object.keys(h).find(y => h[y] === mx)]; }));
const img = Object.fromEntries(NI.map(n => [n, harta(varf[n], n)]));
const eraAni = ERE.map((a, e) => M.filter(m => m.an >= a && m.an < (ERE[e + 1] ?? 1e9)));
const eraHarta = [-2000, 200, 1279, 1700, 1914], eraImg = eraHarta.map(y => harta(y));

for (const l of ['ro', 'en']) {
  const T = texte[l], D = DATA[l], f = fmt(l);
  assert.equal(new Set(NI.map(n => urlImp(l, n))).size, NI.length, 'two empires share an address');

  const paginiImp = Object.fromEntries(NI.map(n => [n, urlImp(l, n)]));
  const acasa = {
    ...T, head: head(l, { titlu: T.titlu, descriere: T.descriere, urls: baza }), altUrl: baza[alta[l]], altLang: alta[l],
    note: T.note.map(p => `    <p>${p}</p>`).join('\n'), consent: consent(l), json: JSON.stringify({ ...T, note: undefined, epText: undefined, confidText: undefined, pagini: paginiImp }).replaceAll('<', '\\u003c'),
    linkuri: `  <section class="w"><h2>${T.epoci}</h2><ul class="lista">${T.ere.map((e, i) => `<li><a href="${urlEp(l, i)}">${e}</a></li>`).join('')}</ul></section>\n  <section class="w"><h2>${T.imperii}</h2>${lista(l, NI)}</section>\n  ${subsol(l)}`,
  };
  pagini.push(baza[l]);
  write(baza[l] + 'index.html', fs.readFileSync(src('index.html'), 'utf8').replaceAll(/\{\{(\w+)\}\}/g, (_, k) => { assert.ok(typeof acasa[k] === 'string', 'missing text: ' + k); return acasa[k]; }));

  const urlsI = doua(q => `${baza[q]}${texte[q].dirImperii}/`), urlsE = doua(q => `${baza[q]}${texte[q].dirEpoci}/`);
  pagina(l, { titlu: `${T.indexImp} | ${T.site}`, descriere: fill(T.indexImpD, NI.length), urls: urlsI, firimituri: [[T.site, baza[l]], [T.imperii, urlsI[l]]] },
    `<h1>${T.indexImp}</h1><p class="int">${fill(T.indexImpD, NI.length)}</p>${lista(l, NI)}`);
  pagina(l, { titlu: `${T.indexEp} | ${T.site}`, descriere: T.indexEpD, urls: urlsE, firimituri: [[T.site, baza[l]], [T.epoci, urlsE[l]]] },
    `<h1>${T.indexEp}</h1><p class="int">${T.indexEpD}</p>${T.ere.map((e, i) => `<h2><a href="${urlEp(l, i)}">${e}</a></h2><p>${T.epText[i]}</p>`).join('')}`);

  for (const n of NI) {
    const nume = D.nume(n), h = ist[n], ys = Object.keys(h).map(Number).sort((a, b) => a - b), vf = varf[n], mx = h[vf], loc = top(vf, 1e4).indexOf(n) + 1;
    const urls = doua(q => urlImp(q, n)), an = f.an(vf), sus = top(vf, 8);
    let mom = ys; if (ys.length > 8) mom = [...new Set(Array.from({ length: 8 }, (_, i) => ys[Math.round(i * (ys.length - 1) / 7)]).concat(vf))].sort((a, b) => a - b);
    const ere = T.ere.map((e, i) => i).filter(i => eraAni[i].some(m => h[m.an]));
    pagina(l, { titlu: `${fill(T.impTitlu, nume)} | ${T.site}`, descriere: fill(T.impDesc, { n: nume, d: D.fise[n] }), urls, firimituri: [[T.site, baza[l]], [T.imperii, urlsI[l]], [nume, urls[l]]] },
`<h1>${esc(nume)}</h1>
<p class="int">${esc(D.fise[n])}</p>
<figure><img src="${img[n]}" width="${W}" height="${H}" alt="${esc(fill(T.impMap, { n: nume, y: an }))}"><figcaption>${esc(fill(T.impMap, { n: nume, y: an }))}</figcaption></figure>
<dl><dt>${T.maxim}</dt><dd>${fill(T.maximV, { a: f.km(mx), y: an })} · ${f.proc(mx)}</dd>
<dt>${T.loc}</dt><dd>${loc === 1 ? fill(T.loc1, { y: an }) : T.locV.replace('{}', loc).replace('{y}', an)}</dd>
<dt>${T.peHarta}</dt><dd>${ys.length > 1 ? fill(T.dinPana, { a: f.an(ys[0]), b: f.an(ys.at(-1)) }) : fill(T.doar, an)}</dd>
<dt>${T.epoci}</dt><dd>${ere.map(e => `<a href="${urlEp(l, e)}">${T.ere[e]}</a>`).join(', ')}</dd></dl>
<p><a class="btn" href="${baza[l]}#${vf}/${encodeURIComponent(nume)}">${T.deschide}</a></p>
${ys.length > 1 ? `<h2>${T.evolutie}</h2>${ys.map(y => rand(l, f.an(y), h[y], mx, n)).join('')}<p class="nota" style="margin-top:8px">${T.evolutieNota}</p>` : ''}
<h2>${T.intreTimp}</h2><dl class="crono">${mom.map(y => `<dt>${f.an(y)}</dt><dd>${esc(D.momente[y].text)}</dd>`).join('')}</dl>
<h2>${fill(T.contemporani, an)}</h2>${sus.map(x => rand(l, leg(l, x), ist[x][vf], ist[sus[0]][vf], x).replace('class="rand"', 'class="rand lat"')).join('')}
<h2>${T.altele}</h2>${lista(l, NI.filter(x => x !== n && ist[x][vf]).slice(0, 18).concat(NI.filter(x => x !== n && !ist[x][vf]).slice(0, 4)))}
<p class="nota">${T.nota}</p>`);
  }

  T.ere.forEach((e, i) => {
    const urls = doua(q => urlEp(q, i)), ms = eraAni[i], a = f.an(ms[0].an), b = f.an(ERE[i + 1] ?? ms.at(-1).an);
    pagina(l, { titlu: `${fill(T.epTitlu, { e, a, b })} | ${T.site}`, descriere: T.epText[i], urls, firimituri: [[T.site, baza[l]], [T.epoci, urlsE[l]], [e, urls[l]]] },
`<h1>${e}</h1>
<p class="sub">${a} – ${b}</p>
<p class="int">${T.epText[i]}</p>
<figure><img src="${eraImg[i]}" width="${W}" height="${H}" alt="${fill(T.epMap, f.an(eraHarta[i]))}"><figcaption>${fill(T.epMap, f.an(eraHarta[i]))}</figcaption></figure>
<p><a class="btn" href="${baza[l]}#${eraHarta[i]}">${T.deschide}</a></p>
${ms.map(m => { const q = D.momente[m.an]; return `<h2><a href="${baza[l]}#${m.an}">${f.an(m.an)}</a></h2>
<p>${esc(q.text)}</p><p class="sub">${fill(T.populatia, f.pop(m.pop))}${m.interpolat ? ` (${T.interpolat})` : ''}</p>
<div class="reg">${q.lume.map((x, j) => `<div><h3>${T.regiuni[j]}</h3><p>${esc(x)}</p></div>`).join('')}</div>
<p>${T.ceiMari} ${top(m.an, 5).map(n => leg(l, n)).join(', ')}.</p>`; }).join('\n')}
<h2>${T.epImp}</h2>${lista(l, NI.filter(n => ms.some(m => ist[n][m.an])))}
<p class="nota">${T.nota}</p>`);
  });

  const urlsC = doua(q => `${baza[q]}${texte[q].dirConfid}/`);
  pagina(l, { titlu: `${T.confid} | ${T.site}`, descriere: T.confidText[0], urls: urlsC, firimituri: [[T.site, baza[l]], [T.confid, urlsC[l]]] },
    `<h1>${T.confid}</h1>${T.confidText.filter((p, i) => GA || (i !== 1 && i !== 2)).map(p => `<p>${p}</p>`).join('')}`);
}

for (const f of ['app.js', 'style.css', 'consent.js', 'favicon.svg', 'og.png', 'og-en.png', 'googlec5f8042ca352dc47.html']) if (fs.existsSync(src(f))) fs.copyFileSync(src(f), path.join(out, f));
fs.cpSync(src('d'), path.join(out, 'd'), { recursive: true });
write('404.html', `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>404</title><link rel="stylesheet" href="/style.css"></head><body><main class="w art"><h1>404</h1><p>${texte.en.n404} <a href="/en/">${texte.en.site}</a></p><p lang="ro">${texte.ro.n404} <a href="/">${texte.ro.site}</a></p></main></body></html>`);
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
