'use client'

import { DashCampamentoMenuManager } from '@/components/dashboard/menus/DashCampamentoMenuManager'
import { useCampamentosContext } from '@/contexts/CampamentosContext'

export default function CampamentosAlimentacionPage() {
  const {
    campamentoActivo,
    resultadoPresupuesto,
    setCostoAlimentacion,
    esDirectivo,
    puedeVerTodasLasPestanas
  } = useCampamentosContext()

  if (!puedeVerTodasLasPestanas || !campamentoActivo || !resultadoPresupuesto) return null

  return (
    <DashCampamentoMenuManager
      actividadIdInicial={campamentoActivo.id}
      diasCampamento={campamentoActivo.dias_totales}
      personasCampamento={resultadoPresupuesto.totalAsistentes}
      onCostoChange={setCostoAlimentacion}
      readOnly={!esDirectivo}
    />
  )
}
