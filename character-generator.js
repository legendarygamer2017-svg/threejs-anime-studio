// character-generator.js — parametric character shaping for VRM rigs (reusable).
// Shapes an authored VRM by bone scaling + posture + hair tint. It cannot change
// the authored face/hair mesh itself; presets are proportions, not new sculpts.
export const PARAM_RANGES = {
  height:   [0.62, 1.30],  // overall scale
  muscle:   [0.65, 1.70],  // limb/torso thickness
  shoulder: [0.72, 1.45],  // shoulder breadth
  hip:      [0.72, 1.40],  // hip breadth
  face:     [0.80, 1.22],  // face width (head x scale)
  age:      [0, 1],        // 0 young -> 1 elder: stoop + grey hair + slower sway
  chest:    [0.75, 1.30],
  waist:    [0.68, 1.28],  // waist diameter
  neck:     [0.72, 1.35],  // neck diameter/length
  legs:     [0.84, 1.22],  // leg length (sample: long legs)
  armMuscle:[0.65, 1.80],  // deltoid/biceps/forearm group
  legMuscle:[0.65, 1.80],  // quadriceps/calf group
  torsoMuscle:[0.70, 1.60],// pectorals/lats/abs group
  neckMuscle:[0.70, 1.60], // trapezius/SCM group
  faceMuscle:[0.75, 1.35], // jaw/cheek definition group
  weight:   [0.65, 1.60],  // body mass: waist/hip/limb girth
};
// every preset inherits these so no slider ever reads undefined (NaN fix)
export const PARAM_DEFAULTS = {height:1, muscle:1, shoulder:1, hip:1, face:1, age:0,
  chest:1, waist:1, neck:1, legs:1, armMuscle:1, legMuscle:1, torsoMuscle:1,
  neckMuscle:1, faceMuscle:1, weight:1};
const P = o => ({...PARAM_DEFAULTS, ...o});
export const PRESETS = {
  // approved 2D sheet: 168cm, slim waist, flat belly, long legs, slender neck/shoulders
  heroine:  P({label:'Donghua heroine', sex:'female', height:1.02, muscle:0.80, shoulder:0.84, hip:1.02, face:0.86, age:0.06, chest:1.05, waist:0.70, neck:0.76, legs:1.18, weight:0.84, armMuscle:0.92, legMuscle:1.02, torsoMuscle:0.85, neckMuscle:0.85, faceMuscle:0.92, hairTint:0x3a2a5c}),
  hero:     P({label:'Donghua hero',    sex:'male',   height:1.08, muscle:1.14, shoulder:1.24, hip:0.86, face:1.02, age:0.10, chest:1.14, waist:0.88, neck:1.02, legs:1.08, hairTint:0xd8d2e8}),
  youngMage:P({label:'Young mage',      sex:'female', height:0.94, muscle:0.78, shoulder:0.84, hip:0.96, face:1.0, age:0.0,  chest:0.92, waist:0.84, neck:0.86, legs:1.04, hairTint:0x3a2a5c}),
  elderSage:P({label:'Elder sage',      sex:'male',   height:0.96, muscle:0.76, shoulder:0.94, hip:0.92, face:1.0,  age:1.0,  chest:0.9,  waist:0.94, neck:0.92, legs:0.98, hairTint:0xcfd4dc}),
  elderQueen:P({label:'Elder queen',    sex:'female', height:0.99, muscle:0.84, shoulder:0.92, hip:1.04, face:0.97, age:0.9,  chest:1.04, waist:0.86, neck:0.88, legs:1.04, hairTint:0xe8e2f2}),
  knight:   P({label:'Muscular knight', sex:'male',   height:1.10, muscle:1.50, shoulder:1.38, hip:0.94, face:1.06, age:0.22, chest:1.28, waist:0.96, neck:1.18, legs:1.04, hairTint:0xb8b0c8}),
  elf:      P({label:'Slender elf',     sex:'female', height:1.10, muscle:0.72, shoulder:0.82, hip:0.90, face:0.87, age:0.05, chest:0.94, waist:0.76, neck:0.80, legs:1.14, hairTint:0xf2e8ff}),
  dwarf:    P({label:'Dwarf smith',     sex:'male',   height:0.70, muscle:1.42, shoulder:1.30, hip:1.12, face:1.12, age:0.55, chest:1.22, waist:1.14, neck:1.22, legs:0.86, hairTint:0xd8c8b8}),
  giant:    P({label:'Giant boss',      sex:'male',   height:1.28, muscle:1.56, shoulder:1.42, hip:1.04, face:1.08, age:0.35, chest:1.30, waist:1.02, neck:1.24, legs:1.06, hairTint:0xa8a0b8}),
  child:    P({label:'Young disciple',  sex:'female', height:0.76, muscle:0.70, shoulder:0.80, hip:0.86, face:1.10, age:0.0,  chest:0.78, waist:0.88, neck:0.84, legs:0.92, hairTint:0x3a2a5c}),
};
export const SEX_BASE = {
  female: {shoulder:0.84, hip:1.02, muscle:0.80, face:0.86, chest:1.05, waist:0.70, neck:0.76, legs:1.18, weight:0.84, armMuscle:0.92, legMuscle:1.02, torsoMuscle:0.85, neckMuscle:0.85, faceMuscle:0.92},
  male:   {shoulder:1.24, hip:0.86, muscle:1.14, face:1.02, chest:1.14, waist:0.88, neck:1.02, legs:1.08, weight:1.0, armMuscle:1.15, legMuscle:1.1, torsoMuscle:1.12, neckMuscle:1.1, faceMuscle:1.05},
  androgynous: {shoulder:1.02, hip:0.97, muscle:1.0, face:1.0, chest:1.0, waist:0.86, neck:0.92, legs:1.06, weight:0.95, armMuscle:1, legMuscle:1, torsoMuscle:1, neckMuscle:1, faceMuscle:1},
};
const clampP = (k, v) => Math.min(PARAM_RANGES[k][1], Math.max(PARAM_RANGES[k][0], v));
export function normaliseParams(p = {}) {
  const out = {...PARAM_DEFAULTS, ...PRESETS.heroine, ...p};
  for (const k in PARAM_RANGES) {
    const v = Number(out[k]);
    out[k] = clampP(k, Number.isFinite(v) && v !== 0 ? v : PARAM_DEFAULTS[k]);
  }
  return out;
}
// bones: {name: THREE.Bone}; root: THREE.Group holding the model.
// Returns derived values the caller needs (stoop angle, sway speed, grey mix).
export function applyCharacterParams(bones, root, rawParams) {
  const p = normaliseParams(rawParams);
  if (root) root.scale.setScalar(p.height);
  const set = (name, x, y, z) => { const b = bones[name]; if (b) b.scale.set(x, y, z); };
  // muscle: thicken limbs/torso in cross-section only (length preserved)
  const armT = p.muscle * (0.7 + 0.3 * p.armMuscle);   // deltoid/biceps/forearm
  const legT = p.muscle * (0.7 + 0.3 * p.legMuscle);   // quads/hamstrings/calf
  for (const s of ['L', 'R']) {
    set(`J_Bip_${s}_UpperArm`, armT, 1, armT);
    set(`J_Bip_${s}_LowerArm`, Math.sqrt(armT), 1, Math.sqrt(armT));
    set(`J_Bip_${s}_UpperLeg`, legT, p.legs, legT);
    set(`J_Bip_${s}_LowerLeg`, Math.sqrt(legT), p.legs, Math.sqrt(legT));
    set(`J_Bip_${s}_Shoulder`, p.shoulder, 1, 1);
    set(`J_Sec_${s}_Bust1`, p.chest, p.chest, p.chest);
  }
  const torsoT = 0.7 + 0.3 * p.torsoMuscle;            // pecs/lats/abs
  set('J_Bip_C_Chest', (0.85 + p.muscle * 0.15) * (0.9 + p.shoulder * 0.1) * torsoT, 1,
      (0.85 + p.muscle * 0.15) * torsoT);
  set('J_Bip_C_Hips', p.hip * Math.sqrt(p.weight), 1, (0.9 + p.hip * 0.1) * Math.sqrt(p.weight));
  set('J_Bip_C_Head', p.face * (0.85 + 0.15 * p.faceMuscle), 0.90, 0.90 + p.face * 0.06); // small head: ~7.5 heads tall
  set('J_Bip_C_Spine', p.waist * p.weight * torsoT, 0.97, p.waist * p.weight * torsoT * 0.88); // flat belly: shallower front-back
  set('J_Bip_C_Neck', p.neck * (0.7 + 0.3 * p.neckMuscle), 0.92 + p.neck * 0.14,
      p.neck * (0.7 + 0.3 * p.neckMuscle));
  return {
    params: p,
    stoop: p.age * 0.22,                    // spine forward bend (rad)
    headTilt: p.age * 0.10,
    swaySpeed: 1 - p.age * 0.45,
    greyMix: Math.max(0, (p.age - 0.45) / 0.55), // hair grey blend 0..1
    capsuleScale: p.height * (0.8 + p.muscle * 0.2),
    legLift: (p.legs - 1) * 0.74, // raise model so longer legs keep feet on ground
  };
}
