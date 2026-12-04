import { db } from '@/lib/db'

export interface ArchivoCampamentoInput {
  id: string
  nombre: string
  tipo_mime: string
  tamano_bytes: number
  data_url: string
}

/**
 * Guarda el contenido binario (Data URL) de un adjunto o foto en la tabla
 * separada `campamento_archivos` para no inflar `campamento_preparaciones`.
 */
export async function guardarArchivoCampamento(archivo: ArchivoCampamentoInput): Promise<void> {
  await db.campamento_archivos.put({
    id: archivo.id,
    nombre: archivo.nombre,
    tipo_mime: archivo.tipo_mime,
    tamano_bytes: archivo.tamano_bytes,
    data_url: archivo.data_url,
    created_at: new Date().toISOString()
  })
}

/**
 * Obtiene el Data URL de un archivo: usa el embebido si existe (registros legacy)
 * o lo lee bajo demanda desde `db.campamento_archivos`.
 */
export async function obtenerDataUrlArchivo(
  id: string,
  fallbackDataUrl?: string
): Promise<string | undefined> {
  if (fallbackDataUrl) return fallbackDataUrl
  const registro = await db.campamento_archivos.get(id)
  return registro?.data_url
}

/**
 * Carga múltiples Data URLs en lote para miniaturas de galería.
 */
export async function obtenerDataUrlsBatch(ids: string[]): Promise<Record<string, string>> {
  if (ids.length === 0) return {}
  const registros = await db.campamento_archivos.bulkGet(ids)
  const mapa: Record<string, string> = {}
  registros.forEach(reg => {
    if (reg?.id && reg.data_url) {
      mapa[reg.id] = reg.data_url
    }
  })
  return mapa
}
