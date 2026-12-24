// damage-system.js — PG-13 component damage + recovery (reusable, no gore).
// Parts: armL armR legL legR torso head. Severity 0..1 per part.
// Effects are posture/animation only: droop/sling, limp, guard lean, dizzy tilt,
// plus bandage meshes the caller attaches. Healing animates severity to 0.
export const DAMAGE_PARTS = ['armL', 'armR', 'legL', 'legR', 'torso', 'head'];
export const PART_LABELS = {armL:'Left arm', armR:'Right arm', legL:'Left leg',
  legR:'Right leg', torso:'Torso', head:'Head'};
export function createDamageState() {
  return Object.fromEntries(DAMAGE_PARTS.map(p => [p, 0]));
}
export function applyDamage(state, part, severity = 0.8) {
  if (!DAMAGE_PARTS.includes(part)) return state;
  state[part] = Math.min(1, Math.max(state[part], severity));
  return state;
}
export function healDamage(state, part, amount = 1) {
  if (part === 'all') { for (const p of DAMAGE_PARTS) state[p] = Math.max(0, state[p] - amount); }
  else if (DAMAGE_PARTS.includes(part)) state[part] = Math.max(0, state[part] - amount);
  return state;
}
// Gradual recovery tick; returns true while anything is still healing.
export function tickRecovery(state, dt, rate = 0.25) {
  let active = false;
  for (const p of DAMAGE_PARTS) if (state[p] > 0) {
    state[p] = Math.max(0, state[p] - rate * dt); active = true;
  }
  return active;
}
// Pose modifiers consumed by the animation loop. All values 0 when healthy.
export function damageModifiers(state) {
  const d = state;
  return {
    armLDroop: d.armL, armRDroop: d.armR,          // arm hangs in sling, no swing
    legLLimp: d.legL, legRLimp: d.legR,            // reduced swing/knee, asymmetric bob
    guardLean: d.torso * 0.16,                     // torso curls protectively
    guardArm: d.torso,                             // free arm guards ribs
    headTilt: d.head * 0.28, dizzy: d.head,        // head tilt + circling stars
    speedScale: 1 - 0.45 * Math.max(d.legL, d.legR) - 0.2 * d.torso,
    bandageScale: Object.fromEntries(DAMAGE_PARTS.map(p => [p, d[p]])),
    capsulePad: Object.fromEntries(DAMAGE_PARTS.map(p => [p, d[p] * 0.03])),
    worst: Math.max(...DAMAGE_PARTS.map(p => d[p])),
  };
}
export function damageSummary(state) {
  const hurt = DAMAGE_PARTS.filter(p => state[p] > 0.02)
    .map(p => `${PART_LABELS[p]} ${Math.round(state[p] * 100)}%`);
  return hurt.length ? 'Injured: ' + hurt.join(', ') : 'Fully recovered.';
}
