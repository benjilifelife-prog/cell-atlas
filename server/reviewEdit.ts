// Changing one entry's "verified" flag in a data file, as a person would with a text
// editor: one word changes and nothing else in the file moves.

export type ReviewKind = 'reaction' | 'perturbation' | 'journey' | 'structure' | 'em' | 'lecture'

/** Where each kind of entry is kept, relative to the data folder. Reactions are spread over one file per pathway. */
export const REVIEW_FILES: Record<Exclude<ReviewKind, 'reaction'>, string> = {
  perturbation: 'perturbations.json',
  journey: 'journeys.json',
  structure: 'structures.json',
  em: 'em.json',
  lecture: 'course.json',
}

const FLAG = /"verified":\s*(true|false)/g

/** Every "verified" flag in the text, in order. */
const flagsIn = (text: string) => [...text.matchAll(FLAG)].map((match) => match[1] === 'true')

/**
 * The file's text with the flag of entry `id` set. `id` is null for a file that describes
 * a single thing. Returns undefined if the entry is not in this text. Throws if the edit
 * would have changed anything but that one flag.
 */
export function setVerified(text: string, id: string | null, verified: boolean): string | undefined {
  let from = 0
  if (id !== null) {
    // Ids are written as "id": "..." at the start of their entry.
    const marker = `"id": ${JSON.stringify(id)}`
    from = text.indexOf(marker)
    if (from === -1) return undefined
    if (text.indexOf(marker, from + marker.length) !== -1) throw new Error(`"${id}" appears more than once`)
  }
  FLAG.lastIndex = from
  const match = FLAG.exec(text)
  if (!match) throw new Error('No "verified" flag found for this entry')
  // The flag must belong to this entry, not to the next one.
  if (id !== null) {
    const next = text.slice(from + 1, match.index).search(/\n\s*"id":\s*"[^"]+",?\n\s*"name"/)
    if (next !== -1) throw new Error(`"${id}" has no "verified" flag of its own`)
  }
  const edited = `${text.slice(0, match.index)}"verified": ${verified}${text.slice(match.index + match[0].length)}`

  const before = flagsIn(text)
  const after = flagsIn(edited)
  const changed = before.filter((flag, i) => flag !== after[i]).length
  const sameElsewhere = edited.replace(FLAG, '"verified": X') === text.replace(FLAG, '"verified": X')
  if (before.length !== after.length || changed > 1 || !sameElsewhere) throw new Error('The edit would have changed more than one flag')
  JSON.parse(edited)
  return edited
}
