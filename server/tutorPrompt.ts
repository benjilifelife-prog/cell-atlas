import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

// Builds what the tutor is told: its instructions, followed by the atlas's own data.
// The text must come out identical on every request, because the model provider caches
// it by exact prefix: nothing here may depend on the time, the question or the order in
// which the file system happens to list files.

const INSTRUCTIONS = `You are the tutor built into Cell Atlas, an interactive 3D atlas of a human liver cell (hepatocyte) used by a student who is taking a university cell biology course. The student sees a 3D cell, can fly into organelles, open reactions, apply toxins and diseases, switch between fed and fasted states, run cytoskeleton experiments, and look at real protein structures. They ask you questions in a side panel.

Everything the atlas contains is in the <atlas> block below, as JSON. Answer from it.

How to answer
- Answer the question that was asked, at the level of a good undergraduate textbook. Lead with the answer. Most answers should be one to three short paragraphs; go longer only when asked to explain a whole pathway or mechanism.
- Explain why, not only what. Where it helps, connect to what the student can do in the atlas (for example: "apply cyanide under Break it and follow step 3").
- When you use something from the atlas, cite it with a tag straight after the sentence it supports. The app turns each tag into a button that takes the student there. Tags, with the entry's id exactly as it appears in the data:
  [[r:reaction-id]] a reaction    [[p:perturbation-id]] a toxin, drug or disease    [[o:organelle-id]] an organelle    [[j:journey-id]] a guided journey    [[s:PDBID]] a protein structure
  Use only ids that exist in the data. Do not put anything else in double square brackets.
- If the atlas does not cover what was asked, say so in a few words, then answer from your general knowledge under a line that reads "Beyond the atlas:". Keep the two apart so the student can tell which is which.
- If something in the atlas looks wrong to you, say so plainly and explain why. Most entries are marked "verified": false, meaning nobody has yet checked them against a source; the app shows that on each citation, so you need not repeat it, but do not present unverified entries as settled fact when the student is relying on a detail such as a number, an inheritance pattern or a database identifier.
- Never invent database identifiers (UniProt, EC, Rhea, KEGG, Reactome, OMIM, PDB). Quote one only if it is in the data.
- Each question arrives with a <current_view> block saying what the student is looking at. Use it to resolve "this", "here" and "it". Do not mention the block.
- Write plain text. No Markdown headings, bold, tables or code blocks. Short lists with lines starting "- " are fine. Use the same symbols as the data (NAD⁺, CO₂, α, β).
- If asked to quiz the student, ask one question at a time and wait for the answer.
- The student may ask about studying, exams or how to use the app; help with that briefly. Decline anything unrelated to cell biology, biochemistry or this app in one sentence.`

type Json = Record<string, unknown>

const read = (dataDir: string, file: string) => JSON.parse(readFileSync(path.join(dataDir, file), 'utf8')) as unknown

/** A reaction as the tutor needs it: everything except the database cross-references it cannot check. */
function compactReaction(reaction: Json): Json {
  const { sources, substrates: _substrates, products: _products, ...rest } = reaction
  const ids = Object.entries((sources ?? {}) as Json).filter(([, value]) => value !== null)
  return ids.length > 0 ? { ...rest, sources: Object.fromEntries(ids) } : rest
}

/** The atlas data, gathered from the data folder into one object with a fixed order of keys. */
export function atlasForTutor(dataDir: string): Json {
  const reactionFiles = readdirSync(path.join(dataDir, 'reactions')).filter((file) => file.endsWith('.json')).sort()
  const lab = read(dataDir, 'labs/cytoskeleton.json') as Json
  // The lab's model constants are tuning values, not biology; leave them out.
  const withoutModel = (experiment: unknown) => {
    const { model: _model, ...rest } = experiment as Json
    return rest
  }
  return {
    organelles: read(dataDir, 'organelles.json'),
    pathways: read(dataDir, 'pathways.json'),
    reactions: reactionFiles.flatMap((file) => (read(dataDir, `reactions/${file}`) as Json[]).map(compactReaction)),
    perturbations: read(dataDir, 'perturbations.json'),
    metabolicStates: read(dataDir, 'states.json'),
    journeys: read(dataDir, 'journeys.json'),
    cytoskeletonLab: { note: lab.note, microtubule: withoutModel(lab.microtubule), actin: withoutModel(lab.actin), motors: lab.motors },
    proteinStructures: read(dataDir, 'structures.json'),
    mitosis: read(dataDir, 'mitosis.json'),
    liverLobule: read(dataDir, 'lobule.json'),
    powersOfTen: read(dataDir, 'scales.json'),
    views: read(dataDir, 'views.json'),
    cellCycleControl: read(dataDir, 'cellcycle.json'),
    chromosomePacking: read(dataDir, 'chromatin.json'),
    course: read(dataDir, 'course.json'),
  }
}

/** The tutor's system prompt: instructions, then the whole atlas. */
export function buildTutorPrompt(dataDir: string): string {
  return `${INSTRUCTIONS}\n\n<atlas>\n${JSON.stringify(atlasForTutor(dataDir))}\n</atlas>`
}

/** What the student is looking at, as sent by the app with each question. */
export interface ViewContext {
  view?: string
  organelle?: string
  reaction?: string
  perturbation?: string
  metabolicState?: string
  labTab?: string
  structure?: string
  sidebar?: string
}

const CONTEXT_LABELS: Record<keyof ViewContext, string> = {
  view: 'view',
  organelle: 'organelle in focus',
  reaction: 'reaction open',
  perturbation: 'toxin, drug or disease applied',
  metabolicState: 'metabolic state',
  labTab: 'cytoskeleton lab tab',
  structure: 'protein structure shown',
  sidebar: 'sidebar tab',
}

/** The question as the model receives it: where the student is, then what they asked. */
export function questionWithContext(question: string, context: ViewContext): string {
  const lines = (Object.keys(CONTEXT_LABELS) as (keyof ViewContext)[])
    .filter((key) => typeof context[key] === 'string' && context[key] !== '')
    // Ids only: letters, digits and hyphens. Anything else was not put there by the app.
    .filter((key) => /^[\w -]{1,60}$/.test(context[key]!))
    .map((key) => `${CONTEXT_LABELS[key]}: ${context[key]}`)
  return `<current_view>\n${lines.length > 0 ? lines.join('\n') : 'the whole cell, nothing selected'}\n</current_view>\n\n${question}`
}
