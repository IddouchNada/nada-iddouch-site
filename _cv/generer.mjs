#!/usr/bin/env node
// Génère cv.html et cv.pdf (A4, une page) à partir du cv.json d'un dossier.
// Usage : node _cv/generer.mjs <dossier-contenant-cv.json>
// Si le CV dépasse une page, le texte est réduit par paliers (jusqu'à 82 %),
// puis le script signale qu'il faut couper du contenu.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve, dirname, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ici = dirname(fileURLToPath(import.meta.url));
const dossier = resolve(process.argv[2] || join(ici, 'exemple'));
const cv = JSON.parse(readFileSync(join(dossier, 'cv.json'), 'utf8'));

const lire = f => existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : {};
const contact = { ...lire(join(ici, 'contact.json')), ...lire(join(ici, 'contact.local.json')), ...(cv.contact || {}) };

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// **gras** autorisé dans les textes pour faire ressortir chiffres et mots-clés
const txt = s => esc(s).replace(/ (?=[%€:;!?»])/g, '\u00a0').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
// "photo": true → photo du site ; sinon chemin relatif à la racine du dépôt
const photo = p => {
  const f = p === true ? join(ici, '..', 'assets/img/nada-photo.png') : (isAbsolute(p) ? p : join(ici, '..', p));
  return 'data:image/png;base64,' + readFileSync(f).toString('base64');
};
const si = (v, f) => (v && (!Array.isArray(v) || v.length)) ? f(v) : '';

const L = cv.langue === 'en'
  ? { profil: 'Profile', chiffres: 'Key results', comp: 'Skills', exp: 'Experience', form: 'Education', outils: 'Tools', langues: 'Languages', plus: 'Also' }
  : { profil: 'Profil', chiffres: 'Résultats clés', comp: 'Compétences', exp: 'Expérience', form: 'Formation', outils: 'Outils', langues: 'Langues', plus: 'Et aussi' };

const html = `<!doctype html>
<html lang="${cv.langue === 'en' ? 'en' : 'fr'}">
<head>
<meta charset="utf-8">
<title>${esc(contact.nom)} — ${esc(cv.titre)}</title>
<style>${readFileSync(join(ici, 'cv.css'), 'utf8')}</style>
</head>
<body>
<header${cv.photo ? ' class="avec-photo"' : ''}>
  ${cv.photo ? `<img class="photo" alt="" src="${photo(cv.photo)}">` : ''}
  <div>
    <h1>${esc(contact.nom)}</h1>
    <p class="titre">${esc(cv.titre)}</p>
  </div>
  <address class="contact" style="font-style:normal">
    ${[contact.ville, contact.telephone, contact.email, contact.linkedin, contact.site].filter(Boolean).map(esc).join('<br>')}
  </address>
</header>

${si(cv.accroche, a => `<p class="accroche">${txt(a)}</p>`)}

${si(cv.chiffres, c => `<section><h2>${L.chiffres}</h2><ul class="chiffres">
  ${c.map(x => `<li><b>${esc(x.valeur)}</b><span>${txt(x.libelle)}</span></li>`).join('')}
</ul></section>`)}

${si(cv.experiences, e => `<section><h2>${L.exp}</h2>
  ${e.map(x => `<article class="exp">
    <div class="exp-tete"><h3>${esc(x.poste)} <em>· ${esc(x.entreprise)}</em></h3><span class="dates">${esc(x.dates)}</span></div>
    ${si(x.contexte, c => `<p class="contexte">${txt(c)}</p>`)}
    ${si(x.points, p => `<ul class="points">${p.map(i => `<li>${txt(i)}</li>`).join('')}</ul>`)}
    ${(x.blocs || []).map(b => `<div class="bloc"><h4>${txt(b.titre)}</h4>
      <ul class="points">${b.points.map(i => `<li>${txt(i)}</li>`).join('')}</ul></div>`).join('')}
  </article>`).join('')}
</section>`)}

${si(cv.competences, c => `<section><h2>${L.comp}</h2><dl class="competences">
  ${c.map(g => `<dt>${esc(g.groupe)}</dt><dd>${txt(g.items.join(' · '))}</dd>`).join('')}
  ${si(cv.outils, o => `<dt>${L.outils}</dt><dd>${esc(o.join(' · '))}</dd>`)}
</dl></section>`)}

<div class="deux">
  ${si(cv.formation, f => `<section><h2>${L.form}</h2>
    ${f.map(x => `<div class="ligne"><b>${esc(x.diplome)}</b><span class="dates">${esc(x.dates)}</span><p>${txt(x.ecole)}</p></div>`).join('')}
  </section>`)}
  <div>
    ${si(cv.langues, l => `<section><h2>${L.langues}</h2><p>${esc(l.join(' · '))}</p></section>`)}
    ${si(cv.plus, p => `<section><h2>${L.plus}</h2>${p.map(i => `<p class="ligne">${txt(i)}</p>`).join('')}</section>`)}
  </div>
</div>
</body>
</html>`;

writeFileSync(join(dossier, 'cv.html'), html);

// Playwright est installé globalement dans l'environnement : on le cherche aussi là.
const req = createRequire(join(process.cwd(), 'x.js'));
let chromium;
try { ({ chromium } = req('playwright')); }
catch { ({ chromium } = createRequire('/usr/local/lib/node_modules/')('playwright')); }

const nav = await chromium.launch();
const page = await nav.newPage();
await page.goto('file://' + join(dossier, 'cv.html'));
await page.evaluate(() => document.fonts.ready);

const A4 = 1124; // hauteur d'une page A4 en px CSS (1122,5) + arrondi
let echelle = 1;
for (; echelle >= 0.82; echelle = +(echelle - 0.02).toFixed(2)) {
  await page.evaluate(s => document.documentElement.style.setProperty('--s', s), echelle);
  if (await page.evaluate(() => document.body.scrollHeight) <= A4) break;
}
const tient = await page.evaluate(() => document.body.scrollHeight) <= A4;
if (!tient) echelle = 0.82;
// on fige l'échelle retenue dans le HTML pour que cv.html = cv.pdf
writeFileSync(join(dossier, 'cv.html'), html.replace(':root {', `:root { --s: ${echelle};`).replace('--s: 1;', ''));
await page.pdf({ path: join(dossier, 'cv.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true });
await page.screenshot({ path: join(dossier, 'apercu.png'), fullPage: true });
await nav.close();

const pages = (readFileSync(join(dossier, 'cv.pdf'), 'latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
console.log(JSON.stringify({ pdf: join(dossier, 'cv.pdf'), pages, echelle, tient_sur_une_page: tient }));
if (!tient) { console.error('⚠ Le CV dépasse une page même à 82 % : retirer du contenu dans cv.json.'); process.exit(2); }
