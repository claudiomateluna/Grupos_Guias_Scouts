'use client'

import { CampamentoTransporteTab } from '@/components/dashboard/campamentos/CampamentoTransporteTab'
import { useCampamentosContext } from '@/contexts/CampamentosContext'

export default function CampamentosTransportePage() {
  const {
    campamentoActivo,
    resultadoPresupuesto,
    handleUpdateBuses,
    handleUpdateInspeccion,
    esDirectivo,
    esApoderado,
    puedeVerTodasLasPestanas,
    currentUserId,
    currentUserNombre
  } = useCampamentosContext()

  if (!puedeVerTodasLasPestanas || !campamentoActivo || !resultadoPresupuesto) return null

  return (
    <CampamentoTransporteTab
      cotizaciones={campamentoActivo.cotizaciones_bus || []}
      busAdjudicadoId={campamentoActivo.bus_adjudicado_id}
      inspeccion={campamentoActivo.inspeccion_bus}
      totalAsistentes={resultadoPresupuesto.totalAsistentes}
      onUpdateCotizaciones={handleUpdateBuses}
      onUpdateInspeccion={handleUpdateInspeccion}
      readOnly={!esDirectivo}
      puedeAportarCotizaciones={esDirectivo || esApoderado}
      currentUserId={currentUserId}
      currentUserNombre={currentUserNombre}
    />
  )
}
