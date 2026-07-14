import api from './api'

export interface Remolque {
  NoRemolque: string
  Placa: string | null
}

export async function getRemolques(): Promise<Remolque[]> {
  const { data } = await api.get<Remolque[]>('/remolques')
  return data
}
