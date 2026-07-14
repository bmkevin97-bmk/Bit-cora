import api from './api'

export interface LoginRequest {
  username: string
  password: string
}

export interface LoginResponse {
  UsuarioId: number
  Username: string
  Nombre: string
  Rol: string
}

export async function login(credentials: LoginRequest): Promise<LoginResponse> {
  const { data } = await api.post<LoginResponse>('/auth', credentials)
  return data
}
