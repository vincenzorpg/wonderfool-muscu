/**
 * 6 programmes spécifiques construits sur mesure autour des 38 machines/exercices
 * de la salle Wonderfools. Tous sont modifiables et complétables par vos propres programmes.
 */
export const PRESET_PROGRAMS = [
  {
    id: "prog-ppl",
    name: "Push / Pull / Legs (PPL)",
    category: "ppl",
    description: "L'équilibre idéal sur 3 à 6 jours : une séance Poussée (Pecs/Épaules/Triceps), une Tirage (Dos/Biceps) et une Jambes complètes.",
    daysPerWeek: 3,
    goal: "Hypertrophie & progression globale équilibrée",
    isPreset: true,
    updatedAt: "2026-12-03T00:00:00.000Z",
    sessions: [
      {
        id: "ppl-push",
        name: "Push — Pecs, Épaules & Triceps",
        focus: "Poussée haut du corps",
        exercises: [
          { exerciseId: "converging-chest-press", targetSets: 4, repRangeMin: 8, repRangeMax: 12, restSec: 120, incrementKg: 2.5 },
          { exerciseId: "converging-shoulder-press", targetSets: 3, repRangeMin: 8, repRangeMax: 12, restSec: 120, incrementKg: 2.5 },
          { exerciseId: "pec-fly", targetSets: 3, repRangeMin: 12, repRangeMax: 15, restSec: 90, incrementKg: 2.5 },
          { exerciseId: "dips-assist", targetSets: 3, repRangeMin: 8, repRangeMax: 12, restSec: 90, incrementKg: 2.5 },
          { exerciseId: "triceps-poulie", targetSets: 3, repRangeMin: 12, repRangeMax: 15, restSec: 75, incrementKg: 2.5 }
        ]
      },
      {
        id: "ppl-pull",
        name: "Pull — Dos, Arrière d'épaule & Biceps",
        focus: "Tirage vertical & horizontal",
        exercises: [
          { exerciseId: "lat-pulldown", targetSets: 4, repRangeMin: 8, repRangeMax: 12, restSec: 120, incrementKg: 2.5 },
          { exerciseId: "diverging-seated-row", targetSets: 4, repRangeMin: 8, repRangeMax: 12, restSec: 120, incrementKg: 2.5 },
          { exerciseId: "chin-assist", targetSets: 3, repRangeMin: 8, repRangeMax: 12, restSec: 120, incrementKg: 2.5 },
          { exerciseId: "rear-delt", targetSets: 3, repRangeMin: 12, repRangeMax: 16, restSec: 75, incrementKg: 2.5 },
          { exerciseId: "curl-poulie", targetSets: 3, repRangeMin: 10, repRangeMax: 14, restSec: 75, incrementKg: 2.5 },
          { exerciseId: "hammer-curl", targetSets: 3, repRangeMin: 10, repRangeMax: 14, restSec: 75, incrementKg: 2 }
        ]
      },
      {
        id: "ppl-legs",
        name: "Legs — Quadriceps, Ischios & Fessiers",
        focus: "Bas du corps complet + gainage",
        exercises: [
          { exerciseId: "hack-squat", targetSets: 4, repRangeMin: 8, repRangeMax: 12, restSec: 150, incrementKg: 5 },
          { exerciseId: "hip-thrust", targetSets: 4, repRangeMin: 8, repRangeMax: 12, restSec: 120, incrementKg: 5 },
          { exerciseId: "seated-leg-curl", targetSets: 3, repRangeMin: 10, repRangeMax: 15, restSec: 90, incrementKg: 2.5 },
          { exerciseId: "leg-extension", targetSets: 3, repRangeMin: 12, repRangeMax: 15, restSec: 90, incrementKg: 2.5 },
          { exerciseId: "hip-abduction", targetSets: 3, repRangeMin: 12, repRangeMax: 20, restSec: 75, incrementKg: 5 },
          { exerciseId: "abdominal-crunch", targetSets: 3, repRangeMin: 12, repRangeMax: 18, restSec: 60, incrementKg: 2.5 }
        ]
      }
    ]
  },
  {
    id: "prog-upper-lower",
    name: "Upper / Lower (4 jours)",
    category: "upper_lower",
    description: "Haut du corps et bas du corps en alternance (2× chaque par semaine) : fréquence optimale pour progresser vite sur les charges.",
    daysPerWeek: 4,
    goal: "Progression rapide force & volume",
    isPreset: true,
    updatedAt: "2026-12-03T00:00:00.000Z",
    sessions: [
      {
        id: "ul-upper-a",
        name: "Upper A — Focus Poussée & Tirage",
        focus: "Haut du corps polyarticulaire",
        exercises: [
          { exerciseId: "supine-press", targetSets: 4, repRangeMin: 6, repRangeMax: 10, restSec: 120, incrementKg: 2.5 },
          { exerciseId: "seated-row", targetSets: 4, repRangeMin: 8, repRangeMax: 12, restSec: 120, incrementKg: 2.5 },
          { exerciseId: "developpe-militaire", targetSets: 3, repRangeMin: 8, repRangeMax: 10, restSec: 120, incrementKg: 2 },
          { exerciseId: "lat-pulldown-barre", targetSets: 3, repRangeMin: 8, repRangeMax: 12, restSec: 90, incrementKg: 2.5 },
          { exerciseId: "arm-curl", targetSets: 3, repRangeMin: 10, repRangeMax: 14, restSec: 75, incrementKg: 1.5 },
          { exerciseId: "seated-triceps-press", targetSets: 3, repRangeMin: 10, repRangeMax: 14, restSec: 75, incrementKg: 2.5 }
        ]
      },
      {
        id: "ul-lower-a",
        name: "Lower A — Focus Quadriceps",
        focus: "Squat, Presse & Isolation",
        exercises: [
          { exerciseId: "perfect-squat", targetSets: 4, repRangeMin: 6, repRangeMax: 10, restSec: 150, incrementKg: 5 },
          { exerciseId: "leg-press-tete-en-bas", targetSets: 3, repRangeMin: 8, repRangeMax: 12, restSec: 150, incrementKg: 5 },
          { exerciseId: "leg-extension", targetSets: 3, repRangeMin: 12, repRangeMax: 15, restSec: 90, incrementKg: 2.5 },
          { exerciseId: "prone-leg-curl", targetSets: 3, repRangeMin: 10, repRangeMax: 14, restSec: 90, incrementKg: 2.5 },
          { exerciseId: "rotary-torso", targetSets: 3, repRangeMin: 12, repRangeMax: 15, restSec: 60, incrementKg: 2.5 }
        ]
      },
      {
        id: "ul-upper-b",
        name: "Upper B — Focus Dos & Épaules",
        focus: "Équilibre postural & bras",
        exercises: [
          { exerciseId: "diverging-lat-pulldown", targetSets: 4, repRangeMin: 8, repRangeMax: 12, restSec: 120, incrementKg: 2.5 },
          { exerciseId: "converging-chest-press", targetSets: 3, repRangeMin: 8, repRangeMax: 12, restSec: 120, incrementKg: 2.5 },
          { exerciseId: "diverging-seated-row", targetSets: 3, repRangeMin: 10, repRangeMax: 12, restSec: 90, incrementKg: 2.5 },
          { exerciseId: "shoulder-press", targetSets: 3, repRangeMin: 10, repRangeMax: 12, restSec: 90, incrementKg: 2 },
          { exerciseId: "rear-delt", targetSets: 3, repRangeMin: 12, repRangeMax: 16, restSec: 75, incrementKg: 2.5 },
          { exerciseId: "skull-crusher", targetSets: 3, repRangeMin: 10, repRangeMax: 14, restSec: 75, incrementKg: 2 }
        ]
      },
      {
        id: "ul-lower-b",
        name: "Lower B — Focus Chaîne Postérieure",
        focus: "Fessiers, Ischios & Lombaires",
        exercises: [
          { exerciseId: "hip-thrust", targetSets: 4, repRangeMin: 8, repRangeMax: 12, restSec: 120, incrementKg: 5 },
          { exerciseId: "deadlift", targetSets: 3, repRangeMin: 6, repRangeMax: 8, restSec: 150, incrementKg: 5 },
          { exerciseId: "seated-leg-curl", targetSets: 3, repRangeMin: 10, repRangeMax: 15, restSec: 90, incrementKg: 2.5 },
          { exerciseId: "hip-abduction", targetSets: 3, repRangeMin: 12, repRangeMax: 18, restSec: 75, incrementKg: 5 },
          { exerciseId: "hip-adduction", targetSets: 3, repRangeMin: 12, repRangeMax: 18, restSec: 75, incrementKg: 5 },
          { exerciseId: "banc-lombaire", targetSets: 3, repRangeMin: 12, repRangeMax: 15, restSec: 75, incrementKg: 2 }
        ]
      }
    ]
  },
  {
    id: "prog-full-body",
    name: "Full Body Duo (3 jours)",
    category: "full_body",
    description: "Idéal quand on a 2 à 3 séances par semaine : chaque séance travaille tout le corps en 55 minutes chrono.",
    daysPerWeek: 3,
    goal: "Efficacité maximale & régularité",
    isPreset: true,
    updatedAt: "2026-12-03T00:00:00.000Z",
    sessions: [
      {
        id: "fb-1",
        name: "Full Body 1",
        focus: "Hack squat, Pecs & Tirage vertical",
        exercises: [
          { exerciseId: "hack-squat", targetSets: 3, repRangeMin: 8, repRangeMax: 12, restSec: 120, incrementKg: 5 },
          { exerciseId: "converging-chest-press", targetSets: 3, repRangeMin: 8, repRangeMax: 12, restSec: 120, incrementKg: 2.5 },
          { exerciseId: "lat-pulldown", targetSets: 3, repRangeMin: 8, repRangeMax: 12, restSec: 120, incrementKg: 2.5 },
          { exerciseId: "converging-shoulder-press", targetSets: 3, repRangeMin: 10, repRangeMax: 12, restSec: 90, incrementKg: 2 },
          { exerciseId: "seated-leg-curl", targetSets: 3, repRangeMin: 10, repRangeMax: 15, restSec: 90, incrementKg: 2.5 },
          { exerciseId: "abdominal-crunch", targetSets: 3, repRangeMin: 12, repRangeMax: 18, restSec: 60, incrementKg: 2.5 }
        ]
      },
      {
        id: "fb-2",
        name: "Full Body 2",
        focus: "Hip Thrust, Dos épaisseur & Bras",
        exercises: [
          { exerciseId: "hip-thrust", targetSets: 3, repRangeMin: 8, repRangeMax: 12, restSec: 120, incrementKg: 5 },
          { exerciseId: "leg-press", targetSets: 3, repRangeMin: 10, repRangeMax: 12, restSec: 120, incrementKg: 5 },
          { exerciseId: "diverging-seated-row", targetSets: 3, repRangeMin: 8, repRangeMax: 12, restSec: 120, incrementKg: 2.5 },
          { exerciseId: "pec-fly", targetSets: 3, repRangeMin: 12, repRangeMax: 15, restSec: 75, incrementKg: 2.5 },
          { exerciseId: "curl-poulie", targetSets: 3, repRangeMin: 10, repRangeMax: 14, restSec: 75, incrementKg: 2.5 },
          { exerciseId: "triceps-poulie", targetSets: 3, repRangeMin: 10, repRangeMax: 14, restSec: 75, incrementKg: 2.5 }
        ]
      },
      {
        id: "fb-3",
        name: "Full Body 3",
        focus: "Perfect squat, Traction assistée & Gainage",
        exercises: [
          { exerciseId: "perfect-squat", targetSets: 3, repRangeMin: 8, repRangeMax: 12, restSec: 120, incrementKg: 5 },
          { exerciseId: "chin-assist", targetSets: 3, repRangeMin: 8, repRangeMax: 12, restSec: 120, incrementKg: 2.5 },
          { exerciseId: "developpe-militaire", targetSets: 3, repRangeMin: 8, repRangeMax: 10, restSec: 120, incrementKg: 2 },
          { exerciseId: "rear-delt", targetSets: 3, repRangeMin: 12, repRangeMax: 16, restSec: 75, incrementKg: 2.5 },
          { exerciseId: "banc-lombaire", targetSets: 3, repRangeMin: 12, repRangeMax: 15, restSec: 75, incrementKg: 2 },
          { exerciseId: "rotary-torso", targetSets: 3, repRangeMin: 12, repRangeMax: 15, restSec: 60, incrementKg: 2.5 }
        ]
      }
    ]
  },
  {
    id: "prog-jambes-fessiers",
    name: "Spécial Jambes & Fessiers",
    category: "jambes",
    description: "Programme ciblé bas du corps (2 séances complémentaires) pour exploser vos PR au Hack Squat, Hip Thrust et Presse.",
    daysPerWeek: 2,
    goal: "Force & galbe fessiers / quadriceps / ischios",
    isPreset: true,
    updatedAt: "2026-12-03T00:00:00.000Z",
    sessions: [
      {
        id: "jf-glutes",
        name: "Fessiers & Chaîne Postérieure",
        focus: "Hip Thrust, Abductions & Ischios",
        exercises: [
          { exerciseId: "hip-thrust", targetSets: 4, repRangeMin: 8, repRangeMax: 12, restSec: 120, incrementKg: 5 },
          { exerciseId: "deadlift", targetSets: 3, repRangeMin: 6, repRangeMax: 10, restSec: 150, incrementKg: 2.5 },
          { exerciseId: "seated-leg-curl", targetSets: 4, repRangeMin: 10, repRangeMax: 14, restSec: 90, incrementKg: 2.5 },
          { exerciseId: "hip-abduction", targetSets: 4, repRangeMin: 15, repRangeMax: 20, restSec: 75, incrementKg: 5 },
          { exerciseId: "banc-lombaire", targetSets: 3, repRangeMin: 12, repRangeMax: 15, restSec: 75, incrementKg: 2 }
        ]
      },
      {
        id: "jf-quads",
        name: "Quadriceps & Presses Lourdes",
        focus: "Hack Squat, Presse tête en bas & Isolation",
        exercises: [
          { exerciseId: "hack-squat", targetSets: 4, repRangeMin: 8, repRangeMax: 10, restSec: 150, incrementKg: 5 },
          { exerciseId: "leg-press-tete-en-bas", targetSets: 4, repRangeMin: 8, repRangeMax: 12, restSec: 150, incrementKg: 5 },
          { exerciseId: "leg-extension", targetSets: 3, repRangeMin: 12, repRangeMax: 15, restSec: 90, incrementKg: 2.5 },
          { exerciseId: "hip-adduction", targetSets: 3, repRangeMin: 12, repRangeMax: 16, restSec: 75, incrementKg: 5 },
          { exerciseId: "prone-leg-curl", targetSets: 3, repRangeMin: 10, repRangeMax: 14, restSec: 90, incrementKg: 2.5 }
        ]
      }
    ]
  },
  {
    id: "prog-force",
    name: "Focus Force & Records (PR)",
    category: "force",
    description: "Séries lourdes (5–8 reps) et repos longs (2m30–3m) sur vos grands mouvements pour pulvériser vos PR sur les courbes.",
    daysPerWeek: 3,
    goal: "Augmenter le 1RM et battre des records",
    isPreset: true,
    updatedAt: "2026-12-03T00:00:00.000Z",
    sessions: [
      {
        id: "force-a",
        name: "Force A — Bas du corps lourd",
        focus: "Hack Squat, Presse & Hip Thrust",
        exercises: [
          { exerciseId: "hack-squat", targetSets: 5, repRangeMin: 5, repRangeMax: 6, restSec: 180, incrementKg: 5 },
          { exerciseId: "leg-press-tete-en-bas", targetSets: 4, repRangeMin: 6, repRangeMax: 8, restSec: 180, incrementKg: 5 },
          { exerciseId: "hip-thrust", targetSets: 4, repRangeMin: 6, repRangeMax: 8, restSec: 150, incrementKg: 5 },
          { exerciseId: "seated-leg-curl", targetSets: 3, repRangeMin: 8, repRangeMax: 10, restSec: 120, incrementKg: 2.5 }
        ]
      },
      {
        id: "force-b",
        name: "Force B — Poussée lourde",
        focus: "Supine Press & Développé Militaire",
        exercises: [
          { exerciseId: "supine-press", targetSets: 5, repRangeMin: 5, repRangeMax: 6, restSec: 180, incrementKg: 2.5 },
          { exerciseId: "developpe-militaire", targetSets: 4, repRangeMin: 5, repRangeMax: 8, restSec: 150, incrementKg: 2 },
          { exerciseId: "converging-chest-press", targetSets: 3, repRangeMin: 6, repRangeMax: 8, restSec: 120, incrementKg: 2.5 },
          { exerciseId: "seated-triceps-press", targetSets: 3, repRangeMin: 8, repRangeMax: 10, restSec: 90, incrementKg: 2.5 }
        ]
      },
      {
        id: "force-c",
        name: "Force C — Tirage lourd",
        focus: "Lat Pulldown, Seated Row & Chin Assist",
        exercises: [
          { exerciseId: "lat-pulldown", targetSets: 5, repRangeMin: 5, repRangeMax: 8, restSec: 150, incrementKg: 2.5 },
          { exerciseId: "seated-row", targetSets: 4, repRangeMin: 6, repRangeMax: 8, restSec: 150, incrementKg: 2.5 },
          { exerciseId: "chin-assist", targetSets: 4, repRangeMin: 6, repRangeMax: 8, restSec: 150, incrementKg: 2.5 },
          { exerciseId: "hammer-curl", targetSets: 3, repRangeMin: 8, repRangeMax: 10, restSec: 90, incrementKg: 2 }
        ]
      }
    ]
  },
  {
    id: "prog-hypertrophie",
    name: "Hypertrophie Volume (8–15 reps)",
    category: "hypertrophie",
    description: "Focus congestion, tempo maîtrisé et volume musculaire sur machines convergentes, poulies et isolations.",
    daysPerWeek: 3,
    goal: "Prise de muscle & qualité technique",
    isPreset: true,
    updatedAt: "2026-12-03T00:00:00.000Z",
    sessions: [
      {
        id: "hyp-dos-bras",
        name: "Dos Largeur/Épaisseur & Biceps",
        focus: "Tension continue poulies & divergentes",
        exercises: [
          { exerciseId: "diverging-lat-pulldown", targetSets: 4, repRangeMin: 10, repRangeMax: 14, restSec: 90, incrementKg: 2.5 },
          { exerciseId: "diverging-seated-row", targetSets: 4, repRangeMin: 10, repRangeMax: 14, restSec: 90, incrementKg: 2.5 },
          { exerciseId: "vertical-traction", targetSets: 3, repRangeMin: 10, repRangeMax: 14, restSec: 90, incrementKg: 2.5 },
          { exerciseId: "arm-curl", targetSets: 3, repRangeMin: 12, repRangeMax: 15, restSec: 75, incrementKg: 1.5 },
          { exerciseId: "curl-poulie", targetSets: 3, repRangeMin: 12, repRangeMax: 15, restSec: 75, incrementKg: 2.5 }
        ]
      },
      {
        id: "hyp-pecs-epaules",
        name: "Pectoraux, Épaules & Triceps",
        focus: "Machines convergentes & isolations",
        exercises: [
          { exerciseId: "converging-chest-press", targetSets: 4, repRangeMin: 10, repRangeMax: 14, restSec: 90, incrementKg: 2.5 },
          { exerciseId: "pec-fly", targetSets: 3, repRangeMin: 12, repRangeMax: 16, restSec: 75, incrementKg: 2.5 },
          { exerciseId: "converging-shoulder-press", targetSets: 4, repRangeMin: 10, repRangeMax: 14, restSec: 90, incrementKg: 2 },
          { exerciseId: "rear-delt", targetSets: 3, repRangeMin: 14, repRangeMax: 18, restSec: 75, incrementKg: 2.5 },
          { exerciseId: "triceps-poulie", targetSets: 3, repRangeMin: 12, repRangeMax: 16, restSec: 75, incrementKg: 2.5 },
          { exerciseId: "seated-dip", targetSets: 3, repRangeMin: 10, repRangeMax: 14, restSec: 75, incrementKg: 2.5 }
        ]
      },
      {
        id: "hyp-jambes-abdos",
        name: "Jambes Complètes & Abdos",
        focus: "Amplitude complète & brûlure",
        exercises: [
          { exerciseId: "perfect-squat", targetSets: 4, repRangeMin: 10, repRangeMax: 12, restSec: 120, incrementKg: 2.5 },
          { exerciseId: "leg-press", targetSets: 3, repRangeMin: 12, repRangeMax: 15, restSec: 120, incrementKg: 5 },
          { exerciseId: "leg-extension", targetSets: 3, repRangeMin: 12, repRangeMax: 16, restSec: 75, incrementKg: 2.5 },
          { exerciseId: "seated-leg-curl", targetSets: 3, repRangeMin: 12, repRangeMax: 16, restSec: 75, incrementKg: 2.5 },
          { exerciseId: "hip-abduction", targetSets: 3, repRangeMin: 15, repRangeMax: 20, restSec: 60, incrementKg: 5 },
          { exerciseId: "abdominal-crunch", targetSets: 3, repRangeMin: 15, repRangeMax: 20, restSec: 60, incrementKg: 2.5 }
        ]
      }
    ]
  }
];
