import api from './api'

export interface Movimiento {
  NoViaje: string
  NoEmpleado: string
  Nombre: string
  Caseta: string
  NoUnidad: string
  NoRemolque1: string
  NoDolly: string
  NoRemolque2: string
  PlacasR1: string
  PlacasDolly: string
  PlacasR2: string
  Cargado: boolean | null
  Thermo: boolean | null
  Temperatura: string
  TipoMovimiento: string
  Usuario: string
}

export async function guardarMovimiento(movimiento: Movimiento): Promise<unknown> {
  const { data } = await api.post('/movimientos', movimiento)
  return data
}
