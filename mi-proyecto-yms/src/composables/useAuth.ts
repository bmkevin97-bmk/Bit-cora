import { reactive, computed } from 'vue'
import { useRouter } from 'vue-router'
import { isAxiosError } from 'axios'
import { login as authLogin } from '../services/auth.service'
import type { LoginCredentials, User } from '../types/auth'

interface AuthState {
  user: User | null
  token: string | null
  loading: boolean
  error: string | null
}

const state = reactive<AuthState>({
  user: null,
  token: null,
  loading: false,
  error: null
})

function initializeSession(): void {
  const username = sessionStorage.getItem('username')
  const nombre = sessionStorage.getItem('nombre')
  const token = sessionStorage.getItem('auth_token')
  if (username && nombre) {
    state.user = { email: username, name: nombre }
  }
  state.token = token
}

export function useAuth() {
  const router = useRouter()

  const isAuthenticated = computed(() => state.token !== null)

  async function login(credentials: LoginCredentials): Promise<boolean> {
    state.loading = true
    state.error = null

    console.group('LOGIN REQUEST')
    console.log('URL:', '/auth')
    console.log('Payload:', {
      username: credentials.email,
      password: credentials.password
    })
    console.groupEnd()

    try {
      const data = await authLogin({
        username: credentials.email,
        password: credentials.password
      })

      console.group('LOGIN RESPONSE')
      console.log(data)
      console.groupEnd()

      sessionStorage.setItem('usuarioId', String(data.UsuarioId))
      sessionStorage.setItem('username', data.Username)
      sessionStorage.setItem('nombre', data.Nombre)
      sessionStorage.setItem('rol', data.Rol)
      sessionStorage.setItem('auth_token', '1')

      state.token = '1'
      state.user = { email: data.Username, name: data.Nombre }
      return true
    } catch (err: unknown) {
      console.group('LOGIN ERROR')
      console.error('Error completo:', err)
      if (isAxiosError(err)) {
        console.log('response.status:', err.response?.status)
        console.log('response.data:', err.response?.data)
        console.log('response.headers:', err.response?.headers)
        console.log('config.url:', err.config?.url)
        console.log('config.method:', err.config?.method)
      } else {
        console.log('error.message:', (err as Error).message)
        console.log('error.stack:', (err as Error).stack)
      }
      console.groupEnd()

      const error = err as { response?: { data?: { message?: string } }; message?: string }
      state.error = error.response?.data?.message ?? 'Usuario o contraseña incorrectos.'
      return false
    } finally {
      state.loading = false
    }
  }

  function logout(): void {
    sessionStorage.removeItem('usuarioId')
    sessionStorage.removeItem('username')
    sessionStorage.removeItem('nombre')
    sessionStorage.removeItem('rol')
    sessionStorage.removeItem('auth_token')
    state.token = null
    state.user = null
    state.error = null
    localStorage.removeItem('vistaActual')
    router.push({ name: 'login' })
  }

  function clearError(): void {
    state.error = null
  }

  initializeSession()

  return {
    user: computed(() => state.user),
    token: computed(() => state.token),
    loading: computed(() => state.loading),
    error: computed(() => state.error),
    isAuthenticated,
    login,
    logout,
    clearError
  }
}
