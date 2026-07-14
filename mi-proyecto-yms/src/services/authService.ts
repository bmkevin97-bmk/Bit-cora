import type { AuthResponse, LoginCredentials, User } from '../types/auth'

const MOCK_USER: User = {
  email: 'icab',
  name: 'icab'
}

const MOCK_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxIiwibmFtZSI6IkFkbWluaXN0cmFkb3IiLCJlbWFpbCI6ImFkbWluQHRlc3QuY29tIiwiaWF0IjoxNTE2MjM5MDIyfQ.mock'

function simulateDelay(ms = 800): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function getStoredToken(): string | null {
  return sessionStorage.getItem('auth_token')
}

function saveSession(token: string): void {
  sessionStorage.setItem('auth_token', token)
}

function clearSession(): void {
  sessionStorage.removeItem('auth_token')
}

export interface AuthError {
  code: 'INVALID_CREDENTIALS' | 'NETWORK_ERROR' | 'UNKNOWN'
  message: string
}

function createError(code: AuthError['code'], message: string): AuthError {
  return { code, message }
}

export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    await simulateDelay()

    if (
      credentials.email.toLowerCase() === MOCK_USER.email &&
      (credentials.password === 'icab8' || credentials.password === 'caseta')
    ) {
      const response: AuthResponse = {
        token: MOCK_TOKEN,
        user: MOCK_USER
      }
      saveSession(response.token)
      return response
    }

    throw createError(
      'INVALID_CREDENTIALS',
      'Usuario o contraseña incorrectos.'
    )
  },

  logout(): void {
    clearSession()
  },

  getSession(): { token: string | null } {
    return {
      token: getStoredToken()
    }
  },

  isAuthenticated(): boolean {
    return getStoredToken() !== null
  }
}
