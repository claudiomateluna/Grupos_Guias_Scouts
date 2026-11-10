'use client'

import { useState, useEffect, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import type { Perfil } from '@/types'
import {
  generateConstanciaAGSCh,
  generateFormularioMAPFRE,
  downloadPdfBlob,
  type DatosSiniestro,
} from '@/lib/pdf-seguro-service'
import { toast } from 'sonner'
import { differenceInDays, parseISO } from 'date-fns'

interface DashModSeguroWizardProps {
  isOpen: boolean
  onClose: () => void
  currentPerfil: Perfil
  onSuccess?: () => void
}

export default function DashModSeguroWizard({
  isOpen,
  onClose,
  currentPerfil,
  onSuccess,
}: DashModSeguroWizardProps) {
  const [step, setStep] = useState(0)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  // Búsqueda y selección de afectado
  const [searchTerm, setSearchTerm] = useState('')
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [selectedAfectado, setSelectedAfectado] = useState<any | null>(null)
  const [afectadoApoderado, setAfectadoApoderado] = useState<any | null>(null)
  const [afectadoFicha, setAfectadoFicha] = useState<any | null>(null)

  // Campos complementarios Ficha / Aseguradora MAPFRE
  const [peso, setPeso] = useState('')
  const [estatura, setEstatura] = useState('')
  const [previsionSalud, setPrevisionSalud] = useState('FONASA')
  const [cargoOcupacion, setCargoOcupacion] = useState('Beneficiario')
  const [empleadorActividad, setEmpleadorActividad] = useState('ESTUDIANTE')
  const [funcionesCargo, setFuncionesCargo] = useState('Estudiante y Scout')
  const [deportesPasatiempos, setDeportesPasatiempos] = useState('Scoutismo')
  const [otrosSeguros, setOtrosSeguros] = useState('Ninguno')
  const [enfermedadLimitacion, setEnfermedadLimitacion] = useState('Ninguna')

  // Datos del Accidente
  const hoyStr = new Date().toISOString().split('T')[0]
  const horaActualStr = new Date().toTimeString().slice(0, 5)
  const [fechaAccidente, setFechaAccidente] = useState(hoyStr)
  const [horaAccidente, setHoraAccidente] = useState(horaActualStr)
  const [lugarAccidente, setLugarAccidente] = useState('')
  const [descripcionAccidente, setDescripcionAccidente] = useState('')
  const [inicioIncapacidad, setInicioIncapacidad] = useState('Inmediata al accidente')
  const [centroAsistencial, setCentroAsistencial] = useState('')
  const [centroAsistencialDireccion, setCentroAsistencialDireccion] = useState('Urgencias')
  const [medicoTratante, setMedicoTratante] = useState('')
  const [diagnosticoInicial, setDiagnosticoInicial] = useState('')

  // Persona que reporta / Responsable (Sugerido por defecto el usuario en sesión, pero 100% editable o cambiable)
  const [nombreResponsable, setNombreResponsable] = useState(
    `${currentPerfil.nombres} ${currentPerfil.apellidos}`
  )
  const [rutResponsable, setRutResponsable] = useState(currentPerfil.rut || '')
  const [cargoResponsable, setCargoResponsable] = useState(
    currentPerfil.roles?.name || 'Responsable de Grupo'
  )
  const [searchResponsable, setSearchResponsable] = useState('')
  const [resultsResponsable, setResultsResponsable] = useState<any[]>([])
  const [searchingResponsable, setSearchingResponsable] = useState(false)
  const [linkedResponsable, setLinkedResponsable] = useState<string | null>(
    `${currentPerfil.nombres} ${currentPerfil.apellidos}`
  )

  // Firma digital (Canvas nativo HTML5)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [hasDrawn, setHasDrawn] = useState(false)
  const [firmaBase64, setFirmaBase64] = useState<string | null>(null)

  // Fecha compartida para emisión
  const hoyFormatted = new Date().toLocaleDateString('es-CL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
  const [fechaEmision, setFechaEmision] = useState(hoyFormatted)

  // Testigo 1
  const [testigo1Nombre, setTestigo1Nombre] = useState('')
  const [testigo1Direccion, setTestigo1Direccion] = useState('')
  const [testigo1Telefono, setTestigo1Telefono] = useState('')
  const [searchTestigo1, setSearchTestigo1] = useState('')
  const [resultsTestigo1, setResultsTestigo1] = useState<any[]>([])
  const [searchingTestigo1, setSearchingTestigo1] = useState(false)
  const [linkedUser1, setLinkedUser1] = useState<string | null>(null)

  // Testigo 2
  const [testigo2Nombre, setTestigo2Nombre] = useState('')
  const [testigo2Direccion, setTestigo2Direccion] = useState('')
  const [testigo2Telefono, setTestigo2Telefono] = useState('')
  const [searchTestigo2, setSearchTestigo2] = useState('')
  const [resultsTestigo2, setResultsTestigo2] = useState<any[]>([])
  const [searchingTestigo2, setSearchingTestigo2] = useState(false)
  const [linkedUser2, setLinkedUser2] = useState<string | null>(null)

  // Contacto y configuración nacional
  const [correoDestinatario, setCorreoDestinatario] = useState('birigoyen@guiasyscoutschile.cl')
  const [nombreEncargada, setNombreEncargada] = useState('Betsabé Irigoyen')

  // Estado de descarga de PDFs
  const [generatingConstancia, setGeneratingConstancia] = useState(false)
  const [generatingMapfre, setGeneratingMapfre] = useState(false)
  const [siniestroId, setSiniestroId] = useState<string | null>(null)

  // Cargar configuración institucional de seguros desde configuracion_sitio
  useEffect(() => {
    supabase
      .from('configuracion_sitio')
      .select('valor')
      .eq('categoria', 'seguro_scout')
      .eq('clave', 'contacto_nacional')
      .maybeSingle()
      .then(({ data }) => {
        if (data?.valor) {
          const cfg = data.valor as any
          if (cfg.correo) setCorreoDestinatario(cfg.correo)
          if (cfg.nombre) setNombreEncargada(cfg.nombre)
        }
      })
  }, [])

  // Función universal de búsqueda inteligente de integrantes (soporta nombre, apellido, nombre completo y RUT con/sin puntos)
  const buscarIntegrantes = async (rawTerm: string) => {
    const term = rawTerm.trim()
    if (!term) return []
    const noDots = term.replace(/\./g, '')
    const cleanDigits = term.replace(/[^0-9kK]/g, '')
    const words = term.split(/\s+/).filter(Boolean)

    let q = supabase
      .from('perfiles')
      .select('id, nombres, apellidos, rut, direccion, telefono, roles(name), unidades(nombre)')

    if (words.length >= 2) {
      const w1 = words[0]
      const w2 = words.slice(1).join(' ')
      q = q.or(
        `and(nombres.ilike.%${w1}%,apellidos.ilike.%${w2}%),and(nombres.ilike.%${w2}%,apellidos.ilike.%${w1}%),rut.ilike.%${noDots}%,rut.ilike.%${cleanDigits}%`
      )
    } else if (words.length === 1) {
      const w = words[0]
      const orParts = [`nombres.ilike.%${w}%`, `apellidos.ilike.%${w}%`]
      if (noDots) orParts.push(`rut.ilike.%${noDots}%`)
      if (cleanDigits.length >= 2) orParts.push(`rut.ilike.%${cleanDigits}%`)
      q = q.or(orParts.join(','))
    }

    const { data, error } = await q.limit(8)
    if (error) {
      console.error('Error buscando integrantes:', error)
      return []
    }
    return data || []
  }

  // Búsqueda de integrantes (afectado - Paso 1)
  useEffect(() => {
    if (!searchTerm.trim()) {
      setSearchResults([])
      return
    }
    const timer = setTimeout(async () => {
      setLoading(true)
      const res = await buscarIntegrantes(searchTerm)
      setSearchResults(res)
      setLoading(false)
    }, 250)
    return () => clearTimeout(timer)
  }, [searchTerm])

  // Búsqueda de integrantes (Testigo 1)
  useEffect(() => {
    if (!searchTestigo1.trim()) {
      setResultsTestigo1([])
      return
    }
    const timer = setTimeout(async () => {
      setSearchingTestigo1(true)
      const res = await buscarIntegrantes(searchTestigo1)
      setResultsTestigo1(res)
      setSearchingTestigo1(false)
    }, 250)
    return () => clearTimeout(timer)
  }, [searchTestigo1])

  // Búsqueda de integrantes (Testigo 2)
  useEffect(() => {
    if (!searchTestigo2.trim()) {
      setResultsTestigo2([])
      return
    }
    const timer = setTimeout(async () => {
      setSearchingTestigo2(true)
      const res = await buscarIntegrantes(searchTestigo2)
      setResultsTestigo2(res)
      setSearchingTestigo2(false)
    }, 250)
    return () => clearTimeout(timer)
  }, [searchTestigo2])

  // Búsqueda de dirigentes (Responsable a cargo)
  useEffect(() => {
    if (!searchResponsable.trim()) {
      setResultsResponsable([])
      return
    }
    const timer = setTimeout(async () => {
      setSearchingResponsable(true)
      const res = await buscarIntegrantes(searchResponsable)
      setResultsResponsable(res)
      setSearchingResponsable(false)
    }, 250)
    return () => clearTimeout(timer)
  }, [searchResponsable])

  // Al seleccionar un afectado, cargar apoderado y pre-llenar campos
  const handleSelectAfectado = async (p: any) => {
    let fullPerfil = p
    // Si faltara algún dato como fecha_nacimiento, rol o unidad, consultarlo completo
    if (!fullPerfil.fecha_nacimiento || !fullPerfil.roles || !fullPerfil.unidades) {
      const { data: completo } = await supabase
        .from('perfiles')
        .select('*, roles(*), unidades(*)')
        .eq('id', p.id)
        .maybeSingle()
      if (completo) {
        fullPerfil = { ...p, ...completo }
      }
    }
    setSelectedAfectado(fullPerfil)

    // Cargar ficha médica si existe
    const { data: ficha } = await supabase
      .from('perfiles_ficha_medica')
      .select('*')
      .eq('perfil_id', fullPerfil.id)
      .maybeSingle()
    setAfectadoFicha(ficha || null)

    // Previsión
    const prev = ficha?.prevision_salud || fullPerfil.sistema_salud || 'FONASA'
    setPrevisionSalud(prev)

    // Peso y Estatura
    if (ficha?.peso_kg || ficha?.peso) setPeso(String(ficha.peso_kg || ficha.peso))
    if (ficha?.estatura_m || ficha?.estatura) setEstatura(String(ficha.estatura_m || ficha.estatura))

    // Enfermedades o limitaciones
    const limit = ficha?.enfermedades_cronicas || ficha?.alergias || 'Ninguna'
    setEnfermedadLimitacion(limit)

    // Calcular edad
    const hoy = new Date()
    const cumple = fullPerfil.fecha_nacimiento ? new Date(fullPerfil.fecha_nacimiento) : null
    let edad = 0
    if (cumple && !isNaN(cumple.getTime())) {
      edad = hoy.getFullYear() - cumple.getFullYear()
      const m = hoy.getMonth() - cumple.getMonth()
      if (m < 0 || (m === 0 && hoy.getDate() < cumple.getDate())) edad--
    }

    const rolId = fullPerfil.rol_id ?? fullPerfil.roles?.id
    const rolNombre = (fullPerfil.roles?.name || '').toLowerCase()
    const esAdultoDirigente = rolId === 1 || rolId === 2 || rolId === 3 || rolNombre.includes('admin') || rolNombre.includes('dirigente') || rolNombre.includes('guiadora')
    const esApoderado = rolId === 4 || rolNombre.includes('apoderado')

    const esMenorDeEdad = edad > 0 && edad < 18
    const esNNJ = (!esAdultoDirigente && !esApoderado) || esMenorDeEdad

    if (esNNJ) {
      setCargoOcupacion('Beneficiario')
      setEmpleadorActividad('ESTUDIANTE')
      setFuncionesCargo('Estudiante y Scout')
    } else {
      setCargoOcupacion(fullPerfil.profesion || fullPerfil.roles?.name || 'Dirigente')
      setEmpleadorActividad(fullPerfil.empleador || 'Independiente')
      setFuncionesCargo('Actividades Laborales y Scout')
    }

    if (fullPerfil.apoderado_id) {
      const { data } = await supabase
        .from('perfiles')
        .select('*')
        .eq('id', fullPerfil.apoderado_id)
        .maybeSingle()
      if (data) setAfectadoApoderado(data)
      else setAfectadoApoderado(null)
    } else {
      setAfectadoApoderado(null)
    }
  }

  // Vincular usuario como Testigo 1
  const handleSelectTestigo1 = (p: any) => {
    const rol = p.roles?.name ? ` (${p.roles.name})` : ''
    setTestigo1Nombre(`${p.nombres} ${p.apellidos}${rol}`)
    setTestigo1Direccion(p.direccion || '')
    setTestigo1Telefono(p.telefono || '')
    setLinkedUser1(`${p.nombres} ${p.apellidos}`)
    setSearchTestigo1('')
    setResultsTestigo1([])
  }

  const handleClearTestigo1 = () => {
    setLinkedUser1(null)
    setTestigo1Nombre('')
    setTestigo1Direccion('')
    setTestigo1Telefono('')
  }

  // Vincular usuario como Testigo 2
  const handleSelectTestigo2 = (p: any) => {
    const rol = p.roles?.name ? ` (${p.roles.name})` : ''
    setTestigo2Nombre(`${p.nombres} ${p.apellidos}${rol}`)
    setTestigo2Direccion(p.direccion || '')
    setTestigo2Telefono(p.telefono || '')
    setLinkedUser2(`${p.nombres} ${p.apellidos}`)
    setSearchTestigo2('')
    setResultsTestigo2([])
  }

  const handleClearTestigo2 = () => {
    setLinkedUser2(null)
    setTestigo2Nombre('')
    setTestigo2Direccion('')
    setTestigo2Telefono('')
  }

  // Cambiar persona que reporta / Responsable
  const handleSelectResponsable = (p: any) => {
    setNombreResponsable(`${p.nombres} ${p.apellidos}`)
    setRutResponsable(p.rut || '')
    setCargoResponsable(p.roles?.name || 'Dirigente')
    setLinkedResponsable(`${p.nombres} ${p.apellidos}`)
    setSearchResponsable('')
    setResultsResponsable([])
  }

  const handleRestablecerResponsableAMi = () => {
    setNombreResponsable(`${currentPerfil.nombres} ${currentPerfil.apellidos}`)
    setRutResponsable(currentPerfil.rut || '')
    setCargoResponsable(currentPerfil.roles?.name || 'Responsable de Grupo')
    setLinkedResponsable(`${currentPerfil.nombres} ${currentPerfil.apellidos}`)
    setSearchResponsable('')
    setResultsResponsable([])
  }

  // Calibrar resolución del canvas para pantallas de alta densidad (Retina / Mobile)
  useEffect(() => {
    if (step !== 2) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const rect = canvas.getBoundingClientRect()
    if (rect.width > 0 && rect.height > 0) {
      const dpr = window.devicePixelRatio || 1
      canvas.width = rect.width * dpr
      canvas.height = rect.height * dpr
      ctx.scale(dpr, dpr)
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.strokeStyle = '#050530'
      ctx.lineWidth = 2.4
    }
  }, [step])

  // Recortar bordes transparentes para centrar el trazo de la firma
  const getTrimmedSignature = (canvas: HTMLCanvasElement): string => {
    const ctx = canvas.getContext('2d')
    if (!ctx) return canvas.toDataURL('image/png')
    const w = canvas.width
    const h = canvas.height
    try {
      const imgData = ctx.getImageData(0, 0, w, h).data
      let minX = w, minY = h, maxX = 0, maxY = 0
      let found = false

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const alpha = imgData[(y * w + x) * 4 + 3]
          if (alpha > 10) {
            if (x < minX) minX = x
            if (x > maxX) maxX = x
            if (y < minY) minY = y
            if (y > maxY) maxY = y
            found = true
          }
        }
      }

      if (!found) return canvas.toDataURL('image/png')

      const pad = 8
      minX = Math.max(0, minX - pad)
      minY = Math.max(0, minY - pad)
      maxX = Math.min(w, maxX + pad)
      maxY = Math.min(h, maxY + pad)
      const cropW = Math.max(1, maxX - minX)
      const cropH = Math.max(1, maxY - minY)

      const trimmed = document.createElement('canvas')
      trimmed.width = cropW
      trimmed.height = cropH
      const trimmedCtx = trimmed.getContext('2d')
      if (trimmedCtx) {
        trimmedCtx.drawImage(canvas, minX, minY, cropW, cropH, 0, 0, cropW, cropH)
        return trimmed.toDataURL('image/png')
      }
    } catch {
      // Fallback nativo si getImageData es restringido
    }
    return canvas.toDataURL('image/png')
  }

  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    if ('touches' in e) {
      const touch = e.touches[0] || e.changedTouches[0]
      return {
        x: touch.clientX - rect.left,
        y: touch.clientY - rect.top,
      }
    }
    return {
      x: (e as React.MouseEvent<HTMLCanvasElement>).clientX - rect.left,
      y: (e as React.MouseEvent<HTMLCanvasElement>).clientY - rect.top,
    }
  }

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const { x, y } = getCanvasCoords(e)
    ctx.beginPath()
    ctx.moveTo(x, y)
    setIsDrawing(true)
  }

  const drawStroke = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const { x, y } = getCanvasCoords(e)
    ctx.lineTo(x, y)
    ctx.stroke()
    setHasDrawn(true)
  }

  const stopDrawing = () => {
    if (!isDrawing) return
    setIsDrawing(false)
    const canvas = canvasRef.current
    if (canvas && hasDrawn) {
      const dataUrl = getTrimmedSignature(canvas)
      setFirmaBase64(dataUrl)
    }
  }

  const handleLimpiarFirma = () => {
    const canvas = canvasRef.current
    if (canvas) {
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height)
      }
    }
    setHasDrawn(false)
    setFirmaBase64(null)
  }

  // Construir objeto consolidado DatosSiniestro
  const construirDatosSiniestro = (): DatosSiniestro => {
    const calcularEdad = (nac?: string) => {
      if (!nac) return ''
      const hoy = new Date()
      const cumple = new Date(nac)
      let edad = hoy.getFullYear() - cumple.getFullYear()
      const m = hoy.getMonth() - cumple.getMonth()
      if (m < 0 || (m === 0 && hoy.getDate() < cumple.getDate())) edad--
      return edad
    }

    const testResumen = [testigo1Nombre, testigo2Nombre].filter(Boolean).join('; ')

    return {
      nombreAfectado: selectedAfectado ? `${selectedAfectado.nombres} ${selectedAfectado.apellidos}` : '',
      rutAfectado: selectedAfectado?.rut || '',
      cargoAfectado: selectedAfectado?.roles?.name || 'Beneficiario',
      unidadAfectado: selectedAfectado?.unidades?.nombre || '',
      fechaNacimiento: selectedAfectado?.fecha_nacimiento || '',
      edad: calcularEdad(selectedAfectado?.fecha_nacimiento),
      sexo: selectedAfectado?.sexo || '',
      telefonoAfectado: selectedAfectado?.telefono || '',
      direccionAfectado: selectedAfectado?.direccion || '',
      comunaAfectado: selectedAfectado?.comuna || '',
      ciudadAfectado: selectedAfectado?.ciudad || 'Santiago',
      previsionSalud: previsionSalud || 'FONASA',

      peso,
      estatura,
      empleadorActividad,
      cargoOcupacion,
      funcionesCargo,
      deportesPasatiempos,
      otrosSeguros,
      enfermedadLimitacion,

      nombreApoderado: afectadoApoderado ? `${afectadoApoderado.nombres} ${afectadoApoderado.apellidos}` : '',
      rutApoderado: afectadoApoderado?.rut || '',
      telefonoApoderado: afectadoApoderado?.telefono || '',

      nombreResponsable: nombreResponsable || `${currentPerfil.nombres} ${currentPerfil.apellidos}`,
      rutResponsable: rutResponsable || currentPerfil.rut || '',
      cargoResponsable: cargoResponsable || currentPerfil.roles?.name || 'Dirigente',
      nombreGrupo: 'Guías y Scouts Nua Mana',
      distrito: 'Distrito La Granja',
      zona: 'Zona Santiago Sur',
      fechaEmision,
      firmaBase64: firmaBase64 || undefined,

      fechaAccidente,
      horaAccidente,
      lugarAccidente,
      descripcionAccidente,
      inicioIncapacidad,

      testigos: testResumen,
      testigo1Nombre,
      testigo1Direccion,
      testigo1Telefono,
      testigo2Nombre,
      testigo2Direccion,
      testigo2Telefono,

      centroAsistencial,
      centroAsistencialDireccion,
      medicoTratante,
    }
  }

  // Descarga de Constancia AGSCh
  const handleDescargarConstancia = async () => {
    try {
      setGeneratingConstancia(true)
      const datos = construirDatosSiniestro()
      const pdfBytes = await generateConstanciaAGSCh(datos)
      downloadPdfBlob(
        pdfBytes,
        `Constancia_AGSCh_${selectedAfectado?.rut || 'accidente'}.pdf`
      )
      toast.success('Constancia AGSCh generada y descargada exitosamente.')
    } catch (err: any) {
      toast.error('Error al generar la Constancia AGSCh: ' + err.message)
    } finally {
      setGeneratingConstancia(false)
    }
  }

  // Descarga de Formulario MAPFRE
  const handleDescargarMapfre = async () => {
    try {
      setGeneratingMapfre(true)
      const datos = construirDatosSiniestro()
      const pdfBytes = await generateFormularioMAPFRE(datos)
      downloadPdfBlob(
        pdfBytes,
        `Formulario_MAPFRE_${selectedAfectado?.rut || 'accidente'}.pdf`
      )
      toast.success('Formulario MAPFRE generado y descargado exitosamente.')
    } catch (err: any) {
      toast.error('Error al generar el Formulario MAPFRE: ' + err.message)
    } finally {
      setGeneratingMapfre(false)
    }
  }

  // Guardar siniestro en la base de datos
  const handleGuardarSiniestro = async () => {
    if (!selectedAfectado) {
      toast.error('Debes seleccionar al integrante afectado.')
      return
    }
    if (!lugarAccidente.trim() || !descripcionAccidente.trim()) {
      toast.error('Por favor completa el lugar y la descripción del accidente.')
      return
    }

    try {
      setSaving(true)
      const datos = construirDatosSiniestro()
      const { data, error } = await supabase
        .from('accidentes_seguro')
        .insert({
          perfil_id: selectedAfectado.id,
          apoderado_id: afectadoApoderado?.id || null,
          responsable_id: currentPerfil.id,
          fecha_accidente: new Date(`${fechaAccidente}T${horaAccidente}:00`).toISOString(),
          lugar_accidente: lugarAccidente,
          descripcion_accidente: descripcionAccidente,
          testigos: datos.testigos || null,
          centro_asistencial: centroAsistencial || null,
          medico_tratante: medicoTratante || null,
          diagnostico_inicial: diagnosticoInicial || null,
          correo_destinatario_notificacion: correoDestinatario,
          estado: 'documentos_generados',
        })
        .select('id')
        .single()

      if (error) throw error
      if (data) {
        setSiniestroId(data.id)
        toast.success('Siniestro registrado exitosamente en el sistema.')
      }
    } catch (err: any) {
      toast.error('Error al registrar siniestro: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  // Cálculo de días restantes (Plazo fatal de 8 días corridos)
  const calcularDiasRestantes = () => {
    try {
      const fecha = parseISO(fechaAccidente)
      const hoy = new Date()
      const transcurridos = differenceInDays(hoy, fecha)
      const restantes = 8 - transcurridos
      return restantes
    } catch {
      return 8
    }
  }

  const diasRestantes = calcularDiasRestantes()

  // Generador de plantilla de correo
  const generarTextoCorreo = () => {
    const datos = construirDatosSiniestro()
    return `Estimada ${nombreEncargada},

Junto con saludar, por medio del presente correo vengo en declarar un accidente ocurrido en actividad scout y hacer uso del Seguro Scout de Accidentes Personales, según el procedimiento institucional:

1. RUT de la persona accidentada: ${datos.rutAfectado}
2. Nombre de la persona accidentada: ${datos.nombreAfectado}
3. Grupo Guía y Scout: Guías y Scouts Nua Mana
4. Distrito: Distrito La Granja (Zona Santiago Sur)
5. Descripción del Accidente:
${datos.descripcionAccidente}
(Ocurrido el ${datos.fechaAccidente} a las ${datos.horaAccidente} hrs en ${datos.lugarAccidente})

6. Diagnóstico Médico / Atención:
${datos.centroAsistencial ? `Atendido en: ${datos.centroAsistencial}` : ''}
${diagnosticoInicial ? `Diagnóstico: ${diagnosticoInicial}` : 'Diagnóstico adjunto en Formulario MAPFRE'}

${
  datos.nombreApoderado
    ? `7. Datos del Apoderado:
Nombre: ${datos.nombreApoderado}
Teléfono: ${datos.telefonoApoderado}`
    : '7. Miembro mayor de edad / Dirigente'
}

8. Dirigente responsable a cargo:
${datos.nombreResponsable} (RUT: ${datos.rutResponsable})

Adjunto copia de la Constancia de Accidente en Actividad Scout y Formulario de Reclamo MAPFRE debidamente completados.

Quedo atento/a a sus instrucciones para la entrega de comprobantes en sucursal.

Siempre Listo / Buena Caza,
${datos.nombreResponsable}
Grupo Guía y Scout Nua Mana`
  }

  const handleAbrirMailto = () => {
    const asunto = encodeURIComponent(
      `Declaración Accidente Seguro Scout - ${selectedAfectado?.nombres || ''} ${selectedAfectado?.apellidos || ''} - Grupo Nua Mana`
    )
    const body = encodeURIComponent(generarTextoCorreo())
    window.location.href = `mailto:${correoDestinatario}?subject=${asunto}&body=${body}`
  }

  const handleCopiarTexto = () => {
    navigator.clipboard.writeText(generarTextoCorreo())
    toast.success('Plantilla de correo copiada al portapapeles.')
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[150] bg-black/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-pclr1 dark:bg-pdclr1 w-full max-w-4xl rounded-3xl shadow-2xl border-2 border-pclr13 dark:border-pdclr13 flex flex-col max-h-[92vh] overflow-hidden my-auto">
        
        {/* ENCABEZADO FIJO PERMANENTE */}
        <div className="bg-gradient-to-r from-[#cb3327] to-[#8f1f17] text-white p-4 shrink-0 flex flex-col gap-2">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <span className="text-2xl">🚑</span>
              <div>
                <h2 className="text-lg sm:text-xl font-black font-display uppercase tracking-wide">
                  Activar Seguro Scout de Accidentes
                </h2>
                <p className="text-[0.8em] opacity-90 font-medium">
                  Convenio AGSCh - MAPFRE Seguros • Procedimiento de Emergencia y Reembolso
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-xl font-bold transition-all active:scale-95"
              aria-label="Cerrar ventana"
            >
              ✕
            </button>
          </div>

          {/* BARRA PERMANENTE: ENLACE AL BLOG + DESCARGAS EN BLANCO */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/20 text-[0.85em]">
            <a
              href="/blog/administrativo/informacion/7-pasos-para-el-seguro-scout"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 hover:bg-white/30 text-white font-bold transition-all hover:scale-105"
            >
              <span>📖</span>
              <span>Leer artículo: 7 Pasos para el Seguro Scout ↗</span>
            </a>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[0.8em] uppercase tracking-wider opacity-80 mr-1">Descargas en blanco:</span>
              <a
                href="/templates/seguro/constancia_agsch.pdf"
                download="Constancia_Accidente_Scout_AGSCh_Blanco.pdf"
                className="px-2.5 py-1 bg-white/10 hover:bg-white/25 rounded-lg font-bold text-white transition-colors"
                title="Descargar Constancia Oficial en blanco para rellenar a mano"
              >
                📄 Constancia AGSCh
              </a>
              <a
                href="/templates/seguro/formulario_mapfre.pdf"
                download="Formulario_Reclamo_MAPFRE_Blanco.pdf"
                className="px-2.5 py-1 bg-white/10 hover:bg-white/25 rounded-lg font-bold text-white transition-colors"
                title="Descargar Formulario MAPFRE en blanco para el médico"
              >
                📋 Formulario MAPFRE
              </a>
              <a
                href="/templates/seguro/poliza_mapfre.pdf"
                download="Poliza_Seguro_Accidentes_MAPFRE.pdf"
                className="px-2.5 py-1 bg-white/10 hover:bg-white/25 rounded-lg font-bold text-white transition-colors"
                title="Descargar Póliza completa de coberturas y exclusiones"
              >
                🛡️ Póliza
              </a>
            </div>
          </div>
        </div>

        {/* INDICADOR DE PASOS */}
        <div className="bg-pclr2 dark:bg-pdclr2 px-4 py-2 border-b border-pclr13 dark:border-pdclr13 flex justify-between items-center text-[0.8em] font-bold uppercase tracking-wider text-pclr6 dark:text-pdclr6 overflow-x-auto">
          {[
            '1. Afectado',
            '2. Ficha Médica y Empleo',
            '3. Accidente, Testigos y Firma',
            '4. Formularios PDF',
            '5. Notificación AGSCh',
          ].map((titulo, idx) => (
            <button
              key={idx}
              onClick={() => {
                if (idx === 0 || selectedAfectado) setStep(idx)
              }}
              className={`px-2 py-1 rounded-md transition-colors shrink-0 ${
                step === idx
                  ? 'bg-[#cb3327] text-white font-black'
                  : 'hover:text-pclr4 dark:hover:text-pdclr4'
              }`}
            >
              {titulo}
            </button>
          ))}
        </div>

        {/* CONTENIDO SCROLLEABLE SEGÚN EL PASO */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-1 text-pclr4 dark:text-pdclr4">
          
          {/* PASO 0: SELECCIÓN DEL AFECTADO */}
          {step === 0 && (
            <div className="space-y-4">
              <div className="border-l-4 border-[#cb3327] pl-3">
                <h3 className="text-lg font-bold uppercase font-display">Paso 1: ¿Quién sufrió el accidente?</h3>
                <p className="text-[0.9em] text-pclr6 dark:text-pdclr6">
                  Busca al beneficiario, guiadora, dirigente o apoderado accidentado para cargar automáticamente sus antecedentes.
                </p>
              </div>

              <div>
                <label className="block text-[0.85em] font-bold uppercase tracking-wider mb-1.5 text-pclr6 dark:text-pdclr6">
                  Buscar por Nombre, Apellido o RUT:
                </label>
                <input
                  type="text"
                  placeholder="Ej: Tapia, González o 22.333.444-5..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full p-3 rounded-2xl border bg-pclr1 dark:bg-pdclr1 text-[1em] focus:outline-none focus:ring-2 focus:ring-[#cb3327] border-pclr13 dark:border-pdclr13 font-medium min-h-[44px]"
                  autoFocus
                />
              </div>

              {loading && <p className="text-[0.85em] italic text-center py-4">Buscando integrantes...</p>}

              {/* RESULTADOS DE BÚSQUEDA */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-60 overflow-y-auto">
                {searchResults.map((p) => {
                  const isSelected = selectedAfectado?.id === p.id
                  return (
                    <div
                      key={p.id}
                      onClick={() => handleSelectAfectado(p)}
                      className={`p-3 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? 'border-[#cb3327] bg-[#cb3327]/10 ring-2 ring-[#cb3327]'
                          : 'border-pclr13 dark:border-pdclr13 hover:border-[#cb3327] bg-pclr2 dark:bg-pdclr2'
                      }`}
                    >
                      <div>
                        <p className="font-bold uppercase text-[0.95em]">{p.nombres} {p.apellidos}</p>
                        <p className="text-[0.8em] text-pclr6 dark:text-pdclr6 font-medium">RUT: {p.rut || 'Sin RUT'}</p>
                        <p className="text-[0.8em] text-pclr6 dark:text-pdclr6 font-medium">
                          {p.roles?.name || 'Miembro'} • {p.unidades?.nombre || 'Sin Unidad'}
                        </p>
                      </div>
                      <div className="mt-2 text-right">
                        <span className="text-[0.8em] font-bold text-[#cb3327] uppercase">
                          {isSelected ? '✓ Seleccionado' : 'Seleccionar →'}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>

              {selectedAfectado && (
                <div className="p-4 rounded-2xl bg-green-500/10 border border-green-500/30 flex items-center justify-between">
                  <div>
                    <p className="text-[0.85em] font-bold uppercase text-green-700 dark:text-green-300">
                      Integrante Seleccionado:
                    </p>
                    <p className="text-[1.05em] font-bold uppercase">
                      {selectedAfectado.nombres} {selectedAfectado.apellidos} ({selectedAfectado.rut})
                    </p>
                  </div>
                  <button
                    onClick={() => setStep(1)}
                    className="px-4 py-2 bg-[#cb3327] text-white font-bold rounded-xl shadow hover:bg-[#a6251c] transition-all text-[0.9em]"
                  >
                    Continuar al Paso 2 →
                  </button>
                </div>
              )}
            </div>
          )}

          {/* PASO 1: FICHA MÉDICA Y ANTECEDENTES PARA MAPFRE */}
          {step === 1 && selectedAfectado && (
            <div className="space-y-4">
              <div className="border-l-4 border-[#cb3327] pl-3">
                <h3 className="text-lg font-bold uppercase font-display">Paso 2: Ficha Médica y Antecedentes del Accidentado</h3>
                <p className="text-[0.9em] text-pclr6 dark:text-pdclr6">
                  Datos clínicos de urgencia y antecedentes laborales/personales requeridos por el Formulario MAPFRE.
                </p>
              </div>

              {/* ANTECEDENTES CLÍNICOS Y CONTACTOS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl border border-pclr13 dark:border-pdclr13 bg-pclr2 dark:bg-pdclr2 space-y-2">
                  <h4 className="text-[0.85em] font-bold uppercase tracking-wider text-[#cb3327]">Antecedentes Clínicos</h4>
                  <p className="text-[0.9em]"><span className="font-bold">Previsión de Salud:</span> {afectadoFicha?.prevision_salud || selectedAfectado.sistema_salud || 'FONASA'}</p>
                  <p className="text-[0.9em]"><span className="font-bold">Alergias / Intolerancias:</span> {selectedAfectado.alergias || afectadoFicha?.intolerancia_alimentaria || 'Ninguna registrada'}</p>
                  <p className="text-[0.9em]"><span className="font-bold">Medicamentos Actuales:</span> {selectedAfectado.medicamentos || 'Ninguno registrado'}</p>
                  <p className="text-[0.9em]"><span className="font-bold">Grupo Sanguíneo:</span> {selectedAfectado.tipo_sangre || 'No informado'}</p>
                </div>

                <div className="p-4 rounded-2xl border border-pclr13 dark:border-pdclr13 bg-pclr2 dark:bg-pdclr2 space-y-2">
                  <h4 className="text-[0.85em] font-bold uppercase tracking-wider text-[#cb3327]">Contactos de Urgencia</h4>
                  {afectadoApoderado ? (
                    <div>
                      <p className="text-[0.9em] font-bold uppercase">Apoderado: {afectadoApoderado.nombres} {afectadoApoderado.apellidos}</p>
                      <p className="text-[0.85em] text-pclr6 dark:text-pdclr6">RUT: {afectadoApoderado.rut}</p>
                      {afectadoApoderado.telefono && (
                        <a
                          href={`tel:${afectadoApoderado.telefono}`}
                          className="mt-1 inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-green-600 text-white font-bold text-[0.85em]"
                        >
                          📞 Llamar: {afectadoApoderado.telefono}
                        </a>
                      )}
                    </div>
                  ) : (
                    <p className="text-[0.85em] italic">Miembro mayor de edad o sin apoderado registrado.</p>
                  )}

                  {selectedAfectado.contactos_emergencia?.length > 0 && (
                    <div className="pt-2 border-t border-pclr13 dark:border-pdclr13">
                      <p className="text-[0.8em] font-bold uppercase text-pclr6 dark:text-pdclr6">Otros Contactos:</p>
                      {selectedAfectado.contactos_emergencia.map((c: any) => (
                        <div key={c.id} className="text-[0.85em] flex justify-between items-center py-1">
                          <span>{c.nombre} ({c.relacion || 'Familiar'})</span>
                          {c.telefono && <a href={`tel:${c.telefono}`} className="text-[#cb3327] font-bold hover:underline">📞 {c.telefono}</a>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* ANTECEDENTES ESPECÍFICOS FORMULARIO MAPFRE */}
              <div className="p-4 rounded-2xl border border-pclr13 dark:border-pdclr13 bg-pclr2 dark:bg-pdclr2 space-y-4">
                <h4 className="text-[0.85em] font-bold uppercase tracking-wider text-[#cb3327]">
                  Campos Requeridos para Formulario MAPFRE
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[0.8em] font-bold uppercase mb-1 text-pclr6 dark:text-pdclr6">
                      Previsión de Salud:
                    </label>
                    <input
                      type="text"
                      placeholder="FONASA B / ISAPRE..."
                      value={previsionSalud}
                      onChange={(e) => setPrevisionSalud(e.target.value)}
                      className="w-full p-2.5 rounded-xl border bg-pclr1 dark:bg-pdclr1 text-[0.95em] focus:outline-none focus:ring-2 focus:ring-[#cb3327] border-pclr13 dark:border-pdclr13 min-h-[44px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[0.8em] font-bold uppercase mb-1 text-pclr6 dark:text-pdclr6">
                      Peso (KG):
                    </label>
                    <input
                      type="text"
                      placeholder="Ej: 58"
                      value={peso}
                      onChange={(e) => setPeso(e.target.value)}
                      className="w-full p-2.5 rounded-xl border bg-pclr1 dark:bg-pdclr1 text-[0.95em] focus:outline-none focus:ring-2 focus:ring-[#cb3327] border-pclr13 dark:border-pdclr13 min-h-[44px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[0.8em] font-bold uppercase mb-1 text-pclr6 dark:text-pdclr6">
                      Estatura (M):
                    </label>
                    <input
                      type="text"
                      placeholder="Ej: 1.65"
                      value={estatura}
                      onChange={(e) => setEstatura(e.target.value)}
                      className="w-full p-2.5 rounded-xl border bg-pclr1 dark:bg-pdclr1 text-[0.95em] focus:outline-none focus:ring-2 focus:ring-[#cb3327] border-pclr13 dark:border-pdclr13 min-h-[44px]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[0.8em] font-bold uppercase mb-1 text-pclr6 dark:text-pdclr6">
                      Empleador / Actividad Principal:
                    </label>
                    <input
                      type="text"
                      placeholder="Ej: ESTUDIANTE"
                      value={empleadorActividad}
                      onChange={(e) => setEmpleadorActividad(e.target.value)}
                      className="w-full p-2.5 rounded-xl border bg-pclr1 dark:bg-pdclr1 text-[0.95em] focus:outline-none focus:ring-2 focus:ring-[#cb3327] border-pclr13 dark:border-pdclr13 min-h-[44px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[0.8em] font-bold uppercase mb-1 text-pclr6 dark:text-pdclr6">
                      Cargo u Ocupación:
                    </label>
                    <input
                      type="text"
                      placeholder="Ej: Beneficiario"
                      value={cargoOcupacion}
                      onChange={(e) => setCargoOcupacion(e.target.value)}
                      className="w-full p-2.5 rounded-xl border bg-pclr1 dark:bg-pdclr1 text-[0.95em] focus:outline-none focus:ring-2 focus:ring-[#cb3327] border-pclr13 dark:border-pdclr13 min-h-[44px]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[0.8em] font-bold uppercase mb-1 text-pclr6 dark:text-pdclr6">
                    Funciones Principales:
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: Estudiante y Scout"
                    value={funcionesCargo}
                    onChange={(e) => setFuncionesCargo(e.target.value)}
                    className="w-full p-2.5 rounded-xl border bg-pclr1 dark:bg-pdclr1 text-[0.95em] focus:outline-none focus:ring-2 focus:ring-[#cb3327] border-pclr13 dark:border-pdclr13 min-h-[44px]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[0.8em] font-bold uppercase mb-1 text-pclr6 dark:text-pdclr6">
                      Deportes / Pasatiempos:
                    </label>
                    <input
                      type="text"
                      value={deportesPasatiempos}
                      onChange={(e) => setDeportesPasatiempos(e.target.value)}
                      className="w-full p-2.5 rounded-xl border bg-pclr1 dark:bg-pdclr1 text-[0.95em] focus:outline-none focus:ring-2 focus:ring-[#cb3327] border-pclr13 dark:border-pdclr13 min-h-[44px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[0.8em] font-bold uppercase mb-1 text-pclr6 dark:text-pdclr6">
                      Otros Seguros de Accidentes:
                    </label>
                    <input
                      type="text"
                      value={otrosSeguros}
                      onChange={(e) => setOtrosSeguros(e.target.value)}
                      className="w-full p-2.5 rounded-xl border bg-pclr1 dark:bg-pdclr1 text-[0.95em] focus:outline-none focus:ring-2 focus:ring-[#cb3327] border-pclr13 dark:border-pdclr13 min-h-[44px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[0.8em] font-bold uppercase mb-1 text-pclr6 dark:text-pdclr6">
                      Enfermedad / Limitación Física:
                    </label>
                    <input
                      type="text"
                      value={enfermedadLimitacion}
                      onChange={(e) => setEnfermedadLimitacion(e.target.value)}
                      className="w-full p-2.5 rounded-xl border bg-pclr1 dark:bg-pdclr1 text-[0.95em] focus:outline-none focus:ring-2 focus:ring-[#cb3327] border-pclr13 dark:border-pdclr13 min-h-[44px]"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PASO 2: REGISTRO DEL ACCIDENTE, TESTIGOS Y FIRMA */}
          {step === 2 && (
            <div className="space-y-5">
              <div className="border-l-4 border-[#cb3327] pl-3">
                <h3 className="text-lg font-bold uppercase font-display">Paso 3: Datos del Accidente, Testigos y Firma</h3>
                <p className="text-[0.9em] text-pclr6 dark:text-pdclr6">
                  Detalles del siniestro, testigos presenciales vinculables, persona que reporta y captura de firma digital.
                </p>
              </div>

              {/* FECHA Y HORA */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[0.85em] font-bold uppercase tracking-wider mb-1 text-pclr6 dark:text-pdclr6">
                    Fecha del Accidente:
                  </label>
                  <input
                    type="date"
                    value={fechaAccidente}
                    onChange={(e) => setFechaAccidente(e.target.value)}
                    className="w-full p-2.5 rounded-2xl border bg-pclr1 dark:bg-pdclr1 text-[1em] focus:outline-none focus:ring-2 focus:ring-[#cb3327] border-pclr13 dark:border-pdclr13 font-medium min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-[0.85em] font-bold uppercase tracking-wider mb-1 text-pclr6 dark:text-pdclr6">
                    Hora Aproximada:
                  </label>
                  <input
                    type="time"
                    value={horaAccidente}
                    onChange={(e) => setHoraAccidente(e.target.value)}
                    className="w-full p-2.5 rounded-2xl border bg-pclr1 dark:bg-pdclr1 text-[1em] focus:outline-none focus:ring-2 focus:ring-[#cb3327] border-pclr13 dark:border-pdclr13 font-medium min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-[0.85em] font-bold uppercase tracking-wider mb-1 text-pclr6 dark:text-pdclr6">
                    Inicio de Incapacidad:
                  </label>
                  <input
                    type="text"
                    value={inicioIncapacidad}
                    onChange={(e) => setInicioIncapacidad(e.target.value)}
                    className="w-full p-2.5 rounded-2xl border bg-pclr1 dark:bg-pdclr1 text-[1em] focus:outline-none focus:ring-2 focus:ring-[#cb3327] border-pclr13 dark:border-pdclr13 font-medium min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[0.85em] font-bold uppercase tracking-wider mb-1 text-pclr6 dark:text-pdclr6">
                  Lugar Exacto del Accidente:
                </label>
                <input
                  type="text"
                  placeholder="Ej: Cancha de fútbol Colegio San Esteban / Zona de carpas..."
                  value={lugarAccidente}
                  onChange={(e) => setLugarAccidente(e.target.value)}
                  className="w-full p-2.5 rounded-2xl border bg-pclr1 dark:bg-pdclr1 text-[1em] focus:outline-none focus:ring-2 focus:ring-[#cb3327] border-pclr13 dark:border-pdclr13 font-medium min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-[0.85em] font-bold uppercase tracking-wider mb-1 text-pclr6 dark:text-pdclr6">
                  ¿Cómo ocurrió el accidente? (Relato de los hechos):
                </label>
                <textarea
                  rows={3}
                  placeholder="Ej: Durante la actividad de campismo, al tropezar con una raíz sufrió una caída golpeando su brazo derecho..."
                  value={descripcionAccidente}
                  onChange={(e) => setDescripcionAccidente(e.target.value)}
                  className="w-full p-2.5 rounded-2xl border bg-pclr1 dark:bg-pdclr1 text-[1em] focus:outline-none focus:ring-2 focus:ring-[#cb3327] border-pclr13 dark:border-pdclr13 font-medium"
                />
              </div>

              {/* CENTRO ASISTENCIAL */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[0.85em] font-bold uppercase tracking-wider mb-1 text-pclr6 dark:text-pdclr6">
                    Centro Médico / Hospital:
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: Hospital Padre Hurtado"
                    value={centroAsistencial}
                    onChange={(e) => setCentroAsistencial(e.target.value)}
                    className="w-full p-2.5 rounded-2xl border bg-pclr1 dark:bg-pdclr1 text-[1em] focus:outline-none focus:ring-2 focus:ring-[#cb3327] border-pclr13 dark:border-pdclr13 font-medium min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-[0.85em] font-bold uppercase tracking-wider mb-1 text-pclr6 dark:text-pdclr6">
                    Dirección / Sección:
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: Urgencias / Av. Santa Rosa 1234"
                    value={centroAsistencialDireccion}
                    onChange={(e) => setCentroAsistencialDireccion(e.target.value)}
                    className="w-full p-2.5 rounded-2xl border bg-pclr1 dark:bg-pdclr1 text-[1em] focus:outline-none focus:ring-2 focus:ring-[#cb3327] border-pclr13 dark:border-pdclr13 font-medium min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-[0.85em] font-bold uppercase tracking-wider mb-1 text-pclr6 dark:text-pdclr6">
                    Médico Tratante (si aplica):
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: Dr. Roberto Soto"
                    value={medicoTratante}
                    onChange={(e) => setMedicoTratante(e.target.value)}
                    className="w-full p-2.5 rounded-2xl border bg-pclr1 dark:bg-pdclr1 text-[1em] focus:outline-none focus:ring-2 focus:ring-[#cb3327] border-pclr13 dark:border-pdclr13 font-medium min-h-[44px]"
                  />
                </div>
              </div>

              {/* SECCIÓN TESTIGOS CON BÚSQUEDA Y EDICIÓN COMPLETA */}
              <div className="p-4 rounded-2xl border border-pclr13 dark:border-pdclr13 bg-pclr2 dark:bg-pdclr2 space-y-4">
                <div className="flex justify-between items-center">
                  <h4 className="text-[0.85em] font-bold uppercase tracking-wider text-[#cb3327]">
                    Testigos Presenciales del Accidente
                  </h4>
                  <span className="text-[0.75em] text-pclr6 dark:text-pdclr6 italic">
                    Podés vincular usuarios registrados o ingresar personas externas directamente.
                  </span>
                </div>

                {/* TESTIGO 1 */}
                <div className="p-4 rounded-xl border border-pclr13 dark:border-pdclr13 bg-pclr1 dark:bg-pdclr1 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-pclr13 dark:border-pdclr13 pb-2">
                    <span className="font-bold uppercase text-[0.9em] text-[#cb3327]">Testigo 1</span>
                    {linkedUser1 ? (
                      <div className="flex items-center gap-2">
                        <span className="text-[0.85em] font-bold text-green-600 dark:text-green-400">
                          ✓ Vinculado a: {linkedUser1}
                        </span>
                        <button
                          type="button"
                          onClick={handleClearTestigo1}
                          className="text-[0.75em] px-2.5 py-1 rounded-lg bg-red-500/10 text-red-600 hover:bg-red-500/20 font-bold"
                        >
                          Desvincular
                        </button>
                      </div>
                    ) : (
                      <span className="text-[0.75em] text-pclr6 dark:text-pdclr6 italic">
                        Buscar usuario en el grupo o escribir directamente abajo
                      </span>
                    )}
                  </div>

                  {!linkedUser1 && (
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="🔍 Buscar testigo por Nombre, Apellido o RUT..."
                        value={searchTestigo1}
                        onChange={(e) => setSearchTestigo1(e.target.value)}
                        className="w-full p-2.5 text-[0.9em] rounded-xl border border-pclr13 dark:border-pdclr13 bg-pclr2 dark:bg-pdclr2 focus:outline-none focus:ring-2 focus:ring-[#cb3327]"
                      />
                      {searchingTestigo1 && (
                        <span className="absolute right-3 top-3 text-[0.8em] opacity-60">Buscando...</span>
                      )}
                      {resultsTestigo1.length > 0 && (
                        <div className="absolute z-50 left-0 right-0 top-full mt-1 bg-pclr1 dark:bg-pdclr1 border-2 border-[#cb3327] rounded-xl shadow-2xl overflow-hidden max-h-48 overflow-y-auto">
                          {resultsTestigo1.map((r) => (
                            <button
                              type="button"
                              key={r.id}
                              onClick={() => handleSelectTestigo1(r)}
                              className="w-full text-left p-3 hover:bg-[#cb3327]/10 border-b border-pclr13 dark:border-pdclr13 last:border-0 transition-colors flex justify-between items-center"
                            >
                              <div>
                                <p className="font-bold text-[0.9em] uppercase">{r.nombres} {r.apellidos}</p>
                                <p className="text-[0.8em] text-pclr6 dark:text-pdclr6">RUT: {r.rut || 'Sin RUT'} • {r.roles?.name || 'Miembro'}</p>
                              </div>
                              <span className="text-[#cb3327] font-bold text-[0.8em] uppercase">Seleccionar →</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    <div>
                      <label className="block text-[0.8em] font-bold uppercase mb-1 text-pclr6 dark:text-pdclr6">Nombre del Testigo:</label>
                      <input
                        type="text"
                        placeholder="Ej: Juan Pérez"
                        value={testigo1Nombre}
                        onChange={(e) => setTestigo1Nombre(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-pclr13 dark:border-pdclr13 bg-pclr2 dark:bg-pdclr2 text-[0.9em]"
                      />
                    </div>
                    <div>
                      <label className="block text-[0.8em] font-bold uppercase mb-1 text-pclr6 dark:text-pdclr6">Dirección Particular:</label>
                      <input
                        type="text"
                        placeholder="Ej: Pasaje Los Aromos 55"
                        value={testigo1Direccion}
                        onChange={(e) => setTestigo1Direccion(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-pclr13 dark:border-pdclr13 bg-pclr2 dark:bg-pdclr2 text-[0.9em]"
                      />
                    </div>
                    <div>
                      <label className="block text-[0.8em] font-bold uppercase mb-1 text-pclr6 dark:text-pdclr6">Teléfono de Contacto:</label>
                      <input
                        type="text"
                        placeholder="Ej: +56 9 5566 7788"
                        value={testigo1Telefono}
                        onChange={(e) => setTestigo1Telefono(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-pclr13 dark:border-pdclr13 bg-pclr2 dark:bg-pdclr2 text-[0.9em]"
                      />
                    </div>
                  </div>
                </div>

                {/* TESTIGO 2 */}
                <div className="p-4 rounded-xl border border-pclr13 dark:border-pdclr13 bg-pclr1 dark:bg-pdclr1 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-pclr13 dark:border-pdclr13 pb-2">
                    <span className="font-bold uppercase text-[0.9em] text-[#cb3327]">Testigo 2</span>
                    {linkedUser2 ? (
                      <div className="flex items-center gap-2">
                        <span className="text-[0.85em] font-bold text-green-600 dark:text-green-400">
                          ✓ Vinculado a: {linkedUser2}
                        </span>
                        <button
                          type="button"
                          onClick={handleClearTestigo2}
                          className="text-[0.75em] px-2.5 py-1 rounded-lg bg-red-500/10 text-red-600 hover:bg-red-500/20 font-bold"
                        >
                          Desvincular
                        </button>
                      </div>
                    ) : (
                      <span className="text-[0.75em] text-pclr6 dark:text-pdclr6 italic">
                        Buscar usuario en el grupo o escribir directamente abajo
                      </span>
                    )}
                  </div>

                  {!linkedUser2 && (
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="🔍 Buscar testigo por Nombre, Apellido o RUT..."
                        value={searchTestigo2}
                        onChange={(e) => setSearchTestigo2(e.target.value)}
                        className="w-full p-2.5 text-[0.9em] rounded-xl border border-pclr13 dark:border-pdclr13 bg-pclr2 dark:bg-pdclr2 focus:outline-none focus:ring-2 focus:ring-[#cb3327]"
                      />
                      {searchingTestigo2 && (
                        <span className="absolute right-3 top-3 text-[0.8em] opacity-60">Buscando...</span>
                      )}
                      {resultsTestigo2.length > 0 && (
                        <div className="absolute z-50 left-0 right-0 top-full mt-1 bg-pclr1 dark:bg-pdclr1 border-2 border-[#cb3327] rounded-xl shadow-2xl overflow-hidden max-h-48 overflow-y-auto">
                          {resultsTestigo2.map((r) => (
                            <button
                              type="button"
                              key={r.id}
                              onClick={() => handleSelectTestigo2(r)}
                              className="w-full text-left p-3 hover:bg-[#cb3327]/10 border-b border-pclr13 dark:border-pdclr13 last:border-0 transition-colors flex justify-between items-center"
                            >
                              <div>
                                <p className="font-bold text-[0.9em] uppercase">{r.nombres} {r.apellidos}</p>
                                <p className="text-[0.8em] text-pclr6 dark:text-pdclr6">RUT: {r.rut || 'Sin RUT'} • {r.roles?.name || 'Miembro'}</p>
                              </div>
                              <span className="text-[#cb3327] font-bold text-[0.8em] uppercase">Seleccionar →</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    <div>
                      <label className="block text-[0.8em] font-bold uppercase mb-1 text-pclr6 dark:text-pdclr6">Nombre del Testigo:</label>
                      <input
                        type="text"
                        placeholder="Ej: María Guiadora"
                        value={testigo2Nombre}
                        onChange={(e) => setTestigo2Nombre(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-pclr13 dark:border-pdclr13 bg-pclr2 dark:bg-pdclr2 text-[0.9em]"
                      />
                    </div>
                    <div>
                      <label className="block text-[0.8em] font-bold uppercase mb-1 text-pclr6 dark:text-pdclr6">Dirección Particular:</label>
                      <input
                        type="text"
                        placeholder="Ej: Calle Scout 123"
                        value={testigo2Direccion}
                        onChange={(e) => setTestigo2Direccion(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-pclr13 dark:border-pdclr13 bg-pclr2 dark:bg-pdclr2 text-[0.9em]"
                      />
                    </div>
                    <div>
                      <label className="block text-[0.8em] font-bold uppercase mb-1 text-pclr6 dark:text-pdclr6">Teléfono de Contacto:</label>
                      <input
                        type="text"
                        placeholder="Ej: +56 9 9988 7766"
                        value={testigo2Telefono}
                        onChange={(e) => setTestigo2Telefono(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-pclr13 dark:border-pdclr13 bg-pclr2 dark:bg-pdclr2 text-[0.9em]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* PERSONA QUE REPORTA / RESPONSABLE (SUGERIDO PERO 100% EDITABLE / CAMBIABLE) */}
              <div className="p-4 rounded-2xl border border-pclr13 dark:border-pdclr13 bg-pclr2 dark:bg-pdclr2 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-pclr13 dark:border-pdclr13 pb-2">
                  <div>
                    <h4 className="text-[0.9em] font-bold uppercase tracking-wider text-[#cb3327]">
                      Persona que Reporta / Dirigente Responsable
                    </h4>
                    <p className="text-[0.75em] text-pclr6 dark:text-pdclr6">
                      Se sugiere tu usuario por defecto, pero podés cambiarlo a cualquier otro dirigente o editar sus datos libremente.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleRestablecerResponsableAMi}
                    className="text-[0.75em] px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 border border-pclr13 dark:border-pdclr13 font-bold transition-colors"
                  >
                    ↺ Restablecer a mí
                  </button>
                </div>

                {/* BUSCADOR OPCIONAL DE OTRO DIRIGENTE */}
                <div className="relative">
                  <input
                    type="text"
                    placeholder="🔍 Cambiar a otro dirigente del grupo (opcional)..."
                    value={searchResponsable}
                    onChange={(e) => setSearchResponsable(e.target.value)}
                    className="w-full p-2.5 text-[0.85em] rounded-xl border border-pclr13 dark:border-pdclr13 bg-pclr1 dark:bg-pdclr1 focus:outline-none focus:ring-2 focus:ring-[#cb3327]"
                  />
                  {searchingResponsable && (
                    <span className="absolute right-3 top-3 text-[0.8em] opacity-60">Buscando...</span>
                  )}
                  {resultsResponsable.length > 0 && (
                    <div className="absolute z-50 left-0 right-0 top-full mt-1 bg-pclr1 dark:bg-pdclr1 border-2 border-[#cb3327] rounded-xl shadow-2xl overflow-hidden max-h-48 overflow-y-auto">
                      {resultsResponsable.map((r) => (
                        <button
                          type="button"
                          key={r.id}
                          onClick={() => handleSelectResponsable(r)}
                          className="w-full text-left p-3 hover:bg-[#cb3327]/10 border-b border-pclr13 dark:border-pdclr13 last:border-0 transition-colors flex justify-between items-center"
                        >
                          <div>
                            <p className="font-bold text-[0.9em] uppercase">{r.nombres} {r.apellidos}</p>
                            <p className="text-[0.8em] text-pclr6 dark:text-pdclr6">RUT: {r.rut || 'Sin RUT'} • {r.roles?.name || 'Dirigente'}</p>
                          </div>
                          <span className="text-[#cb3327] font-bold text-[0.8em] uppercase">Seleccionar →</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[0.8em] font-bold uppercase mb-1 text-pclr6 dark:text-pdclr6">
                      Nombre del Responsable:
                    </label>
                    <input
                      type="text"
                      value={nombreResponsable}
                      onChange={(e) => setNombreResponsable(e.target.value)}
                      className="w-full p-2.5 rounded-xl border bg-pclr1 dark:bg-pdclr1 text-[0.95em] font-bold focus:outline-none focus:ring-2 focus:ring-[#cb3327] border-pclr13 dark:border-pdclr13 min-h-[44px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[0.8em] font-bold uppercase mb-1 text-pclr6 dark:text-pdclr6">
                      RUT del Responsable:
                    </label>
                    <input
                      type="text"
                      value={rutResponsable}
                      onChange={(e) => setRutResponsable(e.target.value)}
                      className="w-full p-2.5 rounded-xl border bg-pclr1 dark:bg-pdclr1 text-[0.95em] font-bold focus:outline-none focus:ring-2 focus:ring-[#cb3327] border-pclr13 dark:border-pdclr13 min-h-[44px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[0.8em] font-bold uppercase mb-1 text-pclr6 dark:text-pdclr6">
                      Cargo Institucional:
                    </label>
                    <input
                      type="text"
                      value={cargoResponsable}
                      onChange={(e) => setCargoResponsable(e.target.value)}
                      className="w-full p-2.5 rounded-xl border bg-pclr1 dark:bg-pdclr1 text-[0.95em] font-bold focus:outline-none focus:ring-2 focus:ring-[#cb3327] border-pclr13 dark:border-pdclr13 min-h-[44px]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[0.8em] font-bold uppercase mb-1 text-pclr6 dark:text-pdclr6">
                    Fecha de Emisión (sincronizada en ambos formularios):
                  </label>
                  <input
                    type="text"
                    value={fechaEmision}
                    onChange={(e) => setFechaEmision(e.target.value)}
                    className="w-full p-2.5 rounded-xl border bg-pclr1 dark:bg-pdclr1 text-[0.95em] font-bold focus:outline-none focus:ring-2 focus:ring-[#cb3327] border-pclr13 dark:border-pdclr13 min-h-[44px]"
                  />
                </div>
              </div>

              {/* CAPTURA DE FIRMA DIGITAL CON CANVAS */}
              <div className="p-4 rounded-2xl border-2 border-dashed border-[#cb3327]/40 bg-pclr2 dark:bg-pdclr2 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-[0.9em] font-bold uppercase tracking-wider text-[#cb3327] flex items-center gap-2">
                      <span>✍️</span>
                      <span>Firma Digital del Responsable</span>
                    </h4>
                    <p className="text-[0.75em] text-pclr6 dark:text-pdclr6">
                      Dibuja tu firma a continuación para estamparla digitalmente sobre la Constancia AGSCh y el Formulario MAPFRE.
                    </p>
                  </div>
                  {firmaBase64 && (
                    <div className="flex items-center gap-2">
                      <span className="text-[0.8em] font-bold text-green-600 dark:text-green-400">
                        ✓ Firma capturada
                      </span>
                      <button
                        type="button"
                        onClick={handleLimpiarFirma}
                        className="text-[0.75em] px-2.5 py-1 rounded-lg bg-red-500/10 text-red-600 hover:bg-red-500/20 font-bold"
                      >
                        Limpiar trazo
                      </button>
                    </div>
                  )}
                </div>

                <div className="border-2 border-pclr13 dark:border-pdclr13 rounded-2xl bg-white overflow-hidden shadow-inner touch-none relative select-none">
                  <canvas
                    ref={canvasRef}
                    onMouseDown={startDrawing}
                    onMouseMove={drawStroke}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={drawStroke}
                    onTouchEnd={stopDrawing}
                    className="w-full h-[180px] cursor-crosshair bg-white block"
                    style={{ touchAction: 'none' }}
                  />
                  {!hasDrawn && !firmaBase64 && (
                    <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-30 text-[0.85em] font-bold text-gray-500 uppercase tracking-widest">
                      Dibuja tu firma aquí
                    </div>
                  )}
                </div>

                <div className="flex justify-between items-center text-[0.75em] text-pclr6 dark:text-pdclr6">
                  <span>* Si no dibujas la firma, los documentos se emitirán con tu nombre impreso para firmar a mano.</span>
                  <button
                    type="button"
                    onClick={handleLimpiarFirma}
                    className="font-bold text-[#cb3327] hover:underline"
                  >
                    Borrar y reiniciar firma
                  </button>
                </div>
              </div>

            </div>
          )}

          {/* PASO 3: DESCARGA DE FORMULARIOS PRE-LLENADOS */}
          {step === 3 && (
            <div className="space-y-5">
              <div className="border-l-4 border-[#cb3327] pl-3">
                <h3 className="text-lg font-bold uppercase font-display">Paso 4: Descarga de Formularios Digitalizados</h3>
                <p className="text-[0.9em] text-pclr6 dark:text-pdclr6">
                  Ambos documentos han sido generados con datos institucionales, relato, firma digital y campos AcroForm editables.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* TARJETA CONSTANCIA AGSCH */}
                <div className="p-4 rounded-2xl border border-pclr13 dark:border-pdclr13 bg-pclr2 dark:bg-pdclr2 flex flex-col justify-between space-y-3">
                  <div>
                    <span className="text-2xl">📄</span>
                    <h4 className="font-bold uppercase text-[0.95em] mt-1">Constancia de Accidente AGSCh</h4>
                    <p className="text-[0.8em] text-pclr6 dark:text-pdclr6">
                      Certifica formalmente que el accidente ocurrió en actividad scout. {firmaBase64 ? 'Con firma digital estampada.' : 'Lista para firma manuscrita.'}
                    </p>
                  </div>
                  <button
                    onClick={handleDescargarConstancia}
                    disabled={generatingConstancia}
                    className="w-full py-2.5 px-4 bg-[#cb3327] hover:bg-[#a6251c] text-white font-bold rounded-xl shadow active:scale-95 transition-all flex items-center justify-center gap-2 min-h-[44px]"
                  >
                    {generatingConstancia ? 'Generando PDF...' : '⬇️ Descargar Constancia Pre-llenada'}
                  </button>
                </div>

                {/* TARJETA FORMULARIO MAPFRE */}
                <div className="p-4 rounded-2xl border border-pclr13 dark:border-pdclr13 bg-pclr2 dark:bg-pdclr2 flex flex-col justify-between space-y-3">
                  <div>
                    <span className="text-2xl">📋</span>
                    <h4 className="font-bold uppercase text-[0.95em] mt-1">Formulario de Reclamo MAPFRE (Interactivo)</h4>
                    <p className="text-[0.8em] text-pclr6 dark:text-pdclr6">
                      Página 1 completada con casillas de fecha de 1 dígito, testigos y {firmaBase64 ? 'firma estampada.' : 'nombre del reclamante.'} Página 2 100% limpia para el médico tratante.
                    </p>
                  </div>
                  <button
                    onClick={handleDescargarMapfre}
                    disabled={generatingMapfre}
                    className="w-full py-2.5 px-4 bg-[#cb3327] hover:bg-[#a6251c] text-white font-bold rounded-xl shadow active:scale-95 transition-all flex items-center justify-center gap-2 min-h-[44px]"
                  >
                    {generatingMapfre ? 'Generando PDF...' : '⬇️ Descargar Formulario MAPFRE'}
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-pclr13 dark:border-pdclr13 flex justify-between items-center">
                <p className="text-[0.85em] text-pclr6 dark:text-pdclr6">
                  ¿Deseas registrar este caso en la base de datos del grupo para seguimiento?
                </p>
                <button
                  onClick={handleGuardarSiniestro}
                  disabled={saving || !!siniestroId}
                  className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl text-[0.85em] transition-all disabled:opacity-60"
                >
                  {saving ? 'Guardando...' : siniestroId ? '✓ Registrado en Sistema' : '💾 Guardar Caso'}
                </button>
              </div>
            </div>
          )}

          {/* PASO 4: NOTIFICACIÓN AGSCH Y PLAZO DE 8 DÍAS */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="border-l-4 border-[#cb3327] pl-3">
                <h3 className="text-lg font-bold uppercase font-display">Paso 5: Notificación a la Encargada Nacional AGSCh</h3>
                <p className="text-[0.9em] text-pclr6 dark:text-pdclr6">
                  Existe un plazo fatal de <span className="font-bold text-[#cb3327]">8 días corridos</span> desde la fecha del accidente para notificar formalmente a la Asociación.
                </p>
              </div>

              {/* SEMÁFORO DE PLAZO */}
              <div className={`p-4 rounded-2xl border flex items-center justify-between ${
                diasRestantes <= 2
                  ? 'bg-red-500/10 border-red-500/30 text-red-700 dark:text-red-300'
                  : diasRestantes <= 4
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
                  : 'bg-green-500/10 border-green-500/30 text-green-700 dark:text-green-300'
              }`}>
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{diasRestantes <= 2 ? '🔴' : diasRestantes <= 4 ? '🟡' : '🟢'}</span>
                  <div>
                    <p className="font-bold uppercase text-[0.9em]">Estado del Plazo de Declaración:</p>
                    <p className="text-[1.1em] font-black">
                      {diasRestantes > 0
                        ? `Quedan ${diasRestantes} días corridos para notificar`
                        : '⚠️ Plazo cumplido o vencido'}
                    </p>
                  </div>
                </div>
              </div>

              {/* DESTINATARIO EDITABLE */}
              <div className="p-4 rounded-2xl border border-pclr13 dark:border-pdclr13 bg-pclr2 dark:bg-pdclr2 space-y-3">
                <label className="block text-[0.85em] font-bold uppercase tracking-wider text-pclr6 dark:text-pdclr6">
                  Correo Electrónico de la Encargada Nacional AGSCh:
                </label>
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={correoDestinatario}
                    onChange={(e) => setCorreoDestinatario(e.target.value)}
                    className="w-full p-2.5 rounded-xl border bg-pclr1 dark:bg-pdclr1 text-[1em] focus:outline-none focus:ring-2 focus:ring-[#cb3327] border-pclr13 dark:border-pdclr13 font-bold min-h-[44px]"
                  />
                </div>
                <p className="text-[0.8em] text-pclr6 dark:text-pdclr6 italic">
                  * Este correo es editable en caliente por si la Asociación dispone de una casilla de reemplazo temporal.
                </p>
              </div>

              {/* BOTONES DE DISPARO DEL CORREO */}
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={handleAbrirMailto}
                  className="flex-1 py-3 px-4 bg-[#cb3327] hover:bg-[#a6251c] text-white font-bold rounded-xl shadow active:scale-95 transition-all flex items-center justify-center gap-2 min-h-[44px]"
                >
                  <span>✉️</span>
                  <span>Abrir en mi Correo (Mailto)</span>
                </button>
                <button
                  onClick={handleCopiarTexto}
                  className="py-3 px-4 bg-pclr2 dark:bg-pdclr2 hover:bg-pclr10 hover:text-white border border-pclr13 dark:border-pdclr13 font-bold rounded-xl active:scale-95 transition-all flex items-center justify-center gap-2 min-h-[44px]"
                >
                  <span>📋</span>
                  <span>Copiar Plantilla</span>
                </button>
              </div>

              {/* VISTA PREVIA DEL CORREO */}
              <div className="p-3 rounded-2xl bg-black/5 dark:bg-white/5 border border-pclr13 dark:border-pdclr13 text-[0.85em] font-mono whitespace-pre-wrap max-h-48 overflow-y-auto">
                {generarTextoCorreo()}
              </div>
            </div>
          )}

        </div>

        {/* BARRA DE NAVEGACIÓN INFERIOR */}
        <div className="bg-pclr2 dark:bg-pdclr2 p-4 border-t border-pclr13 dark:border-pdclr13 shrink-0 flex justify-between items-center">
          <button
            onClick={() => {
              if (step > 0) setStep(step - 1)
              else onClose()
            }}
            className="px-4 py-2 border border-pclr13 dark:border-pdclr13 rounded-xl font-bold uppercase text-[0.85em] hover:bg-pclr1 dark:hover:bg-pdclr1 transition-colors min-h-[44px]"
          >
            {step === 0 ? 'Cancelar' : '← Paso Anterior'}
          </button>

          <div className="flex gap-2">
            {step < 4 ? (
              <button
                onClick={() => {
                  if (step === 0 && !selectedAfectado) {
                    toast.error('Selecciona primero al integrante afectado.')
                    return
                  }
                  if (step === 2 && (!lugarAccidente.trim() || !descripcionAccidente.trim())) {
                    toast.error('Completa el lugar y la descripción del accidente.')
                    return
                  }
                  setStep(step + 1)
                }}
                className="px-5 py-2 bg-[#cb3327] hover:bg-[#a6251c] text-white font-bold uppercase rounded-xl text-[0.85em] shadow active:scale-95 transition-all min-h-[44px]"
              >
                Siguiente Paso →
              </button>
            ) : (
              <button
                onClick={() => {
                  toast.success('Procedimiento de Seguro Scout completado.')
                  if (onSuccess) onSuccess()
                  onClose()
                }}
                className="px-5 py-2 bg-green-600 hover:bg-green-700 text-white font-bold uppercase rounded-xl text-[0.85em] shadow active:scale-95 transition-all min-h-[44px]"
              >
                ✓ Finalizar y Salir
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  )
}
