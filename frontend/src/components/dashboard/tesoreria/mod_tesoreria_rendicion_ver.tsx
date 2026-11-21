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

        if (rendicion.grupo_id) {
          const { data: grp } = await supabase
            .from('grupos')
            .select('nombre, direccion_local, configuracion')
            .eq('id', rendicion.grupo_id)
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
    <div id="rendicion-print-area" className="fixed inset-0 bg-pclr2 dark:bg-pdclr2 backdrop-blur-sm z-[130] flex items-center justify-center p-2 md:p-4 overflow-y-auto print:static print:block print:p-0 print:m-0 print:bg-white print:overflow-visible">
      <div className="rendicion-card bg-pclr1 dark:bg-pdclr1 text-pclr4 dark:text-pdclr4 w-full max-w-5xl p-4 md:p-8 shadow-2xl font-sans border-[1px] border-pclr2 dark:border-pdclr2 my-auto print:m-0 print:my-0 print:p-0 print:border-none print:shadow-none print:bg-white print:text-black print:max-w-none">
        
        <div className="border-[1.5px] border-pclr2 dark:border-pdclr2 p-4 space-y-4 print:border-pclr2">
          {/* 1. Encabezado Oficial Institucional */}
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-4">
              <img src={entidadInfo.logo_url} alt="Logo" className="w-16 h-16 object-contain" />
              <div className="text-[0.8em] leading-tight font-bold uppercase">
                <p className="text-[0.9em]">{entidadInfo.nombre_pj}</p>
                <p>R.U.T.: {entidadInfo.rut_pj}</p>
                <p>Dirección: {entidadInfo.direccion}</p>
                <p>Teléfono: {entidadInfo.telefono}</p>
              </div>
            </div>
            <div className="text-right space-y-1">
              <div className="text-[0.8em] font-bold uppercase opacity-60">
                DAF-FOR-03 | Rev 3 | 03-11-2021
              </div>
              <h2 className="text-xl font-bold uppercase tracking-tighter border-b-2 border-pclr2 dark:border-pdclr2 print:border-pclr2 pb-1">Rendición de Cuentas</h2>
              <div className="inline-block border-[2px] border-pclr2 dark:border-pdclr2 p-2 mt-2 print:border-pclr2 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.1)]">
                <p className="text-[0.8em] font-bold uppercase text-center mb-1">MONTO A RENDIR $</p>
                <p className="text-2xl font-bold">${rendicion.monto_a_rendir.toLocaleString('es-CL')}</p>
              </div>
            </div>
          </div>

          {/* 2. Datos del Responsable - Bloque DAF */}
          <div className="grid grid-cols-12 gap-2 text-[0.8em] uppercase font-bold">
            <div className="col-span-8 flex gap-2 border-b border-pclr2 dark:border-pdclr2 pb-1 print:border-pclr2">
              <span className="opacity-40 shrink-0">NOMBRE:</span>
              <span className="truncate">{rendicion.nombre_responsable}</span>
            </div>
            <div className="col-span-4 flex gap-2 border-b border-pclr2 dark:border-pdclr2 pb-1 print:border-pclr2">
              <span className="opacity-40 shrink-0">FECHA:</span>
              <span>{new Date(rendicion.fecha).toLocaleDateString('es-CL')}</span>
            </div>
            <div className="col-span-8 flex gap-2 border-b border-pclr2 dark:border-pdclr2 pb-1 print:border-pclr2">
              <span className="opacity-40 shrink-0">ESTRUCTURA:</span>
              <span>{rendicion.unidades?.nombre || 'GRUPO NUA MANA'}</span>
            </div>
            <div className="col-span-4 flex gap-2 border-b border-pclr2 dark:border-pdclr2 pb-1 print:border-pclr2">
              <span className="opacity-40 shrink-0">CARGO:</span>
              <span>{rendicion.cargo_responsable}</span>
            </div>
            <div className="col-span-12 flex gap-2 border-b border-pclr2 dark:border-pdclr2 pb-1 print:border-pclr2">
              <span className="opacity-40 shrink-0">MOTIVO:</span>
              <span className="italic">{rendicion.motivo}</span>
            </div>
          </div>

          {/* 3. Tabla de Detalles Técnica (DAF Standard) */}
          <table className="w-full border-collapse border-[1.5px] border-pclr2 dark:border-pdclr2 text-[0.8em] print:border-pclr2">
            <thead>
              <tr className="bg-pclr3 dark:bg-pdclr3 uppercase font-bold print:bg-pclr3 dark:bg-pdclr3">
                <th rowSpan={2} className="border border-pclr2 dark:border-pdclr2 p-1 w-8 print:border-pclr2">Nº</th>
                <th colSpan={3} className="border border-pclr2 dark:border-pdclr2 p-1 text-center print:border-pclr2">FECHA</th>
                <th rowSpan={2} className="border border-pclr2 dark:border-pdclr2 p-1 w-12 text-center print:border-pclr2">TIPO</th>
                <th rowSpan={2} className="border border-pclr2 dark:border-pdclr2 p-1 w-20 print:border-pclr2">Nº DCTO</th>
                <th rowSpan={2} className="border border-pclr2 dark:border-pdclr2 p-1 w-16 print:border-pclr2">ITEM</th>
                <th rowSpan={2} className="border border-pclr2 dark:border-pdclr2 p-1 print:border-pclr2">MOTIVO / CONCEPTO</th>
                <th rowSpan={2} className="border border-pclr2 dark:border-pdclr2 p-1 w-24 text-right print:border-pclr2">VALOR</th>
              </tr>
              <tr className="bg-pclr3 dark:bg-pdclr3 uppercase font-bold print:bg-pclr3 dark:bg-pdclr3">
                <th className="border border-pclr2 dark:border-pdclr2 p-1 w-8 print:border-pclr2">D</th>
                <th className="border border-pclr2 dark:border-pdclr2 p-1 w-8 print:border-pclr2">M</th>
                <th className="border border-pclr2 dark:border-pdclr2 p-1 w-10 print:border-pclr2">A</th>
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
                      <tr key={idx} className="uppercase font-bold h-6">
                        <td className="border border-pclr2 dark:border-pdclr2 p-1 text-center print:border-pclr2">{idx + 1}</td>
                        <td className="border border-pclr2 dark:border-pdclr2 p-1 text-center print:border-pclr2">{m.dia}</td>
                        <td className="border border-pclr2 dark:border-pdclr2 p-1 text-center print:border-pclr2">{m.mes}</td>
                        <td className="border border-pclr2 dark:border-pdclr2 p-1 text-center print:border-pclr2">{m.anio}</td>
                        <td className="border border-pclr2 dark:border-pdclr2 p-1 text-center print:border-pclr2">{m.tipo_documento}</td>
                        <td className="border border-pclr2 dark:border-pdclr2 p-1 print:border-pclr2">{m.comprobante_numero || '-'}</td>
                        <td className="border border-pclr2 dark:border-pdclr2 p-1 text-center print:border-pclr2">{m.tesoreria_items?.codigo}</td>
                        <td className="border border-pclr2 dark:border-pdclr2 p-1 truncate max-w-[250px] print:border-pclr2">{m.descripcion}</td>
                        <td className={`border border-pclr2 dark:border-pdclr2 p-1 text-right print:border-pclr2 ${isIngreso ? 'text-green-600 dark:text-green-400 print:text-black font-extrabold' : ''}`}>
                          {isIngreso ? `+ $${m.monto_ingreso.toLocaleString('es-CL')}` : `- $${(m.monto_egreso || 0).toLocaleString('es-CL')}`}
                        </td>
                      </tr>
                    )
                  })}
                  {/* Filas de relleno para completar el folio */}
                  {Array.from({length: Math.max(0, 12 - movimientos.length)}).map((_, i) => (
                    <tr key={`fill-${i}`} className="h-6"><td colSpan={9} className="border border-pclr2 dark:border-pdclr2 print:border-pclr2"></td></tr>
                  ))}
                </>
              )}
            </tbody>
          </table>

          {/* 4. Pie de Reporte y Resumen Financiero */}
          <div className="grid grid-cols-12 gap-4">
            <div className="col-span-7 border-[1.5px] border-pclr2 dark:border-pdclr2 p-2 print:border-pclr2">
              <p className="text-[0.8em] font-bold uppercase mb-2">DATOS PARA REEMBOLSO (EN CASO DE SALDO A FAVOR):</p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[0.8em] font-bold uppercase">
                <div className="border-b border-pclr2 dark:border-pdclr2 print:border-pclr2">NOMBRE: {rendicion.banco_nombre_titular || '-'}</div>
                <div className="border-b border-pclr2 dark:border-pdclr2 print:border-pclr2">RUT: {rendicion.banco_rut || '-'}</div>
                <div className="border-b border-pclr2 dark:border-pdclr2 print:border-pclr2">BANCO: {rendicion.banco_nombre_banco || '-'}</div>
                <div className="border-b border-pclr2 dark:border-pdclr2 print:border-pclr2">TIPO CTA: {rendicion.banco_tipo_cuenta || '-'}</div>
                <div className="col-span-2 border-b border-pclr2 dark:border-pdclr2 print:border-pclr2">EMAIL: {rendicion.banco_email || '-'}</div>
              </div>
            </div>
            <div className="col-span-5 border-[1.5px] border-pclr2 dark:border-pdclr2 overflow-hidden print:border-pclr2 font-bold text-[0.8em]">
              <div className="flex justify-between p-1.5 border-b border-pclr2 dark:border-pdclr2 print:border-pclr2">
                <span>TOTAL EGRESOS (-) $</span>
                <span>${totalEgresos.toLocaleString('es-CL')}</span>
              </div>
              {totalIngresos > 0 && (
                <div className="flex justify-between p-1.5 border-b border-pclr2 dark:border-pdclr2 print:border-pclr2 text-green-600 dark:text-green-400 print:text-black">
                  <span>TOTAL INGRESOS (+) $</span>
                  <span>+${totalIngresos.toLocaleString('es-CL')}</span>
                </div>
              )}
              <div className="flex justify-between p-1.5 border-b border-pclr2 dark:border-pdclr2 print:border-pclr2 font-black">
                <span>TOTAL RENDICIÓN (NETO) $</span>
                <span>${rendicion.total_rendicion.toLocaleString('es-CL')}</span>
              </div>
              <div className="flex justify-between p-1.5 border-b border-pclr2 dark:border-pdclr2 print:border-pclr2">
                <span>MONTO A RENDIR $</span>
                <span>${rendicion.monto_a_rendir.toLocaleString('es-CL')}</span>
              </div>
              <div className={`flex justify-between p-1.5 ${rendicion.saldo_final >= 0 ? 'bg-pclr3 dark:bg-pdclr3' : 'bg-pclr10 dark:bg-pdclr10'} print:bg-pclr3 dark:bg-pdclr3`}>
                <span>SALDO $ {rendicion.saldo_final >= 0 ? '(A DEVOLVER)' : '(A REEMBOLSAR)'}</span>
                <span>${Math.abs(rendicion.saldo_final).toLocaleString('es-CL')}</span>
              </div>
            </div>
          </div>

          {/* 5. Bloque de Firmas Institucionales */}
          <div className="grid grid-cols-3 gap-8 pt-12 pb-4">
            <div className="text-center space-y-1">
              <div className="border-t border-pclr2 dark:border-pdclr2 print:border-pclr2 pt-1">
                <p className="text-[0.8em] font-bold uppercase">RENDIDO POR</p>
                <p className="text-[0.8em] font-bold uppercase">{rendicion.nombre_responsable}</p>
                <p className="text-[7px] opacity-60">RUT: {perfil?.rut || '-'}</p>
              </div>
            </div>
            <div className="text-center space-y-1">
              <div className="border-t border-pclr2 dark:border-pdclr2 print:border-pclr2 pt-1">
                <p className="text-[0.8em] font-bold uppercase">VISTO BUENO</p>
                <p className="text-[0.8em] font-bold uppercase">TESORERÍA GRUPO</p>
              </div>
            </div>
            <div className="text-center space-y-1">
              <div className="border-t border-pclr2 dark:border-pdclr2 print:border-pclr2 pt-1">
                <p className="text-[0.8em] font-bold uppercase">APROBADO POR</p>
                <p className="text-[0.8em] font-bold uppercase">CONSEJO DE GRUPO</p>
              </div>
            </div>
          </div>
        </div>

        {/* Acciones de Sistema */}
        <div className="mt-8 flex justify-center gap-4 no-print">
          <button onClick={() => window.print()} className="px-10 py-3 bg-pclr10 dark:bg-pdclr10 text-pclr12 dark:text-pdclr12 font-bold uppercase rounded-xl shadow-lg hover:brightness-110 transition-all text-xs tracking-widest">🖨️ Imprimir Rendición</button>
          <button onClick={onClose} className="px-10 py-3 bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 font-bold uppercase rounded-xl hover:brightness-110 transition-all text-xs tracking-widest">Cerrar</button>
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
