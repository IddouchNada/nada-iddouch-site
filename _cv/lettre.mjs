#!/usr/bin/env node
// Génère lettre.pdf à partir du lettre.md d'un dossier de candidature.
// Format de lettre.md : en-tête « clé: valeur » (destinataire, lieu_date, objet), une ligne « --- »,
// puis le corps en paragraphes séparés par une ligne vide (**gras** autorisé).
// Usage : node _cv/lettre.mjs <dossier>
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const ici = dirname(fileURLToPath(import.meta.url));
const dossier = resolve(process.argv[2]);
const lire = f => existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : {};
const cvj = lire(join(dossier, 'cv.json'));
const c = { ...lire(join(ici, 'contact.json')), ...lire(join(ici, 'contact.local.json')), ...(cvj.contact || {}) };

const [tete, ...reste] = readFileSync(join(dossier, 'lettre.md'), 'utf8').split(/^---$/m);
const meta = Object.fromEntries(tete.trim().split('\n').map(l => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]));
const esc = s => String(s ?? '').replace(/[&<>"]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));
const txt = s => esc(s).replace(/ (?=[%€:;!?»])/g, '\u00a0').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\\n|\n/g, '<br>');
const corps = reste.join('---').trim().split(/\n\s*\n/).map(p => `<p>${txt(p.trim())}</p>`).join('\n');

const en = cvj.langue === 'en';
const html = `<!doctype html><html lang="${en ? 'en' : 'fr'}"><head><meta charset="utf-8"><title>Lettre — ${esc(c.nom)}</title><style>
@font-face { font-family: "CMU Sans Serif"; src: url("${pathToFileURL(join(ici, 'polices/cmunss.ttf')).href}"); font-weight: 400; }
@font-face { font-family: "CMU Sans Serif"; src: url("${pathToFileURL(join(ici, 'polices/cmunsx.ttf')).href}"); font-weight: 700; }
@page { size: A4; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { width: 210mm; min-height: 297mm; padding: 14mm 21mm; color: #000;
       font: 400 10.5pt/1.45 "CMU Sans Serif", sans-serif; }
header { display: flex; justify-content: space-between; align-items: end; padding-bottom: 4mm; border-bottom: .5pt solid #000; }
h1 { font-size: 20.74pt; font-weight: 400; }
.titre { font-size: 11pt; margin-top: 1mm; }
.contact { white-space: nowrap; flex-shrink: 0; margin-left: 6mm; text-align: right; font-size: 8.8pt; color: #5d6370; line-height: 1.5; }
.dest { margin: 6mm 0 0 auto; width: 88mm; }
.date { margin-top: 4mm; text-align: right; color: #5d6370; }
.objet { margin-top: 5mm; font-weight: 700; }
.objet span { font-weight: 700; }
main p { margin-top: 3mm; text-align: justify; hyphens: auto; }
.signature { margin-top: 7mm; font-weight: 700; }
</style></head><body>
<header><div><h1>${esc(c.nom)}</h1><p class="titre">${esc(cvj.titre || '')}</p></div>
<address class="contact" style="font-style:normal">${[c.ville, c.telephone, c.email, c.linkedin].filter(Boolean).map(esc).join('<br>')}</address></header>
<p class="dest">${txt(meta.destinataire || '')}</p>
<p class="date">${esc(meta.lieu_date || '')}</p>
<p class="objet"><span>${en ? 'Subject:' : 'Objet :'}</span> ${esc(meta.objet || '')}</p>
<main>${corps}</main>
<p class="signature">${esc(c.nom)}</p>
</body></html>`;

writeFileSync(join(dossier, 'lettre.html'), html);
const req = createRequire(join(process.cwd(), 'x.js'));
let chromium;
try { ({ chromium } = req('playwright')); } catch { ({ chromium } = createRequire('/usr/local/lib/node_modules/')('playwright')); }
const nav = await chromium.launch();
const page = await nav.newPage();
await page.goto('file://' + join(dossier, 'lettre.html'));
await page.evaluate(() => document.fonts.ready);
const h = await page.evaluate(() => document.body.scrollHeight);
await page.pdf({ path: join(dossier, 'lettre.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true });
await page.screenshot({ path: join(dossier, 'lettre.png'), fullPage: true });
await nav.close();
console.log(JSON.stringify({ pdf: join(dossier, 'lettre.pdf'), tient_sur_une_page: h <= 1124 }));
if (h > 1124) { console.error('⚠ La lettre dépasse une page : raccourcir.'); process.exit(2); }
