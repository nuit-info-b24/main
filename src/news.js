// « Planète 2046 · Le Journal » — journal télévisé imaginaire, diffusé depuis le futur.
// FICTION assumée : chaque reportage est un souvenir du futur, inspiré de tendances réelles. — Licence MIT.

export const CHANNEL = { name: 'Planète 2046', show: 'Le Journal', anchor: 'Awa Ben Salah' };

// stat : [libellé, valeur 2026, valeur 2046, unité, décimales]
export const SEGMENTS = [
  {
    id: 'climat', cat: 'Climat', icon: 'thermometer', color: '#7ddc5a', exhibit: 'paris',
    title: 'Le CO₂ recule pour la cinquième année consécutive',
    lead: "Les stations de mesure confirment une baisse continue de la concentration de CO₂ dans l'atmosphère, une première depuis la révolution industrielle.",
    stats: [['CO₂ atmosphérique', 430, 398, ' ppm', 0], ['Électricité bas-carbone', 40, 96, ' %', 0]],
    script: "Bonsoir. C'est historique : pour la cinquième année consécutive, le dioxyde de carbone recule dans notre atmosphère. Les scientifiques parlent d'un tournant, vingt ans après les premiers grands engagements climatiques.",
  },
  {
    id: 'oceans', cat: 'Océans', icon: 'waves', color: '#2ad4c9', exhibit: 'hautemer',
    title: 'Le dernier vortex de plastique du Pacifique a disparu',
    lead: "Grâce aux enzymes dévoreuses de plastique et aux données de millions de surfeurs sentinelles, le « 7e continent » n'est plus qu'un souvenir.",
    stats: [['Plastique flottant', 100, 3, ' %', 0], ['Surfeurs sentinelles', 0.02, 4.1, ' M', 1]],
    script: "Direction le Pacifique, où le dernier grand vortex de déchets plastiques a officiellement disparu. Une victoire rendue possible par la science, mais aussi par des millions de surfeurs qui, depuis vingt ans, signalent la pollution à chaque session.",
  },
  {
    id: 'espace', cat: 'Espace', icon: 'rocket', color: '#ffb347', exhibit: 'artemis',
    title: 'La base lunaire fête ses huit ans : 40 habitants en permanence',
    lead: "Au pôle sud de la Lune, la base accueille désormais scientifiques, ingénieurs… et une première promotion d'étudiants.",
    stats: [['Habitants sur la Lune', 0, 40, '', 0], ['Eau lunaire recyclée', 0, 98, ' %', 0]],
    script: "Dans l'espace, la première base lunaire permanente fête ses huit ans. Quarante personnes y vivent désormais, avec des systèmes de survie hérités des expéditions en conditions extrêmes sur Terre.",
  },
  {
    id: 'sante', cat: 'Santé', icon: 'heart-pulse', color: '#ff5c8a', exhibit: 'arnm',
    title: "Le paludisme officiellement éradiqué",
    lead: "Vaccins à ARN, moustiquaires connectées et surveillance par satellite : l'OMS déclare la fin d'une maladie qui tuait encore 600 000 personnes par an en 2026.",
    stats: [['Décès annuels', 600000, 0, '', 0], ['Pays touchés', 83, 0, '', 0]],
    script: "Grande nouvelle pour la santé mondiale : le paludisme est officiellement éradiqué. Il y a vingt ans, il tuait encore plus de six cent mille personnes chaque année.",
  },
  {
    id: 'energie', cat: 'Énergie', icon: 'zap', color: '#ffd34d', exhibit: 'renouvelables',
    title: 'Trente jours à 100 % renouvelable sur le réseau mondial',
    lead: "Les câbles intercontinentaux ont permis de partager le soleil : quand il fait nuit à Tunis, ce sont les panneaux d'Australie qui éclairent la ville.",
    stats: [['Jours 100 % renouvelable', 0, 30, '', 0], ['Câbles intercontinentaux', 2, 19, '', 0]],
    script: "Côté énergie, le réseau électrique mondial vient de tourner trente jours d'affilée sans aucune énergie fossile. Le soleil qui se couche d'un côté de la planète éclaire désormais la nuit de l'autre.",
  },
  {
    id: 'langues', cat: 'Société', icon: 'languages', color: '#c98bff', exhibit: 'transformer',
    title: '1 200 langues traduites, 80 langues menacées sauvées',
    lead: "Le traducteur universel libre et hors-ligne permet aux derniers locuteurs de transmettre leur langue aux nouvelles générations.",
    stats: [['Langues traduites', 250, 1200, '', 0], ['Langues sauvées', 0, 80, '', 0]],
    script: "Dans le monde des langues, le traducteur universel libre franchit le cap des mille deux cents langues. Mieux encore : quatre-vingts langues qui allaient disparaître sont de nouveau enseignées.",
  },
  {
    id: 'forets', cat: 'Nature', icon: 'trees', color: '#5fbf6a', exhibit: 'biodiversite',
    title: 'La Grande Muraille Verte achevée : le Sahel a reverdi',
    lead: "Lancé en 2007, le projet panafricain de reboisement relie désormais Dakar à Djibouti sur 8 000 kilomètres.",
    stats: [['Terres restaurées', 4, 100, ' M ha', 0], ['Emplois créés', 0.3, 10, ' M', 1]],
    script: "En Afrique, la Grande Muraille Verte est achevée. Huit mille kilomètres de terres restaurées, de Dakar à Djibouti, et des millions d'emplois pour les jeunes du Sahel.",
  },
  {
    id: 'coeur3d', cat: 'Médecine', icon: 'heart-pulse', color: '#ff5c8a', exhibit: 'ips',
    title: 'Les cœurs imprimés en 3D vident les listes d\'attente',
    lead: "Fabriqués à partir des propres cellules du patient, reprogrammées comme les cellules souches de 2007, ils ne sont jamais rejetés.",
    stats: [['Patients en attente de greffe', 3500, 40, '', 0], ['Rejets de greffe', 25, 0, ' %', 0]],
    script: "En médecine, les cœurs imprimés en 3D à partir des cellules du patient lui-même ont presque vidé les listes d'attente. Une révolution née des cellules souches reprogrammées de 2007.",
  },
  {
    id: 'nuit', cat: 'Culture', icon: 'party-popper', color: '#4f8cff', exhibit: 'nuitinfo',
    title: "La Nuit de l'Info fête sa 40e édition",
    lead: "De 16h39 à 8h01, des dizaines de milliers de Nuitudiants codent cette nuit pour la planète. Le sujet de 2046 ? « Imaginez 2066 ».",
    stats: [['Éditions', 20, 40, '', 0], ['Villes participantes', 40, 210, '', 0]],
    script: "Et pour terminer ce journal : ce soir, la Nuit de l'Info fête sa quarantième édition. Des dizaines de milliers d'étudiants codent jusqu'au petit matin. On raconte que tout a commencé par un musée imaginé une nuit de décembre deux mille vingt-six. Excellente soirée, et à demain, depuis le futur.",
  },
];

export const TICKER = [
  'EN DIRECT de 2046',
  'Météo : 18 °C à Tunis, ciel dégagé, air pur — indice de qualité 9/10',
  'Transports : le train à hydrogène Paris–Dakar inauguré',
  'Sciences : premier vol habité vers Mars prévu en 2049',
  "Éducation : l'accès à Internet atteint 100 % de la population mondiale",
  'Biodiversité : les baleines bleues dépassent 50 000 individus',
  'Rappel : ce journal est une fiction imaginée en 2026',
];
