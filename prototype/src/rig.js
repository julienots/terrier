import * as T from 'three'
// Small tools shared by every animated body: bones, two-bone reach and spring chains.
const a = new T.Vector3(),
  b = new T.Vector3(),
  c = new T.Vector3(),
  d = new T.Vector3(),
  e = new T.Vector3(),
  q = new T.Quaternion(),
  r = new T.Quaternion(),
  m = new T.Matrix4()
export function skeleton(list, root) {
  const bones = list.map(([name, at, parent]) => {
    const o = new T.Bone()
    o.name = name
    o.userData.bind = new T.Vector3(...at)
    return o
  })
  const by = {}
  list.forEach(([name, , parent], i) => {
    const o = bones[i]
    by[name] = o
    if (parent < 0) {
      root.add(o)
      o.position.copy(o.userData.bind)
    } else {
      bones[parent].add(o)
      o.position.copy(o.userData.bind).sub(bones[parent].userData.bind)
    }
    o.userData.rest = o.position.clone()
  })
  const inverses = bones.map((o) => new T.Matrix4().makeTranslation(-o.userData.bind.x, -o.userData.bind.y, -o.userData.bind.z))
  return { by, bones, skeleton: new T.Skeleton(bones, inverses) }
}
// Turn a bone so that its child points towards a place given in world space.
export function aimAt(bone, childRest, place) {
  bone.parent.updateWorldMatrix(false, false)
  m.copy(bone.parent.matrixWorld).invert()
  a.copy(place).applyMatrix4(m).sub(bone.position)
  if (a.lengthSq() < 1e-9) return
  bone.quaternion.setFromUnitVectors(b.copy(childRest).normalize(), a.normalize())
  bone.updateMatrix()
  bone.matrixWorld.multiplyMatrices(bone.parent.matrixWorld, bone.matrix)
}
// Two-bone inverse kinematics. The pole shows which way the joint bends.
export function reach(upper, lower, tip, place, pole) {
  upper.parent.updateWorldMatrix(true, false)
  c.copy(upper.position).applyMatrix4(upper.parent.matrixWorld)
  const scale = upper.parent.matrixWorld.getMaxScaleOnAxis()
  const l1 = lower.userData.rest.length() * scale,
    l2 = tip.userData.rest.length() * scale
  d.copy(place).sub(c)
  const len = Math.min(Math.max(d.length(), Math.abs(l1 - l2) + 0.001), (l1 + l2) * 0.998)
  d.normalize()
  const along = (l1 * l1 - l2 * l2 + len * len) / (2 * len),
    out = Math.sqrt(Math.max(0, l1 * l1 - along * along))
  e.copy(pole).addScaledVector(d, -pole.dot(d)).normalize()
  const joint = e.multiplyScalar(out).addScaledVector(d, along).add(c).clone()
  aimAt(upper, lower.userData.rest, joint)
  aimAt(lower, tip.userData.rest, place)
}
// A chain of springs in world space: tails, scarves, cloaks, feelers.
export class Chain {
  constructor(bones, end, o = {}) {
    this.bones = bones
    this.rest = bones.map((v, i) => (bones[i + 1] ? bones[i + 1].userData.rest.clone() : end.clone()))
    this.at = bones.map(() => new T.Vector3())
    this.speed = bones.map(() => new T.Vector3())
    this.stiff = o.stiff ?? 130
    this.damp = o.damp ?? 13
    this.weight = o.weight ?? 0
    this.loose = o.loose ?? 0.75
    this.awake = false
  }
  update(dt, push) {
    const steps = Math.min(4, Math.ceil(dt / 0.017)) || 1,
      h = Math.min(dt, 0.07) / steps
    this.bones[0].parent.updateWorldMatrix(true, false)
    this.bones.forEach((bone, i) => {
      bone.updateMatrix()
      bone.matrixWorld.multiplyMatrices(bone.parent.matrixWorld, bone.matrix)
      a.copy(this.rest[i]).applyMatrix4(bone.matrixWorld)
      const p = this.at[i],
        v = this.speed[i]
      if (!this.awake || p.distanceToSquared(a) > 9) {
        p.copy(a)
        v.set(0, 0, 0)
      }
      const k = this.stiff * this.loose ** i
      for (let n = 0; n < steps; n++) {
        v.addScaledVector(b.copy(a).sub(p), k * h)
        v.y -= this.weight * h
        if (push) v.addScaledVector(push, h)
        v.multiplyScalar(Math.exp(-this.damp * h))
        p.addScaledVector(v, h)
      }
      // Keep the length of the bone.
      c.setFromMatrixPosition(bone.matrixWorld)
      const length = this.rest[i].length() * bone.matrixWorld.getMaxScaleOnAxis()
      p.sub(c).setLength(length).add(c)
      if (this.low) {
        const y = this.low(i, p)
        if (p.y < y) {
          p.y = y
          v.y = Math.max(0, v.y)
          p.sub(c).setLength(length).add(c)
        }
      }
      q.copy(bone.quaternion)
      m.copy(bone.matrixWorld).invert()
      r.setFromUnitVectors(b.copy(this.rest[i]).normalize(), d.copy(p).applyMatrix4(m).normalize())
      bone.quaternion.copy(q.multiply(r))
      bone.updateMatrix()
      bone.matrixWorld.multiplyMatrices(bone.parent.matrixWorld, bone.matrix)
    })
    this.awake = true
  }
}
export const ease = (t) => t * t * (3 - 2 * t)
export const mix = (x, y, t) => x + (y - x) * t
export const sat = (v) => Math.max(0, Math.min(1, v))
