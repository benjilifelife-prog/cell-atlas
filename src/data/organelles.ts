import raw from '@data/organelles.json'

export interface Organelle {
  id: string
  name: string
  description: string
}

export const organelles: Organelle[] = raw

export const organelleById = new Map(organelles.map((organelle) => [organelle.id, organelle]))
