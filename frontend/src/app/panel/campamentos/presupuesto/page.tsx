'use client'

import { CampamentoPresupuestoGlobalTab } from '@/components/dashboard/campamentos/CampamentoPresupuestoGlobalTab'
import { useCampamentosContext } from '@/contexts/CampamentosContext'

export default function CampamentosPresupuestoPage() {
  const {
    campamentoActivo,
    resultadoPresupuesto,
    handleUpdateCampamento,
    esDirectivo
  } = useCampamentosContext()

  if (!campamentoActivo || !resultadoPresupuesto) return null

  return (
    <CampamentoPresupuestoGlobalTab
      campamento={campamentoActivo}
      resultado={resultadoPresupuesto}
      onUpdateCampamento={handleUpdateCampamento}
      readOnly={!esDirectivo}
    />
  )
}
