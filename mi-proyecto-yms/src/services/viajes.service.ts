import api from './api'

export interface Viaje {
  ViajeId: number
  NoViaje: string
  NombreOperador: string
  NoEmpleado: string
  Caseta: string
  Estatus: string
  AsignacionId: number
  NoUnidad: string
  PlacaUnidad: string
  NoRemolque1: string
  PlacaRemolque1: string
  NoDolly: string | null
  PlacasDolly: string | null
  NoRemolque2: string | null
  PlacaRemolque2: string | null
}

export async function getViajePorNumero(noViaje: string): Promise<Viaje> {
  const { data } = await api.get<Viaje>(`/viajes/numero/${noViaje}`)
  return data
}
