/**
 * Données migrées depuis le Google Sheet « Wonderfools - Musculation » (onglet Dos)
 * + Fiches techniques hors-ligne complètes pour chacun des 38 exercices.
 *
 * Particularités gérées :
 * - Charges assistées négatives (Chin assist, Dips assist) : isAssisted = true
 *   (moins d'assistance, ex. -27 kg -> -23 kg, est reconnu comme une progression).
 * - Poids à vide machine (Leg press tête en bas : 75 kg à vide) : emptyWeightKg = 75.
 * - Anomalies nettoyées : virgules françaises converties en points, dates normalisées
 *   en YYYY-MM-DD (années manquantes déduites de la ligne correspondante), et "28:-"
 *   sur Prone leg curl (David) converti en 28 kg (modifiable dans l'app).
 */

export const MUSCLE_GROUPS = {
  jambes: { id: "jambes", label: "Jambes & Fessiers", color: "#f59e0b" },
  dos: { id: "dos", label: "Dos", color: "#3b82f6" },
  pectoraux: { id: "pectoraux", label: "Pectoraux", color: "#ef4444" },
  epaules: { id: "epaules", label: "Épaules", color: "#a855f7" },
  bras: { id: "bras", label: "Bras", color: "#10b981" },
  abdos: { id: "abdos", label: "Abdos & Lombaires", color: "#ec4899" }
};

export const EQUIPMENT_LABELS = {
  machine: "Machine guidée",
  poulie: "Poulie / Câble",
  halteres: "Haltères",
  barre: "Barre / Libre",
  poids_corps: "Poids de corps / Assisté"
};

export const INITIAL_ATHLETES = [
  {
    id: "maeva",
    name: "Maëva",
    color: "#fb7185",
    accentSoft: "rgba(251, 113, 133, 0.16)",
    avatarInitials: "MA",
    createdAt: "2025-09-01T00:00:00.000Z",
    updatedAt: "2026-12-03T00:00:00.000Z"
  },
  {
    id: "david",
    name: "David",
    color: "#38bdf8",
    accentSoft: "rgba(56, 189, 248, 0.16)",
    avatarInitials: "DA",
    createdAt: "2025-09-01T00:00:00.000Z",
    updatedAt: "2026-12-03T00:00:00.000Z"
  }
];

export const SHEET_EXERCISES_SEED = [
  {
    id: "abdominal-crunch",
    name: "Abdominal Crunch",
    muscleGroup: "abdos",
    secondaryMuscles: ["Obliques"],
    equipment: "machine",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Règle le siège pour que l'axe de rotation de la machine soit aligné avec le bas de ton sternum.",
      execution: "Enroule la colonne vertébrale en expirant fort à la descente, sans tirer avec les bras. Contrôle la remontée sur 2-3 secondes.",
      mistakes: "Tirer avec les hanches (fléchisseurs) au lieu d'enrouler les côtes vers le bassin, ou claquer les plaques en haut.",
      progression: "Vise 12 à 20 reps propres avec 1 seconde de contraction en bas avant d'ajouter +2,5 ou +5 kg."
    },
    initialPR: {
      maeva: null,
      david: { weightKg: 77, date: null }
    }
  },
  {
    id: "arm-curl",
    name: "Arm curl",
    muscleGroup: "bras",
    secondaryMuscles: ["Brachial", "Avant-bras"],
    equipment: "machine",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Ajuste la hauteur du siège pour que les aisselles reposent confortablement en haut du pupitre et les coudes soient alignés avec l'axe.",
      execution: "Monte en gardant les coudes collés au coussin, contracte fort les biceps en haut puis freine la descente presque jusqu'à l'extension complète.",
      mistakes: "Décoller les coudes, casser les poignets vers l'arrière ou donner un coup de buste au démarrage.",
      progression: "Ajoute des petites incrémentations (+1,25 à +2,5 kg) dès que tu valides 3×12 sans tricher."
    },
    initialPR: {
      maeva: { weightKg: 11.3, date: "2026-05-09" },
      david: { weightKg: 32, date: "2026-05-09" }
    }
  },
  {
    id: "banc-lombaire",
    name: "Banc lombaire",
    muscleGroup: "abdos",
    secondaryMuscles: ["Ischio-jambiers", "Fessiers"],
    equipment: "poids_corps",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Place le coussin juste sous les os des hanches (crêtes iliaques) pour permettre au bassin de pivoter librement.",
      execution: "Descends buste droit (ou léger enroulement contrôlé), puis remonte jusqu'à l'alignement corps-jambes en serrant les fessiers et les lombaires.",
      mistakes: "Faire une hyper-extension excessive du bas du dos en haut du mouvement ou balancer le disque tenu contre la poitrine.",
      progression: "Tiens un disque ou un haltère contre la poitrine (ou bras tendus pour plus de difficulté) et progresse en 3×12-15."
    },
    initialPR: {
      maeva: { weightKg: 20, date: "2026-11-12" },
      david: { weightKg: 24, date: "2026-11-12" }
    }
  },
  {
    id: "chin-assist",
    name: "Chin assist",
    muscleGroup: "dos",
    secondaryMuscles: ["Biceps", "Grand dorsal", "Rhomboïdes"],
    equipment: "poids_corps",
    isAssisted: true,
    emptyWeightKg: 0,
    tips: {
      setup: "Sélectionne le contrepoids d'assistance (noté en négatif : moins c'est négatif, plus tu soulèves ton propre poids). Prise supination largeur d'épaules.",
      execution: "Abaisse d'abord les omoplates puis tire la poitrine vers les poignées. Descends lentement jusqu'à tendre presque complètement les bras.",
      mistakes: "Enrouler les épaules vers l'avant en haut ou rebondir sur la plateforme à genoux.",
      progression: "Dès que tu valides 3×10 propres, retire 2 à 5 kg d'assistance (ex. -27 kg → -23 kg → -18 kg) jusqu'à 0 kg (tractions libres) !"
    },
    initialPR: {
      maeva: { weightKg: -27, date: "2026-01-22" },
      david: { weightKg: -23, date: "2025-12-23" }
    }
  },
  {
    id: "converging-chest-press",
    name: "Converging Chest press",
    muscleGroup: "pectoraux",
    secondaryMuscles: ["Triceps", "Deltoïdes antérieurs"],
    equipment: "machine",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Règle le siège pour que les poignées arrivent au niveau du milieu/bas des pectoraux. Omoplates serrées et collées au dossier.",
      execution: "Pousse en suivant la trajectoire convergente de la machine jusqu'à contracter les pectoraux, puis redescends sur 2-3 s jusqu'à sentir l'étirement.",
      mistakes: "Décoller les épaules du dossier en fin de poussée ou ouvrir les coudes à 90° (garde ~45-60°).",
      progression: "Double progression 8-12 reps : monte la charge de +2,5 kg dès que toutes tes séries atteignent 12 reps."
    },
    initialPR: {
      maeva: { weightKg: 14, date: "2026-06-08" },
      david: { weightKg: 45, date: null }
    }
  },
  {
    id: "converging-shoulder-press",
    name: "Converging shoulder press",
    muscleGroup: "epaules",
    secondaryMuscles: ["Triceps", "Trapèzes supérieurs"],
    equipment: "machine",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Ajuste le siège pour que les poignées démarrent au niveau des oreilles/épaules. Plaque bien le dos et gaine les abdos.",
      execution: "Pousse verticalement sans verrouiller brutalement les coudes, puis redescends doucement sous contrôle.",
      mistakes: "Cambrer exagérément le bas du dos pour compenser une charge trop lourde.",
      progression: "Les épaules progressent par petits paliers (+1,25 à +2,5 kg) : valide d'abord 3×10-12 propres."
    },
    initialPR: {
      maeva: { weightKg: 14, date: "2026-05-09" },
      david: { weightKg: 32, date: "2026-05-09" }
    }
  },
  {
    id: "curl-poulie",
    name: "Curl poulie",
    muscleGroup: "bras",
    secondaryMuscles: ["Avant-bras"],
    equipment: "poulie",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Poulie basse avec barre droite, EZ ou corde. Fais un petit pas en arrière pour garder une tension continue dès le bas.",
      execution: "Garde les coudes légèrement en avant des côtes et fléchis les avant-bras sans balancer le buste. Contraction de 1 s en haut.",
      mistakes: "Utiliser l'élan du dos ou remonter les coudes trop haut (ce qui transfère la charge sur l'épaule).",
      progression: "Profite de la tension continue en visant 10-15 reps contrôlées avant d'augmenter d'un cran."
    },
    initialPR: {
      maeva: { weightKg: 18, date: "2026-01-02" },
      david: { weightKg: 32, date: "2026-01-02" }
    }
  },
  {
    id: "deadlift",
    name: "Deadlift",
    muscleGroup: "jambes",
    secondaryMuscles: ["Ischio-jambiers", "Fessiers", "Dos", "Lombaires"],
    equipment: "barre",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Pieds largeur de hanches, barre au-dessus du milieu du pied. Tibias proches de la barre, dos neutre, épaules engagées (« casse la barre »).",
      execution: "Prends la tension dans la barre avant de décoller, pousse le sol avec les jambes puis verrouille les hanches en contractant les fessiers.",
      mistakes: "Arrondir le bas du dos au départ, éloigner la barre des tibias ou tirer avec les bras.",
      progression: "Travaille en séries de 5 à 8 reps propres (temps de repos 2-3 min) et ajoute +2,5 à +5 kg par palier."
    },
    initialPR: {
      maeva: { weightKg: 10, date: "2026-02-04" },
      david: null
    }
  },
  {
    id: "developpe-militaire",
    name: "Développé militaire",
    muscleGroup: "epaules",
    secondaryMuscles: ["Triceps", "Gainage", "Haut des pectoraux"],
    equipment: "barre",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Debout ou assis, prise légèrement plus large que les épaules, avant-bras bien verticaux sous la barre. Fessiers et abdos serrés.",
      execution: "Pousse la barre en ligne droite en reculant légèrement le menton, puis passe la tête « à travers la fenêtre » en haut.",
      mistakes: "Casser les poignets en arrière ou cambrer excessivement les lombaires.",
      progression: "Exercice roi de force d'épaules : micro-charges (+1 à +2,5 kg) en format 4×6-8 ou 3×8-10."
    },
    initialPR: {
      maeva: { weightKg: 16, date: "2026-08-31" },
      david: { weightKg: 40, date: "2026-08-02" }
    }
  },
  {
    id: "dips-assist",
    name: "Dips assist",
    muscleGroup: "pectoraux",
    secondaryMuscles: ["Triceps", "Deltoïdes antérieurs"],
    equipment: "poids_corps",
    isAssisted: true,
    emptyWeightKg: 0,
    tips: {
      setup: "Charge d'assistance notée en négatif (moins négatif = plus dur). Penche légèrement le buste en avant pour cibler les pectoraux, ou reste droit pour les triceps.",
      execution: "Descends jusqu'à ce que les bras soient parallèles au sol (sans douleur d'épaule), puis pousse fermement vers le haut.",
      mistakes: "Descendre trop bas épaules enroulées ou hausser les épaules vers les oreilles.",
      progression: "Réduis l'assistance de 2 à 5 kg dès que tu enchaînes 3×10-12 fluides."
    },
    initialPR: {
      maeva: { weightKg: -27, date: "2025-09-28" },
      david: null
    }
  },
  {
    id: "diverging-seated-row",
    name: "Diverging seated row",
    muscleGroup: "dos",
    secondaryMuscles: ["Rhomboïdes", "Trapèzes moyens", "Biceps", "Arrière d'épaule"],
    equipment: "machine",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Règle le coussin thoracique pour pouvoir saisir les poignées bras tendus avec un léger étirement du dos, poitrine collée au pad.",
      execution: "Tire les coudes vers l'arrière en serrant les omoplates en fin de mouvement (pause 1 s), puis laisse les épaules s'étirer devant en contrôlant.",
      mistakes: "Décoller la poitrine du coussin pour tricher ou tirer avec les trapèzes supérieurs (épaules haussées).",
      progression: "Tu peux travailler en bilatéral ou unilatéral pour corriger un déséquilibre. Vise 3×10-12 avant d'augmenter."
    },
    initialPR: {
      maeva: { weightKg: 23, date: "2026-05-24" },
      david: { weightKg: 41, date: "2026-05-24" }
    }
  },
  {
    id: "diverging-lat-pulldown",
    name: "Diverging lat pulldown",
    muscleGroup: "dos",
    secondaryMuscles: ["Grand dorsal", "Biceps", "Grand rond"],
    equipment: "machine",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Bloque fermement les cuisses sous les boudins. Poitrine sortie, légère inclinaison du buste vers l'arrière.",
      execution: "Initie le tirage en abaissant les épaules, puis amène les coudes vers les hanches en suivant l'arc divergent.",
      mistakes: "Tirer uniquement avec les bras en gardant les omoplates bloquées en haut.",
      progression: "Utilise des sangles si la poigne fatigue avant le dos, et progresse en 8-12 reps."
    },
    initialPR: {
      maeva: { weightKg: 32, date: "2026-03-30" },
      david: { weightKg: 45, date: null }
    }
  },
  {
    id: "hack-squat",
    name: "Hack squat",
    muscleGroup: "jambes",
    secondaryMuscles: ["Quadriceps", "Fessiers", "Adducteurs"],
    equipment: "machine",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Dos et bassin fermement plaqués contre le dossier. Pieds plutôt bas sur le plateau pour cibler les quadriceps, ou plus haut pour les fessiers.",
      execution: "Descends lentement (3 s) le plus bas possible sans décoller les talons ni le bas du dos, puis pousse fort à travers tout le pied.",
      mistakes: "Décoller le bas du dos en bas du squat, rentrer les genoux vers l'intérieur ou verrouiller brutalement les genoux en haut.",
      progression: "Mouvement ultra-sûr pour la surcharge progressive : ajoute +2,5 à +5 kg dès que tu valides 3×10 propres."
    },
    initialPR: {
      maeva: { weightKg: 112.6, date: "2026-01-04" },
      david: { weightKg: 112.6, date: "2026-01-04" }
    }
  },
  {
    id: "hammer-curl",
    name: "Hammer curl",
    muscleGroup: "bras",
    secondaryMuscles: ["Brachial", "Brachio-radial", "Avant-bras"],
    equipment: "halteres",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Debout ou assis, haltères en prise neutre (pouces vers le haut), épaules basses et coudes le long du corps.",
      execution: "Monte les haltères vers les épaules sans pivoter les poignets, marque un temps d'arrêt puis redescends doucement.",
      mistakes: "Balancer le buste d'avant en arrière ou laisser les coudes reculer à la montée.",
      progression: "Note la charge de manière cohérente (total paire ou par haltère — garde la même convention que le Sheet !)."
    },
    initialPR: {
      maeva: { weightKg: 16, date: null },
      david: { weightKg: 24, date: "2026-01-02" }
    }
  },
  {
    id: "hip-abduction",
    name: "Hip abduction",
    muscleGroup: "jambes",
    secondaryMuscles: ["Moyen fessier", "Petit fessier"],
    equipment: "machine",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Règle l'amplitude de départ pour un bon étirement. Dos droit ou légèrement penché vers l'avant (selon ton ressenti sur le moyen fessier).",
      execution: "Écarte les genoux de façon fluide, marque 1 seconde d'isométrie en ouverture maximale puis reviens lentement.",
      mistakes: "Donner des à-coups rapides sans tenir la contraction ou laisser les plaques claquer au retour.",
      progression: "Les fessiers répondent très bien aux séries longues (12-20 reps) avec tempo contrôlé."
    },
    initialPR: {
      maeva: { weightKg: 60, date: "2026-07-29" },
      david: { weightKg: 100, date: "2026-06-21" }
    }
  },
  {
    id: "hip-adduction",
    name: "Hip adduction",
    muscleGroup: "jambes",
    secondaryMuscles: ["Adducteurs", "Stabilisation du squat"],
    equipment: "machine",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Règle l'angle d'ouverture sur un étirement confortable mais jamais douloureux à l'aine. Bassin bien calé au fond du siège.",
      execution: "Serre les cuisses de façon contrôlée jusqu'à fermer complètement, puis contrôle la phase d'ouverture sur 3 secondes.",
      mistakes: "Partir avec une ouverture trop extrême à froid ou rebondir en fin d'étirement.",
      progression: "Fais toujours 1 série d'échauffement légère puis monte progressivement en 12-15 reps : ça protège les hanches et booste le squat !"
    },
    initialPR: {
      maeva: { weightKg: 50, date: "2026-05-31" },
      david: { weightKg: 104.6, date: "2026-01-07" }
    }
  },
  {
    id: "hip-thrust",
    name: "Hip thrust",
    muscleGroup: "jambes",
    secondaryMuscles: ["Grand fessier", "Ischio-jambiers"],
    equipment: "machine",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Omoplates appuyées sur le rebord du banc/dossier, coussin bien calé sur le pli des hanches. Tibias verticaux en position haute.",
      execution: "Pousse dans les talons, monte les hanches jusqu'à aligner épaules-hanches-genoux en rétroversion du bassin (menton rentré, regard devant).",
      mistakes: "Cambrer le bas du dos en haut au lieu de contracter les fessiers, ou regarder le plafond.",
      progression: "Marque 1-2 secondes en haut sur chaque rep : quand 3×12 passent aisément, ajoute +5 kg."
    },
    initialPR: {
      maeva: { weightKg: 47.7, date: "2026-05-25" },
      david: { weightKg: 77.7, date: "2026-08-14" }
    }
  },
  {
    id: "pec-fly",
    name: "Pec fly",
    muscleGroup: "pectoraux",
    secondaryMuscles: ["Deltoïdes antérieurs"],
    equipment: "machine",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Siège réglé pour que les bras soient légèrement sous la ligne des épaules. Omoplates serrées contre le dossier, coudes légèrement fléchis.",
      execution: "Rapproche les bras en pensant à « serrer les biceps l'un contre l'autre » plutôt que les mains. Étire lentement au retour.",
      mistakes: "Tendre les bras complètement (tension sur le coude) ou enrouler les épaules en avant.",
      progression: "Exercice d'isolation : privilégie 12-15 reps propres et une vraie brûlure plutôt que de sacrifier l'amplitude."
    },
    initialPR: {
      maeva: { weightKg: 32, date: null },
      david: { weightKg: 79, date: null }
    }
  },
  {
    id: "lat-pulldown",
    name: "Lat pulldown",
    muscleGroup: "dos",
    secondaryMuscles: ["Grand dorsal", "Biceps", "Rhomboïdes"],
    equipment: "poulie",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Genoux bien verrouillés sous les boudins. Prise légèrement plus large que les épaules, buste droit ou très légèrement incliné (15°).",
      execution: "Démarre par une dépression des omoplates puis tire les coudes vers le bas/l'avant jusqu'au haut de la poitrine.",
      mistakes: "Se pencher à 45° en arrière pour transformer le tirage vertical en tirage horizontal.",
      progression: "Vise 8-12 reps contrôlées avec étirement complet en haut avant de passer au cran supérieur."
    },
    initialPR: {
      maeva: { weightKg: 60, date: "2025-11-23" },
      david: { weightKg: 100, date: "2025-11-27" }
    }
  },
  {
    id: "lat-pulldown-barre",
    name: "Lat pulldown barre",
    muscleGroup: "dos",
    secondaryMuscles: ["Grand dorsal", "Biceps", "Trapèzes inférieurs"],
    equipment: "poulie",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Barre droite ou coudée à la poulie haute. Prise pronation ou supination selon la variante souhaitée, pouces au-dessus de la barre pour mieux sentir le dos.",
      execution: "Tire la barre vers les clavicules en sortant la poitrine, puis remonte lentement jusqu'à étirer complètement les dorsaux.",
      mistakes: "Tirer derrière la nuque (risque pour les épaules) ou balancer le torse.",
      progression: "Double progression 3×10-12 ; ajoute des sangles sur tes séries lourdes si les avant-bras limitent."
    },
    initialPR: {
      maeva: { weightKg: 39, date: "2026-08-02" },
      david: { weightKg: 59, date: "2026-04-15" }
    }
  },
  {
    id: "leg-curl",
    name: "Leg curl",
    muscleGroup: "jambes",
    secondaryMuscles: ["Ischio-jambiers", "Mollets"],
    equipment: "machine",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Aligne l'articulation du genou exactement sur l'axe de pivot de la machine. Boudin posé juste au-dessus des chevilles.",
      execution: "Fléchis les jambes à fond, contracte 1 s, puis freine la phase d'extension sur 3 secondes.",
      mistakes: "Décoller le bassin ou raccourcir la fin du mouvement.",
      progression: "Super en 3×10-15 ; les ischios gagnent vite en force avec des descentes lentes."
    },
    initialPR: {
      maeva: { weightKg: 25, date: null },
      david: null
    }
  },
  {
    id: "leg-extension",
    name: "Leg extension",
    muscleGroup: "jambes",
    secondaryMuscles: ["Quadriceps (droit fémoral)"],
    equipment: "machine",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Recule ou avance le dossier pour que le creux du genou affleure le siège et soit aligné avec l'axe. Boudin sur le bas du tibia.",
      execution: "Tends les jambes de façon fluide jusqu'en haut, marque une micro-pause contractée, puis redescends doucement.",
      mistakes: "Donner un coup de pied explosif en bas ou décoller les fesses du siège (tiens bien les poignées latérales).",
      progression: "Travaille en 12-15 reps propres pour préserver les genoux tout en maximisant l'hypertrophie."
    },
    initialPR: {
      maeva: { weightKg: 55, date: "2026-05-25" },
      david: { weightKg: 79, date: "2025-12-21" }
    }
  },
  {
    id: "leg-press",
    name: "Leg press",
    muscleGroup: "jambes",
    secondaryMuscles: ["Quadriceps", "Fessiers", "Adducteurs"],
    equipment: "machine",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Pieds largeur d'épaules, pointes légèrement ouvertes. Bas du dos et fesses collés au siège pendant toute la série.",
      execution: "Descends jusqu'à ce que les genoux soient bien fléchis sans que le bassin ne s'enroule, puis repousse sans verrouiller à bloc.",
      mistakes: "Verrouiller complètement les genoux en haut (hyper-extension) ou décoller le sacrum en bas.",
      progression: "Ajoute +5 à +10 kg dès que tu valides 3×12 avec une amplitude complète."
    },
    initialPR: {
      maeva: { weightKg: 86, date: "2026-04-12" },
      david: { weightKg: 113, date: "2026-04-25" }
    }
  },
  {
    id: "leg-press-tete-en-bas",
    name: "Leg press tête en bas (75 kg à vide)",
    muscleGroup: "jambes",
    secondaryMuscles: ["Quadriceps", "Fessiers", "Ischio-jambiers"],
    equipment: "machine",
    isAssisted: false,
    emptyWeightKg: 75,
    tips: {
      setup: "Pense à compter le chariot de 75 kg à vide dans ta charge totale (comme dans le Sheet). Règle toujours les butées de sécurité avant de charger lourd !",
      execution: "Déverrouille les poignées, descends sous contrôle profond (sans décoller les fesses), puis pousse avec toute la plante du pied.",
      mistakes: "Oublier les sécurités, pousser avec les mains sur les genoux ou claquer les genoux verrouillés en haut.",
      progression: "Charge lourde par excellence : +5 à +10 kg par palier en 8-12 reps (repos 2 à 3 min)."
    },
    initialPR: {
      maeva: { weightKg: 215, date: "2026-05-25" },
      david: { weightKg: 235, date: "2026-05-25" }
    }
  },
  {
    id: "perfect-squat",
    name: "Perfect squat",
    muscleGroup: "jambes",
    secondaryMuscles: ["Quadriceps", "Fessiers", "Gainage"],
    equipment: "machine",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Épaules bien calées sous les pads, pieds légèrement avancés pour protéger les genoux et descendre profondément.",
      execution: "Inspire et gaine avant la descente, casse la parallèle en contrôlant, puis remonte en gardant les genoux alignés avec les orteils.",
      mistakes: "Laisser les genoux rentrer vers l'intérieur (valgus) ou rebondir brutalement en bas.",
      progression: "Idéal pour charger en toute confiance : vise 4×8-10 reps et ajoute +2,5 à +5 kg par palier."
    },
    initialPR: {
      maeva: { weightKg: 55.4, date: "2026-01-07" },
      david: { weightKg: 82.9, date: "2026-04-25" }
    }
  },
  {
    id: "prone-leg-curl",
    name: "Prone leg curl",
    muscleGroup: "jambes",
    secondaryMuscles: ["Ischio-jambiers", "Mollets"],
    equipment: "machine",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Allongé sur le ventre, genoux juste au bord du banc alignés avec l'axe. Plaque fermement les hanches dans le coussin.",
      execution: "Ramène les talons vers les fessiers en contractant les abdos et fessiers pour empêcher le bassin de se soulever.",
      mistakes: "Soulever les hanches à chaque rep (ce qui sollicite les lombaires à la place des ischios).",
      progression: "Garde la pointe de pied légèrement flexée ou neutre, progresse sur 3×10-12."
    },
    initialPR: {
      maeva: { weightKg: 23, date: "2026-08-14" },
      david: { weightKg: 28, date: null }
    }
  },
  {
    id: "rear-delt",
    name: "Rear delt",
    muscleGroup: "epaules",
    secondaryMuscles: ["Deltoïdes postérieurs", "Rhomboïdes", "Trapèzes moyens"],
    equipment: "machine",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Face au dossier du pec-deck inversé, poignées réglées vers l'intérieur, siège ajusté pour que les bras soient à hauteur d'épaules.",
      execution: "Ouvre les bras en demi-cercle en pensant à « pousser les mains vers les murs latéraux » plutôt que de serrer les omoplates à fond.",
      mistakes: "Hausser les épaules ou charger trop lourd et tout faire avec les trapèzes.",
      progression: "Muscle postural clé ! Travaille en séries de 12-20 reps propres."
    },
    initialPR: {
      maeva: { weightKg: 25, date: null },
      david: { weightKg: 52, date: null }
    }
  },
  {
    id: "rotary-torso",
    name: "Rotary Torso",
    muscleGroup: "abdos",
    secondaryMuscles: ["Obliques internes & externes", "Gainage profond"],
    equipment: "machine",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Fixe bien le haut du buste (ou les genoux selon le modèle) et règle l'angle de départ sans forcer sur les lombaires.",
      execution: "Pivote lentement en expirant et en gardant la colonne allongée (ne t'affaisse pas). Fais exactement le même nombre de reps à gauche et à droite.",
      mistakes: "Utiliser l'élan rapide ou tordre les lombaires en fin d'amplitude.",
      progression: "Travaille en 3×12-15 de chaque côté avec contrôle total avant d'ajouter une plaque."
    },
    initialPR: {
      maeva: { weightKg: 27, date: null },
      david: { weightKg: 50, date: null }
    }
  },
  {
    id: "seated-dip",
    name: "Seated dip",
    muscleGroup: "bras",
    secondaryMuscles: ["Triceps", "Bas des pectoraux", "Deltoïdes antérieurs"],
    equipment: "machine",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Siège réglé pour démarrer les coudes vers 90° sans que les épaules ne montent aux oreilles. Attache la ceinture si la charge dépasse ton poids.",
      execution: "Pousse les poignées vers le bas en gardant les coudes près du corps, contracte fort les triceps en bas puis remonte lentement.",
      mistakes: "Laisser les épaules monter à la remontée ou écarter excessivement les coudes.",
      progression: "Excellent exercice de surcharge pour les triceps : vise 3×10-12 avant de monter."
    },
    initialPR: {
      maeva: { weightKg: 23, date: "2026-06-30" },
      david: null
    }
  },
  {
    id: "seated-leg-curl",
    name: "Seated leg curl",
    muscleGroup: "jambes",
    secondaryMuscles: ["Ischio-jambiers"],
    equipment: "machine",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "C'est l'un des meilleurs exercices d'ischios (position étirée à la hanche) ! Plaque fermement le boudin supérieur sur tes cuisses et aligne le genou avec l'axe.",
      execution: "Ramène les talons loin sous le siège, marque 1 s en bas, puis remonte sur 3 secondes jusqu'à l'étirement complet.",
      mistakes: "Ne pas assez serrer le coussin des cuisses (ce qui fait bouger les genoux).",
      progression: "Vise 3×10-15 ; progresse régulièrement par petits paliers."
    },
    initialPR: {
      maeva: { weightKg: 25, date: null },
      david: { weightKg: 39, date: null }
    }
  },
  {
    id: "seated-row",
    name: "Seated row",
    muscleGroup: "dos",
    secondaryMuscles: ["Grand dorsal", "Trapèzes moyens", "Rhomboïdes", "Biceps"],
    equipment: "poulie",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Genoux légèrement fléchis, dos neutre et poitrine haute. Saisis la poignée neutre (V-bar) ou barre large.",
      execution: "Tire la poignée vers le bas du sternum/nombril en gardant les coudes proches du corps et en serrant les omoplates, puis laisse revenir avec contrôle.",
      mistakes: "Se balancer excessivement d'avant en arrière (le buste doit rester presque fixe).",
      progression: "Série de travail 3-4×8-12 ; ajoute +2,5 à +5 kg dès que tu tiens 1 s de pause en fin de tirage."
    },
    initialPR: {
      maeva: { weightKg: 45, date: "2026-06-08" },
      david: { weightKg: 66, date: "2026-05-09" }
    }
  },
  {
    id: "seated-triceps-press",
    name: "Seated triceps press",
    muscleGroup: "bras",
    secondaryMuscles: ["Triceps (vaste latéral & long)"],
    equipment: "machine",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Dos bien appuyé contre le dossier, coudes alignés et près du buste.",
      execution: "Pousse fermement jusqu'à l'extension complète des triceps, puis contrôle la remontée sans relâcher la tension.",
      mistakes: "Écarter les coudes ou décoller le buste du dossier sur les dernières reps.",
      progression: "Vise 3×10-12 avant de monter d'un palier."
    },
    initialPR: {
      maeva: { weightKg: 27, date: null },
      david: { weightKg: 52.3, date: null }
    }
  },
  {
    id: "shoulder-press",
    name: "Shoulder Press",
    muscleGroup: "epaules",
    secondaryMuscles: ["Deltoïdes antérieurs & moyens", "Triceps"],
    equipment: "machine",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Poignées au niveau des épaules/menton, dos plaqué au dossier, pieds bien ancrés au sol.",
      execution: "Pousse de manière fluide au-dessus de la tête en gardant les coudes légèrement en avant du plan des épaules (plan scapulaire ~30°).",
      mistakes: "Claquer les poids en bas ou avancer la tête vers l'avant.",
      progression: "Progresse par petits incréments (+1,25 à +2,5 kg) sur 3×8-12."
    },
    initialPR: {
      maeva: { weightKg: 15, date: "2026-06-01" },
      david: { weightKg: 32, date: "2026-04-15" }
    }
  },
  {
    id: "skull-crusher",
    name: "Skull crusher",
    muscleGroup: "bras",
    secondaryMuscles: ["Triceps (longue portion)"],
    equipment: "barre",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Allongé sur banc plat avec barre EZ ou haltères. Incline légèrement les bras vers l'arrière (au-delà de la verticale) pour garder une tension constante.",
      execution: "Fléchis uniquement les coudes en amenant la barre derrière la tête/front, puis tends les bras en contractant les triceps.",
      mistakes: "Écarter les coudes ou descendre trop vite (attention aux tendons du coude !).",
      progression: "Échauffe bien les coudes avant, puis travaille en 3×10-15 propres."
    },
    initialPR: {
      maeva: { weightKg: 8, date: null },
      david: { weightKg: 18, date: null }
    }
  },
  {
    id: "supine-press",
    name: "Supine press",
    muscleGroup: "pectoraux",
    secondaryMuscles: ["Triceps", "Deltoïdes antérieurs"],
    equipment: "machine",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Allongé sur le dossier, omoplates serrées et abaissées, pieds bien stables au sol. Poignées alignées avec le milieu de la poitrine.",
      execution: "Pousse explosivement puis freine la descente sur 2-3 s jusqu'à sentir un bel étirement des pectoraux.",
      mistakes: "Rebondir en bas ou décoller les fesses du banc.",
      progression: "Excellent équivalent guidé du développé couché : vise 4×8-10 et ajoute +2,5 kg dès que validé."
    },
    initialPR: {
      maeva: { weightKg: 14.5, date: null },
      david: { weightKg: 69, date: null }
    }
  },
  {
    id: "triceps-bench",
    name: "Triceps bench",
    muscleGroup: "bras",
    secondaryMuscles: ["Triceps", "Deltoïdes antérieurs"],
    equipment: "poids_corps",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Mains posées sur le bord du banc largeur d'épaules, dos très proche du banc, épaules basses et ouvertes (pas enroulées).",
      execution: "Descends jusqu'à ~90° de flexion de coude en gardant les coudes pointés vers l'arrière, puis pousse pour tendre les bras.",
      mistakes: "S'éloigner du banc ou descendre trop bas (stress excessif sur l'avant de l'épaule).",
      progression: "Place un disque sur les cuisses pour charger progressivement en 3×12-15."
    },
    initialPR: {
      maeva: { weightKg: 10, date: null },
      david: { weightKg: 16, date: null }
    }
  },
  {
    id: "triceps-poulie",
    name: "Triceps poulie",
    muscleGroup: "bras",
    secondaryMuscles: ["Triceps"],
    equipment: "poulie",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Face à la poulie haute (corde ou barre V). Légère inclinaison du buste, coudes verrouillés près des côtes.",
      execution: "Pousse vers le bas jusqu'à l'extension complète (si corde : écarte légèrement les mains en bas), puis remonte lentement jusqu'à 90-110°.",
      mistakes: "Laisser les coudes bouger d'avant en arrière ou s'appuyer avec tout le poids du corps.",
      progression: "Très efficace en 3-4×12-15 avec 1 seconde de contraction en bas."
    },
    initialPR: {
      maeva: { weightKg: 18, date: "2026-05-24" },
      david: { weightKg: 50, date: "2026-11-12" }
    }
  },
  {
    id: "vertical-traction",
    name: "Vertical traction",
    muscleGroup: "dos",
    secondaryMuscles: ["Grand dorsal", "Biceps", "Rhomboïdes"],
    equipment: "machine",
    isAssisted: false,
    emptyWeightKg: 0,
    tips: {
      setup: "Ajuste le siège pour saisir les poignées bras tendus avec un étirement franc du grand dorsal, poitrine haute.",
      execution: "Tire les coudes vers le bas et l'arrière en serrant le bas des omoplates, marque 1 s en bas puis remonte lentement.",
      mistakes: "Tirer en arrondissant le haut du dos ou s'aider d'un coup de hanche.",
      progression: "Parfait en début de séance dos (4×8-10) ou en finition contrôlée (3×12)."
    },
    initialPR: {
      maeva: null,
      david: { weightKg: 25, date: null }
    }
  }
];
