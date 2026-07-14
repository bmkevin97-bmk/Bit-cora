import api from './api'

export interface Dolly {
  NoDolly: string
  PlacasDolly: string | null
}

export async function getDolly(): Promise<Dolly[]> {
  const { data } = await api.get<Dolly[]>('/dolly')
  return data
}
