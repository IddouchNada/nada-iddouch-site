# Nada Iddouch : site et générateur de CV

Site personnel statique (HTML/CSS, GitHub Pages, FR + EN). Le dépôt est **public**.

## Automatisme « offre → CV »

Quand Nada envoie une offre d'emploi (texte collé, lien, PDF ou capture), ou dit
« postuler », « CV pour cette offre », etc., suivre ces étapes sans attendre d'autre consigne.

1. **Lire le profil** : `_cv/profil.md` est la seule source de faits. `_cv/exemple/cv.json` est le
   CV général de référence (structure et ton).
2. **Ranger l'offre** : créer `_cv/candidatures/AAAA-MM-JJ-entreprise-poste/` et y écrire
   `offre.md` (texte intégral de l'offre + lien). Ce dossier est hors git : ne jamais le committer.
3. **Analyser l'offre** : intitulé exact, missions, compétences techniques, savoir-être,
   outils, mots-clés répétés, séniorité, langue de l'offre, secteur.
4. **Faire la correspondance** exigence par exigence : quelle preuve du profil y répond, laquelle manque.
5. **Écrire `cv.json`** dans le dossier, même structure que `_cv/exemple/cv.json`. Le format est
   **celui du CV original de Nada** (LaTeX, Computer Modern Sans, sections Présentation /
   Expérience Professionnelle / Projets / Formation / Compétences / Langues / Centres d'intérêt,
   puces ○, photo en haut à droite) : ne pas en changer. **Détaillé**, 2 pages acceptées.
   - langue du CV = langue de l'offre (`"langue": "en"` pour une offre en anglais, tout traduire) ;
   - `titre` : reprendre l'intitulé de l'offre s'il est honnête vis-à-vis du profil ;
   - `presentation` : 2 paragraphes avec le vocabulaire et les mots-clés de l'offre ;
   - `experiences` (entreprise, ville, poste, dates, points) : 12 à 17 puces détaillées pour
     HD Soudage, ordonnées selon les priorités de l'offre, chiffres inclus ;
   - `projets` (titre, texte) : 4 ou 5 projets choisis pour le poste ;
   - `competences`, `langues`, `interets` : groupes « Libellé: éléments », ceux demandés d'abord.
   - `contact.ville` : retirer « Full remote possible » si le poste est en présentiel.
6. **Générer** : `node _cv/generer.mjs _cv/candidatures/<dossier>` produit `cv.html`, `cv.pdf`
   et `apercu-1.png`, `apercu-2.png`. **2 pages maximum** (le script sort en erreur au-delà).
   Regarder les aperçus avant de livrer.
7. **Livrer** : envoyer `cv.pdf` à Nada (SendUserFile), avec un court rapport :
   - adéquation estimée et pourquoi ;
   - mots-clés de l'offre couverts / non couverts ;
   - écarts honnêtes et comment les aborder (lettre, entretien) ;
   - questions à Nada si une info `À CONFIRMER` aurait renforcé le CV.
   Proposer ensuite une lettre de motivation et un message LinkedIn au recruteur.
8. **Lettre et LinkedIn** (si Nada accepte) :
   - `lettre.md` dans le dossier : en-tête `destinataire:` (`\n` pour les retours à la ligne),
     `lieu_date:`, `objet:`, puis `---` et le corps. Accroche sur l'enjeu de l'entreprise, preuves
     chiffrées, écarts assumés honnêtement, formule de politesse. Mêmes règles : rien d'inventé.
   - `node _cv/lettre.mjs <dossier>` produit `lettre.pdf` (une page, sinon raccourcir) ; regarder `lettre.png`.
   - `linkedin.md` : note d'invitation de 300 caractères maximum + message après connexion.
   - Envoyer `lettre.pdf` et donner les messages LinkedIn dans la réponse, prêts à copier.
9. **Copie sur Google Drive** : déposer chaque `cv.pdf` et `lettre.pdf` livré dans le dossier Drive
   privé « Recherche d'emploi — CV et candidatures » (titre : « Entreprise — CV Poste (FR/EN).pdf »),
   pour que Nada les retrouve depuis ses conversations Claude. Mettre à jour le Google Doc
   « Profil de référence — Nada Iddouch (faits pour CV) » quand le profil change.

### Règles absolues

- **Ne rien inventer** : aucun fait, chiffre, outil, diplôme, niveau de langue ou date absent de
  `profil.md`. Ce qui est `À CONFIRMER` ne figure pas sur le CV. Reformuler, oui ; enjoliver, non.
- Si Nada donne une information nouvelle (langue, mission, résultat), l'ajouter à `profil.md`
  et la committer : le profil s'enrichit à chaque candidature.
- Ne jamais committer `_cv/candidatures/`, `_cv/contact.local.json` (téléphone, e-mail) ni
  `_cv/photo.local.jpg` (photo du CV). S'ils manquent dans une nouvelle session, les redemander à Nada.
- Le dossier `_cv/` commence par `_` : GitHub Pages (Jekyll) ne le publie pas sur le site.
