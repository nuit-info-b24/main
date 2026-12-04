# 🌙 Musée des Réussites de l'Humanité — 2006 → 2046

Projet pour la **Nuit de l'Info 2026 (20e édition)**.

> Revenu·e de 2046, vous avez vu ce que l'Humanité a réussi… mais vos souvenirs du futur s'effacent.
> Parcourez le musée en 3D et restaurez chaque souvenir avant qu'il ne disparaisse.

## Le concept
- **Musée 3D** (Three.js) : une grande galerie chronologique 2006 → 2046 et 5 salles thématiques, 23 œuvres du passé (2006-2026).
- **Le futur n'est pas exposé dans le musée** : les souvenirs du futur (2031-2046) ne passent que sur la télévision de 2046,
  de l'autre côté du portail (« Planète 2046 · Le Journal »).
- **Chaque œuvre est un téléviseur** qui diffuse en boucle un petit reportage animé (canvas 2D, dessiné en code) : AlexNet,
  AlphaGo, Transformer, AlphaFold, ChatGPT, Curiosity, Rosetta/Philae, Falcon 9, James Webb, Artemis II, iPS, CRISPR, ARNm,
  Casgevy, lénacapavir, Accord de Paris, Kigali, Kunming-Montréal, traité sur la haute mer, renouvelables vs charbon…
  Les 20 réalisations réelles (2006-2026) et leurs textes viennent du dossier « Virtual Museum Human Achievements 2006-2026 ».
- **Les 3 sujets réunis** : la salle *Nuit de l'Info* rend hommage au sujet 2018 (cockpit de l'explorateur, démo jouable :
  capteurs, check-list, test de vigilance) et au sujet 2020 (carnet de session surf, export CSV des données).
- **Souvenirs qui s'effacent** : les écrans des œuvres perdent leurs couleurs, se brouillent de parasites, leur texte se dégrade. Regarder le reportage d'une œuvre la restaure.
- **Visite guidée** chronologique avec narration vocale, **frise** cliquable, **plan** cliquable.
- **Exposition éphémère** : chaque visiteur peut exposer sa propre invention du futur.
- Chaque fiche indique clairement s'il s'agit d'un **fait historique**, d'une **archive de la Nuit de l'Info** ou d'un **souvenir du futur (fiction)**.

## Accessibilité (musée « ouvert à toutes et tous »)
- Mode texte complet, utilisable au clavier et au lecteur d'écran (lien d'évitement dès la première tabulation).
- Lecture vocale (Web Speech API), contraste élevé, texte agrandi, mouvement réduit (respecte `prefers-reduced-motion`).
- Clavier AZERTY **et** QWERTY, souris, tactile (glisser + croix directionnelle).
- Le mode jeu (effacement) peut être désactivé.

## Sobriété
Aucune image, aucun modèle 3D téléchargé : tout est généré en code. Pas de build, pas de traceur.
Aucun serveur : réglages, sessions de surf et exposition éphémère restent dans le navigateur (`localStorage`).

---

## Lancer en local
Site 100 % statique (HTML + modules ES + Three.js depuis jsDelivr), aucune installation :
```bash
docker compose up        # http://localhost:8080 (port pris ? HOST_PORT=8090 docker compose up)
```
Ou n'importe quel serveur de fichiers statiques à la racine du projet (`npx serve .`, `python3 -m http.server`…).

## Déployer
**Vercel** : importer le dépôt, *Framework Preset* `Other`, *Root Directory* vide ; `vercel.json` copie `index.html` et `src/`
dans `public/` et sert ce dossier. Marche aussi tel quel sur GitHub Pages ou Netlify.

## Licence
Code sous licence **MIT** (voir `LICENSE`). Three.js : MIT. Aucune ressource externe soumise à droits.

### Ressources tierces (toutes libres)
| Ressource | Usage | Licence |
|---|---|---|
| [Three.js](https://threejs.org) r170 | moteur 3D (CDN jsDelivr) | MIT |
| [Lucide](https://lucide.dev) 0.460 | icônes de l'interface, intégrées dans `src/icons.js` | ISC |
| [Inter](https://rsms.me/inter/) | police du texte, `src/fonts/` | SIL OFL 1.1 |
| [Space Grotesk](https://github.com/floriankarsten/space-grotesk) | police des titres, `src/fonts/` | SIL OFL 1.1 |
| [Natural Earth](https://www.naturalearthdata.com) via [world-atlas](https://github.com/topojson/world-atlas) 2.0.2 | contours des continents de la Terre de l'accueil (`src/earth.js`, CDN jsDelivr) ; relief, nuages et lumières des villes générés en code | domaine public (données) · ISC (paquet) |
| Projet de l'équipe [nuit-info-b24/main-project](https://github.com/nuit-info-b24/main-project) | ouverture de l'accueil : Terre coupée en deux, fissure lumineuse, coupe incandescente et braises (`src/earthsplit.js`, shaders repris dans `src/earth.js`) ; scène du Grand Séisme (`src/quake.js`, d'après `EarthquakeOceanApocalypse.jsx`) | code de l'équipe |
| Personnages `Soldier.glb`, `Xbot.glb`, `Michelle.glb` ([exemples three.js](https://github.com/mrdoob/three.js/tree/r170/examples/models/gltf)) | gardien, visiteurs, danseuse — chargés à la volée depuis le CDN, **non copiés dans le dépôt** | personnages et animations [Mixamo](https://www.mixamo.com) (Adobe) : utilisation libre de droits dans un projet, redistribution des fichiers bruts interdite |

Architecture (marbre, enduit, parquet, boiseries), œuvres, affiches et écrans sont générés par le code (`src/textures.js`, `src/world.js`, `src/models.js`) : aucune image téléchargée.
Les personnages sont optionnels : si le CDN est inaccessible, le musée fonctionne sans eux. Pour un rendu 100 % libre, remplacez-les par des modèles CC0 (ex. [Quaternius](https://quaternius.com)) dans `src/people.js`.

### Le portail 2046 — « Planète 2046 · Le Journal »
**Avant 2027 : le musée. Après : le journal de 2046.** Les salles n'exposent que les réalisations réelles de 2006 à 2026 du PDF *Musée virtuel : les réalisations humaines de 2006 à 2026*. Au bout de la galerie, traversez le portail (marchez dedans, <kbd>E</kbd> / clic, ou le bouton **2046**) : le voyage dans le temps s'arrête de 2028 à 2031 sur **la grande rupture** du PDF (scène 3D de l'équipe : séismes, ondes de choc, effondrement tectonique, côtes englouties — `src/quake.js`, bouton *Passer*), puis un journal télévisé de 2046 présente la *Chronologie III : l'ère de l'adaptation* du PDF en 6 reportages : la grande rupture, Chlorophyll-AI (2034), Neuro-Vox (2036), le convoi Aether (2039), la cité Atlantique (2044) et la 40e Nuit de l'Info. Chiffres 2026 → 2046 animés, lecture vocale, bandeau défilant, et un bouton *Voir au musée* qui ramène à l'œuvre réelle liée. **Récit d'anticipation (fiction)**, signalé comme tel à l'écran (`src/data.js` → `FUTURE`, `src/news.js`, `src/tv.js`).

## Guide du visiteur
- **Tutoriel interactif** au premier passage (relançable depuis *Guide du musée → Démarrer*).
- **Guide du musée** (<kbd>?</kbd>) : démarrage, commandes, salles (téléportation directe), accessibilité.
- **Visite guidée** (<kbd>V</kbd>) : chronologique, avec **lecture automatique** narrée (bouton ▶ dans la fiche).
