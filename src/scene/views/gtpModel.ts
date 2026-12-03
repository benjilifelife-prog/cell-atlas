import { Vector3 } from 'three'

// A schematic GTP molecule: heavy atoms only, laid out nearly flat with typical bond
// lengths, in nanometres. It shows what is joined to what; it is not a measured structure.

export type Element = 'C' | 'N' | 'O' | 'P' | 'Mg'
export interface Atom {
  element: Element
  position: Vector3
}

const BOND = 0.14
const deg = (angle: number) => (angle * Math.PI) / 180
const polar = (centre: Vector3, radius: number, angle: number) =>
  new Vector3(centre.x + radius * Math.cos(deg(angle)), centre.y + radius * Math.sin(deg(angle)), centre.z)

function build() {
  const atoms: Atom[] = []
  const bonds: [number, number][] = []
  const add = (element: Element, position: Vector3, ...bondedTo: number[]) => {
    atoms.push({ element, position })
    for (const other of bondedTo) bonds.push([other, atoms.length - 1])
    return atoms.length - 1
  }

  // Guanine: a six-membered ring fused to a five-membered one.
  const six = new Vector3(0, 0, 0)
  const c6 = add('C', polar(six, BOND, 90))
  const n1 = add('N', polar(six, BOND, 150), c6)
  const c2 = add('C', polar(six, BOND, 210), n1)
  const n3 = add('N', polar(six, BOND, 270), c2)
  const c4 = add('C', polar(six, BOND, 330), n3)
  const c5 = add('C', polar(six, BOND, 30), c4, c6)
  add('O', polar(six, BOND + 0.123, 90), c6)
  add('N', polar(six, BOND + 0.134, 210), c2)
  const fiveRadius = BOND / (2 * Math.sin(deg(36)))
  const five = new Vector3(atoms[c4].position.x + fiveRadius * Math.cos(deg(36)), 0, 0)
  const n7 = add('N', polar(five, fiveRadius, 72), c5)
  const c8 = add('C', polar(five, fiveRadius, 0), n7)
  const n9 = add('N', polar(five, fiveRadius, 288), c8, c4)

  // Ribose, joined to the base at N9.
  const c1 = add('C', polar(atoms[n9].position, 0.147, 288), n9)
  const sugar = polar(atoms[c1].position, fiveRadius, 288)
  const o4 = add('O', polar(sugar, fiveRadius, 180), c1)
  const c4s = add('C', polar(sugar, fiveRadius, 252), o4)
  const c3 = add('C', polar(sugar, fiveRadius, 324), c4s)
  const c2s = add('C', polar(sugar, fiveRadius, 36), c3, c1)
  add('O', polar(sugar, fiveRadius + 0.143, 324), c3)
  add('O', polar(sugar, fiveRadius + 0.143, 36), c2s)

  // The 5' carbon and the chain of three phosphates, zigzagging away from the sugar.
  const c5s = add('C', polar(sugar, fiveRadius + 0.152, 252), c4s)
  let last = add('O', polar(atoms[c5s].position, 0.143, 200), c5s)
  const phosphorus: number[] = []
  for (let i = 0; i < 3; i++) {
    const p = add('P', polar(atoms[last].position, 0.16, i % 2 === 0 ? 230 : 170), last)
    phosphorus.push(p)
    const at = atoms[p].position
    // Two oxygens stand off the chain, one either side of the plane; the last phosphate has a third.
    add('O', new Vector3(at.x + 0.05, at.y - 0.06, 0.13), p)
    add('O', new Vector3(at.x + 0.05, at.y - 0.06, -0.13), p)
    last = add('O', polar(at, 0.16, i % 2 === 0 ? 170 : 230), p)
  }

  // Magnesium sits between the last two phosphates.
  const [, beta, gamma] = phosphorus.map((p) => atoms[p].position)
  add('Mg', beta.clone().lerp(gamma, 0.5).add(new Vector3(0.02, 0.2, 0.08)))

  // Centre the molecule on the origin.
  const centre = atoms.reduce((sum, atom) => sum.add(atom.position), new Vector3()).divideScalar(atoms.length)
  for (const atom of atoms) atom.position.sub(centre)

  return {
    atoms,
    bonds,
    /** Points to hang labels on. */
    parts: {
      guanine: atoms[c2].position.clone().lerp(atoms[c8].position, 0.5),
      ribose: sugar.clone().sub(centre),
      phosphates: beta.clone(),
      magnesium: atoms.at(-1)!.position.clone(),
    },
  }
}

export const gtp = build()

export const ELEMENT_STYLE: Record<Element, { color: string; radius: number }> = {
  C: { color: '#b9c0cc', radius: 0.055 },
  N: { color: '#4d7cff', radius: 0.055 },
  O: { color: '#ff4d5e', radius: 0.052 },
  P: { color: '#ff9f1c', radius: 0.07 },
  Mg: { color: '#7dff8a', radius: 0.065 },
}
