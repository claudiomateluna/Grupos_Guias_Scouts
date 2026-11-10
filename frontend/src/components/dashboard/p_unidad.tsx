'use client'

import { useState } from 'react'
import type { Perfil, ActividadProgramada, AutorizacionActividad } from '@/types'
import { isDirectivo } from '@/lib/roles'
import { toggleUsuarioEstado } from '@/lib/user-utils'
import { calcularEdad } from '@/utils/date-utils'
import { exportarNominaExcel } from '@/utils/excel-export'

interface DashUnidadProps {
  perfil: Perfil
  miembros: Perfil[]
  actividades: ActividadProgramada[]
  autorizaciones: AutorizacionActividad[]
  onVerFicha: (miembro: Perfil) => void
  onEdit: (miembro: Perfil) => void
  onVerAutorizacion: (auth: AutorizacionActividad, profile: Perfil) => void
  onSuccess: () => void
}

export default function DashUnidad({ 
  perfil, miembros, actividades, autorizaciones, 
  onVerFicha, onEdit, onVerAutorizacion, onSuccess
}: DashUnidadProps) {
  const [selectedActId, setSelectedActId] = useState<string>('')

  const sorted = [...miembros].sort((a, b) => {
    if (a.estado === 'inactivo' && b.estado !== 'inactivo') return 1
    if (a.estado !== 'inactivo' && b.estado === 'inactivo') return -1
    return (a.nombres || '').localeCompare(b.nombres || '')
  })

  // Filtrar autorizaciones de la actividad seleccionada
  const authsDeActividad = autorizaciones.filter(a => a.actividad_id === selectedActId)
  const idsFirmados = new Set(authsDeActividad.map(a => a.perfil_id))

  const handleExportarExcel = () => {
    const unidadNombre = perfil?.unidades?.nombre || 'Unidad'
    exportarNominaExcel(miembros, `Nomina_${unidadNombre}`, `Nómina ${unidadNombre}`)
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end border-b border-pclr13 dark:border-pdclr13 pb-6 gap-4 text-[1em]">
        <div className="space-y-2">
          <h2 className="text-2xl font-bold font-display uppercase text-pclr4 dark:text-pdclr4">Nómina {perfil?.unidades?.nombre || 'de Unidad'}</h2>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-[0.8em] text-pclr5 dark:text-pdclr5 uppercase font-bold tracking-wider">Total: {miembros.length} Miembros ({miembros.filter(m => m.estado === 'activo').length} activos)</p>
            {isDirectivo(perfil) && (
              <button
                type="button"
                onClick={handleExportarExcel}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-pclr10 dark:bg-pdclr10 text-pclr12 dark:text-pdclr12 rounded-xl text-[0.8em] font-black uppercase tracking-wider shadow-sm hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                title="Descargar archivo Excel con los miembros activos de la unidad"
              >
                <span>📥</span>
                <span>Descargar Excel</span>
              </button>
            )}
          </div>
        </div>
        
        {/* CONTROL DE SALIDAS */}
        <div className="flex flex-col items-end gap-2">
          <label className="text-[0.8em] font-black uppercase text-pclr7 dark:text-pdclr7">Control de Autorizaciones</label>
          <select 
            value={selectedActId} 
            onChange={(e) => setSelectedActId(e.target.value)}
            className="p-2 bg-pclr3 dark:bg-pdclr3 border border-pclr13 dark:border-pdclr13 text-pclr4 dark:text-pdclr4 rounded-xl text-[0.8em] font-bold uppercase outline-none"
          >
            <option value="">-- Seleccionar Actividad --</option>
            {actividades.map(act => (
              <option key={act.id} value={act.id}>{act.nombre} ({act.fecha_inicio ? new Date(act.fecha_inicio).toLocaleDateString('es-CL') : 'Sin fecha'})</option>
            ))}
          </select>
        </div>
      </div>

      {selectedActId && (
        <div className="bg-pclr3 dark:bg-pdclr3 p-4 rounded-3xl border border-pclr13 dark:border-pdclr13 flex justify-between items-center">
          <p className="text-[0.8em] font-black uppercase text-pclr4 dark:text-pdclr4">
            Estado de Firmas: {idsFirmados.size} de {miembros.length} completadas
          </p>
          <div className="flex gap-2">
             <div className="flex items-center gap-1"><div className="w-3 h-3 bg-pclr6 dark:bg-pdclr6 rounded-full"></div><span className="text-[0.8em] font-bold text-pclr7 dark:text-pdclr7">FIRMADO</span></div>
             <div className="flex items-center gap-1"><div className="w-3 h-3 bg-pclr5 dark:bg-pdclr5 rounded-full"></div><span className="text-[0.8em] font-bold text-pclr7 dark:text-pdclr7">PENDIENTE</span></div>
          </div>
        </div>
      )}

      {sorted.length === 0 ? (
        <div className="py-12 text-center border-2 border-dashed border-pclr13 dark:border-pdclr13 rounded-2xl opacity-60">
          <p className="text-[0.9em] font-bold text-pclr7 dark:text-pdclr7 uppercase tracking-wider">
            {perfil?.unidad_id ? 'No hay miembros registrados en esta unidad.' : 'No tienes una unidad asignada.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
        {sorted.map(m => {
          const yaFirmo = idsFirmados.has(m.id)
          const authRecord = authsDeActividad.find(a => a.perfil_id === m.id)

          return (
            <div key={m.id} className="p-2 bg-pclr3 dark:bg-pdclr3 rounded-[1rem] border border-transparent hover:border-pclr8 dark:hover:border-pdclr8 transition-all relative overflow-hidden group shadow-sm hover:shadow-md">
              {m.alergias && (
                <div className="absolute top-0 right-0 bg-pclr5 dark:bg-pdclr5 text-pclr12 dark:text-pdclr12 text-[0.8em] font-bold px-3 py-1 uppercase rounded-bl-xl tracking-tighter shadow-md">⚠️ Salud</div>
              )}
              
              {selectedActId && (
                <div className={`absolute top-0 left-0 w-2 h-full ${yaFirmo ? 'bg-pclr6 dark:bg-pdclr6' : 'bg-pclr5 dark:bg-pdclr5'}`} title={yaFirmo ? 'Autorizado' : 'Pendiente'}></div>
              )}

              <p className="font-bold text-pclr4 dark:text-pdclr4 uppercase text-[0.9em] mb-1">{m.nombres} {m.apellidos}</p>
              <span className={`px-2 py-0.5 rounded-full text-[0.7em] font-bold uppercase ${
                m.estado === 'activo' ? 'bg-pclr6 dark:bg-pdclr6 text-pclr12 dark:text-pdclr12' :
                m.estado === 'inactivo' ? 'bg-pclr5 dark:bg-pdclr5 text-pclr12 dark:text-pdclr12' :
                'bg-pclr11 dark:bg-pdclr11 text-pclr12 dark:text-pdclr12'
              }`}>{m.estado}</span>
              <div className="flex justify-between items-center mb-4">
                <p className="text-[0.8em] font-bold text-pclr5 dark:text-pdclr5 uppercase tracking-wider">{m.roles?.name}</p>
                {yaFirmo && (
                  <button 
                    onClick={() => onVerAutorizacion(authRecord!, m)}
                    className="text-[0.8em] font-black text-pclr6 dark:text-pdclr6 hover:underline uppercase"
                  >
                    Ver Autorización 📋
                  </button>
                )}
              </div>
              
              <div className="space-y-2 mb-2 text-[0.9em] text-pclr4 dark:text-pdclr4">
                <div className="flex justify-between uppercase"><span className="text-pclr7 dark:text-pdclr7 font-bold">RUT:</span><span className="font-bold">{m.rut}</span></div>
                <div className="flex justify-between uppercase"><span className="text-pclr7 dark:text-pdclr7 font-bold">Tel:</span><span className="font-bold">{m.telefono || 'S/I'}</span></div>
                <div className="flex justify-between uppercase"><span className="text-pclr7 dark:text-pdclr7 font-bold">Edad:</span><span className="font-bold">{calcularEdad(m.fecha_nacimiento)} Años</span></div>
              </div>

              {isDirectivo(perfil) && (
                <button
                  onClick={() => toggleUsuarioEstado(m, onSuccess)}
                  className="w-full py-2 mb-2 text-[0.8em] font-bold uppercase rounded-xl transition-all tracking-widest border"
                  style={m.estado === 'inactivo'
                    ? { backgroundColor: '#dcfce7', color: '#166534', borderColor: '#bbf7d0' }
                    : { backgroundColor: '#fee2e2', color: '#991b1b', borderColor: '#fecaca' }
                  }
                >
                  {m.estado === 'inactivo' ? '🟢 Activar' : '🔴 Dejar Inactivo'}
                </button>
              )}

              <div className="flex gap-2">
                <button 
                  onClick={() => onVerFicha(m)}
                  className="flex-1 py-3 bg-pclr1 dark:bg-pdclr1 text-pclr4 dark:text-pdclr4 font-bold uppercase text-[0.8em] rounded-xl shadow-sm border border-pclr13 dark:border-pdclr13 hover:bg-pclr3 dark:hover:bg-pdclr3 dark:bg-pdclr3 dark:hover:bg-pdclr3 transition-all tracking-widest"
                >
                  🔍 Ver Ficha
                </button>
                <button 
                  onClick={() => onEdit(m)}
                  className="flex-1 py-2 bg-pclr10 dark:bg-pdclr10 text-pclr12 dark:text-pdclr12 font-bold uppercase text-[0.8em] rounded-xl shadow-sm hover:brightness-110 transition-all tracking-widest"
                >
                  ✏️ Editar
                </button>
              </div>
            </div>
          )
        })}
      </div>
      )}
    </div>
  )
}
