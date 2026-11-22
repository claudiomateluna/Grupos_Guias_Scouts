'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import type { Perfil, Rendicion, TesoreriaMovimiento } from '@/types'

interface DashModRendicionVerProps {
  isOpen: boolean
  onClose: () => void
  rendicion: any
  perfil: Perfil
}

// Versión: 2026-03-08-01 (Actualización Formato Oficial DAF-FOR-03)
export default function DashModRendicionVer({ isOpen, onClose, rendicion, perfil }: DashModRendicionVerProps) {
  const [movimientos, setMovimientos] = useState<any[]>([])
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
    const fetchMovs = async () => {
      if (!rendicion) return
      setLoading(true)

      // Cargar configuración de la entidad (grupo o distrito)
      try {
        let brandingData: any = {}
        let contactData: any = {}
        let estructuraNombre = ''

        const targetGrupoId = rendicion.grupo_id || perfil?.grupo_id

        if (targetGrupoId) {
          const { data: grp } = await supabase
            .from('grupos')
            .select('nombre, direccion_local, configuracion')
            .eq('id', targetGrupoId)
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

        const resolvedNombreGrupo = estructuraNombre || brandingData.nombre_grupo || brandingData.nombre_corto || bMap.nombre_grupo || bMap.nombre_corto || 'Grupo Guías y Scouts'
        const resolvedNombrePj = brandingData.nombre_pj || bMap.nombre_pj || 'Asociación de Guías y Scouts de Chile'
        const resolvedRutPj = brandingData.rut_pj || bMap.rut_pj || '70.022.230-6'
        const rawDireccion = contactData.direccion || cMap.direccion || 'República 97, Santiago'
        const cleanDireccion = String(rawDireccion).replace(/<br\s*\/?>/gi, ', ').replace(/<[^>]+>/g, '').trim()
        const resolvedTelefono = brandingData.telefono || bMap.telefono || '+56 2 2630 7452'
        const resolvedEstructura = estructuraNombre || resolvedNombreGrupo
        let resolvedLogo = brandingData.logo_header || brandingData.logo_sidebar || bMap.logo_header || bMap.logo_sidebar || '/agsch.svg'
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
        console.error('Error cargando datos de entidad para la rendición:', err)
      }

      const { data } = await supabase
        .from('tesoreria_rendicion_movimientos')
        .select('*, tesoreria_movimientos(*, tesoreria_items(*))')
        .eq('rendicion_id', rendicion.id)
      
      setMovimientos(data?.map(d => d.tesoreria_movimientos) || [])
      setLoading(false)
    }
    if (isOpen) fetchMovs()
  }, [rendicion, isOpen])

  if (!isOpen || !rendicion) return null

  const totalEgresos = movimientos.reduce((acc, m) => acc + (m.monto_egreso || 0), 0)
  const totalIngresos = movimientos.reduce((acc, m) => acc + (m.monto_ingreso || 0), 0)

  return (
    <div id="rendicion-print-area" className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[130] flex items-center justify-center p-2 md:p-4 overflow-y-auto print:static print:block print:p-0 print:m-0 print:bg-white print:overflow-visible">
      <div className="rendicion-card bg-pclr1 dark:bg-pdclr1 text-pclr4 dark:text-pdclr4 w-full max-w-5xl p-4 md:p-8 shadow-2xl font-sans border-[1.5px] border-pclr13 dark:border-pdclr13 my-auto print:m-0 print:my-0 print:p-0 print:border-none print:shadow-none print:bg-white print:text-black print:max-w-none">
        
        <div className="border-[1.5px] border-pclr13 dark:border-pdclr13 p-4 space-y-4 print:border-black">
          {/* 1. Encabezado Oficial Institucional */}
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-4">
              <img src={entidadInfo.logo_url} alt="Logo" className="w-16 h-16 object-contain" />
              <div className="text-[0.8em] leading-tight font-bold uppercase">
                <p className="text-[1.15em] font-black tracking-tight">{entidadInfo.nombre_grupo}</p>
                {entidadInfo.nombre_pj && entidadInfo.nombre_pj !== entidadInfo.nombre_grupo && (
                  <p className="text-[0.85em] text-pclr7 dark:text-pdclr7">{entidadInfo.nombre_pj}</p>
                )}
                <p>R.U.T.: {entidadInfo.rut_pj}</p>
                <p>Dirección: {entidadInfo.direccion}</p>
                <p>Teléfono: {entidadInfo.telefono}</p>
              </div>
            </div>
            <div className="text-right space-y-1">
              <div className="text-[0.8em] font-bold uppercase text-pclr7 dark:text-pdclr7">
                DAF-FOR-03 | Rev 3 | 03-11-2021
              </div>
              <h2 className="text-xl font-black uppercase tracking-tighter border-b-2 border-pclr13 dark:border-pdclr13 print:border-black pb-1">Rendición de Cuentas</h2>
              <div className={`inline-block border-[2px] p-2 mt-2 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.1)] print:border-black ${
                rendicion.saldo_final < 0 
                  ? 'border-red-500 bg-red-50/50 dark:bg-red-950/20' 
                  : 'border-green-600 bg-green-50/50 dark:bg-green-950/20'
              }`}>
                <p className="text-[0.8em] font-bold uppercase text-center mb-1 text-pclr7 dark:text-pdclr7">MONTO NETO $</p>
                <p className={`text-2xl font-black ${
                  rendicion.saldo_final < 0 
                    ? 'text-red-600 dark:text-red-400 print:text-black' 
                    : 'text-green-600 dark:text-green-400 print:text-black'
                }`}>
                  {rendicion.saldo_final < 0 ? '-' : ''}${Math.abs(rendicion.saldo_final).toLocaleString('es-CL')}
                </p>
              </div>
            </div>
          </div>

          {/* 2. Datos del Responsable - Bloque DAF */}
          <div className="grid grid-cols-12 gap-2 text-[0.8em] uppercase font-bold">
            <div className="col-span-8 flex gap-2 border-b border-pclr13 dark:border-pdclr13 pb-1 print:border-black">
              <span className="text-pclr7 dark:text-pdclr7 font-black shrink-0">NOMBRE:</span>
              <span className="truncate">{rendicion.nombre_responsable}</span>
            </div>
            <div className="col-span-4 flex gap-2 border-b border-pclr13 dark:border-pdclr13 pb-1 print:border-black">
              <span className="text-pclr7 dark:text-pdclr7 font-black shrink-0">FECHA:</span>
              <span>{new Date(rendicion.fecha).toLocaleDateString('es-CL')}</span>
            </div>
            <div className="col-span-8 flex gap-2 border-b border-pclr13 dark:border-pdclr13 pb-1 print:border-black">
              <span className="text-pclr7 dark:text-pdclr7 font-black shrink-0">ESTRUCTURA:</span>
              <span>{rendicion.unidades?.nombre || entidadInfo.nombre_grupo || 'GRUPO'}</span>
            </div>
            <div className="col-span-4 flex gap-2 border-b border-pclr13 dark:border-pdclr13 pb-1 print:border-black">
              <span className="text-pclr7 dark:text-pdclr7 font-black shrink-0">CARGO:</span>
              <span>{rendicion.cargo_responsable}</span>
            </div>
            <div className="col-span-12 flex gap-2 border-b border-pclr13 dark:border-pdclr13 pb-1 print:border-black">
              <span className="text-pclr7 dark:text-pdclr7 font-black shrink-0">MOTIVO:</span>
              <span className="italic">{rendicion.motivo}</span>
            </div>
          </div>

          {/* 3. Tabla de Detalles Técnica (DAF Standard) */}
          <table className="w-full border-collapse border-[1.5px] border-pclr13 dark:border-pdclr13 text-[0.8em] print:border-black">
            <thead>
              <tr className="bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 uppercase font-black print:bg-gray-100 print:text-black">
                <th rowSpan={2} className="border border-pclr13 dark:border-pdclr13 p-1 w-8 print:border-black">Nº</th>
                <th colSpan={3} className="border border-pclr13 dark:border-pdclr13 p-1 text-center print:border-black">FECHA</th>
                <th rowSpan={2} className="border border-pclr13 dark:border-pdclr13 p-1 w-12 text-center print:border-black">TIPO</th>
                <th rowSpan={2} className="border border-pclr13 dark:border-pdclr13 p-1 w-20 print:border-black">Nº DCTO</th>
                <th rowSpan={2} className="border border-pclr13 dark:border-pdclr13 p-1 w-16 print:border-black">ITEM</th>
                <th rowSpan={2} className="border border-pclr13 dark:border-pdclr13 p-1 print:border-black">MOTIVO / CONCEPTO</th>
                <th rowSpan={2} className="border border-pclr13 dark:border-pdclr13 p-1 w-24 text-right print:border-black">VALOR</th>
              </tr>
              <tr className="bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 uppercase font-black print:bg-gray-100 print:text-black">
                <th className="border border-pclr13 dark:border-pdclr13 p-1 w-8 print:border-black">D</th>
                <th className="border border-pclr13 dark:border-pdclr13 p-1 w-8 print:border-black">M</th>
                <th className="border border-pclr13 dark:border-pdclr13 p-1 w-10 print:border-black">A</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9} className="p-8 text-center animate-pulse font-bold">CARGANDO DETALLE...</td></tr>
              ) : (
                <>
                  {movimientos.map((m, idx) => {
                    const isIngreso = (m.monto_ingreso || 0) > 0
                    return (
                      <tr key={idx} className="uppercase font-bold h-6 hover:bg-pclr3/40 dark:hover:bg-pdclr3/40">
                        <td className="border border-pclr13 dark:border-pdclr13 p-1 text-center print:border-black">{idx + 1}</td>
                        <td className="border border-pclr13 dark:border-pdclr13 p-1 text-center print:border-black">{m.dia}</td>
                        <td className="border border-pclr13 dark:border-pdclr13 p-1 text-center print:border-black">{m.mes}</td>
                        <td className="border border-pclr13 dark:border-pdclr13 p-1 text-center print:border-black">{m.anio}</td>
                        <td className="border border-pclr13 dark:border-pdclr13 p-1 text-center print:border-black">{m.tipo_documento}</td>
                        <td className="border border-pclr13 dark:border-pdclr13 p-1 print:border-black">{m.comprobante_numero || '-'}</td>
                        <td className="border border-pclr13 dark:border-pdclr13 p-1 text-center print:border-black">{m.tesoreria_items?.codigo}</td>
                        <td className="border border-pclr13 dark:border-pdclr13 p-1 truncate max-w-[250px] print:border-black">{m.descripcion}</td>
                        <td className={`border border-pclr13 dark:border-pdclr13 p-1 text-right print:border-black ${
                          isIngreso ? 'text-green-600 dark:text-green-400 font-extrabold print:text-black' : 'font-bold'
                        }`}>
                          {isIngreso ? `+ $${m.monto_ingreso.toLocaleString('es-CL')}` : `- $${(m.monto_egreso || 0).toLocaleString('es-CL')}`}
                        </td>
                      </tr>
                    )
                  })}
                  {/* Filas de relleno para completar el folio */}
                  {Array.from({length: Math.max(0, 12 - movimientos.length)}).map((_, i) => (
                    <tr key={`fill-${i}`} className="h-6"><td colSpan={9} className="border border-pclr13 dark:border-pdclr13 print:border-black"></td></tr>
                  ))}
                </>
              )}
            </tbody>
          </table>

          {/* 4. Pie de Reporte y Resumen Financiero */}
          <div className="grid grid-cols-12 gap-4">
            <div className="col-span-7 border-[1.5px] border-pclr13 dark:border-pdclr13 p-2 print:border-black">
              <p className="text-[0.8em] font-black uppercase mb-2 text-pclr7 dark:text-pdclr7">DATOS PARA REEMBOLSO (EN CASO DE SALDO A FAVOR):</p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[0.8em] font-bold uppercase">
                <div className="border-b border-pclr13 dark:border-pdclr13 print:border-black">NOMBRE: {rendicion.banco_nombre_titular || '-'}</div>
                <div className="border-b border-pclr13 dark:border-pdclr13 print:border-black">RUT: {rendicion.banco_rut || '-'}</div>
                <div className="border-b border-pclr13 dark:border-pdclr13 print:border-black">BANCO: {rendicion.banco_nombre_banco || '-'}</div>
                <div className="border-b border-pclr13 dark:border-pdclr13 print:border-black">TIPO CTA: {rendicion.banco_tipo_cuenta || '-'}</div>
                <div className="col-span-2 border-b border-pclr13 dark:border-pdclr13 print:border-black">EMAIL: {rendicion.banco_email || '-'}</div>
              </div>
            </div>
            <div className="col-span-5 border-[1.5px] border-pclr13 dark:border-pdclr13 overflow-hidden print:border-black font-bold text-[0.85em]">
              <div className="flex justify-between p-2 border-b border-pclr13 dark:border-pdclr13 print:border-black">
                <span className="opacity-80">TOTAL EGRESOS (-) $</span>
                <span className="text-red-600 dark:text-red-400 print:text-black font-black">${totalEgresos.toLocaleString('es-CL')}</span>
              </div>
              {totalIngresos > 0 && (
                <div className="flex justify-between p-2 border-b border-pclr13 dark:border-pdclr13 print:border-black text-green-600 dark:text-green-400 print:text-black">
                  <span>TOTAL INGRESOS (+) $</span>
                  <span className="font-black">+${totalIngresos.toLocaleString('es-CL')}</span>
                </div>
              )}
              <div className={`flex justify-between p-2.5 font-black ${
                rendicion.saldo_final >= 0 
                  ? 'bg-green-100 text-green-900 dark:bg-green-950/60 dark:text-green-300' 
                  : 'bg-red-100 text-red-900 dark:bg-red-950/60 dark:text-red-300'
              } print:bg-gray-100 print:text-black`}>
                <span className="uppercase">MONTO NETO {rendicion.saldo_final >= 0 ? '(A DEVOLVER)' : '(A REEMBOLSAR)'}</span>
                <span className="text-[1.1em]">{rendicion.saldo_final < 0 ? '-' : ''}${Math.abs(rendicion.saldo_final).toLocaleString('es-CL')}</span>
              </div>
            </div>
          </div>

          {/* 5. Bloque de Firmas Institucionales */}
          <div className="grid grid-cols-3 gap-8 pt-12 pb-4">
            <div className="text-center space-y-1">
              <div className="border-t border-pclr13 dark:border-pdclr13 print:border-black pt-1">
                <p className="text-[0.8em] font-black uppercase">RENDIDO POR</p>
                <p className="text-[0.85em] font-bold uppercase">{rendicion.nombre_responsable}</p>
                <p className="text-[0.8em] text-pclr7 dark:text-pdclr7 font-bold">RUT: {perfil?.rut || '-'}</p>
              </div>
            </div>
            <div className="text-center space-y-1">
              <div className="border-t border-pclr13 dark:border-pdclr13 print:border-black pt-1">
                <p className="text-[0.8em] font-black uppercase">VISTO BUENO</p>
                <p className="text-[0.85em] font-bold uppercase">TESORERÍA GRUPO</p>
              </div>
            </div>
            <div className="text-center space-y-1">
              <div className="border-t border-pclr13 dark:border-pdclr13 print:border-black pt-1">
                <p className="text-[0.8em] font-black uppercase">APROBADO POR</p>
                <p className="text-[0.85em] font-bold uppercase">CONSEJO DE GRUPO</p>
              </div>
            </div>
          </div>
        </div>

        {/* Acciones de Sistema */}
        <div className="mt-8 flex justify-center gap-4 no-print">
          <button onClick={() => window.print()} className="px-10 py-3 bg-pclr10 dark:bg-pdclr10 text-pclr12 dark:text-pdclr12 font-bold uppercase rounded-xl shadow-lg hover:brightness-110 transition-all text-xs tracking-widest">🖨️ Imprimir Rendición</button>
          <button onClick={onClose} className="px-10 py-3 bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 font-bold uppercase rounded-xl hover:brightness-110 border border-pclr13 dark:border-pdclr13 transition-all text-xs tracking-widest">Cerrar</button>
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

          /* 1. Ocultar elementos estructurales ajenos a la rendición */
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

          /* 3. Revelar exclusivamente la rendición y todos sus elementos internos */
          #rendicion-print-area,
          #rendicion-print-area * {
            visibility: visible !important;
          }

          /* 4. Posicionar el área de impresión en el origen natural de la hoja impresa */
          #rendicion-print-area {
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

          #rendicion-print-area .rendicion-card {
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

          /* 5. Ocultar botones de acción en papel/PDF */
          .no-print,
          .no-print * {
            display: none !important;
            visibility: hidden !important;
          }

          /* 6. Asegurar contraste legible y colores nítidos en impresión */
          #rendicion-print-area p,
          #rendicion-print-area span,
          #rendicion-print-area td,
          #rendicion-print-area th,
          #rendicion-print-area h2,
          #rendicion-print-area div {
            color: black !important;
          }

          #rendicion-print-area table,
          #rendicion-print-area tr,
          #rendicion-print-area td,
          #rendicion-print-area th {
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
