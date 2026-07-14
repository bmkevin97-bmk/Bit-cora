import type { BitacoraRecord } from '../interfaces/bitacora.interface'

type ColumnDef = {
  field: keyof BitacoraRecord
  label: string
}

const COLUMNS: ColumnDef[] = [
  { field: 'id', label: 'ID' },
  { field: 'TipoMov', label: 'Tipo' },
  { field: 'nombre', label: 'Nombre' },
  { field: 'id_unidad', label: 'Unidad' },
  { field: 'id_dolly', label: 'Dolly' },
  { field: 'id_remolque1', label: 'Remolque 1' },
  { field: 'id_remolque2', label: 'Remolque 2' },
  { field: 'Cargado', label: 'Cargado' },
  { field: 'tiempo', label: 'Fecha' },
  { field: 'username', label: 'Caseta' },
]

function formatDate(isoString: string): string {
  const sep = isoString.includes('T') ? 'T' : isoString.includes(' ') ? ' ' : null
  if (!sep) return isoString
  const [datePart, timePart] = isoString.split(sep)
  const [year, month, day] = datePart.split('-')
  if (!day || !timePart) return isoString
  const [hh, mm] = timePart.split(':')
  return `${day}/${month}/${year} ${hh}:${mm}`
}

function getFieldValue(record: BitacoraRecord, field: keyof BitacoraRecord): string {
  const value = record[field]
  if (value === null || value === undefined) return ''
  if (field === 'tiempo' && typeof value === 'string') {
    return formatDate(value)
  }
  return String(value)
}

function escapeCsv(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n') || value.includes('\r')) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

export function convertToCsvString(records: BitacoraRecord[]): string {
  const headers = COLUMNS.map(c => c.label)
  const rows = records.map((record) =>
    COLUMNS.map(col => escapeCsv(getFieldValue(record, col.field)))
  )
  const bom = '\uFEFF'
  const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\r\n')
  return bom + csvContent
}

export function generateFilename(): string {
  const now = new Date()
  const day = String(now.getDate()).padStart(2, '0')
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const year = now.getFullYear()
  const hours = String(now.getHours()).padStart(2, '0')
  const minutes = String(now.getMinutes()).padStart(2, '0')
  return `reporte_${day}-${month}-${year}_${hours}${minutes}.csv`
}
