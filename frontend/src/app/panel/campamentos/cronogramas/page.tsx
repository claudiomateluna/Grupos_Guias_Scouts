'use client'

import { CampamentoProgramaTab } from '@/components/dashboard/campamentos/CampamentoProgramaTab'
import { useCampamentosContext } from '@/contexts/CampamentosContext'
import { generarMomentosGrupalesPredeterminados } from '@/utils/campamento-programa-presets'

export default function CampamentosCronogramasPage() {
  const {
    campamentoActivo,
    handleUpdateCampamento,
    esDirectivo,
    puedeVerTodasLasPestanas
  } = useCampamentosContext()

  if (!puedeVerTodasLasPestanas || !campamentoActivo) return null

  return (
    <CampamentoProgramaTab
      programa={
        campamentoActivo.programa || {
          momentos_grupales: generarMomentosGrupalesPredeterminados(campamentoActivo.dias_totales),
          actividades_unidades: []
        }
      }
      diasTotales={campamentoActivo.dias_totales}
      onUpdatePrograma={nuevoPrograma => handleUpdateCampamento({ programa: nuevoPrograma })}
      readOnly={!esDirectivo}
    />
  )
}
