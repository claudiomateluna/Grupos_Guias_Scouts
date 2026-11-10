import { PDFDocument, rgb, StandardFonts, type PDFPage, type PDFFont, type RGB } from 'pdf-lib'

export interface DatosSiniestro {
  // Afectado
  nombreAfectado: string
  rutAfectado: string
  cargoAfectado?: string
  unidadAfectado?: string
  fechaNacimiento?: string
  edad?: string | number
  sexo?: string
  telefonoAfectado?: string
  direccionAfectado?: string
  comunaAfectado?: string
  ciudadAfectado?: string
  previsionSalud?: string
  peso?: string | number
  estatura?: string | number
  empleadorActividad?: string
  cargoOcupacion?: string
  funcionesCargo?: string
  deportesPasatiempos?: string
  otrosSeguros?: string
  enfermedadLimitacion?: string

  // Apoderado (si aplica)
  nombreApoderado?: string
  rutApoderado?: string
  telefonoApoderado?: string

  // Responsable / Dirigente
  nombreResponsable?: string
  rutResponsable?: string
  cargoResponsable?: string
  nombreGrupo?: string
  distrito?: string
  zona?: string
  fechaEmision?: string // Misma fecha para ambos formularios
  firmaBase64?: string  // Firma digital capturada en canvas (PNG)

  // Accidente
  fechaAccidente: string
  horaAccidente?: string
  lugarAccidente: string
  descripcionAccidente: string
  inicioIncapacidad?: string
  testigos?: string
  testigosDireccion?: string
  testigosTelefono?: string

  // Testigos estructurados
  testigo1Nombre?: string
  testigo1Direccion?: string
  testigo1Telefono?: string
  testigo2Nombre?: string
  testigo2Direccion?: string
  testigo2Telefono?: string

  // Médico / Centro Asistencial
  centroAsistencial?: string
  centroAsistencialDireccion?: string
  medicoTratante?: string
  fechaConsulta?: string
}

/**
 * Normaliza cualquier texto eliminando acentos/diacríticos y caracteres no soportados
 * por las fuentes estándar (Helvetica/WinAnsi) para prevenir signos de interrogación '??'.
 */
export function sanitizePdfText(text?: string | null): string {
  if (!text) return ''
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Elimina tildes (ej. 'Sofía' -> 'Sofia')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '') // Limpia caracteres especiales ajenos a Latin-1
}

/**
 * Convierte un Data URL base64 a Uint8Array de forma compatible con navegador y Node.js
 */
export function base64ToUint8Array(base64: string): Uint8Array {
  const clean = base64.replace(/^data:image\/\w+;base64,/, '')
  const binaryString = typeof atob !== 'undefined'
    ? atob(clean)
    : Buffer.from(clean, 'base64').toString('binary')
  const len = binaryString.length
  const bytes = new Uint8Array(len)
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i)
  }
  return bytes
}

/**
 * Función auxiliar para dibujar texto centrado en casillas individuales (Comb Field).
 */
export function drawComb(
  page: PDFPage,
  text: string,
  startX: number,
  y: number,
  cellWidth: number,
  font: PDFFont,
  fontSize: number,
  color: RGB = rgb(0.08, 0.08, 0.15)
) {
  const clean = text.replace(/[^a-zA-Z0-9]/g, '')
  for (let i = 0; i < clean.length; i++) {
    const char = clean[i]
    const w = font.widthOfTextAtSize(char, fontSize)
    const cx = startX + i * cellWidth + (cellWidth - w) / 2
    page.drawText(char, {
      x: cx,
      y,
      size: fontSize,
      font,
      color,
    })
  }
}

/**
 * Función auxiliar para dividir un texto en varias líneas según un ancho máximo en puntos.
 */
export function wrapText(text: string, maxWidth: number, font: PDFFont, fontSize: number): string[] {
  if (!text) return []
  const words = text.split(' ')
  const lines: string[] = []
  let currentLine = ''

  for (const word of words) {
    const candidate = currentLine ? `${currentLine} ${word}` : word
    const width = font.widthOfTextAtSize(candidate, fontSize)
    if (width <= maxWidth) {
      currentLine = candidate
    } else {
      if (currentLine) lines.push(currentLine)
      currentLine = word
    }
  }
  if (currentLine) lines.push(currentLine)
  return lines
}

/**
 * Genera el PDF oficial de Constancia de Accidente en Actividad Scout (AGSCh)
 */
export async function generateConstanciaAGSCh(
  datosRaw: DatosSiniestro,
  templateBytes?: ArrayBuffer
): Promise<Uint8Array> {
  let bytes = templateBytes
  if (!bytes) {
    const res = await fetch('/templates/seguro/constancia_agsch.pdf')
    if (!res.ok) throw new Error('No se pudo cargar la plantilla de Constancia AGSCh')
    bytes = await res.arrayBuffer()
  }

  const pdfDoc = await PDFDocument.load(bytes)
  const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold)
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const page = pdfDoc.getPages()[0]
  const color = rgb(0.05, 0.05, 0.2) // Azul marino institucional

  // Sanitizar todos los textos para compatibilidad con Helvetica
  const nombreResponsable = sanitizePdfText(datosRaw.nombreResponsable)
  const rutResponsable = sanitizePdfText(datosRaw.rutResponsable)
  const nombreGrupo = sanitizePdfText(datosRaw.nombreGrupo || 'Guias y Scouts Nua Mana')
  const distrito = sanitizePdfText(datosRaw.distrito || 'Distrito La Granja')
  const zona = sanitizePdfText(datosRaw.zona || 'Zona Santiago Sur')
  const nombreAfectado = sanitizePdfText(datosRaw.nombreAfectado)
  const rutAfectado = sanitizePdfText(datosRaw.rutAfectado)
  const cargoAfectado = sanitizePdfText(datosRaw.cargoAfectado || 'Beneficiario')
  const unidadAfectado = sanitizePdfText(datosRaw.unidadAfectado ? ` (${datosRaw.unidadAfectado})` : '')
  const lugarAccidente = sanitizePdfText(datosRaw.lugarAccidente)
  const descripcionAccidente = sanitizePdfText(datosRaw.descripcionAccidente)

  // A. Responsable (y = 588)
  if (nombreResponsable) {
    page.drawText(nombreResponsable.toUpperCase(), { x: 140, y: 588, size: 8.5, font, color })
  }
  if (rutResponsable) {
    page.drawText(rutResponsable, { x: 450, y: 588, size: 8.5, font, color })
  }
  page.drawText(nombreGrupo.toUpperCase(), { x: 220, y: 564, size: 8.5, font, color })
  page.drawText(distrito.toUpperCase(), { x: 160, y: 540, size: 8.5, font, color })
  page.drawText(zona.toUpperCase(), { x: 405, y: 540, size: 8.5, font, color })

  // B. Afectado (y = 426)
  if (nombreAfectado) {
    page.drawText(nombreAfectado.toUpperCase(), { x: 140, y: 426, size: 8.5, font, color })
  }
  if (rutAfectado) {
    page.drawText(rutAfectado, { x: 450, y: 426, size: 8.5, font, color })
  }
  page.drawText(`${cargoAfectado}${unidadAfectado}`.toUpperCase(), { x: 265, y: 402, size: 8.5, font, color })

  // C. Accidente (y = 318)
  if (datosRaw.fechaAccidente) {
    const parts = datosRaw.fechaAccidente.split(/[-/]/)
    let d = '', m = '', y = ''
    if (parts.length === 3) {
      if (parts[0].length === 4) { // YYYY-MM-DD
        y = parts[0].slice(-2); m = parts[1]; d = parts[2]
      } else { // DD-MM-YYYY
        d = parts[0]; m = parts[1]; y = parts[2].slice(-2)
      }
    }
    // Casillas día___/___/___ entre x=120 y x=175
    if (d) page.drawText(d, { x: 120, y: 318, size: 8.5, font, color })
    if (m) page.drawText(m, { x: 144, y: 318, size: 8.5, font, color })
    if (y) page.drawText(y, { x: 165, y: 318, size: 8.5, font, color })
  }

  if (lugarAccidente) {
    page.drawText(lugarAccidente.toUpperCase(), { x: 335, y: 318, size: 8, font, color })
  }

  // Descripción multilínea (y = 294, 270, 246)
  if (descripcionAccidente) {
    const descLines = wrapText(descripcionAccidente, 430, fontRegular, 8.5)
    if (descLines[0]) page.drawText(descLines[0], { x: 95, y: 294, size: 8.5, font: fontRegular, color })
    if (descLines[1]) page.drawText(descLines[1], { x: 95, y: 270, size: 8.5, font: fontRegular, color })
    if (descLines[2]) page.drawText(descLines[2], { x: 95, y: 246, size: 8.5, font: fontRegular, color })
  }

  // Firma responsable: Sólo debe ir la firma gráfica, justo desde la posición x: 50, y: 155
  if (datosRaw.firmaBase64) {
    try {
      const sigBytes = base64ToUint8Array(datosRaw.firmaBase64)
      const sigImg = await pdfDoc.embedPng(sigBytes)
      page.drawImage(sigImg, {
        x: 50,
        y: 155,
        width: 140,
        height: 48,
      })
    } catch (e) {
      console.warn('No se pudo estampar firma gráfica en Constancia:', e)
    }
  }

  return await pdfDoc.save()
}

/**
 * Genera el PDF oficial del Formulario de Reclamo MAPFRE Seguros
 * Utiliza campos nativos interactivos (AcroForm) en la Página 1,
 * y deja la Página 2 100% vacía para el médico tratante y aseguradora.
 */
export async function generateFormularioMAPFRE(
  datosRaw: DatosSiniestro,
  templateBytes?: ArrayBuffer
): Promise<Uint8Array> {
  let bytes = templateBytes
  if (!bytes) {
    const res = await fetch('/templates/seguro/formulario_mapfre.pdf')
    if (!res.ok) throw new Error('No se pudo cargar la plantilla de Formulario MAPFRE')
    bytes = await res.arrayBuffer()
  }

  const pdfDoc = await PDFDocument.load(bytes)
  const form = pdfDoc.getForm()

  const setField = (name: string, val: string | number | undefined | null) => {
    if (val === undefined || val === null || val === '') return
    try {
      const field = form.getTextField(name)
      if (field) {
        field.setText(sanitizePdfText(String(val)).toUpperCase())
      }
    } catch {
      // Ignorar si el campo no existe en la plantilla
    }
  }

  // Sanitización de textos base
  const nombreAfectado = datosRaw.nombreAfectado
  const rutAfectado = datosRaw.rutAfectado
  const telefonoAfectado = datosRaw.telefonoAfectado
  const direccionAfectado = datosRaw.direccionAfectado
  const comunaAfectado = datosRaw.comunaAfectado
  const ciudadAfectado = datosRaw.ciudadAfectado || 'SANTIAGO'
  const previsionSalud = datosRaw.previsionSalud || 'FONASA'

  const nombreApoderado = datosRaw.nombreApoderado
  const rutApoderado = datosRaw.rutApoderado
  const telefonoApoderado = datosRaw.telefonoApoderado

  // 1. Asegurado (Institucional AGSCh)
  setField('asegurado', 'ASOCIACION DE GUIAS Y SCOUTS DE CHILE')
  setField('rut_asegurador', '70.285.500-1')
  setField('telefono_asegurado', '+56 2 2689 3390')

  // 2. Accidentado
  setField('accidentado', nombreAfectado)
  setField('rut_accidentado', rutAfectado)
  setField('telefono_accidentado', telefonoAfectado)

  // 3. Apoderado
  setField('apoderado', nombreApoderado)
  setField('rut_apoderado', rutApoderado)
  setField('telefono_apoderado', telefonoApoderado)

  // 4. Direcciones
  const nombreGrupo = datosRaw.nombreGrupo || 'GUIAS Y SCOUTS NUA MANA'
  setField('direccion_comercial_asegurado', `REPUBLICA 252 (${nombreGrupo})`)
  setField('comuna_comercial_asegurado', (datosRaw.distrito || 'LA GRANJA').replace(/distrito\s*/i, '').trim())
  setField('ciudad_comercial_asegurado', 'SANTIAGO')

  setField('direccion_particular_asegurado', direccionAfectado)
  setField('comuna_particular_asegurado', comunaAfectado)
  setField('ciudad_particular_asegurado', ciudadAfectado)

  // 5. Datos Personales
  setField('nacionalidad', 'CHILENA')
  setField('fecha_nacimiento', datosRaw.fechaNacimiento)
  setField('edad', datosRaw.edad)
  setField('sexo', datosRaw.sexo)
  setField('peso', datosRaw.peso ? `${datosRaw.peso} KG` : '')
  setField('estatura', datosRaw.estatura ? `${datosRaw.estatura} M` : '')

  // 6. Actividad y Ocupación
  const esMenorONNJ =
    (Number(datosRaw.edad) > 0 && Number(datosRaw.edad) < 18) ||
    !datosRaw.cargoAfectado ||
    datosRaw.cargoAfectado.toLowerCase().includes('beneficiari')
  const cargoOcupacion =
    datosRaw.cargoOcupacion || (esMenorONNJ ? 'Beneficiario' : (datosRaw.cargoAfectado || 'Beneficiario'))
  const empleadorActividad =
    datosRaw.empleadorActividad || (Number(datosRaw.edad) < 18 || esMenorONNJ ? 'ESTUDIANTE' : 'INDEPENDIENTE')
  const funcionesCargo =
    datosRaw.funcionesCargo || (esMenorONNJ ? 'Estudiante y Scout' : 'ACTIVIDADES LABORALES Y SCOUT')
  setField('cargo', cargoOcupacion)
  setField('empleador_actividad', empleadorActividad)
  setField('funciones_cargo', funcionesCargo)
  setField('deportes_pasatiempos', datosRaw.deportesPasatiempos || 'SCOUTISMO')
  setField('enfermedad_limitacion_fisica', datosRaw.enfermedadLimitacion || 'NINGUNA')
  setField('otros_seguros', datosRaw.otrosSeguros || 'NINGUNO')
  setField('tipo_de_prevision', previsionSalud)

  // 7. Accidente y Casillas de Fecha (1 dígito por casilla en los 6 campos AcroForm)
  if (datosRaw.fechaAccidente) {
    const parts = datosRaw.fechaAccidente.split(/[-/]/)
    let d = '', m = '', y = ''
    if (parts.length === 3) {
      if (parts[0].length === 4) { // YYYY-MM-DD
        y = parts[0].slice(-2); m = parts[1]; d = parts[2]
      } else { // DD-MM-YYYY
        d = parts[0]; m = parts[1]; y = parts[2].slice(-2)
      }
    }
    const dStr = d.padStart(2, '0')
    const mStr = m.padStart(2, '0')
    const yStr = y.padStart(2, '0')
    setField('fecha_accidente_dia_1', dStr[0] || '')
    setField('fecha_accidente_dia_2', dStr[1] || '')
    setField('fecha_accidente_mes_1', mStr[0] || '')
    setField('fecha_accidente_mes_2', mStr[1] || '')
    setField('fecha_accidente_ano_1', yStr[0] || '')
    setField('fecha_accidente_ano_2', yStr[1] || '')
  }

  setField('lugar_accidente', datosRaw.lugarAccidente)
  setField('hora_accidente', datosRaw.horaAccidente)
  setField('descripcion_accidente', datosRaw.descripcionAccidente)
  setField('cuando_comenzo_su_incapacidad', datosRaw.inicioIncapacidad || 'INMEDIATA AL ACCIDENTE')
  setField('observaciones_siniestros_anteriores', 'NINGUNA')

  // 8. Testigos
  const test1Nom = datosRaw.testigo1Nombre || datosRaw.testigos
  const test1Dir = datosRaw.testigo1Direccion || datosRaw.testigosDireccion
  const test1Tel = datosRaw.testigo1Telefono || datosRaw.testigosTelefono
  setField('testigo_1_accidente', test1Nom)
  setField('direccion_testigo_1_accidente', test1Dir)
  setField('telefono_testigo_1_accidente', test1Tel)

  setField('testigo_2_accidente', datosRaw.testigo2Nombre)
  setField('direccion_testigo_2_accidente', datosRaw.testigo2Direccion)
  setField('telefono_testigo_2_accidente', datosRaw.testigo2Telefono)

  // 9. Médico / Centro Asistencial
  const nombreDoctor = datosRaw.medicoTratante || ''
  const partesCentro = [datosRaw.centroAsistencial, datosRaw.centroAsistencialDireccion].filter(Boolean)
  const direccionDoctor = partesCentro.join(' / ')

  setField('doctor_1_nombre', nombreDoctor)
  setField('doctor_1_direccion', direccionDoctor)

  const fechaCon = datosRaw.fechaConsulta || datosRaw.fechaAccidente
  if (fechaCon) {
    const parts = fechaCon.split(/[-/]/)
    let d = '', m = '', y = ''
    if (parts.length === 3) {
      if (parts[0].length === 4) {
        y = parts[0].slice(-2); m = parts[1]; d = parts[2]
      } else {
        d = parts[0]; m = parts[1]; y = parts[2].slice(-2)
      }
    }
    setField('doctor_1_dia', d)
    setField('doctor_1_mes', m)
    setField('doctor_1_ano', y)
  }

  // 10. Pie de Página (Firma y Fecha sincronizadas con Constancia)
  const hoyStr = new Date().toLocaleDateString('es-CL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
  const fechaPie = datosRaw.fechaEmision || hoyStr
  setField('fecha', fechaPie)

  // Firma: Si hay imagen de firma digital, estamparla en el recuadro firma_reclamante
  if (datosRaw.firmaBase64) {
    try {
      const sigBytes = base64ToUint8Array(datosRaw.firmaBase64)
      const sigImg = await pdfDoc.embedPng(sigBytes)
      const p1 = pdfDoc.getPages()[0]
      p1.drawImage(sigImg, {
        x: 320,
        y: 48,
        width: 175,
        height: 35,
      })
    } catch (e) {
      console.warn('No se pudo estampar firma gráfica en MAPFRE:', e)
      setField('firma_reclamante', datosRaw.nombreResponsable)
    }
  } else {
    setField('firma_reclamante', datosRaw.nombreResponsable)
  }

  // PÁGINA 2: SE DEJA COMPLETAMENTE EN BLANCO (NO SE MODIFICA NADA)

  return await pdfDoc.save()
}

/**
 * Utilidad de descarga directa de un Blob/Uint8Array en el navegador
 */
export function downloadPdfBlob(bytes: Uint8Array, filename: string): void {
  const blob = new Blob([bytes as any], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
