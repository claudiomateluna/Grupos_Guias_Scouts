'use client'

import { useDashboardContext } from '@/contexts/DashboardContext'

interface UnidadActivaSelectorProps {
  onUnitChange?: (newUnitId: number) => void
  className?: string
}

export default function UnidadActivaSelector({ onUnitChange, className = '' }: UnidadActivaSelectorProps) {
  const { unidadesAsignadas, unidadActiva, setUnidadActiva } = useDashboardContext()

  if (unidadesAsignadas.length <= 1) return null

  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 bg-pclr2 dark:bg-pdclr2 p-3.5 rounded-2xl border border-pclr13 dark:border-pdclr13 shadow-sm ${className}`}>
      <div className="flex items-center gap-3">
        <span className="text-xl">⚜️</span>
        <div>
          <span className="text-[0.8em] font-semibold uppercase tracking-wider text-pclr6 dark:text-pdclr6 block">
            Unidad activa a cargo:
          </span>
          <span className="text-[1em] font-bold uppercase text-[#cb3327]">
            {unidadActiva?.nombre} {unidadActiva?.nombre_unidad ? `"${unidadActiva.nombre_unidad}"` : ''}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <label htmlFor="selector-unidad-activa" className="text-[0.8em] font-semibold text-pclr7 dark:text-pdclr7">
          Cambiar unidad:
        </label>
        <select
          id="selector-unidad-activa"
          value={unidadActiva?.id || ''}
          onChange={(e) => {
            const selected = unidadesAsignadas.find(u => u.id === Number(e.target.value))
            if (selected) {
              setUnidadActiva(selected)
              onUnitChange?.(selected.id)
            }
          }}
          className="bg-pclr1 dark:bg-pdclr1 border border-pclr13 dark:border-pdclr13 rounded-xl px-3 py-1.5 text-[0.85em] font-semibold text-pclr2 dark:text-pdclr2 focus:outline-none focus:ring-2 focus:ring-[#cb3327]"
        >
          {unidadesAsignadas.map(u => (
            <option key={u.id} value={u.id}>
              {u.nombre} {u.nombre_unidad ? `"${u.nombre_unidad}"` : ''}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
