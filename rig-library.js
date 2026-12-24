// Reusable programmatic skeleton + pose + facial-expression library.
// Joint convention: character faces +X, up +Y, left +Z. Limb joints point -Y at rest.
// rotation.z positive = limb swings forward (+X); knee/elbow flexion negative (backward).
// rotation.x positive = limb abducts toward +Z (character left).
export const BONE_RATIOS = { // fractions of total height H (anthropometric)
  hipH:0.530, thigh:0.245, shank:0.246, ankleH:0.039,
  shoulderH:0.818, upperArm:0.188, forearm:0.146, hand:0.108,
  hipHalf:0.058, shoulderHalf:0.083, neck:0.055, head:0.130,
};
export function boneLengths(H=1.65){
  const o={}; for(const k in BONE_RATIOS) o[k]=BONE_RATIOS[k]*H; o.H=H; return o;
}
// Pose = joint rotations [x,y,z] radians. Missing joints = rest (0).
export const POSES = {
  idle:  { pelvis:[0,0,0.02], chest:[0,0,0.01], head:[0,0.1,0],
           armL_sh:[0.10,0,0.06], armL_el:[0,0,-0.22],
           armR_sh:[-0.10,0,0.06], armR_el:[0,0,-0.22],
           legL_hip:[0.03,0,0.03], legL_knee:[0,0,-0.06],
           legR_hip:[-0.03,0,-0.05], legR_knee:[0,0,-0.06] },
  walk:  { note:'procedural gait: foot-planting 2-bone IK, see scene.js footTarget/solveLeg' },
  run:   { note:'procedural: same IK, V=3.2, T_CYCLE=0.72, STANCE=0.42, lift=0.30, lean chest z=0.22, arm swing 0.95' },
  cast:  { pelvis:[0,0,-0.02], chest:[0,0,-0.06], head:[0,0.15,-0.12],
           armL_sh:[0.99,0,0.55], armL_el:[0,0,-0.60],
           armR_sh:[-0.35,0,2.55], armR_el:[0,0,-0.45],
           legL_hip:[0.03,0,0.14], legL_knee:[0,0,-0.18],
           legR_hip:[-0.03,0,-0.16], legR_knee:[0,0,-0.14] },
  fight: { pelvis:[0,0.25,0.10], chest:[0,-0.35,0.14], head:[0,0.3,-0.04],
           armL_sh:[0.35,0,1.05], armL_el:[0,0,-1.15],
           armR_sh:[-0.25,0,-0.75], armR_el:[0,0,-0.35],
           legL_hip:[0.06,0,0.42], legL_knee:[0,0,-0.55],
           legR_hip:[-0.06,0,-0.48], legR_knee:[0,0,-0.30] },
  kneel: { pelvis:[0,0,0.06], chest:[0,0,0.10], head:[0,0,0.14],
           armL_sh:[0.12,0,0.18], armL_el:[0,0,-0.30],
           armR_sh:[-0.12,0,0.18], armR_el:[0,0,-0.30],
           legL_hip:[0.04,0,1.45], legL_knee:[0,0,-1.50],
           legR_hip:[-0.04,0,-0.12], legR_knee:[0,0,-2.25], pelvisDrop:-0.46 },
  sit:   { pelvis:[0,0,0.03], chest:[0,0,0.05], head:[0,0.08,0],
           armL_sh:[0.14,0,0.30], armL_el:[0,0,-0.55],
           armR_sh:[-0.14,0,0.30], armR_el:[0,0,-0.55],
           legL_hip:[0.05,0,1.52], legL_knee:[0,0,-1.48],
           legR_hip:[-0.05,0,1.52], legR_knee:[0,0,-1.48], pelvisDrop:-0.42 },
  wave:  { pelvis:[0,0,0.02], chest:[0,0.12,0.02], head:[0,0.18,-0.06],
           armL_sh:[0.10,0,0.08], armL_el:[0,0,-0.25],
           armR_sh:[-0.55,0,2.85], armR_el:[0,0,-0.25], waveElbow:0.55,
           legL_hip:[0.03,0,0.03], legL_knee:[0,0,-0.06],
           legR_hip:[-0.03,0,-0.05], legR_knee:[0,0,-0.06] },
  bow:   { pelvis:[0,0,0.28], chest:[0,0,0.38], head:[0,0,0.30],
           armL_sh:[0.10,0,-0.12], armL_el:[0,0,-0.10],
           armR_sh:[-0.10,0,-0.12], armR_el:[0,0,-0.10],
           legL_hip:[0.03,0,0.02], legL_knee:[0,0,-0.05],
           legR_hip:[-0.03,0,0.02], legR_knee:[0,0,-0.05] },
  point: { chest:[0,-0.18,0.04], head:[0,0.22,0],
           armL_sh:[0.10,0,0.10], armL_el:[0,0,-0.30],
           armR_sh:[-0.06,0,1.52], armR_el:[0,0,-0.04],
           legL_hip:[0.03,0,0.10], legL_knee:[0,0,-0.10],
           legR_hip:[-0.03,0,-0.14], legR_knee:[0,0,-0.08] },
};
export function blendPose(a,b,u){
  const out={},keys=new Set([...Object.keys(a),...Object.keys(b)]);
  for(const k of keys){
    const va=a[k],vb=b[k];
    if(Array.isArray(va)||Array.isArray(vb)){
      const A=va||[0,0,0],B=vb||[0,0,0];
      out[k]=A.map((v,i)=>v+(B[i]-v)*u);
    } else if(typeof va==='number'||typeof vb==='number'){
      out[k]=(va||0)+(((vb||0)-(va||0))*u);
    }
  }
  return out;
}
export function applyPose(rig,pose){
  // rig: {pelvis,chest,head,armL:{sh,el},armR:{sh,el},legL:{hip,knee,ank},legR:{...}}
  const set=(o,v)=>{ if(o&&v) o.rotation.set(v[0],v[1],v[2]); };
  set(rig.pelvis,pose.pelvis); set(rig.chest,pose.chest); set(rig.head,pose.head);
  set(rig.armL?.sh,pose.armL_sh); set(rig.armL?.el,pose.armL_el);
  set(rig.armR?.sh,pose.armR_sh); set(rig.armR?.el,pose.armR_el);
  set(rig.legL?.hip,pose.legL_hip); set(rig.legL?.knee,pose.legL_knee);
  set(rig.legR?.hip,pose.legR_hip); set(rig.legR?.knee,pose.legR_knee);
  return pose.pelvisDrop||0;
}
// Facial morph parameters 0..1 (drive eyelid scale, brow angle/height, mouth curve, cheek, jaw)
export const EXPRESSIONS = {
  neutral:  { blink:0, browRaise:0.15, browAngle:0,   smile:0.15, mouthOpen:0,   cheek:0.1,  gazeX:0,    gazeY:0 },
  smile:    { blink:0.15,browRaise:0.35,browAngle:0.1, smile:1,    mouthOpen:0.15,cheek:0.8,  gazeX:0,    gazeY:0.1 },
  joy:      { blink:0.55,browRaise:0.6, browAngle:0.15,smile:1,    mouthOpen:0.65,cheek:1,    gazeX:0,    gazeY:0.15 },
  determined:{blink:0,   browRaise:0,   browAngle:-0.55,smile:0,   mouthOpen:0.05,cheek:0,    gazeX:0.4,  gazeY:0 },
  sad:      { blink:0.3, browRaise:0.55,browAngle:0.5, smile:-0.7, mouthOpen:0.05,cheek:0,    gazeX:0,    gazeY:-0.5 },
  surprised:{ blink:0,   browRaise:1,   browAngle:0.2, smile:0.1,  mouthOpen:0.8, cheek:0.2,  gazeX:0,    gazeY:0.3 },
  angry:    { blink:0.1, browRaise:0,   browAngle:-0.8,smile:-0.5, mouthOpen:0.3, cheek:0,    gazeX:0.5,  gazeY:0 },
  sleepy:   { blink:0.75,browRaise:0.1, browAngle:0.1, smile:0.25, mouthOpen:0.25,cheek:0.3,  gazeX:0,    gazeY:-0.3 },
};
export function blendExpression(a,b,u){
  const out={}; for(const k in EXPRESSIONS.neutral) out[k]=(a[k]??0)+(((b[k]??0)-(a[k]??0))*u);
  return out;
}
// automatic blink: returns 0..1 lid closure at time t (blink every ~3.4s, 0.22s)
export function autoBlink(t,seed=0){
  const p=((t+seed*1.7)%3.4)/3.4;
  if(p>0.065) return 0;
  return Math.sin(p/0.065*Math.PI);
}
