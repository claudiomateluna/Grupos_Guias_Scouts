'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import type { TesoreriaMovimiento } from '@/types'

interface ComprobanteData {
  id: string
  tipo: string
  pagado_recibido_nombre: string
  suma_palabras: string
  fecha: string
  forma_pago: string
  numero_documento: string
  folio: number
  tesoreria_comprobante_detalles?: Array<{
    descripcion: string
    valor: number
    tesoreria_items?: { codigo: string }
  }>
  hecho_por?: { nombres: string; apellidos: string; rut: string }
  visto_bueno_por?: { nombres: string; apellidos: string }
}

interface DashModTesoreriaVerProps {
  isOpen: boolean
  onClose: () => void
  data: any
}

export default function DashModTesoreriaVer({ isOpen, onClose, data }: DashModTesoreriaVerProps) {        
  const [comprobante, setComprobante] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [entidadInfo, setEntidadInfo] = useState({
    nombre_pj: 'Asociación de Guías y Scouts de Chile',
    nombre_grupo: 'NUA MANA',
    rut_pj: '70.022.230-6',
    direccion: 'República 97, Santiago',
    telefono: '+56 2 2630 7452',
    nombre_estructura: 'NUA MANA',
    logo_url: '/images/logos/LogoColor.svg'
  })

  useEffect(() => {
    const fetchFullData = async () => {
      if (!data) return
      setLoading(true)

      // Cargar configuración de la entidad (grupo o distrito)
      try {
        let brandingData: any = {}
        let contactData: any = {}
        let estructuraNombre = ''

        if (data.grupo_id) {
          const { data: grp } = await supabase
            .from('grupos')
            .select('nombre, direccion_local, configuracion')
            .eq('id', data.grupo_id)
            .maybeSingle()
          
          if (grp) {
            estructuraNombre = grp.nombre || ''
            const cfg = (grp.configuracion || {}) as any
            brandingData = cfg.branding || {}
            contactData = cfg.contact || {}
            if (grp.direccion_local && !contactData.direccion) {
              contactData.direccion = grp.direccion_local
            }
          }
        }

        const { data: siteConfigs } = await supabase
          .from('configuracion_sitio')
          .select('categoria, clave, valor')
          .in('categoria', ['branding', 'contact'])

        const bMap: Record<string, any> = {}
        const cMap: Record<string, any> = {}
        siteConfigs?.forEach((row: any) => {
          if (row.categoria === 'branding') bMap[row.clave] = typeof row.valor === 'string' ? row.valor : JSON.stringify(row.valor).replace(/^"|"$/g, '')
          if (row.categoria === 'contact') cMap[row.clave] = typeof row.valor === 'string' ? row.valor : JSON.stringify(row.valor).replace(/^"|"$/g, '')
        })

        const resolvedNombrePj = brandingData.nombre_pj || bMap.nombre_pj || 'Asociación de Guías y Scouts de Chile'
        const resolvedRutPj = brandingData.rut_pj || bMap.rut_pj || '70.022.230-6'
        const rawDireccion = contactData.direccion || cMap.direccion || 'República 97, Santiago'
        const cleanDireccion = String(rawDireccion).replace(/<br\s*\/?>/gi, ', ').replace(/<[^>]+>/g, '').trim()
        const resolvedTelefono = brandingData.telefono || bMap.telefono || '+56 2 2630 7452'
        const resolvedEstructura = estructuraNombre || brandingData.nombre_corto || brandingData.nombre_grupo || bMap.nombre_corto || bMap.nombre_grupo || 'NUA MANA'
        const resolvedNombreGrupo = estructuraNombre || brandingData.nombre_grupo || bMap.nombre_grupo || brandingData.nombre_corto || bMap.nombre_corto || 'NUA MANA'
        let resolvedLogo = brandingData.logo_header || brandingData.logo_sidebar || bMap.logo_header || bMap.logo_sidebar || '/images/logos/LogoColor.svg'
        if (resolvedLogo && !resolvedLogo.startsWith('/') && !resolvedLogo.startsWith('http')) {
          resolvedLogo = '/' + resolvedLogo
        }

        setEntidadInfo({
          nombre_pj: resolvedNombrePj,
          nombre_grupo: resolvedNombreGrupo,
          rut_pj: resolvedRutPj,
          direccion: cleanDireccion,
          telefono: resolvedTelefono,
          nombre_estructura: resolvedEstructura,
          logo_url: resolvedLogo
        })
      } catch (err) {
        console.error('Error cargando datos de entidad para el vale:', err)
      }

      if (data.comprobante_numero?.startsWith('VALE-')) {
        const folio = parseInt(data.comprobante_numero.split('-')[1])
        const { data: comp } = await supabase
          .from('tesoreria_comprobantes')
          .select('*, tesoreria_comprobante_detalles(*, tesoreria_items(*)), hecho_por:perfiles!tesoreria_comprobantes_hecho_por_fkey(nombres, apellidos, rut), visto_bueno_por:perfiles!tesoreria_comprobantes_visto_bueno_por_fkey(nombres, apellidos)')
          .eq('folio', folio)
          .single()
        setComprobante(comp)
      } else {
        setComprobante(null)
      }
      setLoading(false)
    }
    if (isOpen) fetchFullData()
  }, [data, isOpen])

  if (!isOpen || !data) return null

  return (
    <div id="comprobante-print-area" className="fixed inset-0 bg-pclr2 dark:bg-pdclr2 backdrop-blur-sm z-[130] flex items-center justify-center p-2 md:p-4 overflow-y-auto font-quicksand print:static print:block print:p-0 print:m-0 print:bg-white print:overflow-visible">
      <div className="comprobante-card font-quicksand bg-pclr1 dark:bg-pdclr1 text-pclr4 dark:text-pdclr4 w-full max-w-4xl p-4 md:p-8 shadow-2xl font-sans border-[1px] border-pclr2 dark:border-pdclr2 my-auto print:m-0 print:my-0 print:bg-white print:text-black print:border-none print:p-0 print:shadow-none print:max-w-none">

        {loading ? (
          <div className="py-20 text-center animate-pulse font-bold uppercase tracking-widest">Cargando Documento Institucional...</div>
        ) : comprobante ? (
          /* VISTA DE VALE INSTITUCIONAL (DAF-FOR-05/06) */
          <div className="font-quicksand space-y-0 border-[1.5px] border-pclr2 dark:border-pdclr2 p-4 print:border-pclr2 rounded-[1rem]">
            {/* CABECERA OFICIAL NUA MANA */}
            <div className="flex justify-between items-start border-b-[1.5px] border-pclr2 dark:border-pdclr2 pb-4 mb-4 print:border-pclr2">
              <div className="flex items-center gap-4">
                <img src={entidadInfo.logo_url} alt="Logo" className="w-16 h-16 object-contain" /> 
                <div className="text-[0.8em] leading-tight font-bold uppercase dark:text-pdclr4 print:text-pclr4 dark:text-pdclr4">
                  <p>{entidadInfo.nombre_pj}</p>
                  <p>R.U.T.: {entidadInfo.rut_pj}</p>
                  <p>Dirección: {entidadInfo.direccion}</p>
                  <p>Teléfono: {entidadInfo.telefono}</p>
                </div>
              </div>
              <div className="text-right">
                <div className="border-[1.5px] border-pclr2 dark:border-pdclr2 p-2 min-w-[200px] text-center mb-1 rounded-[0.5em] print:border-pclr2">
                  <p className="text-[1em] font-bold uppercase text-dclr2 print:text-pclr4 dark:text-pdclr4">COMPROBANTE DE {comprobante.tipo.toUpperCase()}</p>
                </div>
                <div className="text-[0.8em] font-bold uppercase flex justify-end gap-4 mr-2 dark:text-pdclr4 print:text-pclr4 dark:text-pdclr4">
                  <span>Rev 3</span>
                  <span>03-11-2021</span>
                  <span className="border-l border-pclr2 dark:border-pdclr2 pl-2 print:border-pclr2">FOLIO: {comprobante.folio}</span>
                </div>
              </div>
            </div>

            {/* CUERPO DEL VALE */}
            <div className="grid grid-cols-12 border-b-[1.5px] border-pclr2 dark:border-pdclr2 mt-[-14px] mb-4 print:border-pclr2 dark:text-pdclr4 print:text-pclr4 dark:text-pdclr4">
              <div className="col-span-9 p-2 border-r-[1.5px] border-pclr2 dark:border-pdclr2 print:border-pclr2">
                <p className="text-[0.8em] font-bold uppercase mb-1">{comprobante.tipo === 'Egreso' ? 'PAGADO A:' : 'RECIBIDO DE:'}</p>
                <p className="text-[0.9em] font-bold uppercase">{comprobante.pagado_recibido_nombre}</p> 
              </div>
              <div className="col-span-3 p-2">
                <p className="text-[0.8em] font-bold uppercase mb-1">FECHA:</p>
                <p className="text-[0.9em] font-bold">{new Date(comprobante.fecha).toLocaleDateString('es-CL')}</p>
              </div>
            </div>

            <div className="p-2 mt-[-10px] border-b-[1.5px] border-pclr2 dark:border-pdclr2 mb-4 print:border-pclr2 dark:text-pdclr4 print:text-pclr4 dark:text-pdclr4">
              <p className="text-[0.8em] font-bold uppercase mb-1">LA SUMA DE:</p>
              <p className="text-[0.9em] font-bold italic uppercase pb-1">{comprobante.suma_palabras}</p> 
            </div>

            {/* TABLA DE DETALLES */}
            <table className="w-full border-collapse border-[1.5px] border-pclr2 dark:border-pdclr2 mb-4 text-[0.9em] print:border-pclr2">
              <thead>
                <tr className="bg-pclr3 dark:bg-pdclr3 uppercase font-bold print:bg-pclr3 dark:bg-pdclr3">
                  <th className="border-[1.5px] border-pclr2 dark:border-pdclr2 p-1 w-20 print:border-pclr2">ITEM</th>
                  <th className="border-[1.5px] border-pclr2 dark:border-pdclr2 p-1 print:border-pclr2">POR CONCEPTO DE:</th>
                  <th className="border-[1.5px] border-pclr2 dark:border-pdclr2 p-1 w-32 text-right print:border-pclr2">VALOR</th>
                </tr>
              </thead>
              <tbody>
                {[0, 1, 2, 3].map((idx) => {
                  const det = comprobante.tesoreria_comprobante_detalles?.[idx]
                  return (
                    <tr key={idx} className="h-8 uppercase font-bold">
                      <td className="border-[1.5px] border-pclr2 dark:border-pdclr2 p-1 text-center print:border-pclr2">{det?.tesoreria_items?.codigo || ''}</td>
                      <td className="border-[1.5px] border-pclr2 dark:border-pdclr2 p-1 print:border-pclr2">{det?.descripcion || ''}</td>
                      <td className="border-[1.5px] border-pclr2 dark:border-pdclr2 p-1 text-right print:border-pclr2">{det ? `$${det.valor.toLocaleString('es-CL')}` : ''}</td>
                    </tr>
                  )
                })}
                <tr className="h-10 bg-pclr3 dark:bg-pdclr3 font-bold print:bg-pclr3 dark:bg-pdclr3">
                  <td colSpan={2} className="border-[1.5px] border-pclr2 dark:border-pdclr2 p-2 text-right uppercase print:border-pclr2">Nombre de la Estructura: {entidadInfo.nombre_estructura} • TOTAL</td>
                  <td className="border-[1.5px] border-pclr2 dark:border-pdclr2 p-2 text-right text-lg print:border-pclr2">
                    ${(data.monto_ingreso || data.monto_egreso).toLocaleString('es-CL')}
                  </td>
                </tr>
              </tbody>
            </table>

            {/* FIRMAS Y FORMA DE PAGO */}
            <div className="grid grid-cols-12 border-[1.5px] border-pclr2 dark:border-pdclr2 print:border-pclr2">
              <div className="col-span-4 p-2 border-r-[1.5px] border-pclr2 dark:border-pdclr2 border-b-[1.5px] print:border-pclr2">
                <p className="text-[0.8em] font-bold uppercase mb-2">FORMA DE PAGO</p>
                {(() => {
                  const fp = (comprobante.forma_pago || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim()
                  const isTransf = fp.includes('transf')
                  const isDeposito = fp.includes('deposito')
                  const isDoc = fp.includes('doc')
                  const isEfectivo = fp.includes('efectivo')

                  return (
                    <div className="grid grid-cols-2 gap-1.5 text-[0.8em] font-bold">
                      <div className="flex items-center gap-1.5">
                        <div className="w-4 h-4 border border-pclr4 dark:border-pdclr4 print:border-black flex items-center justify-center font-black text-xs leading-none">
                          {isTransf ? '✕' : ''}
                        </div>
                        <span>TRANSF.</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="w-4 h-4 border border-pclr4 dark:border-pdclr4 print:border-black flex items-center justify-center font-black text-xs leading-none">
                          {isDeposito ? '✕' : ''}
                        </div>
                        <span>DEPÓSITO</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="w-4 h-4 border border-pclr4 dark:border-pdclr4 print:border-black flex items-center justify-center font-black text-xs leading-none">
                          {isDoc ? '✕' : ''}
                        </div>
                        <span>DOC.</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="w-4 h-4 border border-pclr4 dark:border-pdclr4 print:border-black flex items-center justify-center font-black text-xs leading-none">
                          {isEfectivo ? '✕' : ''}
                        </div>
                        <span>EFECTIVO</span>
                      </div>
                    </div>
                  )
                })()}
                {comprobante.numero_documento && <p className="text-[8px] mt-2 opacity-60">REF: {comprobante.numero_documento}</p>}
              </div>
              <div className="col-span-4 p-2 border-r-[1.5px] border-pclr2 dark:border-pdclr2 border-b-[1.5px] text-center print:border-pclr2">
                <p className="text-[0.9em] font-bold uppercase mb-8">HECHO POR</p>
                <div className="border-t border-pclr2 dark:border-pdclr2 pt-1 print:border-pclr2">
                  <p className="text-[0.8em] font-bold uppercase">{comprobante.hecho_por?.nombres} {comprobante.hecho_por?.apellidos}</p>
                  <p className="text-[0.8em] font-bold opacity-70">RUT: {comprobante.hecho_por?.rut}</p>    
                </div>
              </div>
              <div className="col-span-4 p-2 border-b-[1.5px] border-pclr2 dark:border-pdclr2 text-center relative overflow-hidden print:border-pclr2">
                <div className="absolute inset-0 flex items-center justify-center opacity-10 dark:opacity-20 rotate-12 text-pclr6 font-bold text-2xl pointer-events-none">APROBADO</div>
                <p className="text-[0.9em] font-bold uppercase mb-8">VISTO BUENO</p>
                <p className="text-[0.8em] font-bold uppercase border-t border-pclr2 dark:border-pdclr2 pt-1 print:border-pclr2">CONSEJO DE GRUPO</p>
              </div>

              <div className="col-span-12 p-2 text-center h-20 flex flex-col justify-end">
                <p className="text-[0.8em] font-bold uppercase border-t border-pclr2 dark:border-pdclr2 pt-1 w-64 mx-auto print:border-pclr2">FIRMA RECEPTOR</p>
              </div>
            </div>
          </div>
        ) : (
          /* VISTA DE MOVIMIENTO GENÉRICO (Boleta/Factura) con Modo Oscuro */
          <div className="space-y-6 print:space-y-3">
            <div className="flex justify-between items-center border-b-2 border-pclr2 dark:border-pdclr2 pb-4 print:border-black print:pb-2">
              <h2 className="text-2xl font-bold uppercase print:text-xl">Registro de Movimiento</h2>
              <span className="text-xl font-bold print:text-lg">{data.tipo_documento === 'B' ? 'BOLETA' : 'FACTURA'} #{data.comprobante_numero || 'S/N'}</span>
            </div>

            {/* Identidad institucional de la entidad (Logo a la izquierda, Nombre + R.U.T., y Dirección) */}
            <div className="flex items-center gap-3 border-b border-pclr2/60 dark:border-pdclr2/60 pb-3 print:border-black print:pb-2">
              {entidadInfo.logo_url && (
                <img
                  src={entidadInfo.logo_url}
                  alt="Logo Institucional"
                  className="w-12 h-12 object-contain shrink-0 print:w-10 print:h-10 print:rounded-none"
                />
              )}
              <div className="text-xs uppercase font-bold text-pclr4 dark:text-pdclr4 print:text-black leading-tight space-y-0.5">
                <div className="flex flex-wrap items-center gap-x-2 text-[0.95em]">
                  <span className="font-extrabold">{entidadInfo.nombre_grupo}</span>
                  <span className="opacity-40 print:opacity-100">•</span>
                  <span>R.U.T.: {entidadInfo.rut_pj}</span>
                </div>
                <div className="text-[0.85em] opacity-80 print:opacity-100 font-semibold">
                  Dirección: {entidadInfo.direccion}
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 print:gap-4 print:grid-cols-2">
              <div className="space-y-4 print:space-y-1">
                <div>
                  <p className="text-xs font-bold uppercase opacity-40">Descripción</p>
                  <p className="text-lg font-bold uppercase print:text-base">{data.descripcion}</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase opacity-40">Ítem Presupuestario</p>
                  <p className="text-md font-bold uppercase text-pclr6 print:text-black">{data.tesoreria_items?.nombre}</p> 
                </div>
              </div>
              <div className="bg-pclr3 dark:bg-pdclr3 p-6 border-2 border-pclr2 dark:border-pdclr2 rounded-3xl text-right print:bg-white print:border-black print:p-3 print:rounded-lg">
                <p className="text-xs font-bold uppercase opacity-40">Monto Total</p>
                <p className={`text-4xl font-bold print:text-2xl ${data.monto_ingreso > 0 ? 'text-pclr6' : 'text-pclr4 dark:text-pdclr4'} print:text-black`}>
                  ${(data.monto_ingreso || data.monto_egreso).toLocaleString('es-CL')}
                </p>
                <p className="text-xs font-bold mt-2 opacity-60 uppercase print:mt-1 print:text-xs">REGISTRADO EL {new Date(data.fecha_completa).toLocaleDateString('es-CL')}</p>
              </div>
            </div>
            {data.imagen_respaldo_url && (
              <div className="border-2 border-pclr2 dark:border-pdclr2 p-2 rounded-3xl overflow-hidden print:border-black print:rounded-lg print:p-1 print:my-2 print:shadow-none print:w-full print:flex print:justify-center">
                <img
                  src={data.imagen_respaldo_url}
                  className="w-full h-auto max-h-[500px] print:max-h-[62vh] print:w-auto print:min-w-[320pt] print:max-w-full object-contain mx-auto block print:rounded-none"
                  alt="Respaldo"
                />
              </div>
            )}
          </div>
        )}

        <div className="mt-8 flex justify-center gap-4 no-print">
          <button onClick={() => window.print()} className="px-8 py-3 bg-pclr10 dark:bg-pdclr10 text-pclr12 dark:text-pdclr12 font-bold uppercase rounded-xl shadow-lg hover:brightness-110 transition-all text-xs tracking-widest">🖨️ Imprimir</button>
          <button onClick={onClose} className="px-8 py-3 bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 font-bold uppercase rounded-xl hover:brightness-110 transition-all text-xs tracking-widest">Cerrar</button>
        </div>
      </div>

      <style jsx global>{`
        @media print {
          html, body {
            height: auto !important;
            min-height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            overflow: visible !important;
          }

          /* 1. Ocultar elementos estructurales ajenos al comprobante */
          header,
          footer,
          nav,
          aside,
          iframe,
          .no-print,
          .print\:hidden {
            display: none !important;
          }

          /* 2. Ocultar todo el sitio web de fondo */
          body * {
            visibility: hidden;
          }

          /* 3. Revelar exclusivamente el comprobante y todos sus elementos internos */
          #comprobante-print-area,
          #comprobante-print-area * {
            visibility: visible !important;
          }

          /* 4. Posicionar el comprobante en el origen natural de la hoja impresa */
          #comprobante-print-area {
            position: static !important;
            left: auto !important;
            top: auto !important;
            width: 100% !important;
            min-height: auto !important;
            height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
            backdrop-filter: none !important;
            -webkit-backdrop-filter: none !important;
            z-index: auto !important;
            overflow: visible !important;
            page-break-after: avoid !important;
            break-after: avoid !important;
          }

          #comprobante-print-area .comprobante-card {
            position: relative !important;
            left: auto !important;
            top: auto !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            box-shadow: none !important;
            background: white !important;
            color: black !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }

          #comprobante-print-area img {
            border-radius: 0 !important;
          }

          /* 5. Ocultar botones de acción en papel/PDF */
          .no-print,
          .no-print * {
            display: none !important;
            visibility: hidden !important;
          }

          /* 6. Asegurar contraste legible y colores nítidos en impresión */
          #comprobante-print-area p,
          #comprobante-print-area span,
          #comprobante-print-area td,
          #comprobante-print-area th,
          #comprobante-print-area h2,
          #comprobante-print-area div {
            color: black !important;
          }

          #comprobante-print-area table,
          #comprobante-print-area tr,
          #comprobante-print-area td,
          #comprobante-print-area th {
            border-color: #000 !important;
          }

          @page {
            size: auto;
            margin: 8mm;
          }
        }
      `}</style>
    </div>
  )
}
