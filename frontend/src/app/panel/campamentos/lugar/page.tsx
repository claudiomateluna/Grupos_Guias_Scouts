'use client'

import { CampamentoEstadiaTab } from '@/components/dashboard/campamentos/CampamentoEstadiaTab'
import { useCampamentosContext } from '@/contexts/CampamentosContext'

export default function CampamentosLugarPage() {
  const {
    campamentoActivo,
    resultadoPresupuesto,
    handleUpdateLugares,
    esDirectivo,
    esApoderado,
    puedeVerTodasLasPestanas,
    currentUserId,
    currentUserNombre
  } = useCampamentosContext()

  if (!puedeVerTodasLasPestanas || !campamentoActivo || !resultadoPresupuesto) return null

  return (
    <CampamentoEstadiaTab
      cotizaciones={campamentoActivo.cotizaciones_lugar || []}
      lugarAdjudicadoId={campamentoActivo.lugar_adjudicado_id}
      totalAsistentes={resultadoPresupuesto.totalAsistentes}
      diasTotales={campamentoActivo.dias_totales}
      onUpdateCotizaciones={handleUpdateLugares}
      readOnly={!esDirectivo}
      puedeAportarCotizaciones={esDirectivo || esApoderado}
      currentUserId={currentUserId}
      currentUserNombre={currentUserNombre}
    />
  )
}
