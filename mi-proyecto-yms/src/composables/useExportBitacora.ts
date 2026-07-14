import { ref } from 'vue'
import type { BitacoraRecord } from '../interfaces/bitacora.interface'
import { convertToCsvString, generateFilename } from '../utils/csvHelper'

const API_URL = import.meta.env.VITE_API_URL || 'http://192.168.1.6:7080'

function getAuthHeaders(): Record<string, string> {
  const token = sessionStorage.getItem('auth_token')
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }
  return headers
}

export function useExportBitacora() {
  const isLoading = ref(false)
  const isError = ref(false)
  const errorMessage = ref('')

  async function exportToCsv(): Promise<void> {
    isLoading.value = true
    isError.value = false
    errorMessage.value = ''

    try {
      const url = `${API_URL}/getBitacora`
      const payload = {}

      const response = await fetch(url, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const errorText = await response.text().catch(() => '')
        throw new Error(`Error HTTP ${response.status}: ${response.statusText}${errorText ? ` - ${errorText}` : ''}`)
      }

      const json = await response.json()

      let records: BitacoraRecord[] = []
      if (Array.isArray(json)) {
        records = json
      } else if (Array.isArray(json.data)) {
        records = json.data
      } else if (Array.isArray(json.registros)) {
        records = json.registros
      }

      if (records.length === 0) {
        throw new Error('No hay registros para exportar')
      }

      const csv = convertToCsvString(records)
      const blob = new Blob([csv], { type: 'text/csv; charset=utf-8' })
      const urlBlob = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = urlBlob
      anchor.download = generateFilename()
      anchor.style.display = 'none'
      document.body.appendChild(anchor)
      anchor.click()
      requestAnimationFrame(() => {
        document.body.removeChild(anchor)
        URL.revokeObjectURL(urlBlob)
      })
    } catch (error: unknown) {
      isError.value = true
      console.error('Error en exportToCsv:', error)
      if (error instanceof TypeError) {
        errorMessage.value = `Error de conexión: no se pudo contactar el servidor (${API_URL}/getBitacora). Detalle: ${error.message}`
      } else if (error instanceof Error) {
        errorMessage.value = error.message
      } else {
        errorMessage.value = 'Error inesperado al exportar.'
      }
    } finally {
      isLoading.value = false
    }
  }

  function clearError(): void {
    isError.value = false
    errorMessage.value = ''
  }

  return {
    isLoading,
    isError,
    errorMessage,
    exportToCsv,
    clearError,
  }
}
