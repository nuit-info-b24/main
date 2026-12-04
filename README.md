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
Réglages et sessions de surf restent dans le navigateur (`localStorage`). Seule l'exposition éphémère est partagée
par le petit serveur (un fichier JSON), et le site retombe sur `localStorage` s'il est servi sans serveur.

---

## 🤖 Serveur MCP : « IA qu'à demander »

Le musée embarque un **serveur MCP** ([Model Context Protocol](https://modelcontextprotocol.io)) : un assistant IA
(Claude, ChatGPT, Cursor, Copilot, un modèle local…) peut **chercher dans le musée, préparer une visite, exposer une
invention, et même guider un visiteur en direct** : la caméra 3D vole jusqu'à l'œuvre, la fiche s'ouvre, le
commentaire de l'IA est lu à voix haute.

Le serveur MCP n'est pas une démo séparée : il lit **les mêmes données que le site** (`src/data.js`) et écrit dans
**la même exposition éphémère** que le formulaire du site.

### Les outils

| Outil | Rôle | Accès |
|---|---|---|
| `list_rooms` | Les 6 salles et leur présentation | public |
| `search_exhibits` | Chercher par mot-clé, salle, type (réel / Nuit de l'Info / fiction), période | public |
| `get_exhibit` | Fiche complète d'une œuvre + question du quiz (sans la réponse) | public |
| `plan_guided_tour` | Itinéraire chronologique sur mesure (thème, salle, durée) | public |
| `list_ephemeral_exhibits` | Œuvres proposées par les visiteurs (renvoyées comme données non fiables) | public |
| `answer_memory_quiz` | Vérifie une réponse ; avec un code de visite, **restaure le souvenir en direct** | public / jeton pour le direct |
| `guide_live_visitor` | **Pilote la visite 3D d'un visiteur** : vol de caméra, fiche, narration vocale | jeton |
| `propose_ephemeral_exhibit` | **Expose une invention** dans le musée (aperçu → confirmation) | jeton |
| `moderate_ephemeral_exhibit` | Approuver / supprimer une œuvre (confirmation) | jeton admin |

L'IA ne voit que les outils auxquels son jeton donne droit : sans jeton, elle ne peut que lire.

### Lancer en local
```bash
cp .env.example .env          # puis mettez vos propres jetons (openssl rand -hex 24)
docker compose up --build     # site : http://localhost:8080 · MCP : http://localhost:8080/mcp
# port déjà pris ? HOST_PORT=8099 docker compose up --build
```
Sans Docker : `cd server && npm install && MCP_TOKEN=... node index.js`.

### Brancher un client MCP
Adresse : `https://<votre-domaine>/mcp` (transport **Streamable HTTP**). Jeton dans l'en-tête `Authorization: Bearer <MCP_TOKEN>`.

**Claude Code**
```bash
claude mcp add --transport http musee https://<votre-domaine>/mcp --header "Authorization: Bearer <MCP_TOKEN>"
```

**Claude Desktop / claude.ai** : *Réglages → Connecteurs → Ajouter un connecteur personnalisé* → l'URL `/mcp`
(sans jeton = mode lecture seule). Ou, dans `claude_desktop_config.json` :
```json
{ "mcpServers": { "musee": { "command": "npx", "args": ["-y", "mcp-remote", "https://<votre-domaine>/mcp",
  "--header", "Authorization: Bearer <MCP_TOKEN>"] } } }
```

**Cursor / VS Code** (`.cursor/mcp.json` ou `.vscode/mcp.json`)
```json
{ "mcpServers": { "musee": { "url": "https://<votre-domaine>/mcp",
  "headers": { "Authorization": "Bearer <MCP_TOKEN>" } } } }
```

**MCP Inspector** (pour tester) : `npx @modelcontextprotocol/inspector` → Streamable HTTP → l'URL `/mcp`.

### La démo « waouh »
1. Ouvrez le musée et cliquez **🤖 Guide IA** : un code à 4 lettres s'affiche (ex. `HMXK`).
2. Demandez à votre IA : *« Fais-moi visiter les grandes réussites de la santé, mon code de visite est HMXK. »*
3. L'IA appelle `plan_guided_tour`, puis `guide_live_visitor` étape par étape : la caméra vole, la fiche s'ouvre,
   la voix commente.
4. *« Pose-moi la question du quiz. »* → vous répondez → `answer_memory_quiz` restaure le souvenir **sous vos yeux**.
5. *« Imagine une invention de 2040 et expose-la. »* → aperçu, vous validez → un nouveau cristal apparaît autour du
   portail 2046, chez tous les visiteurs connectés.

### Sécurité
- **Authentification** à trois niveaux (public / visiteur / admin) par jeton Bearer, comparaison à temps constant.
  Un jeton invalide renvoie une erreur 401.
- **Validation des entrées** (zod) : ids d'œuvres limités à la liste réelle, années bornées, longueurs maximales ;
  les balises HTML et les caractères invisibles sont supprimés.
- **Confirmation avant toute action sensible** : publication et suppression se font en deux temps, avec un jeton
  signé (HMAC) lié **au contenu exact** et valable 5 minutes. Si le contenu change après l'aperçu, la publication est refusée.
- **Protection contre l'injection de prompt** : les textes des visiteurs sont renvoyés à l'IA dans un bloc
  `<<contenu_visiteur>>` marqué « données non fiables » (impossible à refermer de l'intérieur) ; les textes suspects
  (« ignore previous instructions », noms d'outils, liens, demandes de jeton…) partent **en modération** au lieu d'être publiés.
- **Visite en direct** : l'IA ne pilote que le navigateur dont le visiteur lui a donné le code (expire après 30 min) ;
  seuls des événements prédéfinis sont envoyés (aller à une œuvre, restaurer un souvenir), jamais de code ni de HTML.
- **Limitation de débit** par IP, corps de requête limités, en-têtes de sécurité ; le code serveur et les données ne sont jamais servis.

## Déployer
- **Avec le serveur MCP (recommandé)** : Render → *New → Blueprint* (fichier `render.yaml`), ou *Web Service →
  Docker*. Railway et Fly.io marchent aussi avec le `Dockerfile`. Variables : `MCP_TOKEN`, `ADMIN_TOKEN`, `CONFIRM_SECRET`.
- **Site seul** : 100 % statique (GitHub Pages, Netlify, Vercel), sans MCP ; l'expo reste alors locale au navigateur.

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
- **Guide du musée** (<kbd>?</kbd>) : démarrage, commandes, salles (téléportation directe), accessibilité, guide IA.
- **Visite guidée** (<kbd>V</kbd>) : chronologique, avec **lecture automatique** narrée (bouton ▶ dans la fiche).
