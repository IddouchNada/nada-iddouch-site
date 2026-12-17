#!/usr/bin/env node
// Génère cv.html, cv.pdf et apercu-N.png à partir du cv.json d'un dossier.
// Format : celui du CV original de Nada (LaTeX, Computer Modern Sans), 2 pages maximum.
// Usage : node _cv/generer.mjs <dossier-contenant-cv.json>
import { readFileSync, writeFileSync, existsSync, readdirSync, unlinkSync } from 'node:fs';
import { join, resolve, dirname, isAbsolute } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';

const ici = dirname(fileURLToPath(import.meta.url));
const dossier = resolve(process.argv[2] || join(ici, 'exemple'));
const cv = JSON.parse(readFileSync(join(dossier, 'cv.json'), 'utf8'));
const lire = f => existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : {};
const c = { ...lire(join(ici, 'contact.json')), ...lire(join(ici, 'contact.local.json')), ...(cv.contact || {}) };

const esc = s => String(s ?? '').replace(/[&<>"]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));
// **gras** et *italique* autorisés ; espaces insécables du français
const txt = s => esc(s).replace(/ (?=[%€:;!?»])/g, '\u00a0')
  .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*]+?)\*/g, '$1<i>$2</i>');
const si = (v, f) => (v && (!Array.isArray(v) || v.length)) ? f(v) : '';

// Photo : "photo": true → photo privée du CV (photo.local.jpg) sinon celle du site ; ou un chemin.
const photo = p => {
  const f = p === true
    ? [join(ici, 'photo.local.jpg'), join(ici, '..', 'assets/img/nada-photo.png')].find(existsSync)
    : (isAbsolute(p) ? p : join(ici, '..', p));
  return `data:image/${f.endsWith('png') ? 'png' : 'jpeg'};base64,` + readFileSync(f).toString('base64');
};
const police = f => pathToFileURL(join(ici, 'polices', f)).href;

const en = cv.langue === 'en';
const L = en
  ? { pres: 'Profile', exp: 'Professional Experience', proj: 'Projects', form: 'Education', comp: 'Skills', lang: 'Languages', int: 'Interests' }
  : { pres: 'Présentation', exp: 'Expérience Professionnelle', proj: 'Projets', form: 'Formation', comp: 'Compétences', lang: 'Langues', int: 'Centres d’intérêt' };
const nom = cv.nom_affiche || c.nom_affiche || 'IDDOUCH Nada';
const lignes = (liste) => `<dl class="lignes">${liste.map(x => `<div><dt>${esc(x.groupe || x.langue)}</dt>: <dd>${txt(Array.isArray(x.items) ? x.items.join(', ') : (x.items ?? x.niveau))}</dd></div>`).join('')}</dl>`;

const html = `<!doctype html>
<html lang="${en ? 'en' : 'fr'}">
<head>
<meta charset="utf-8">
<title>${esc(nom)} — ${esc(cv.titre)}</title>
<style>
@font-face { font-family: CMU; src: url("${police('cmunss.ttf')}"); font-weight: 400; font-style: normal; }
@font-face { font-family: CMU; src: url("${police('cmunsx.ttf')}"); font-weight: 700; font-style: normal; }
@font-face { font-family: CMU; src: url("${police('cmunsi.ttf')}"); font-weight: 400; font-style: italic; }
@font-face { font-family: CMUtt; src: url("${police('cmuntt.ttf')}"); }
@page { size: A4; margin: 9mm 5.3mm 11mm; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font: 400 10pt/1.2 CMU, "CMU Sans Serif", sans-serif; color: #000; hyphens: auto; }
ul, dl { list-style: none; }
b { font-weight: 700; }

header { display: flex; justify-content: space-between; align-items: flex-start; }
h1 { font-size: 20.74pt; font-weight: 400; line-height: 1.15; }
.titre, .lieu { font-size: 12pt; line-height: 1.25; }
.lieu { margin-top: 4.5pt; }
.contact { margin-top: 6pt; font-size: 9pt; word-spacing: 1pt; }
.contact span + span { margin-left: 10pt; }
.photo { width: 86pt; height: 84pt; object-fit: cover; margin-right: 14pt; }

h2 { font-size: 14.4pt; font-weight: 700; line-height: 1.1; margin-top: 13pt; padding-bottom: 1.5pt;
     border-bottom: .5pt solid #000; margin-bottom: 4.5pt; break-after: avoid; }
p { text-align: justify; }
.presentation p + p { margin-top: 0; }

.entree { margin-top: 2pt; }
.entree + .entree { margin-top: 5pt; }
.ligne { display: flex; justify-content: space-between; gap: 10pt; break-after: avoid; }
.ligne.a { font-weight: 700; }
.ligne.b { font-style: italic; }
.puces { font-size: 9pt; line-height: 1.2; margin-top: 1pt; }
.puces li { position: relative; padding-left: 10pt; text-align: justify; break-inside: avoid; }
.puces li::before { content: ""; position: absolute; left: .6pt; top: 2.6pt; width: 5.4pt; height: 5.4pt; border: .55pt solid #000; border-radius: 50%; }
.detail { font-size: 9pt; }

.projets p { break-inside: avoid; }
.projets p + p { margin-top: 3.5pt; }
.entree .ligne.b + .puces li:first-child, .lignes div { break-inside: avoid; }
.lignes { font-size: 9pt; line-height: 1.25; }
.lignes dt, .lignes dd { display: inline; }
.lignes dt { font-weight: 700; }
section { break-inside: auto; }
</style>
</head>
<body>
<header>
  <div>
    <h1>${esc(nom)}</h1>
    <p class="titre">${esc(cv.titre)}</p>
    ${si(c.ville, v => `<p class="lieu">${esc(v)}</p>`)}
    <p class="contact">${[c.telephone, c.email, cv.contact_extra ? c.linkedin : ''].filter(Boolean).map(x => `<span>${esc(x)}</span>`).join('')}</p>
  </div>
  ${cv.photo ? `<img class="photo" alt="" src="${photo(cv.photo)}">` : ''}
</header>

${si(cv.presentation, p => `<section class="presentation"><h2>${L.pres}</h2>${[].concat(p).map(x => `<p>${txt(x)}</p>`).join('')}</section>`)}

${si(cv.experiences, e => `<section><h2>${L.exp}</h2>
  ${e.map(x => `<div class="entree">
    <div class="ligne a"><span>${esc(x.entreprise)}</span><span>${esc(x.ville)}</span></div>
    <div class="ligne b"><span>${esc(x.poste)}</span><span>${esc(x.dates)}</span></div>
    ${si(x.points, p => `<ul class="puces">${p.map(i => `<li>${txt(i)}</li>`).join('')}</ul>`)}
  </div>`).join('')}
</section>`)}

${si(cv.projets, p => `<section class="projets"><h2>${L.proj}</h2>
  ${p.map(x => `<p><b>${esc(x.titre)}</b>:&nbsp; ${txt(x.texte)}</p>`).join('')}
</section>`)}

${si(cv.formation, f => `<section><h2>${L.form}</h2>
  ${f.map(x => `<div class="entree">
    <div class="ligne a"><span>${esc(x.ecole)}</span><span>${esc(x.ville)}</span></div>
    <div class="ligne b"><span>${esc(x.diplome)}</span><span>${esc(x.dates)}</span></div>
    ${si(x.detail, d => `<p class="detail">${txt(d)}</p>`)}
  </div>`).join('')}
</section>`)}

${si(cv.competences, x => `<section><h2>${L.comp}</h2>${lignes(x)}</section>`)}
${si(cv.langues, x => `<section><h2>${L.lang}</h2>${lignes(x)}</section>`)}
${si(cv.interets, x => `<section><h2>${L.int}</h2>${lignes(x)}</section>`)}
</body>
</html>`;

writeFileSync(join(dossier, 'cv.html'), html);

const req = createRequire(join(process.cwd(), 'x.js'));
let chromium;
try { ({ chromium } = req('playwright')); } catch { ({ chromium } = createRequire('/usr/local/lib/node_modules/')('playwright')); }
const nav = await chromium.launch();
const page = await nav.newPage();
await page.goto(pathToFileURL(join(dossier, 'cv.html')).href);
await page.evaluate(() => document.fonts.ready);
await page.pdf({
  path: join(dossier, 'cv.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true,
  displayHeaderFooter: true, headerTemplate: '<span></span>',
  footerTemplate: `<div style="width:100%;font:italic 7pt 'CMU Sans Serif';text-align:right;padding-right:5.3mm"><span class="pageNumber"></span>/<span class="totalPages"></span></div>`,
});
await nav.close();

// Aperçus page par page, pour relire avant de livrer
for (const f of readdirSync(dossier)) if (/^apercu.*\.png$/.test(f)) unlinkSync(join(dossier, f));
execFileSync('pdftoppm', ['-r', '80', '-png', join(dossier, 'cv.pdf'), join(dossier, 'apercu')]);
const pages = Number(execFileSync('pdfinfo', [join(dossier, 'cv.pdf')]).toString().match(/Pages:\s+(\d+)/)[1]);
console.log(JSON.stringify({ pdf: join(dossier, 'cv.pdf'), pages, apercus: readdirSync(dossier).filter(f => f.startsWith('apercu')) }));
if (pages > 2) { console.error('⚠ Le CV dépasse 2 pages : retirer du contenu dans cv.json.'); process.exit(2); }
