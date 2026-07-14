import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { BitacoraRecord } from '../../interfaces/bitacora.interface'
import { convertToCsvString } from '../../utils/csvHelper'
import { getUnidades } from '../../services/unidades.service'
import type { Unidad } from '../../services/unidades.service'
import { getRemolques } from '../../services/remolques.service'
import type { Remolque } from '../../services/remolques.service'
import { getDolly } from '../../services/dolly.service'
import type { Dolly } from '../../services/dolly.service'
import { getViajePorNumero } from '../../services/viajes.service'
import { useAuth } from '../../composables/useAuth'
import { guardarMovimiento } from '../../services/movimientos.service'
import type { Movimiento } from '../../services/movimientos.service'

function getAuthHeaders(): Record<string, string> {
  const token = sessionStorage.getItem('auth_token')
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }
  return headers
}

interface CachedRecord extends BitacoraRecord {
  _fecha: Date | null
}

let cacheData: CachedRecord[] | null = null
let cacheTimestamp = 0
const CACHE_TTL = 60000

async function fetchData(API_URL: string): Promise<CachedRecord[]> {
  const url = `${API_URL}/getBitacora`
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 30000)
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({}),
      signal: controller.signal
    })
    clearTimeout(timeoutId)
    if (!res.ok) {
      throw new Error(`Error HTTP ${res.status}: ${res.statusText}`)
    }
    let response
    try {
      response = await res.json()
    } catch {
      throw new Error('La respuesta del servidor no es JSON válido')
    }
    let data: any[] = []
    if (Array.isArray(response)) {
      data = response
    } else if (Array.isArray(response.data)) {
      data = response.data
    } else if (Array.isArray(response.registros)) {
      data = response.registros
    }
    return data.map((r: any) => ({
      id: r.id,
      TipoMov: String(r.TipoMov ?? ''),
      Cargado: r.Cargado ?? null,
      tiempo: r.tiempo ?? '',
      username: r.username ?? '',
      nombre: r.nombre ?? '',
      id_unidad: r.id_unidad ?? '',
      id_remolque1: r.id_remolque1 ?? null,
      id_dolly: r.id_dolly ?? null,
      id_remolque2: r.id_remolque2 ?? null,
      _fecha: null
    }))
  } catch (e) {
    clearTimeout(timeoutId)
    throw e
  }
}

const _fechaCache = new WeakMap<CachedRecord, Date | null>()

function parseISOLocal(isoString: string): Date | null {
  if (!isoString) return null
  const cleaned = isoString.includes('T') ? isoString : isoString.replace(' ', 'T')
  const [datePart, timeFull] = cleaned.split('T')
  if (!datePart || !timeFull) return null
  const [year, month, day] = datePart.split('-').map(Number)
  if (!year || !month || !day) return null
  const timeClean = timeFull.replace(/Z$/i, '').replace(/[+-]\d{2}:?\d{2}$/, '')
  const [hour, minute, secondPart] = timeClean.split(':')
  const seconds = secondPart ? Math.floor(Number(secondPart)) : 0
  const ms = secondPart?.includes('.')
    ? Number(secondPart.split('.')[1].padEnd(3, '0').slice(0, 3))
    : 0
  const result = new Date(year, month - 1, day, Number(hour) || 0, Number(minute) || 0, seconds, ms)
  return isNaN(result.getTime()) ? null : result
}

function getFechaLazy(r: CachedRecord): Date | null {
  if (!r.tiempo) return null
  let d = _fechaCache.get(r)
  if (d === undefined) {
    d = parseISOLocal(r.tiempo)
    if (d) {
      const naive = new Date(r.tiempo)
      if (!isNaN(naive.getTime())) {
        console.log(
          `[getFechaLazy] id=${r.id} original="${r.tiempo}" ` +
          `new Date().getDate()=${naive.getDate()} getMonth()=${naive.getMonth()+1} ` +
          `→ parseISOLocal.getDate()=${d.getDate()} getMonth()=${d.getMonth()+1}` +
          (naive.getDate() !== d.getDate() ? ' *** DÍA CAMBIÓ ***' : '')
        )
      }
    }
    _fechaCache.set(r, d)
  }
  return d
}

async function fetchDataFromCache(API_URL: string): Promise<CachedRecord[]> {
  const now = Date.now()
  if (cacheData && now - cacheTimestamp < CACHE_TTL) {
    return cacheData
  }
  cacheData = await fetchData(API_URL)
  cacheTimestamp = now
  return cacheData
}




type TipoMov = 'ENTRADA' | 'SALIDA'

interface Registro {
  id: number
  TipoMov: TipoMov
  nombre: string
  id_unidad: string
  username: string
  tiempo: string
}

/* Interfaz para el manejo de unidades
interface Unidad {
  id: string 
  nombre: string
}*/

export function useBitacora() {

   /* ===== API URL ===== */
    const API_URL = import.meta.env.VITE_API_URL || 'http://192.168.1.6:7080'

    /* ===== ESTADO ORIGINAL ===== */
    const seleccion = ref<TipoMov | null>(null)
    const vistaActual = ref<'menu' | 'bitacora' | 'formulario_salida' | 'entrada_opcion' | 'entrada_movedor' | 'entrada_viaje' | 'reporte' | 'reporte_detalle' | 'formulario_entrada'>(
    (localStorage.getItem('vistaActual') as 'menu' | 'bitacora' | 'formulario_salida' | 'entrada_opcion' | 'entrada_movedor' | 'entrada_viaje' | 'reporte' | 'reporte_detalle' | 'formulario_entrada') ?? 'menu'
   )
   const filtroSeleccionado = ref('Activo')
   const registros = ref<Registro[]>([])

   /* ===== TODOS LOS REGISTROS (API COMPLETA) ===== */
   const todosLosRegistros = ref<CachedRecord[]>([])

   /* ===== NUEVO ESTADO: FLUJO DE SALIDA ===== */
   const empleadoId = ref('')
   const mostrarCamposSalida = ref(false)
   const datosEmpleado = ref<{ nombre: string; caseta?: string } | null>(null)
   const numeroViaje = ref('')
   const unidades = ref<string[]>([]) 
   const unidadSeleccionada = ref('')
    
   const placasSeleccionadas = ref<string[]>([]) 

   /* ===== NIVEL DE COMBUSTIBLE ===== */
   const nivelCombustible = ref(0)

   // Función para cambiar el color del medidor dinámicamente
   const colorCombustible = computed(() => {
    if (nivelCombustible.value <= 30) return '#d32f2f'
    if (nivelCombustible.value <= 70) return '#fbc02d'
    return '#4caf50'
   })

    /* ===== ESTADO NUEVO: REMOLQUE 1 (R1) ===== */
    const tieneR1 = ref(true)
    const idR1 = ref('')
    const placasR1 = ref('')
   const r1TienePlacas = ref<boolean | null>(null)
   const r1Cargado = ref<boolean | null>(null)
   const r1ThermoEncendido = ref<boolean | null>(null)
   const r1Temperatura = ref('')

   /* ===== ESTADOS REMOLQUE #2 ===== */
   const tieneR2 = ref(false)
   const idR2 = ref('')
   const placasR2 = ref('')
   const r2Cargado = ref(false)
   const r2ThermoEncendido = ref(false)
   const r2Temperatura = ref('')
   const nivelCombustibleR2 = ref(0)

   /* ===== ESTADOS DOLLY ===== */
   const idDolly = ref('')
   const placasDolly = ref('')

    /* ===== CATÁLOGO UNIDADES (cargado desde API) ===== */
    const unidadesCatalogo = ref<Unidad[]>([])

    /* ===== CATÁLOGO REMOLQUES (cargado desde API, usado por R1 y R2) ===== */
    const remolquesCatalogo = ref<Remolque[]>([])

    /* ===== CATÁLOGO DOLLY (cargado desde API) ===== */
    const dollyCatalogo = ref<Dolly[]>([])

    const placasUnidad = ref('')

    /* ===== WATCHERS REMOLQUES Y DOLLY ===== */
    watch(idR1, (nuevoId) => {
      const encontrado = remolquesCatalogo.value.find(r => r.NoRemolque === nuevoId)
      placasR1.value = encontrado ? (encontrado.Placa ?? '') : ''
    })

    watch(idR2, (nuevoId) => {
      const encontrado = remolquesCatalogo.value.find(r => r.NoRemolque === nuevoId)
      placasR2.value = encontrado ? (encontrado.Placa ?? '') : ''
    })

    watch(idDolly, (nuevoId) => {
      const encontrado = dollyCatalogo.value.find(d => d.NoDolly === nuevoId)
      placasDolly.value = encontrado ? (encontrado.PlacasDolly ?? '') : ''
    })

    /* ===== WATCHER PARA AUTO-FILL DE PLACAS UNIDAD ===== */
    watch(unidadSeleccionada, (nuevoId) => {
      const encontrado = unidadesCatalogo.value.find(u => u.NoUnidad === nuevoId)
      placasUnidad.value = encontrado ? (encontrado.Placa ?? '') : ''
    })

   /* ===== HANDLERS REUTILIZABLES PARA DATALIST ===== */
   // Guarda el valor anterior, lo limpia al enfocar para mostrar el catálogo completo,
   // y lo restaura al perder el foco si no se seleccionó nada nuevo.
   function crearDatalistHandler(source: { value: string }) {
     const previo = ref('')
     function onMousedown() {
       if (source.value) {
         previo.value = source.value
         source.value = ''
       }
     }
     function onFocus() {
       if (source.value) {
         previo.value = source.value
         source.value = ''
       }
     }
     function onBlur() {
       if (!source.value && previo.value) {
         source.value = previo.value
       }
     }
     return { onMousedown, onFocus, onBlur }
   }

   const { onMousedown: onMousedownUnidad, onFocus: onFocusUnidad, onBlur: onBlurUnidad } = crearDatalistHandler(unidadSeleccionada)
   const { onMousedown: onMousedownR1, onFocus: onFocusR1, onBlur: onBlurR1 } = crearDatalistHandler(idR1)
   const { onMousedown: onMousedownDolly, onFocus: onFocusDolly, onBlur: onBlurDolly } = crearDatalistHandler(idDolly)
   const { onMousedown: onMousedownR2, onFocus: onFocusR2, onBlur: onBlurR2 } = crearDatalistHandler(idR2)

   function limpiarUnidad() {
     unidadSeleccionada.value = ''
     placasUnidad.value = ''
   }

   function limpiarR1() {
     idR1.value = ''
     placasR1.value = ''
   }

   function limpiarDolly() {
     idDolly.value = ''
     placasDolly.value = ''
   }

   function limpiarR2() {
     idR2.value = ''
     placasR2.value = ''
   }

   const colorCombustibleR2 = computed(() => {
     if (nivelCombustibleR2.value <= 30) return '#d32f2f'
     if (nivelCombustibleR2.value <= 70) return '#fbc02d'
     return '#4caf50'
   })

   /* ===== CARGA ===== */
   const cargando = ref(false)
    const buscandoEmpleado = ref(false) 
    const buscandoViaje = ref(false)
    const guardandoMovimiento = ref(false)
    const viajeCargado = ref(false)

   /* ===== PAGINACIÓN ===== */
   const paginaActual = ref(1)
   const registrosPorPagina = 20

    let lastMappedTs = 0

    /* ===== API: OBTENER BITÁCORA ===== */
    const obtenerDatos = async () => {
     cargando.value = true
     try {
       const data = await fetchDataFromCache(API_URL)
       if (cacheTimestamp === lastMappedTs && registros.value.length > 0) {
         paginaActual.value = 1
         return
       }
        lastMappedTs = cacheTimestamp

        const TARGET_ID_LISTA = 0 /* ← ID DEL REGISTRO PROBLEMA */
        if (TARGET_ID_LISTA !== 0) {
          const target = data.find(r => Number(r.id) === TARGET_ID_LISTA)
          console.log(`[PANTALLA] obtenerDatos: id=${TARGET_ID_LISTA}`)
          console.log(`   tiempo raw="${target?.tiempo}"`)
          if (target) {
            const d = getFechaLazy(target)
            console.log(`   new Date(tiempo).toString()="${d?.toString()}"`)
            console.log(`   getDate()=${d?.getDate()} getMonth()=${d ? d.getMonth() + 1 : '?'} getFullYear()=${d?.getFullYear()}`)
          }
        }

        registros.value = data.map((r: CachedRecord) => ({
          id: r.id,
          TipoMov: String(r.TipoMov).toUpperCase() as TipoMov,
          nombre: r.nombre,
          id_unidad: r.id_unidad,
          username: r.username,
          tiempo: r.tiempo
        }))
       paginaActual.value = 1
       if (data.length > 0) {
         unidades.value = [...new Set(data.map(r => r.id_unidad).filter(Boolean))] as string[]
       }
     } catch (e) {
       registros.value = []
     } finally {
       cargando.value = false
     }
    }

    const cargarUnidadesDesdeBitacora = async () => {
    try {
      const data = await fetchDataFromCache(API_URL)
      unidades.value = [...new Set(data.map(r => r.id_unidad).filter(Boolean))] as string[]
    } catch {
      unidades.value = []
    }
   }

     const cargarUnidadesCatalogo = async () => {
       try {
         unidadesCatalogo.value = await getUnidades()
       } catch {
         unidadesCatalogo.value = []
       }
     }

     const cargarRemolquesCatalogo = async () => {
       try {
         remolquesCatalogo.value = await getRemolques()
       } catch {
         remolquesCatalogo.value = []
       }
     }

     const cargarDollyCatalogo = async () => {
       try {
         dollyCatalogo.value = await getDolly()
       } catch {
         dollyCatalogo.value = []
       }
     }

     /* NUEVA API: FLUJO DE SALIDA */
   const buscarEmpleado = async (e?: Event) => {
    if (e) {
      e.preventDefault()
      e.stopPropagation()
    }
    if (!empleadoId.value || buscandoEmpleado.value) return
    buscandoEmpleado.value = true

    try {
      datosEmpleado.value = { nombre: 'CHAN PECH JOSE AURELIO' }
      mostrarCamposSalida.value = true
      await cargarUnidadesDesdeBitacora()

    } catch (e) {
      console.error('Error al buscar empleado:', e)
    } finally {
      buscandoEmpleado.value = false
    }
   }
   
    // ===== BUSCAR VIAJE =====
    const buscarViaje = async (e?: Event) => {
    if (e) {
      e.preventDefault()
      e.stopPropagation()
    }
    if (!numeroViaje.value || buscandoEmpleado.value || buscandoViaje.value) return
    viajeCargado.value = false
    buscandoViaje.value = true
    try {
      const viaje = await getViajePorNumero(numeroViaje.value)
      datosEmpleado.value = { nombre: viaje.NombreOperador, caseta: viaje.Caseta }
      placasSeleccionadas.value = []
      empleadoId.value = viaje.NoEmpleado
      unidadSeleccionada.value = viaje.NoUnidad
      idR1.value = viaje.NoRemolque1
      placasR1.value = viaje.PlacaRemolque1
      idDolly.value = viaje.NoDolly ?? ''
      placasDolly.value = viaje.PlacasDolly ?? ''
      idR2.value = viaje.NoRemolque2 ?? ''
      placasR2.value = viaje.PlacaRemolque2 ?? ''
      viajeCargado.value = true
      mostrarCamposSalida.value = true
      await cargarUnidadesDesdeBitacora()
    } catch {
      // 404 or any error: same behavior as before (no fields shown)
    } finally {
      buscandoViaje.value = false
    }
   }

   const guardarViaje = async () => {
    if (guardandoMovimiento.value) return
    if (!numeroViaje.value) {
      alert('El número de viaje es obligatorio.')
      return
    }
    if (!datosEmpleado.value?.nombre) {
      alert('Debe existir un operador.')
      return
    }
    if (!empleadoId.value) {
      alert('Debe existir un número de empleado.')
      return
    }
    if (!unidadSeleccionada.value) {
      alert('Debe seleccionar una unidad.')
      return
    }
    if (!idR1.value) {
      alert('Debe existir un Remolque 1.')
      return
    }
    if (!placasR1.value) {
      alert('Debe existir una placa para Remolque 1.')
      return
    }
    if (idR2.value && !placasR2.value) {
      alert('Si existe Remolque 2, debe tener placas.')
      return
    }
    if (idDolly.value && !placasDolly.value) {
      alert('Si existe Dolly, debe tener placas.')
      return
    }
    if (r1ThermoEncendido.value === true && !r1Temperatura.value) {
      alert('Si Thermo está activado, la temperatura no puede estar vacía.')
      return
    }
    const movimiento: Movimiento = {
      NoViaje: numeroViaje.value,
      NoEmpleado: empleadoId.value,
      Nombre: datosEmpleado.value.nombre,
      Caseta: datosEmpleado.value.caseta ?? 'caseta3',
      NoUnidad: unidadSeleccionada.value,
      NoRemolque1: idR1.value,
      NoDolly: idDolly.value,
      NoRemolque2: idR2.value,
      PlacasR1: placasR1.value,
      PlacasDolly: placasDolly.value,
      PlacasR2: placasR2.value,
      Cargado: r1Cargado.value,
      Thermo: r1ThermoEncendido.value,
      Temperatura: r1Temperatura.value,
      TipoMovimiento: 'ENTRADA',
      Usuario: user.value?.name ?? ''
    }
    guardandoMovimiento.value = true
    try {
      const respuesta = await guardarMovimiento(movimiento)
      console.log('Movimiento registrado correctamente', respuesta)
      alert('Movimiento registrado correctamente.')
      limpiarFormularioViaje()
    } catch (error: unknown) {
      const err = error as { response?: { status?: number; data?: Record<string, unknown> } }
      const status = err.response?.status
      const backendData = err.response?.data
      const mensajeBackend = typeof backendData === 'object' && backendData !== null
        ? ((backendData as Record<string, unknown>).message as string | undefined)
        : undefined
      console.error('Error status:', status)
      console.error('Mensaje del backend:', mensajeBackend ?? '(sin mensaje)')
      console.error('Error completo:', error)
      alert(mensajeBackend ?? 'No fue posible registrar el movimiento.')
    } finally {
      guardandoMovimiento.value = false
    }
   }

   const limpiarFormularioViaje = () => {
    numeroViaje.value = ''
    datosEmpleado.value = null
    empleadoId.value = ''
    unidadSeleccionada.value = ''
    placasSeleccionadas.value = []
    idR1.value = ''
    placasR1.value = ''
    r1TienePlacas.value = null
    r1Cargado.value = null
    r1ThermoEncendido.value = null
    r1Temperatura.value = ''
    nivelCombustible.value = 0
    idDolly.value = ''
    placasDolly.value = ''
    idR2.value = ''
    placasR2.value = ''
    tieneR2.value = false
    r2Cargado.value = false
    r2ThermoEncendido.value = false
    r2Temperatura.value = ''
    nivelCombustibleR2.value = 0
    mostrarCamposSalida.value = false
   }

   /* ===== LÓGICA DE R1 ===== */
   const setR1 = (status: boolean) => {
    tieneR1.value = status
    if (!status) {
      idR1.value = ''
      placasR1.value = ''
      r1TienePlacas.value = null
      r1Cargado.value = null
      r1ThermoEncendido.value = null
      r1Temperatura.value = ''
    }
   }

   const toggleR1Placas = (val: boolean) => r1TienePlacas.value = val
   const toggleR1Cargado = (val: boolean) => r1Cargado.value = val
   const toggleR1Thermo = (val: boolean) => r1ThermoEncendido.value = val

   const togglePlaca = (placa: string) => {
    const index = placasSeleccionadas.value.indexOf(placa);

    if (index > -1) {
      placasSeleccionadas.value.splice(index, 1);
    } else {
      placasSeleccionadas.value.push(placa);
    }
   };

   const guardarSalida = async () => {
    // TODO: implementar guardado en API
   }

    /* ===== LIFECYCLE ===== */
    onMounted(() => {
     cargarUnidadesCatalogo()
     cargarRemolquesCatalogo()
     cargarDollyCatalogo()
     if (vistaActual.value === 'bitacora') {
       obtenerDatos()
     }
    })

   onUnmounted(() => {
     cargando.value = false
     cargandoReporte.value = false
   })

   /* ===== WATCH ===== */
   watch(vistaActual, (nuevaVista) => {
    if (nuevaVista === 'bitacora') {
      obtenerDatos()
     }
   })

   /* ===== ACCIONES ===== */
    const manejarSeleccion = (tipo: TipoMov) => {
    seleccion.value = tipo
   }



    const limpiarCampos = () => {
      buscandoEmpleado.value = false
      empleadoId.value = ''
      mostrarCamposSalida.value = false
      datosEmpleado.value = null
      unidadSeleccionada.value = ''
      placasSeleccionadas.value = []
      numeroViaje.value = ''
      setR1(false)
      tieneR2.value = false
      idR2.value = ''
      placasR2.value = ''
      r2Cargado.value = false
      r2ThermoEncendido.value = false
      r2Temperatura.value = ''
      nivelCombustibleR2.value = 0
      idDolly.value = ''
      placasDolly.value = ''
      nivelCombustible.value = 0
      remolqueR1.value = ''
    }

    const volverAlMenu = () => {
     cargando.value = false
     cargandoReporte.value = false
     vistaActual.value = 'menu'
     localStorage.setItem('vistaActual', 'menu')
     seleccion.value = null
     limpiarCampos()
     router.replace('/')
   }

    const cambiarFiltro = (filtro: string) => {
    filtroSeleccionado.value = filtro
    paginaActual.value = 1
   }

    /* ===== COMPUTEDS ===== */
    const registrosFiltrados = computed(() => {
    if (filtroSeleccionado.value === 'Activo') {
      return registros.value
    }

      return registros.value.filter(
      r => r.username === filtroSeleccionado.value
      )
     })

     const totalPaginas = computed(() => {
     return Math.ceil(registrosFiltrados.value.length / registrosPorPagina)
     })

    const registrosPaginados = computed(() => {
    const inicio = (paginaActual.value - 1) * registrosPorPagina
    const fin = inicio + registrosPorPagina
    return registrosFiltrados.value.slice(inicio, fin)
    })
  
   const cargandoReporte = ref(false)
   const descargandoReporte = ref(false)
   const errorReporte = ref('')
   const diasDisponibles = ref<string[]>([])
   const diaSeleccionado = ref('')
   const totalRegistros = ref(0)
    const rangosReporte = ref<{ hora: string; inicio: number; fin: number; habilitado: boolean; tieneRegistros: boolean; cantidad: number }[]>([])

    interface DayBucket {
      records: CachedRecord[]
      hourSet: Set<number>
      hourCount: number[]
    }
   let dayBuckets: Map<string, DayBucket> | null = null
    
    const cargarReporte = async () => {
    errorReporte.value = ''
    cargandoReporte.value = true
    try {
      const data = await fetchDataFromCache(API_URL)

      todosLosRegistros.value = data
      totalRegistros.value = data.length

      const dayMap = new Map<string, DayBucket>()
      const fechasSet = new Set<string>()

      for (let i = 0; i < data.length; i++) {
        const fecha = getFechaLazy(data[i])
        if (!fecha) continue
        const dia = String(fecha.getDate()).padStart(2, '0')
        const mes = String(fecha.getMonth() + 1).padStart(2, '0')
        const anio = fecha.getFullYear()
        const key = `${dia}/${mes}/${anio}`
        fechasSet.add(key)
        let bucket = dayMap.get(key)
        if (!bucket) {
          bucket = { records: [], hourSet: new Set(), hourCount: new Array(24).fill(0) }
          dayMap.set(key, bucket)
        }
        bucket.records.push(data[i])
        const h = fecha.getHours()
        bucket.hourSet.add(h)
        bucket.hourCount[h]++
      }
      dayBuckets = dayMap

      const fechas = Array.from(fechasSet).sort((a, b) => {
        const [dA, mA, yA] = a.split('/').map(Number)
        const [dB, mB, yB] = b.split('/').map(Number)
        return yB - yA || mB - mA || dB - dA
      })

      diasDisponibles.value = fechas

      if (fechas.length > 0) {
        diaSeleccionado.value = fechas[0]
        actualizarRangos(diaSeleccionado.value)
      }

      vistaActual.value = 'reporte_detalle'
      localStorage.setItem('vistaActual', 'reporte_detalle')
      router.push('/reporte')

    } catch (e) {
      let mensaje = 'Error al cargar los registros del reporte.'
      if (e instanceof DOMException && e.name === 'AbortError') {
        mensaje = 'La solicitud tardó demasiado tiempo. Verifique su conexión e intente de nuevo.'
      } else if (e instanceof TypeError) {
        mensaje = `Error de conexión: no se pudo contactar el servidor (${API_URL}/getBitacora).`
      } else if (e instanceof Error) {
        mensaje = e.message
      }
      errorReporte.value = mensaje
      todosLosRegistros.value = []
      diasDisponibles.value = []
      totalRegistros.value = 0
      dayBuckets = null
    } finally {
      cargandoReporte.value = false
    }
    }

    const actualizarRegistros = async () => {
      cacheData = null
      dayBuckets = null
      await cargarReporte()
    }

    const actualizarRangos = (dia: string) => {
      try {
        const bucket = dayBuckets?.get(dia)
        const hourSet = bucket?.hourSet ?? new Set<number>()

        const rangosBase = [
          { inicio: 1, fin: 3 },
          { inicio: 3, fin: 5 },
          { inicio: 5, fin: 7 },
          { inicio: 7, fin: 9 },
          { inicio: 9, fin: 11 },
          { inicio: 11, fin: 13 },
          { inicio: 13, fin: 15 },
          { inicio: 15, fin: 17 },
          { inicio: 17, fin: 19 },
          { inicio: 19, fin: 21 },
          { inicio: 21, fin: 23 },
          { inicio: 23, fin: 1 }
        ]

        const ahora = new Date()
        const [diaSel, mesSel, anioSel] = dia.split('/').map(Number)
        const fechaSeleccionada = new Date(anioSel, mesSel - 1, diaSel)
        const hoyInicio = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate())
        const esPasado = fechaSeleccionada < hoyInicio

        const fechaSig = new Date(fechaSeleccionada)
        fechaSig.setDate(fechaSig.getDate() + 1)
        const diaSig = String(fechaSig.getDate()).padStart(2, '0')
        const mesSig = String(fechaSig.getMonth() + 1).padStart(2, '0')
        const anioSig = fechaSig.getFullYear()
        const keySig = `${diaSig}/${mesSig}/${anioSig}`
        const bucketSig = dayBuckets?.get(keySig)

        rangosReporte.value = rangosBase.map(({ inicio, fin }) => {
          const labelInicio = String(inicio).padStart(2, '0')
          const labelFin = String(fin).padStart(2, '0')
          const label = `${labelInicio}:00 - ${labelFin}:00`

          const hourCount = bucket?.hourCount ?? []

          const tieneRegistros = (() => {
            if (inicio < fin) {
              for (let h = inicio; h < fin; h++) {
                if (hourSet.has(h)) return true
              }
              return false
            } else {
              for (let h = inicio; h < 24; h++) {
                if (hourSet.has(h)) return true
              }
              if (bucketSig?.hourSet.has(0)) return true
              return false
            }
          })()

          const cantidad = (() => {
            let total = 0
            if (inicio < fin) {
              for (let h = inicio; h < fin; h++) {
                total += hourCount[h] ?? 0
              }
            } else {
              for (let h = inicio; h < 24; h++) {
                total += hourCount[h] ?? 0
              }
              total += bucketSig?.hourCount[0] ?? 0
            }
            return total
          })()

          let habilitado = false
          let haPasadoRango = false

          if (esPasado) {
            habilitado = tieneRegistros
          } else if (fechaSeleccionada.getTime() === hoyInicio.getTime()) {
            haPasadoRango = inicio < fin
              ? inicio <= ahora.getHours()
              : inicio <= ahora.getHours() || ahora.getHours() < fin

            habilitado = haPasadoRango
          }

          console.log(
            `[actualizarRangos] Bloque ${label} | ` +
            `Hora local: ${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')} | ` +
            `Rango: ${String(inicio).padStart(2, '0')} - ${String(fin).padStart(2, '0')} | ` +
            `esPasado: ${esPasado} | esHoy: ${fechaSeleccionada.getTime() === hoyInicio.getTime()} | ` +
            `haPasadoRango: ${haPasadoRango} | tieneRegistros: ${tieneRegistros} | habilitado: ${habilitado}`
          )

          return { hora: label, inicio, fin, habilitado, tieneRegistros, cantidad }
        })

      } catch {
        rangosReporte.value = []
      }
    }
   
    const descargarReporteRango = async (dia: string, rango: string) => {
    descargandoReporte.value = true
    errorReporte.value = ''

    try {
      const [diaSel, mesSel, anioSel] = dia.split('/').map(Number)
      const [startStr, endStr] = rango.split(' - ')
      const horaInicio = Number(startStr.split(':')[0])
      const horaFin = Number(endStr.split(':')[0])

      let registrosFiltrados: BitacoraRecord[]

      const bucket = dayBuckets?.get(dia)
      if (bucket && bucket.records.length > 0) {
        registrosFiltrados = []
        if (horaInicio < horaFin) {
          for (const r of bucket.records) {
            const fecha = getFechaLazy(r)
            if (!fecha) continue
            const h = fecha.getHours()
            if (h >= horaInicio && h < horaFin) {
              registrosFiltrados.push(r)
            }
          }
        } else {
          const diaKeySig = `${String(diaSel + 1).padStart(2, '0')}/${String(mesSel).padStart(2, '0')}/${anioSel}`
          const bucketSig = dayBuckets?.get(diaKeySig)
          for (const r of bucket.records) {
            const fecha = getFechaLazy(r)
            if (!fecha) continue
            const h = fecha.getHours()
            if (h >= horaInicio) {
              registrosFiltrados.push(r)
            }
          }
          if (bucketSig) {
            for (const r of bucketSig.records) {
              const fecha = getFechaLazy(r)
              if (!fecha) continue
              const h = fecha.getHours()
              if (h < horaFin) {
                registrosFiltrados.push(r)
              }
            }
          }
        }
      } else {
        const startDate = new Date(anioSel, mesSel - 1, diaSel, horaInicio, 0, 0, 0)
        const endDate = new Date(anioSel, mesSel - 1, diaSel, horaFin, 0, 0, 0)

        const pad = (n: number) => String(n).padStart(2, '0')
        const fmtLocal = (d: Date) =>
          `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${String(d.getMilliseconds()).padStart(3, '0')}`

        const url = `${API_URL}/getBitacora`
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 30000)
        let res
        try {
          res = await fetch(url, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({
              fechaInicio: fmtLocal(startDate),
              fechaFin: fmtLocal(endDate)
            }),
            signal: controller.signal
          })
        } finally {
          clearTimeout(timeoutId)
        }

        if (!res.ok) {
          throw new Error(`Error HTTP ${res.status} al obtener datos del reporte`)
        }

        let rawResponse
        try {
          rawResponse = await res.json()
        } catch {
          rawResponse = null
        }

        let rawData: any[] = []
        if (Array.isArray(rawResponse)) {
          rawData = rawResponse
        } else if (rawResponse && Array.isArray(rawResponse.data)) {
          rawData = rawResponse.data
        } else if (rawResponse && Array.isArray(rawResponse.registros)) {
          rawData = rawResponse.registros
        }

        const diaSig = diaSel + 1

        registrosFiltrados = []
        for (const r of rawData) {
          const tiempo = r.tiempo ?? ''
          if (!tiempo) continue
          const sep = tiempo.includes('T') ? 'T' : tiempo.includes(' ') ? ' ' : null
          if (!sep) continue
          const [datePart, timeFull] = tiempo.split(sep)
          if (!datePart || !timeFull) continue
          const [yStr, mStr, dStr] = datePart.split('-')
          const hStr = timeFull.split(':')[0]
          const hora = parseInt(hStr, 10)
          const diaReg = parseInt(dStr, 10)
          const mesReg = parseInt(mStr, 10)
          const anioReg = parseInt(yStr, 10)
          if (isNaN(hora) || isNaN(diaReg) || isNaN(mesReg) || isNaN(anioReg)) continue
          let pasa = false
          if (horaInicio < horaFin) {
            pasa = diaReg === diaSel && mesReg === mesSel && anioReg === anioSel && hora >= horaInicio && hora < horaFin
          } else {
            const coincideFechaActual = diaReg === diaSel && mesReg === mesSel && anioReg === anioSel
            const coincideFechaSig = diaReg === diaSig && mesReg === mesSel && anioReg === anioSel
            pasa = (coincideFechaActual && hora >= horaInicio) || (coincideFechaSig && hora < horaFin)
          }
          if (pasa) {
            registrosFiltrados.push({
              id: r.id,
              TipoMov: String(r.TipoMov ?? ''),
              Cargado: r.Cargado ?? null,
              tiempo,
              username: r.username ?? '',
              nombre: r.nombre ?? '',
              id_unidad: r.id_unidad ?? '',
              id_remolque1: r.id_remolque1 ?? null,
              id_dolly: r.id_dolly ?? null,
              id_remolque2: r.id_remolque2 ?? null,
            })
          }
        }
      }

      if (registrosFiltrados.length === 0) {
        throw new Error('No hay registros para exportar en el rango seleccionado')
      }

      const csv = convertToCsvString(registrosFiltrados)
      const blob = new Blob([csv], { type: 'text/csv; charset=utf-8' })
      const urlObj = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = urlObj
      const filename = `reporte_${dia}_${rango.replace(/[: ]/g, '-')}.csv`
      a.download = filename
      a.style.display = 'none'
      document.body.appendChild(a)
      a.click()
      requestAnimationFrame(() => {
        document.body.removeChild(a)
        URL.revokeObjectURL(urlObj)
      })
    } catch (error: unknown) {
      let mensaje = 'Error al descargar el reporte'
      if (error instanceof DOMException && error.name === 'AbortError') {
        mensaje = 'La descarga tardó demasiado tiempo. Verifique su conexión e intente de nuevo.'
      } else if (error instanceof TypeError) {
        mensaje = `Error inesperado en la generación del archivo: ${error.message}`
      } else if (error instanceof Error) {
        mensaje = error.message
      }
      errorReporte.value = mensaje
    } finally {
      descargandoReporte.value = false
    }
  }
    
     const remolques = ref<any[]>([])
     const remolqueR1 = ref('')    
      const cargarRemolques= async () => {
      try{
        const res = await
       fetch('http://192.168.1.6:7080/remolques') 
       const data = await res.json()
       remolques.value = data
      } catch (error){
        console.error('Error cargando remolques:', error)
      }
    }

    watch(remolqueR1, (valor) =>{
      const encontrado = remolques.value.find(
        r => r.id === valor || r.ID === valor || r.numero === valor || r.remolque === valor
      )
      placasR1.value = encontrado ? encontrado.placa || encontrado.Placa : ''
    })
    
    const route = useRoute()
    const router = useRouter()
    const { user } = useAuth()
    watch(
      () => route.path,
      (ruta) => {
        cargando.value = false
        cargandoReporte.value = false
        if (ruta === '/') {
          vistaActual.value = 'menu'
        } else if (ruta === '/salida') {
          vistaActual.value = 'formulario_salida'
        } else if (ruta === '/bitacora') {
          vistaActual.value = 'bitacora'
        } else if (ruta === '/reporte') {
          if (vistaActual.value !== 'reporte_detalle') {
            vistaActual.value = 'reporte'
          }
        } else if (ruta === '/entrada') {
          vistaActual.value = 'entrada_opcion'
        }
      },
      { immediate: true }
    )



    const irAReporte = () => {
      todosLosRegistros.value = []
      diasDisponibles.value = []
      diaSeleccionado.value = ''
      totalRegistros.value = 0
      rangosReporte.value = []
      dayBuckets = null
      vistaActual.value = 'reporte'
      localStorage.setItem('vistaActual', 'reporte')
      router.push('/reporte')
    }

    const irAEntrada = () => {
      limpiarCampos()
      seleccion.value = 'ENTRADA'
      vistaActual.value = 'entrada_opcion'
      router.push('/entrada')
    }

    const irASalida = () => {
      limpiarCampos()
      seleccion.value = 'SALIDA'
      vistaActual.value = 'formulario_salida'
      router.push('/salida')
    }

    const irAMovedor = () => {
      limpiarCampos()
      vistaActual.value = 'entrada_movedor'
    }

    const irAViaje = () => {
      limpiarCampos()
      tieneR1.value = true
      vistaActual.value = 'entrada_viaje'
    }

    /* ===== EXPORT ===== */
   return {
    seleccion,
    vistaActual,
    filtroSeleccionado,
    registros,
    todosLosRegistros,
    registrosFiltrados,
    registrosPaginados,
    paginaActual,
    totalPaginas,
    cargando,
    buscandoEmpleado,
    buscandoViaje,
    guardandoMovimiento,
    viajeCargado,
    empleadoId,
    mostrarCamposSalida,
    datosEmpleado,
    unidades,
    unidadSeleccionada,
    placasSeleccionadas,
    togglePlaca,
    buscarEmpleado,
    guardarSalida,
    manejarSeleccion,
    volverAlMenu,
    cambiarFiltro,
    cargarUnidadesDesdeBitacora,
    irAEntrada,
    irASalida,
    irAMovedor,
    irAViaje,
    irAReporte,

    // Combustible R1
    nivelCombustible,
    colorCombustible,

    // Exportación de R1
    tieneR1,
    idR1,
    placasR1,
    r1TienePlacas,
    r1Cargado,
    r1ThermoEncendido,
    r1Temperatura,
    setR1,
    toggleR1Placas,
    toggleR1Cargado,
    toggleR1Thermo,

    // Exportación de R2
    tieneR2,
    idR2,
    placasR2,
    r2Cargado,
    r2ThermoEncendido,
    r2Temperatura,
    nivelCombustibleR2,
    colorCombustibleR2,

    // Exportación Dolly
    idDolly,
    placasDolly,

    // Exportación catálogos
    unidadesCatalogo,
    remolquesCatalogo,
    dollyCatalogo,
    placasUnidad,

    numeroViaje,
    buscarViaje,
    guardarViaje,
    cargarReporte,
    cargandoReporte,
    descargandoReporte,
    errorReporte,
    diasDisponibles,
    diaSeleccionado,
    totalRegistros,
    rangosReporte,

    actualizarRangos,
    actualizarRegistros,
    descargarReporteRango,
    remolques,
    remolqueR1,
    cargarRemolques,

    // Datalist handlers (clear & full catalog on focus)
    onMousedownUnidad,
    onFocusUnidad,
    onBlurUnidad,
    onMousedownR1,
    onFocusR1,
    onBlurR1,
    onMousedownDolly,
    onFocusDolly,
    onBlurDolly,
    onMousedownR2,
    onFocusR2,
    onBlurR2,
    limpiarUnidad,
    limpiarR1,
    limpiarDolly,
    limpiarR2
    
  }
}