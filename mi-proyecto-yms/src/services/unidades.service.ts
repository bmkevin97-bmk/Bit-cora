import api from './api'

export interface Unidad {
  UnidadId: number
  NoUnidad: string
  Placa: string
}

export async function getUnidades(): Promise<Unidad[]> {
  const { data } = await api.get<Unidad[]>('/unidades')
  return data
}
