// « Planète 2046 · Le Journal » — journal télévisé imaginaire, diffusé depuis le futur.
// FICTION assumée : chaque reportage est un souvenir du futur, inspiré de tendances réelles. — Licence MIT.

export const CHANNEL = { name: 'Planète 2046', show: 'Le Journal', anchor: 'Awa Ben Salah' };

// stat : [libellé, valeur 2026, valeur 2046, unité, décimales]
// Récit d'anticipation du PDF « Musée virtuel : les réalisations humaines de 2006 à 2026 » :
// « La grande rupture (2026–2031) » puis « Chronologie III : l'ère de l'adaptation (2031–2046) ».
export const SEGMENTS = [
  {
    id: 'seisme', cat: 'La grande rupture', icon: 'globe', color: '#ff7a45', exhibit: 'paris',
    title: 'Quinze ans après la grande rupture, la planète se relève',
    lead: "Séismes de 2028, effondrement tectonique de 2030-2031, volcans réveillés, côtes englouties, nuages de poussière : de ce chaos est née une priorité, s'adapter pour survivre.",
    stats: [['Déplacés relogés', 0, 92, ' %', 0], ["Délai d'alerte sismique", 20, 2, ' min', 0]],
    script: "Bonsoir. Il y a quinze ans s'achevait la grande rupture. En deux mille vingt-huit, des séismes d'une violence inhabituelle se multipliaient le long des grandes failles. Puis, entre deux mille trente et deux mille trente et un, la croûte terrestre s'est fracturée : volcans en chaîne, métropoles détruites, côtes englouties, famine menaçante. Ce soir, nous racontons comment l'humanité s'est adaptée.",
  },
  {
    id: 'chlorophyll', cat: 'IA · Agriculture', icon: 'trees', color: '#5fe08a', exhibit: 'alphafold',
    title: 'Projet Chlorophyll-AI : la flore bio-sentinelle a sauvé nos récoltes',
    lead: "Depuis 2034, l'IA Bio-Sentinel — micro-drones autonomes et capteurs de sol hyperspectraux — détecte les virus végétaux mutants au niveau cellulaire, des jours avant les premiers symptômes.",
    stats: [['Récoltes protégées', 0, 87, ' %', 0], ['Détection avant symptômes', 0, 5, ' jours', 0]],
    script: "Pièce zéro trois A : le projet Chlorophyll-AI. Après l'effondrement, des virus végétaux mutants menaçaient le monde de famine. En deux mille trente-quatre, l'intelligence artificielle Bio-Sentinel a isolé les plants infectés et synthétisé des bio-antidotes en temps réel. De menace numérique, l'IA est devenue la gardienne de nos réserves alimentaires.",
  },
  {
    id: 'neurovox', cat: 'Médecine', icon: 'brain', color: '#c98bff', exhibit: 'transformer',
    title: "L'interface Neuro-Vox rend la parole à ceux que la catastrophe avait réduits au silence",
    lead: "Lien neuronal crânien non invasif, le Neuro-Vox lit les signaux du cortex de la parole et traduit la pensée en une voix de synthèse naturelle, sans un mot ni un mouvement.",
    stats: [['Patients équipés', 0, 12000, '', 0], ['Mots par minute', 0, 150, '', 0]],
    script: "Pièce zéro trois C : l'interface Neuro-Vox. Les séismes et les retombées toxiques avaient laissé des milliers de survivants paralysés et privés de voix. Depuis deux mille trente-six, ce pont neuronal traduit leur pensée en parole. Un lien humain retrouvé.",
  },
  {
    id: 'aether', cat: 'Espace', icon: 'rocket', color: '#ffb347', exhibit: 'artemis',
    title: "Le convoi Aether : les navettes de l'exode relient l'orbite et la Lune",
    lead: "Depuis 2039, des vaisseaux à propulsion nucléaire thermique transportent scientifiques, ressources et civils entre les stations en orbite basse et les premiers habitats lunaires (Ra7alet lel Fadha2).",
    stats: [['Liaisons Terre–Lune par mois', 0, 30, '', 0], ['Habitats lunaires pressurisés', 0, 6, '', 0]],
    script: "Pièce zéro trois B : le convoi Aether. La croûte terrestre restant instable, regarder vers le ciel est devenu une nécessité. Depuis deux mille trente-neuf, des navettes à propulsion nucléaire thermique relient l'orbite basse et les habitats lunaires. C'est la naissance d'une civilisation multiplanétaire.",
  },
  {
    id: 'atlantique', cat: 'Planète', icon: 'waves', color: '#2ad4c9', exhibit: 'hautemer',
    title: 'La cité Atlantique, première métropole abyssale, abrite 500 000 habitants',
    lead: "Achevée en 2044, ancrée au fond de l'Atlantique et alimentée par la géothermie et des turbines marémotrices, la Nouvelle Atlantique prouve que la vie prospère sous la mer pendant que la surface guérit.",
    stats: [['Habitants', 0, 500000, '', 0], ['Énergie géothermique et marémotrice', 0, 100, ' %', 0]],
    script: "Pièce zéro trois D : la cité Atlantique. Face à la montée des eaux et à l'affaissement des côtes, l'humanité a cessé de combattre l'océan pour s'installer sous sa surface. Ses biodômes abritent aujourd'hui plus de cinq cent mille habitants.",
  },
  {
    id: 'nuit', cat: 'Culture', icon: 'party-popper', color: '#4f8cff', exhibit: 'nuitinfo',
    title: "La Nuit de l'Info fête sa 40e édition",
    lead: "De 16h39 à 8h01, des milliers de Nuitudiants codent cette nuit pour une planète qui se reconstruit. Le sujet de 2046 ? « Imaginez 2066 ».",
    stats: [['Éditions', 20, 40, '', 0], ['Villes participantes', 40, 210, '', 0]],
    script: "Et pour terminer ce journal : ce soir, la Nuit de l'Info fête sa quarantième édition. On raconte que tout a commencé par un musée imaginé une nuit de décembre deux mille vingt-six, pour se souvenir de ce que l'humanité avait réussi avant la grande rupture.",
  },
];

export const TICKER = [
  'EN DIRECT de 2046',
  'Mémoire : il y a 18 ans, les séismes de 2028 — 92 % des déplacés sont aujourd’hui relogés',
  'Agriculture : Bio-Sentinel signale zéro foyer de virus végétal mutant cette semaine',
  'Espace : le convoi Aether ajoute une liaison quotidienne vers la Lune',
  'Mer : la cité Atlantique ouvre un quatrième biodôme',
  'Santé : le Neuro-Vox désormais remboursé dans 140 pays',
  "Rappel : ce journal est une fiction (récit d'anticipation) imaginée en 2026",
];
