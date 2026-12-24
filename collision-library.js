// collision-library.js — capsule SDF collision for cloth/props vs body (reusable).
// A capsule is [Vector3 A, Vector3 B, radius]. Points are pushed outside every
// capsule, so cloth vertices / rope particles / prop samples never punch through.
import * as THREE from 'three';
const _ab = new THREE.Vector3(), _ap = new THREE.Vector3(),
      _cp = new THREE.Vector3(), _d = new THREE.Vector3();
export function capsuleDistance(pt, cap) {
  const [A, B, r] = cap;
  _ab.subVectors(B, A); _ap.subVectors(pt, A);
  const u = Math.min(1, Math.max(0, _ap.dot(_ab) / Math.max(1e-9, _ab.lengthSq())));
  _cp.copy(A).addScaledVector(_ab, u);
  return _d.subVectors(pt, _cp).length() - r;
}
export function minClearance(pt, capsules) {
  let m = Infinity;
  for (const c of capsules) m = Math.min(m, capsuleDistance(pt, c));
  return m;
}
export function collidePoint(pt, capsules, pad = 0.014, floorY = 0.04) {
  for (const [A, B, r] of capsules) {
    _ab.subVectors(B, A); _ap.subVectors(pt, A);
    const u = Math.min(1, Math.max(0, _ap.dot(_ab) / Math.max(1e-9, _ab.lengthSq())));
    _cp.copy(A).addScaledVector(_ab, u); _d.subVectors(pt, _cp);
    const dist = _d.length(), min = r + pad;
    if (dist < min) {
      if (dist < 1e-5) _d.set(-1, 0, 0); else _d.multiplyScalar(1 / dist);
      pt.copy(_cp).addScaledVector(_d, min);
    }
  }
  if (pt.y < floorY) pt.y = floorY;
  return pt;
}
// Build body capsules from live VRM bone positions. scale = height*muscle factor.
export function bodyCapsules(bones, scale = 1) {
  const pos = n => { const b = bones[n]; if (!b) return null;
    const v = new THREE.Vector3(); b.getWorldPosition(v); return v; };
  const caps = [], names = [];
  const cap = (a, b, r, name) => { const A = pos(a), B = pos(b);
    if (A && B) { caps.push([A, B, r * scale]); names.push(name); } };
  cap('J_Bip_C_Hips', 'J_Bip_C_Chest', 0.185, 'torso');
  cap('J_Bip_C_Chest', 'J_Bip_C_UpperChest', 0.165, 'chest');
  cap('J_Bip_C_Neck', 'J_Bip_C_Head', 0.115, 'neckHead');
  const head = pos('J_Bip_C_Head');
  if (head) { caps.push([head.clone().add(new THREE.Vector3(0, 0.09 * scale, 0)),
                         head.clone().add(new THREE.Vector3(0, 0.10 * scale, 0)), 0.125 * scale]);
              names.push('head'); }
  for (const s of ['L', 'R']) {
    cap(`J_Bip_${s}_UpperLeg`, `J_Bip_${s}_LowerLeg`, 0.105, s + 'Thigh');
    cap(`J_Bip_${s}_LowerLeg`, `J_Bip_${s}_Foot`, 0.085, s + 'Shin');
    cap(`J_Bip_${s}_UpperArm`, `J_Bip_${s}_LowerArm`, 0.072, s + 'UpperArm');
    cap(`J_Bip_${s}_LowerArm`, `J_Bip_${s}_Hand`, 0.060, s + 'Forearm');
  }
  return {capsules: caps, names};
}
