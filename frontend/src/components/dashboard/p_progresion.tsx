'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { usePathname } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { isDirectivo, isNNJConAgenda, canSeeAllTabs, hasRole, isAdmin, Rol, isInactive } from '@/lib/roles'
import DashModProyectoWizard from './proyecto/mod_proyecto_wizard'
import DashModFirmaDigital from './progresion/mod_progresion_firma'
import RadarChartLazy from './progresion/RadarChartLazy'
import { getObjetivoTerm, EVAL_SCALE, getEvalLabel } from '@/lib/progression-utils'
import { UNIT_IDS } from '@/lib/unit-constants'
import { parseJsonField } from '@/utils/format-utils'
import { calcularEdad } from '@/utils/date-utils'
import dynamic from 'next/dynamic'
import { uploadToStorage } from '@/lib/storage-utils'
import { db, ProgresionAvanceOffline } from '@/lib/db'
import { outboxService } from '@/lib/outbox-service'
import { Perfil as PerfilBase, ProgresionObjetivo as ProgresionObjetivoBase, ProgresionAvance as ProgresionAvanceBase, ProgresionEtapa as ProgresionEtapaBase, ProgresionArea } from '@/types'
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/error-utils';
import { useCeremonias } from '@/hooks/useCeremonias';
import { useClanProgresion } from '@/hooks/useClanProgresion';
import { useAvanzadaProgresion } from '@/hooks/useAvanzadaProgresion';
import { useDefaultProgresion } from '@/hooks/useDefaultProgresion';
import type { CeremoniaConJoins as CeremoniaConJoinsType } from '@/types/progresion';

type Perfil = PerfilBase & { edad?: number }
type ProgresionObjetivo = ProgresionObjetivoBase & { texto_terminal?: string; texto_infantil?: string }
type ProgresionAvance = ProgresionAvanceBase & { valor_dirigente?: number | null }
type ProgresionEtapa = ProgresionEtapaBase & { imagen_url?: string }

const DashmodProgresionEspecialidadWizard = dynamic(
  () => import('./progresion/mod_progresion_especialidad_wizard'),
  { ssr: false }
)
const DashmodProgresionEspecialidadDetalle = dynamic(
  () => import('./progresion/mod_progresion_especialidad'),
  { ssr: false }
)

import ProgresionCeremonias from './progresion/ProgresionCeremonias'
import ProgresionEspecialidades from './progresion/ProgresionEspecialidades'
import ProgresionObjetivos from './progresion/ProgresionObjetivos'

import type {
  EspecialidadActividad,
  EspecialidadDefinicion,
  EspecialidadPersonal,
  AgendaPersonal,
  ProyectoObjetivoConJoins,
  SolicitudCompetenciaConJoins,
  CeremoniaConJoins,
  PresupuestoItem,
  FinanciamientoItem,
  ProjectActivity,
  RadarSnapshotItem,
  NotificationPayload,
  SheetParticipant,
  Proyecto,
  ProgresionUnidadProps,
} from '@/types/progresion'
import {
  getFieldLabel,
  getFieldColor,
  getFieldBgColor,
  getFieldTextColor,
  getFieldLogoPath,
  getFieldEmoji,
  getSpecialtyInsigniaPath,
} from '@/lib/field-helpers'
import { useEspecialidades } from '@/hooks/useEspecialidades'

const DashmodProgresion = React.memo(function DashmodProgresion({ perfil, userPerfil }: ProgresionUnidadProps) {
  // --- Estados Comunes ---
  const [loading, setLoading] = useState(true)
  const [areas, setAreas] = useState<ProgresionArea[]>([])
  const [specialtiesLoaded, setSpecialtiesLoaded] = useState(false)

  // Roles (must be before hooks that depend on them)
  const isOwner = userPerfil.id === perfil.id
  const isParent = userPerfil.id === perfil.apoderado_id
  const leaderUnitIds = useMemo(() => {
    const ids = new Set<number>()
    if (userPerfil.unidad_id) ids.add(Number(userPerfil.unidad_id))
    userPerfil.perfiles_unidades?.forEach(pu => ids.add(Number(pu.unidad_id)))
    return ids
  }, [userPerfil.unidad_id, userPerfil.perfiles_unidades])

  const isLeader = isDirectivo(userPerfil) && (
    isAdmin(userPerfil) || 
    !userPerfil.unidad_id || 
    (perfil.unidad_id != null && leaderUnitIds.has(Number(perfil.unidad_id)))
  )
  const inactive = isInactive(userPerfil)

  // Lógica de Unidad y Tema
  const unitName = perfil.unidades?.nombre?.toLowerCase() || ''
  const isBandada = unitName.includes('bandada') || unitName.includes('golondrina') || perfil.unidad_id === 6
  const isManada = unitName.includes('manada')
  const isCompania = unitName.includes('compañía') || unitName.includes('compania')
  const isTropa = unitName.includes('tropa')
  const isAvanzada = perfil.unidad_id === UNIT_IDS.AVANZADA
  const isClan = perfil.unidad_id === UNIT_IDS.CLAN

  const termObj = isManada ? 'huellas' : isCompania || isTropa ? 'desafíos' : 'objetivos'
  const termObjSingular = isManada ? 'huella' : isCompania || isTropa ? 'desafío' : 'objetivo'

  // Colores de la Unidad
  const dbColors = (typeof perfil.unidades?.colores === 'object' ? perfil.unidades?.colores : {}) as Record<string, string>
  const themePrimary = dbColors.primario || '#cb3327'
  const themeSecondary = dbColors.secundario || '#ffffff'
  const themeTextDark = dbColors.textoDark || '#1b1b1b'
  const colorHighlight = themePrimary

  const edadCalculada = useMemo(() => {
    if (typeof perfil.edad === 'number') return perfil.edad
    return calcularEdad(perfil.fecha_nacimiento)
  }, [perfil.edad, perfil.fecha_nacimiento])

  // --- Default Progression (must be before Clan/Avanzada hooks that depend on fetchDefaultProgresion) ---
  const def = useDefaultProgresion({ perfil, userPerfil, isOwner, isParent, isLeader })

  // --- Clan Progression ---
  const clan = useClanProgresion({ perfil, userPerfil, isOwner, isLeader, fetchDefaultProgresion: def.fetchDefaultProgresion })

  // --- Avanzada Progression ---
  const avz = useAvanzadaProgresion({ perfil, userPerfil, isOwner, isLeader })

  // --- Especialidades (Hook) ---
  const esp = useEspecialidades({ perfil, userPerfil })

  // --- Sync subTab with URL ---
  const pathname = usePathname()
  useEffect(() => {
    if (pathname.endsWith('/especialidades') && esp.subTab !== 'especialidades') {
      esp.setSubTab('especialidades')
    } else if (pathname.endsWith('/ceremonias') && esp.subTab !== 'ceremonias') {
      esp.setSubTab('ceremonias')
    } else if (pathname.endsWith('/progreso') && esp.subTab !== 'progreso') {
      esp.setSubTab('progreso')
    }
  }, [pathname, esp.subTab, esp.setSubTab])

  // --- Estados de Ceremonias (Hitos y Celebraciones) ---
  const cer = useCeremonias({ perfil, userPerfil, isLeader, getRadarData: () => getRadarData(), fetchDefaultProgresion: def.fetchDefaultProgresion });

  // Destructure hook return values for render functions
  const {
    agenda, setAgenda, agendaObjetivos, clanProyectos, todosObjetivosClan,
    showAddGoalModal, setShowAddGoalModal, selectedObjId, setSelectedObjId,
    metaPersonalText, setMetaPersonalText, evidenceText, setEvidenceText,
    evidenceUrl, setEvidenceUrl, leaderReviewText: _clanLeaderReviewText,
    setLeaderReviewText: _setClanLeaderReviewText, activeMetaIdForEvidence,
    setActiveMetaIdForEvidence, activeMetaIdForReview: _clanActiveMetaIdForReview,
    setActiveMetaIdForReview: _setClanActiveMetaIdForReview,
    fetchClanProgresion, handleUpdateAgendaField, handleUpdateAgendaEtapa,
    handleSaveGoalMeta, handleRegisterGoalEvidence, handleLeaderReviewGoal,
    handleDeleteGoal,
  } = clan

  const {
    competencias, avanzadaProyectos, showCompetenciaModal, setShowCompetenciaModal,
    selectedCompetenciaArea, setSelectedCompetenciaArea, justificacionNnj,
    setJustificacionNnj, evidenciaCompUrl, setEvidenciaCompUrl, compProyectoId,
    setCompProyectoId, editingSolicitudId, setEditingSolicitudId,
    showDirectCompetenciaModal, setShowDirectCompetenciaModal,
    selectedDirectCompetenciaArea, setSelectedDirectCompetenciaArea,
    directLeaderReviewText, setDirectLeaderReviewText, directCompProyectoId,
    setDirectCompProyectoId, leaderReviewText,
    setLeaderReviewText, activeMetaIdForReview,
    setActiveMetaIdForReview,
    fetchAvanzadaProgresion, handleRequestCompetencia,
    handleLeaderReviewCompetencia, handleDirectDeliverCompetencia,
    handleDeleteCompetencia,
  } = avz

  const {
    objetivosDefault, avanceDefault, todasEtapas, etapaActual,
    comentando, setComentando, tempComentario, setTempComentario,
    searchQuery, setSearchQuery, expandedAreas, setExpandedAreas,
    isMounted, fetchDefaultProgresion,
    handleSetEtapaDefault, handleSelfEvalDefault, handleSelfEvalValue,
    handleParentEvalValue, handleParentCommentDefault,
    handleLeaderValidateDefault, handleLeaderEvalValue,
  } = def

  // --- Memoized computed data ---
  const completedSpecialties = useMemo(
    () => esp.especialidadesPersonales.filter(ep => ep.estado === 'completado'),
    [esp.especialidadesPersonales]
  )

  const filteredCatalog = useMemo(() => {
    return esp.definicionesEspecialidades.filter(def => {
      const matchesSearch = def.nombre.toLowerCase().includes(esp.searchCatQuery.toLowerCase()) ||
        (def.descripcion && def.descripcion.toLowerCase().includes(esp.searchCatQuery.toLowerCase()))
      const matchesField = esp.selectedFieldFilter === 'todos' || def.campo_interes === esp.selectedFieldFilter
      return matchesSearch && matchesField
    })
  }, [esp.definicionesEspecialidades, esp.searchCatQuery, esp.selectedFieldFilter])

  // --- Estados del Wizard de Proyectos de 12 Pasos ---
  const [isWizardOpen, setIsWizardOpen] = useState(false)
  const [wizardProyecto, setWizardProyecto] = useState<Proyecto | null>(null)
  const [wizardEsGrupal, setWizardEsGrupal] = useState(true)
  const [selectedProjectSheet, setSelectedProjectSheet] = useState<Proyecto | null>(null)
  const [sheetParticipants, setSheetParticipants] = useState<SheetParticipant[]>([])
  const [wizardInitialStep, setWizardInitialStep] = useState<number>(1)

  // --- Estados de Evaluación de Objetivos en Escala 1 a 8 ---
  const [showObjEvalModal, setShowObjEvalModal] = useState(false)
  const [activeObjForEval, setActiveObjForEval] = useState<ProgresionObjetivo | null>(null)
  const [tempEvalValue, setTempEvalValue] = useState<number | null>(null)
  const [evalModalRole, setEvalModalRole] = useState<'self' | 'leader' | 'parent'>('leader')

  const handleOpenObjEvalModal = useCallback((obj: ProgresionObjetivo, currentVal?: number | null, role: 'self' | 'leader' | 'parent' = 'leader') => {
    setActiveObjForEval(obj)
    setTempEvalValue(currentVal ?? null)
    setEvalModalRole(role)
    setShowObjEvalModal(true)
  }, [])

  // --- Estados de Formulario de Evidencia/Evaluación de Meta ---


const fetchInitialData = useCallback(async () => {
    setLoading(true)
    try {
      const { data: areasData } = await supabase.from('progresion_areas').select('*').order('id')
      setAreas((areasData as ProgresionArea[]) || [])

      if (isClan) {
        await Promise.all([
          cer.fetchCeremonias(),
          clan.fetchClanProgresion(),
          def.fetchDefaultProgresion()
        ])
      } else if (isAvanzada) {
        await Promise.all([
          cer.fetchCeremonias(),
          avz.fetchAvanzadaProgresion(),
          def.fetchDefaultProgresion()
        ])
      } else {
        await Promise.all([
          cer.fetchCeremonias(),
          def.fetchDefaultProgresion()
        ])
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [isClan, isAvanzada, cer.fetchCeremonias, clan.fetchClanProgresion, avz.fetchAvanzadaProgresion, def.fetchDefaultProgresion])

  // Fetch data when perfil changes (e.g., Dirigente selects a different NNJ)
  useEffect(() => {
    fetchInitialData()
  }, [perfil, fetchInitialData])

  // Lazy-load specialties when user switches to especialidades sub-tab
  useEffect(() => {
    if (esp.subTab === 'especialidades' && !specialtiesLoaded) {
      esp.fetchEspecialidades().then(() => setSpecialtiesLoaded(true))
    }
  }, [esp.subTab, specialtiesLoaded, esp.fetchEspecialidades])

  // Reset specialtiesLoaded when perfil changes
  useEffect(() => {
    setSpecialtiesLoaded(false)
  }, [perfil.id])

  // ==========================================
  // RENDER - CLAN (CAMINANTES)
  // ==========================================
  const renderAgendaNotInitializedCard = () => {
    const isBeneficiaryRole = isNNJConAgenda(perfil)

    return (
      <div className="p-8 rounded-[2.5rem] bg-pclr3 dark:bg-pdclr3 border border-pclr13 dark:border-pdclr13 shadow-xl text-center space-y-4">
        <span className="text-4xl">📓</span>
        <h3 className="text-xl font-bold uppercase text-pclr4 dark:text-pdclr4">Agenda de Vida no Inicializada</h3>
        <p className="text-[0.9em] font-bold text-pclr7 max-w-md mx-auto leading-relaxed">
          {!isBeneficiaryRole
            ? 'Los dirigentes y administradores no poseen una Agenda Personal de Vida.'
            : isOwner 
              ? 'Para comenzar a trazar tu camino simbólico, metas personales y pre-proyecto en tu unidad, debes inicializar tu Agenda de Vida.'
              : 'El beneficiario aún no ha inicializado su Agenda de Vida en la plataforma.'}
        </p>
        {isOwner && isBeneficiaryRole && (
          <button
            onClick={async () => {
              setLoading(true)
              try {
                const { data: newAgenda, error: createErr } = await supabase
                  .from('agendas_personales')
                  .insert([{ perfil_id: perfil.id, etapa_progresion: 'ninguna' }])
                  .select()
                  .single()
                
                if (createErr) {
                  toast.error('Error al inicializar la agenda: ' + createErr.message)
                } else {
                  setAgenda(newAgenda)
                  if (isClan) fetchClanProgresion()
                  else if (isAvanzada) fetchAvanzadaProgresion()
                }
              } catch (err: unknown) {
                toast.error('Error: ' + (err as Error).message)
              } finally {
                setLoading(false)
              }
            }}
            className="px-6 py-3 rounded-2xl text-[0.9em] font-bold uppercase tracking-wider text-pclr12 shadow-xl hover:scale-102 transition-all mx-auto block"
            style={{ backgroundColor: colorHighlight }}
          >
            🚀 Inicializar mi Agenda de Vida
          </button>
        )}
      </div>
    )
  }

  const renderPreProyectoSection = () => {
    if (!agenda) return null

    return (
      <div className="p-2 rounded-[1rem] bg-pclr3 dark:bg-pdclr3 border border-pclr13 dark:border-pdclr13 shadow-xl space-y-6">
        <div>
          <h3 className="font-bold uppercase text-[1.5em] text-pclr4 dark:text-pdclr4">
            🎯 Mi Pre-Proyecto de Vida
          </h3>
          <p className="text-[1em] font-bold text-pclr7 mt-1">
            Reflexiona sobre estas 4 preguntas clave para planificar tu ruta en la unidad.
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {/* Pregunta 1 */}
          <div className="p-2 rounded-md bg-pclr1 dark:bg-pdclr1 border border-pclr13 dark:border-pdclr13 flex flex-col">
            <span className="text-[1em] p-1 rounded-md font-bold uppercase tracking-widest mb-2 block" style={{ backgroundColor: themePrimary, color: themeSecondary }}>¿Quién quiero ser?</span>
            <textarea
              disabled={!isOwner}
              value={agenda.quien_soy || ''}
              onChange={e => setAgenda({ ...agenda, quien_soy: e.target.value })}
              onBlur={e => handleUpdateAgendaField('quien_soy', e.target.value)}
              placeholder="Describe tu identidad ideal, tus valores and tu carácter..."
              className="flex-1 w-full p-2 rounded-md bg-pclr3 dark:bg-pdclr3 border border-pclr13 dark:border-pdclr13 font-bold min-h-[120px] outline-none text-[0.9em]"
            />
          </div>

          {/* Pregunta 2 */}
          <div className="p-2 rounded-md bg-pclr1 dark:bg-pdclr1 border border-pclr13 dark:border-pdclr13 flex flex-col">
            <span className="text-[1em] p-1 rounded-md font-bold uppercase tracking-widest mb-2 block" style={{ backgroundColor: themePrimary, color: themeSecondary }}>¿Qué quiero para mi vida?</span>
            <textarea
              disabled={!isOwner}
              value={agenda.vision_futuro || ''}
              onChange={e => setAgenda({ ...agenda, vision_futuro: e.target.value })}
              onBlur={e => handleUpdateAgendaField('vision_futuro', e.target.value)}
              placeholder="Tus metas a mediano y largo plazo en lo personal, familiar y social..."
              className="flex-1 w-full p-2 rounded-md bg-pclr3 dark:bg-pdclr3 border border-pclr13 dark:border-pdclr13 font-bold min-h-[120px] outline-none text-[0.9em]"
            />
          </div>

          {/* Pregunta 3 */}
          <div className="p-2 rounded-md bg-pclr1 dark:bg-pdclr1 border border-pclr13 dark:border-pdclr13 flex flex-col">
            <span className="text-[1em] p-1 rounded-md font-bold uppercase tracking-widest mb-2 block" style={{ backgroundColor: themePrimary, color: themeSecondary }}>¿Cómo me visualizo en el futuro?</span>
            <textarea
              disabled={!isOwner}
              value={agenda.como_me_visualizo || ''}
              onChange={e => setAgenda({ ...agenda, como_me_visualizo: e.target.value })}
              onBlur={e => handleUpdateAgendaField('como_me_visualizo', e.target.value)}
              placeholder="¿Dónde te ves viviendo, en qué trabajando, qué haciendo en unos años?..."
              className="flex-1 w-full p-2 rounded-md bg-pclr3 dark:bg-pdclr3 border border-pclr13 dark:border-pdclr13 font-bold min-h-[120px] outline-none text-[0.9em]"
            />
          </div>

          {/* Pregunta 4 */}
          <div className="p-2 rounded-md bg-pclr1 dark:bg-pdclr1 border border-pclr13 dark:border-pdclr13 flex flex-col">
            <span className="text-[1em] p-1 rounded-md font-bold uppercase tracking-widest mb-2 block" style={{ backgroundColor: themePrimary, color: themeSecondary }}>¿Qué hago hoy para cumplir mis sueños y lograr ser la persona que imagino ser?</span>
            <textarea
              disabled={!isOwner}
              value={agenda.que_hago_hoy || ''}
              onChange={e => setAgenda({ ...agenda, que_hago_hoy: e.target.value })}
              onBlur={e => handleUpdateAgendaField('que_hago_hoy', e.target.value)}
              placeholder="Tus acciones, hábitos y estudios del día a día..."
              className="flex-1 w-full p-2 rounded-md bg-pclr3 dark:bg-pdclr3 border border-pclr13 dark:border-pdclr13 font-bold min-h-[120px] outline-none text-[0.9em]"
            />
          </div>
        </div>

        {isClan && (
          <div className="p-2 rounded-md bg-pclr1 dark:bg-pdclr1 border border-pclr13 dark:border-pdclr13 flex flex-col">
            <span className="text-[1em] p-1 rounded-md font-bold uppercase tracking-widest mb-2 block" style={{ backgroundColor: themePrimary, color: themeSecondary }}>Mi Compromiso con el Clan y la Promesa</span>
            <textarea
              disabled={!isOwner}
              value={agenda.compromiso_texto || ''}
              onChange={e => setAgenda({ ...agenda, compromiso_texto: e.target.value })}
              onBlur={e => handleUpdateAgendaField('compromiso_texto', e.target.value)}
              placeholder="Escribe tu compromiso personal con el Clan, la Ley y la Promesa..."
              className="w-full p-2 rounded-md bg-pclr3 dark:bg-pdclr3 border border-pclr13 dark:border-pdclr13 font-bold min-h-[100px] outline-none text-[0.9em]"
            />
          </div>
        )}
      </div>
    )
  }

  const renderProyectosSection = (proyectos: Proyecto[]) => {
    return (
      <div className="space-y-2">
        <div className="border-b pb-4 border-pclr13 dark:border-pdclr13 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold uppercase text-[1.5em] text-pclr4 dark:text-pdclr4">Mis Proyectos</h3>
            <p className="text-[0.9em] font-bold text-pclr7 mt-1">Elabora y gestiona tus proyectos individuales (personales) o de unidad (colectivos).</p>
          </div>
          
          {isOwner && (
            <div className="flex flex-wrap gap-2">
              <button 
                onClick={() => { setWizardProyecto(null); setWizardEsGrupal(false); setWizardInitialStep(1); setIsWizardOpen(true); }}
                className="p-2 rounded-xl text-[0.8em] font-bold uppercase tracking-wider text-pclr12 shadow-md hover:scale-102 transition-all"
                style={{ backgroundColor: colorHighlight }}
              >
                🚀 Iniciar Proyecto Personal
              </button>
              <button 
                onClick={() => { setWizardProyecto(null); setWizardEsGrupal(true); setWizardInitialStep(1); setIsWizardOpen(true); }}
                className="p-2 rounded-xl text-[0.8em] font-bold uppercase tracking-wider text-pclr12 shadow-md hover:scale-102 transition-all bg-pclr10"
              >
                👥 Iniciar Proyecto Colectivo
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
          {proyectos.map(p => (
            <div key={p.id} className="p-2 bg-pclr3 dark:bg-pdclr3 border dark:border-pclr1 rounded-[1rem] flex flex-col justify-between relative shadow-md">
              <div>
                <div className="flex justify-between items-start">
                  <span className={`px-3 py-1 rounded-full text-[0.8em] font-bold uppercase tracking-wider text-pclr12 ${
                    p.es_grupal ? 'bg-pclr10' : 'bg-pclr6'
                  }`}>
                    {p.es_grupal ? 'Colectivo' : 'Individual'}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[0.8em] font-bold uppercase ${
                    p.fase === 'completado' ? 'bg-pclr6 text-pclr12 dark:bg-pdclr6 dark:text-pdclr12' : 'bg-pclr5 text-pclr12 dark:bg-pdclr5 dark:text-pdclr12'
                  }`}>
                    {p.fase}
                  </span>
                </div>
                
                <h4 className="font-bold uppercase text-[1.2em] text-pclr4 dark:text-pdclr4 mt-3 mb-1">
                  {p.titulo}
                </h4>
                
                {isClan && p.campo_prioritario && (
                  <span className="text-[0.8em] font-bold uppercase p-1 rounded-[1rem]" style={{ backgroundColor: themePrimary, color: themeSecondary }}>
                    📍 {p.campo_prioritario}
                  </span>
                )}
                {isAvanzada && p.competencias_asociadas && parseJsonField(p.competencias_asociadas, []).length > 0 && (
                  <span className="text-[0.8em] font-bold uppercase block truncate p-1 rounded-[1rem]" style={{ backgroundColor: themePrimary, color: themeSecondary }}>
                    🎓 {parseJsonField(p.competencias_asociadas, []).join(', ').replace(/_/g, ' ')}
                  </span>
                )}
              </div>

              <div className="mt-6 flex gap-2">
                <button 
                  onClick={() => { setSelectedProjectSheet(p); loadSheetParticipants(p.id); }}
                  className="flex-1 py-2 bg-pclr3 dark:bg-pdclr1 hover:bg-pclr3 dark:hover:bg-pdclr3 dark:bg-pdclr3 dark:hover:bg-pdclr1 rounded-xl text-[0.8em] font-bold uppercase tracking-tight"
                >
                  📋 Ver Ficha
                </button>
                {isOwner && p.fase !== 'completado' && (
                  <button 
                    onClick={() => { setWizardProyecto(p); setWizardEsGrupal(p.es_grupal ?? false); setWizardInitialStep(1); setIsWizardOpen(true); }}
                    className="px-3 py-2 bg-pclr3 dark:bg-pdclr3 hover:bg-pclr3 dark:hover:bg-pdclr3 dark:bg-pdclr3 dark:hover:bg-pdclr1 text-pclr4 dark:text-pdclr4 rounded-xl text-[0.8em]"
                  >
                    ✏️
                  </button>
                )}
              </div>
            </div>
          ))}
          {proyectos.length === 0 && (
            <p className="col-span-full text-center py-10 text-pclr7 font-bold italic">No has iniciado ningún proyecto aún.</p>
          )}
        </div>
      </div>
    )
  }

  function resolveEtapaImageUrl(etapa: { nombre?: string; imagen_url?: string } | null, p: Perfil): string | null {
    if (etapa?.imagen_url) return etapa.imagen_url

    const stageName = (etapa?.nombre || '').toLowerCase().trim()
    const uName = (p.unidades?.nombre || '').toLowerCase()
    const uId = p.unidad_id

    // Bandada / Golondrinas
    if (uId === 6 || uName.includes('bandada') || uName.includes('golondrina')) {
      if (stageName.includes('pichon') || stageName.includes('pichón')) return '/images/progresion/bandada/etapa_pichon.png'
      if (stageName.includes('aprendiz')) return '/images/progresion/bandada/etapa_aprendiz.png'
      if (stageName.includes('viajera')) return '/images/progresion/bandada/etapa_viajera.png'
      if (stageName.includes('guia') || stageName.includes('guía')) return '/images/progresion/bandada/etapa_guiaDeVuelo.png'
      return '/images/progresion/bandada/etapa_pichon.png'
    }
    // Manada
    if (uId === 1 || uName.includes('manada') || uName.includes('lobato')) {
      if (stageName.includes('lobezno')) return '/images/progresion/manada/etapa_lobezno.png'
      if (stageName.includes('saltador')) return '/images/progresion/manada/etapa_saltador.png'
      if (stageName.includes('diestro')) return '/images/progresion/manada/etapa_diestro.png'
      if (stageName.includes('cazador')) return '/images/progresion/manada/etapa_cazador.png'
      return '/images/progresion/manada/etapa_lobezno.png'
    }
    // Compañía
    if (uId === 2 || uName.includes('compañía') || uName.includes('compania') || uName.includes('guía')) {
      if (stageName.includes('alba')) return '/images/progresion/compania/etapa_alba.png'
      if (stageName.includes('amanecer')) return '/images/progresion/compania/etapa_amanecer.png'
      if (stageName.includes('luz')) return '/images/progresion/compania/etapa_luz.png'
      if (stageName.includes('resplandor')) return '/images/progresion/compania/etapa_resplandor.png'
      return '/images/progresion/compania/etapa_alba.png'
    }
    // Tropa
    if (uId === 3 || uName.includes('tropa') || uName.includes('scout')) {
      if (stageName.includes('cernicalo') || stageName.includes('cernícalo')) return '/images/progresion/tropa/etapa_cernicalo.png'
      if (stageName.includes('halcon') || stageName.includes('halcón')) return '/images/progresion/tropa/etapa_halcon.png'
      if (stageName.includes('aguila') || stageName.includes('águila')) return '/images/progresion/tropa/etapa_aguila.png'
      if (stageName.includes('condor') || stageName.includes('cóndor')) return '/images/progresion/tropa/etapa_condor.png'
      return '/images/progresion/tropa/etapa_cernicalo.png'
    }
    // Avanzada
    if (uId === 4 || uName.includes('avanzada') || uName.includes('pionero')) {
      if (stageName.includes('sendero')) return '/images/progresion/avanzada/etapa_sendero.png'
      if (stageName.includes('cumbre')) return '/images/progresion/avanzada/etapa_cumbre.png'
      if (stageName.includes('cruz') || stageName.includes('bienvenida')) return '/images/progresion/avanzada/etapa_bienvenida.png'
      return '/images/progresion/avanzada/etapa_sendero.png'
    }
    // Clan
    if (uId === 5 || uName.includes('clan') || uName.includes('caminante')) {
      if (stageName.includes('fuego')) return '/images/progresion/clan/etapa_fuego.png'
      if (stageName.includes('antorcha')) return '/images/progresion/clan/etapa_antorcha.png'
      if (stageName.includes('partida')) return '/images/progresion/clan/etapa_partida.png'
      if (stageName.includes('caminante') || stageName.includes('bienvenida')) return '/images/progresion/clan/etapa_bienvenida.png'
      return '/images/progresion/clan/etapa_fuego.png'
    }

    return null
  }

  const renderProgressionHeader = () => {
    const unitLogoUrl = perfil.unidades?.logo_unidad_url
    const completedSpecialties = esp.especialidadesPersonales.filter(ep => ep.estado === 'completado')
    const etapaImageUrl = resolveEtapaImageUrl(etapaActual, perfil)

    return (
      <div className="relative overflow-hidden p-2 rounded-[1rem] shadow-2xl border-2 flex flex-col gap-4 transition-all" style={{ backgroundColor: themePrimary, borderColor: themeSecondary }}>
        {/* Background Unit Logo Watermark */}
        {unitLogoUrl && (
          <img 
            src={unitLogoUrl} 
            alt="" 
            className="absolute right-[-2rem] bottom-[-2rem] w-64 h-64 opacity-15 pointer-events-none select-none object-contain"
          />
        )}
        
        {/* Top Info section */}
        <div className="flex flex-col md:flex-row items-center gap-2 w-full relative z-10">
          {/* Insignia de Etapa */}
          <div className="w-32 h-32 bg-pclr1 dark:bg-pdclr1 rounded-full flex items-center justify-center shadow-2xl border-4 overflow-hidden shrink-0 relative" style={{ borderColor: themeSecondary }}>
            {etapaImageUrl ? (
              <img 
                src={etapaImageUrl} 
                alt={etapaActual?.nombre || 'Insignia de Etapa'} 
                className="w-full h-full object-cover p-1" 
                onError={(e: React.SyntheticEvent<HTMLImageElement>) => {
                  const target = e.currentTarget
                  target.style.display = 'none'
                  const fallback = target.parentElement?.querySelector('.fallback-stage-icon') as HTMLElement
                  if (fallback) fallback.style.display = 'block'
                }} 
              />
            ) : null}
            <span className="fallback-stage-icon text-5xl" style={{ display: etapaImageUrl ? 'none' : 'block' }}>✨</span>
          </div>
          
          <div className="text-center md:text-left flex-1 w-full">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <span className="text-[1em] font-bold uppercase leading-none opacity-80" style={{ color: themeSecondary }}>Etapa de Progresión</span>
                <h2 className="text-[2.8em] font-bold uppercase tracking-tighter leading-none mb-1" style={{ color: themeSecondary }}>
                  {etapaActual?.nombre || 'Explorador'}
                </h2>
                <p className="text-[1.1em] font-bold opacity-90 uppercase leading-none mb-2" style={{ color: themeSecondary }}>
                  {perfil.nombres} {perfil.apellidos}{edadCalculada !== null && edadCalculada !== undefined ? ` • ${edadCalculada}` : ''}
                </p>
                <div className="inline-block px-4 py-1 rounded-full text-[0.8em] font-bold uppercase tracking-widest" style={{ backgroundColor: themeSecondary, color: themePrimary }}>
                  {etapaActual?.rango_edad || (isAvanzada ? '15 a 17 años' : isClan ? '17 a 20 años' : 'Progresión')}
                </div>
              </div>
              
              {isLeader && (
                <div className="bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md p-2 rounded-2xl border border-gray-200 dark:border-zinc-700 shadow-xl shrink-0 z-20">
                  <label className="block text-[0.8em] font-black uppercase mb-1.5 ml-1 text-gray-800 dark:text-zinc-200 tracking-wider">
                    Asignar Etapa
                  </label>
                  <select 
                    value={etapaActual?.id || ''} 
                    onChange={(e) => handleSetEtapaDefault(e.target.value)}
                    className="bg-gray-100 dark:bg-zinc-800 text-gray-900 dark:text-zinc-100 border border-gray-300 dark:border-zinc-700 font-bold text-[0.9em] p-2.5 rounded-xl outline-none cursor-pointer uppercase tracking-tight w-full shadow-inner min-w-[160px] focus:ring-2 focus:ring-[#cb3327] transition-all"
                  >
                    <option value="" className="bg-white dark:bg-zinc-900 text-gray-900 dark:text-zinc-100">Seleccionar...</option>
                    {todasEtapas.map(e => (
                      <option key={e.id} value={e.id} className="bg-white dark:bg-zinc-900 text-gray-900 dark:text-zinc-100">{e.nombre}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom completed specialties grid */}
        {completedSpecialties.length > 0 && (
          <div className="relative z-10 pt-4 border-t border-pclr1 w-full">
            <span className="text-[1.25em] font-bold uppercase tracking-widest block mb-1 text-center md:text-center" style={{ color: themeSecondary }}>
              🎖️ Especialidades Obtenidas
            </span>
            <div className="flex flex-wrap justify-center md:justify-center gap-2">
              {completedSpecialties.map(ep => {
                const name = ep.nombre_personalizado || ep.especialidades_definiciones?.nombre || 'Especialidad'
                const bgColor = getFieldBgColor(ep.campo_interes)
                const borderColor = getFieldColor(ep.campo_interes)
                const textColor = getFieldTextColor(ep.campo_interes)
                const logoPath = getFieldLogoPath(ep.campo_interes)
                return (
                  <div 
                    key={ep.id}
                    className="flex flex-col items-center p-2 rounded-[1rem] border transition-all hover:scale-105 shadow-md w-28 shrink-0 relative overflow-hidden"
                    style={{
                      backgroundColor: bgColor,
                      borderColor: borderColor,
                    }}
                  >
                    <div className="absolute top-1 right-1 w-4 h-4 bg-pclr1 dark:bg-pdclr1 rounded-full flex items-center justify-center p-0.5 shadow-sm">
                      <img 
                        src={logoPath} 
                        alt="" 
                        className="w-full h-full object-contain"
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                    <img 
                      src={getSpecialtyInsigniaPath(name)} 
                      alt={name}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/images/especialidades/generico.svg'
                      }}
                      className="w-16 h-16 object-contain drop-shadow-md"
                      loading="lazy"
                      decoding="async"
                    />
                    <span 
                      className="text-[0.8em] font-extrabold text-center uppercase tracking-tight mt-1.5 truncate w-full"
                      style={{ color: textColor }}
                      title={name}
                    >
                      {name}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Ceremonias / Acciones de Dirigente */}
        {isLeader && (
          <div className="relative z-10 pt-2 border-t border-pclr1 w-full flex flex-col gap-2">
            <span className="text-[1.1em] font-extrabold uppercase tracking-widest block text-center" style={{ color: themeSecondary }}>
              👑 Acciones de Ceremonia e Hitos
            </span>
            <div className="flex flex-wrap justify-center gap-2">
              <button
                onClick={() => cer.setActiveCeremonyType('etapa')}
                className="p-1 active:scale-95 text-[1em] font-bold uppercase rounded-xl tracking-wider transition-all border border-pclr1 cursor-pointer"
                style={{ backgroundColor: themeSecondary, color: themePrimary }}
              >
                🎖️ Entregar Insignia
              </button>
              <button
                onClick={() => cer.setActiveCeremonyType('promesa')}
                className="p-1 active:scale-95 text-[1em] font-bold uppercase rounded-xl tracking-wider transition-all border border-pclr1 cursor-pointer"
                style={{ backgroundColor: themeSecondary, color: themePrimary }}
              >
                🕯️ Promesa
              </button>
              <button
                onClick={() => cer.setActiveCeremonyType('paso')}
                className="p-1 active:scale-95 text-[1em] font-bold uppercase rounded-xl tracking-wider transition-all border border-pclr1 cursor-pointer"
                style={{ backgroundColor: themeSecondary, color: themePrimary }}
              >
                👣 Paso de Unidad
              </button>
            </div>
          </div>
        )}
      </div>
    )
  }

  const getRoleLabel = (rolId: number) => {
    const roles: Record<number, string> = {
      1: 'Admin', 2: 'Dirigente', 3: 'Guiadora', 8: 'Apoderado', 
      9: 'Lobato', 10: 'Guía', 11: 'Scout', 12: 'Pionero', 13: 'Caminante'
    };
    return roles[rolId] || 'Miembro';
  };

  const renderCeremoniasSection = () => {
    return (
      <ProgresionCeremonias
        ceremonias={cer.ceremonias}
        perfil={perfil}
        userPerfil={userPerfil}
        themePrimary={themePrimary}
        themeSecondary={themeSecondary}
        inlineMessageTexts={cer.inlineMessageTexts}
        setInlineMessageTexts={cer.setInlineMessageTexts}
        handleSaveInlineMessage={cer.handleSaveInlineMessage}
        handleViewReport={cer.handleViewReport}
      />
    )
  }

  const renderEspecialidadesSection = () => {
    const isDirectivoViewingSelf = isOwner && isDirectivo(perfil)
    return (
      <ProgresionEspecialidades
        perfil={perfil}
        userPerfil={userPerfil}
        themePrimary={themePrimary}
        themeSecondary={themeSecondary}
        isOwner={isOwner}
        isLeader={isLeader}
        onlyTutorias={isDirectivoViewingSelf}
        inactive={inactive}
        definicionesEspecialidades={esp.definicionesEspecialidades}
        especialidadesPersonales={esp.especialidadesPersonales}
        especialidadesSupervisadas={esp.especialidadesSupervisadas}
        loadingEspecialidades={esp.loadingEspecialidades}
        searchCatQuery={esp.searchCatQuery}
        setSearchCatQuery={esp.setSearchCatQuery}
        selectedFieldFilter={esp.selectedFieldFilter}
        setSelectedFieldFilter={esp.setSelectedFieldFilter}
        showSpecialtyWizard={esp.showSpecialtyWizard}
        setShowSpecialtyWizard={esp.setShowSpecialtyWizard}
        activeEspecialidad={esp.activeEspecialidad}
        setActiveEspecialidad={esp.setActiveEspecialidad}
        availableMonitors={esp.availableMonitors}
        availableActivityArticles={esp.availableActivityArticles}
        fetchEspecialidades={esp.fetchEspecialidades}
        refreshActiveSpecialty={esp.refreshActiveSpecialty}
        fetchAvailableMonitors={esp.fetchAvailableMonitors}
        resetWizard={esp.resetWizard}
        setWizardStep={esp.setWizardStep}
        setWSelectedField={esp.setWSelectedField}
        setWSelectedDefId={esp.setWSelectedDefId}
        setWCustomName={esp.setWCustomName}
        subTab={esp.subTab}
      />
    )
  }

  const renderEspecialidadesSectionOnlyTutorias = () => {
    return (
      <ProgresionEspecialidades
        perfil={perfil}
        userPerfil={userPerfil}
        themePrimary={themePrimary}
        themeSecondary={themeSecondary}
        isOwner={isOwner}
        isLeader={isLeader}
        onlyTutorias={true}
        inactive={inactive}
        definicionesEspecialidades={esp.definicionesEspecialidades}
        especialidadesPersonales={esp.especialidadesPersonales}
        especialidadesSupervisadas={esp.especialidadesSupervisadas}
        loadingEspecialidades={esp.loadingEspecialidades}
        searchCatQuery={esp.searchCatQuery}
        setSearchCatQuery={esp.setSearchCatQuery}
        selectedFieldFilter={esp.selectedFieldFilter}
        setSelectedFieldFilter={esp.setSelectedFieldFilter}
        showSpecialtyWizard={esp.showSpecialtyWizard}
        setShowSpecialtyWizard={esp.setShowSpecialtyWizard}
        activeEspecialidad={esp.activeEspecialidad}
        setActiveEspecialidad={esp.setActiveEspecialidad}
        availableMonitors={esp.availableMonitors}
        availableActivityArticles={esp.availableActivityArticles}
        fetchEspecialidades={esp.fetchEspecialidades}
        refreshActiveSpecialty={esp.refreshActiveSpecialty}
        fetchAvailableMonitors={esp.fetchAvailableMonitors}
        resetWizard={esp.resetWizard}
        setWizardStep={esp.setWizardStep}
        setWSelectedField={esp.setWSelectedField}
        setWSelectedDefId={esp.setWSelectedDefId}
        setWCustomName={esp.setWCustomName}
        subTab="especialidades"
      />
    )
  }

  const renderCaminanteProgression = () => {

    return (
      <div className="space-y-12 animate-in fade-in duration-500 pb-20">
        {renderProgressionHeader()}

        

        {esp.subTab === 'ceremonias' ? (
          renderCeremoniasSection()
        ) : esp.especialidadesSupervisadas.length > 0 && esp.subTab === 'especialidades' ? (
          renderEspecialidadesSectionOnlyTutorias()
        ) : esp.subTab === 'especialidades' ? (
          renderEspecialidadesSection()
        ) : (
          <>
            {!agenda ? (
              renderAgendaNotInitializedCard()
            ) : (
              <>
            {/* Camino Simbólico - Insignias */}
            <div className="p-6 rounded-[2.5rem] bg-pclr3 dark:bg-pdclr3 border border-pclr13 dark:border-pdclr13 shadow-xl">
              <span className="text-[0.8em] font-bold uppercase tracking-widest block mb-6 text-center md:text-left" style={{ color: themePrimary }}>Camino Simbólico del Caminante</span>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* FUEGO */}
                <div 
                  className={`p-6 rounded-3xl border-2 flex flex-col items-center text-center transition-all ${
                    agenda.etapa_progresion === 'fuego' || agenda.etapa_progresion === 'antorcha' || agenda.etapa_progresion === 'partida'
                      ? 'shadow-lg' 
                      : 'bg-pclr1 dark:bg-pdclr1 border-pclr13 dark:border-pdclr13 opacity-60'
                  }`}
                  style={
                    agenda.etapa_progresion === 'fuego' || agenda.etapa_progresion === 'antorcha' || agenda.etapa_progresion === 'partida'
                      ? { borderColor: themePrimary, backgroundColor: `${themePrimary}20` }
                      : {}
                  }
                >
                  <img 
                    src="/images/progresion/clan/etapa_fuego.png" 
                    alt="Insignia Fuego" 
                    className={`w-20 h-20 object-contain mb-3 transition-all duration-300 ${
                      ['fuego', 'antorcha', 'partida'].includes(agenda.etapa_progresion || '') ? 'grayscale-0' : 'grayscale opacity-40'
                    }`}
                  />
                  <h4 className="font-bold uppercase text-[1.2em]">Insignia Fuego</h4>
                  <p className="text-[0.8em] font-bold text-pclr7 mt-1">
                    {agenda.fecha_fuego ? `Recibida el ${agenda.fecha_fuego}` : 'No iniciada'}
                  </p>
                  {isLeader && agenda.etapa_progresion === 'ninguna' && (
                    <button 
                      onClick={() => handleUpdateAgendaEtapa('fuego')}
                      className="mt-4 px-4 py-2 text-pclr12 rounded-xl text-[0.8em] font-bold uppercase"
                      style={{ backgroundColor: themePrimary }}
                    >
                      Entregar Fuego
                    </button>
                  )}
                </div>

                {/* ANTORCHA */}
                <div className={`p-6 rounded-3xl border-2 flex flex-col items-center text-center transition-all ${
                  agenda.etapa_progresion === 'antorcha' || agenda.etapa_progresion === 'partida'
                    ? 'bg-pclr5 border-pclr5 shadow-lg' 
                    : 'bg-pclr1 dark:bg-pdclr1 border-pclr13 dark:border-pdclr13 opacity-60'
                }`}>
                  <img 
                    src="/images/progresion/clan/etapa_antorcha.png" 
                    alt="Insignia Antorcha" 
                    className={`w-20 h-20 object-contain mb-3 transition-all duration-300 ${
                      ['antorcha', 'partida'].includes(agenda.etapa_progresion || '') ? 'grayscale-0' : 'grayscale opacity-40'
                    }`}
                  />
                  <h4 className="font-bold uppercase text-[1.2em]">Insignia Antorcha</h4>
                  <p className="text-[0.8em] font-bold text-pclr7 mt-1">
                    {agenda.fecha_antorcha ? `Recibida el ${agenda.fecha_antorcha}` : 'No iniciada'}
                  </p>
                  {isLeader && agenda.etapa_progresion === 'fuego' && (
                    <button 
                      onClick={() => handleUpdateAgendaEtapa('antorcha')}
                      className="mt-4 px-4 py-2 bg-pclr5 text-pclr12 rounded-xl text-[0.8em] font-bold uppercase"
                    >
                      Entregar Antorcha
                    </button>
                  )}
                </div>

                {/* LA PARTIDA */}
                <div className={`p-6 rounded-3xl border-2 flex flex-col items-center text-center transition-all ${
                  agenda.etapa_progresion === 'partida'
                    ? 'bg-pclr10 border-pclr14 shadow-lg' 
                    : 'bg-pclr1 dark:bg-pdclr1 border-pclr13 dark:border-pdclr13 opacity-60'
                }`}>
                  <img 
                    src="/images/progresion/clan/etapa_partida.png" 
                    alt="La Partida" 
                    className={`w-20 h-20 object-contain mb-3 transition-all duration-300 ${
                      agenda.etapa_progresion === 'partida' ? 'grayscale-0' : 'grayscale opacity-40'
                    }`}
                  />
                  <h4 className="font-bold uppercase text-[1.2em]">La Partida</h4>
                  <p className="text-[0.8em] font-bold text-pclr7 mt-1">
                    {agenda.fecha_partida ? `Remando su propia canoa el ${agenda.fecha_partida}` : 'No iniciada'}
                  </p>
                  {isLeader && agenda.etapa_progresion === 'antorcha' && (
                    <button 
                      onClick={() => handleUpdateAgendaEtapa('partida')}
                      className="mt-4 px-4 py-2 bg-pclr10 dark:bg-pdclr10 text-pclr12 dark:text-pdclr12 rounded-xl text-[0.8em] font-bold uppercase"
                    >
                      Otorgar Partida
                    </button>
                  )}
                </div>

              </div>
            </div>

            {/* Pre-proyecto (4 Preguntas) */}
            {renderPreProyectoSection()}
          </>
        )}

        {/* Mis Proyectos (12 Pasos) */}
        {renderProyectosSection(clanProyectos)}

        {agenda && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b pb-4 border-pclr13 dark:border-pdclr13">
              <div>
                <h3 className="font-bold uppercase text-[1.5em] text-pclr4 dark:text-pdclr4">Mis Metas de Progresión</h3>
                <p className="text-[0.8em] font-bold text-pclr7 mt-1">Crea tus objetivos a 6 meses basados en la propuesta terminal.</p>
              </div>
              {isOwner && !inactive && (
                <button 
                  onClick={() => setShowAddGoalModal(true)}
                  className="px-4 py-2.5 rounded-2xl text-[0.8em] font-bold uppercase tracking-wider text-pclr12 shadow-xl hover:scale-102 transition-all"
                  style={{ backgroundColor: colorHighlight }}
                >
                  ➕ Añadir Meta
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {agendaObjetivos.map(meta => {
                const areaColor = meta.progresion_objetivos?.progresion_areas?.color || '#6b7280'
                const areaName = meta.progresion_objetivos?.progresion_areas?.nombre || 'Corporalidad'
                const isAlcanzada = meta.estado === 'alcanzado'
                const isEnProceso = meta.estado === 'en_proceso'

                return (
                  <div 
                    key={meta.id} 
                    className={`p-6 rounded-[2rem] border-2 shadow-md relative flex flex-col justify-between ${
                      isAlcanzada ? 'bg-pclr1 dark:bg-pdclr1 border-pclr6' : isEnProceso ? 'bg-pclr10 border-pclr14' : 'bg-pclr1 dark:bg-pdclr1 border-pclr13 dark:border-pdclr13'
                    }`}
                  >
                    <div>
                      <div className="flex justify-between items-start mb-4">
                        <span 
                          className="px-3 py-1 rounded-full text-[0.8em] font-bold uppercase tracking-wider text-pclr12" 
                          style={{ backgroundColor: areaColor }}
                        >
                          {areaName}
                        </span>
                        
                        <span className={`text-[0.8em] font-bold uppercase ${
                          isAlcanzada ? 'text-pclr6' : isEnProceso ? 'text-pclr4 dark:text-pdclr4' : 'text-pclr7'
                        }`}>
                          ● {isAlcanzada ? 'Alcanzada' : isEnProceso ? 'En Evaluación' : 'Pendiente'}
                        </span>
                      </div>

                      <p className="font-bold text-[0.95em] text-pclr4 dark:text-pdclr4 mb-2">
                        {meta.progresion_objetivos?.texto_infantil || meta.progresion_objetivos?.texto_terminal}
                      </p>

                      <div className="mt-3 p-3 bg-pclr3 dark:bg-pdclr3 rounded-xl border dark:border-pclr1">
                        <span className="text-[0.8em] font-bold uppercase tracking-wider text-pclr7 block mb-1">Mi Meta Personal:</span>
                        <p className="text-[0.85em] font-bold text-pclr4 dark:text-pdclr4 italic">
                          "{meta.meta_personal}"
                        </p>
                      </div>

                      {meta.evidencia_texto && (
                        <div className="mt-3 p-3 bg-pclr6 dark:bg-pdclr6 rounded-xl border border-pclr6 text-[0.8em] font-bold text-pclr4 dark:text-pdclr4">
                          <span className="text-[0.8em] font-bold uppercase text-pclr6 block mb-1">Evidencia Enviada:</span>
                          "{meta.evidencia_texto}"
                          {meta.evidencia_url && (
                            <a href={meta.evidencia_url} target="_blank" rel="noopener noreferrer" className="block text-pclr4 dark:text-pdclr4 mt-1 font-bold underline">
                              🔗 Ver evidencia externa
                            </a>
                          )}
                        </div>
                      )}

                      {meta.evaluacion_lider && (
                        <div className="mt-3 p-3 bg-pclr5 dark:bg-pdclr5 rounded-xl border border-pclr5 text-[0.8em] font-bold text-pclr5 dark:text-pdclr5">
                          <span className="text-[0.8em] font-bold uppercase text-pclr5 block mb-1">Evaluación del Dirigente:</span>
                          "{meta.evaluacion_lider}"
                        </div>
                      )}
                    </div>

                    <div className="mt-6 flex gap-2 justify-end">
                      {isOwner && !isAlcanzada && !isEnProceso && !inactive && (
                        <button
                          onClick={() => setActiveMetaIdForEvidence(meta.id)}
                          className="px-4 py-2 bg-pclr10 dark:bg-pdclr10 text-pclr12 dark:text-pdclr12 rounded-xl text-[0.8em] font-bold uppercase tracking-tight"
                        >
                          Enviar Evidencia
                        </button>
                      )}

                      {isLeader && !isAlcanzada && (
                        <button
                          onClick={() => {
                            setActiveMetaIdForReview(meta.id);
                            setLeaderReviewText('');
                          }}
                          className="px-4 py-2 bg-pclr6 text-pclr12 rounded-xl text-[0.8em] font-bold uppercase tracking-tight"
                        >
                          Evaluar Meta
                        </button>
                      )}

                      {isOwner && !isAlcanzada && (
                        <button
                          onClick={() => handleDeleteGoal(meta.id)}
                          className="px-3 py-2 bg-pclr10 text-pclr4 dark:text-pdclr4 dark:bg-pdclr10 dark:text-pdclr4 hover:bg-pclr10 rounded-xl text-[0.8em] font-bold"
                        >
                          ✕
                        </button>
                      )}
                    </div>

                    {activeMetaIdForEvidence === meta.id && (
                      <div className="absolute inset-0 bg-pclr1 dark:bg-pdclr1 rounded-[2rem] p-6 z-20 flex flex-col justify-between border-2 border-pclr14">
                        <div className="space-y-4">
                          <span className="text-[0.8em] font-bold uppercase tracking-widest text-pclr4 dark:text-pdclr4 block">Reportar Evidencia</span>
                          
                          <div className="space-y-1">
                            <label className="text-[0.8em] font-bold uppercase tracking-wider text-pclr7">¿Qué hiciste para lograrlo? (Mínimo 150 caracteres)</label>
                            <textarea 
                              value={evidenceText}
                              onChange={e => setEvidenceText(e.target.value)}
                              placeholder="Detalla de forma madura y seria cómo cumpliste esta meta..."
                              className="w-full p-3 rounded-xl border dark:border-pclr1 bg-pclr3 dark:bg-pdclr3 text-[0.85em] font-bold h-24"
                            />
                            <span className={`text-[0.8em] font-bold block text-right ${evidenceText.length >= 150 ? 'text-pclr6' : 'text-pclr4 dark:text-pdclr4'}`}>
                              {evidenceText.length} / 150 caracteres
                            </span>
                          </div>

                          <div className="space-y-1">
                            <label className="text-[0.8em] font-bold uppercase tracking-wider text-pclr7">Enlace de Evidencia</label>
                            <input 
                              type="url"
                              value={evidenceUrl}
                              onChange={e => setEvidenceUrl(e.target.value)}
                              placeholder="https://drive.google.com/..."
                              className="w-full p-3 rounded-xl border dark:border-pclr1 bg-pclr3 dark:bg-pdclr3 text-[0.85em] font-bold"
                            />
                          </div>
                        </div>

                        <div className="flex gap-2 justify-end mt-4">
                          <button 
                            onClick={() => { setActiveMetaIdForEvidence(null); setEvidenceText(''); setEvidenceUrl(''); }}
                            className="px-4 py-2 text-[0.8em] font-bold uppercase text-pclr7"
                          >
                            Cancelar
                          </button>
                          <button 
                            onClick={() => handleRegisterGoalEvidence(meta.id)}
                            className="px-4 py-2 bg-pclr10 dark:bg-pdclr10 text-pclr12 dark:text-pdclr12 rounded-xl text-[0.8em] font-bold uppercase"
                          >
                            Enviar
                          </button>
                        </div>
                      </div>
                    )}

                    {activeMetaIdForReview === meta.id && (
                      <div className="absolute inset-0 bg-pclr1 dark:bg-pdclr1 rounded-[2rem] p-6 z-20 flex flex-col justify-between border-2 border-pclr6">
                        <div className="space-y-4">
                          <span className="text-[0.8em] font-bold uppercase tracking-widest text-pclr6 block">Evaluar Meta Personal</span>
                          <p className="text-[0.85em] font-bold text-pclr4 dark:text-pdclr4 leading-tight">
                            <strong>Meta:</strong> "{meta.meta_personal}"
                          </p>
                          
                          <div className="space-y-1">
                            <label className="text-[0.8em] font-bold uppercase tracking-wider text-pclr7">Comentario Pedagógico / Retroalimentación</label>
                            <textarea 
                              value={leaderReviewText}
                              onChange={e => setLeaderReviewText(e.target.value)}
                              placeholder="Escribe la evaluación pedagógica..."
                              className="w-full p-3 rounded-xl border dark:border-pclr1 bg-pclr3 dark:bg-pdclr3 text-[0.85em] font-bold h-24"
                            />
                          </div>
                        </div>

                        <div className="flex gap-2 justify-end mt-4">
                          <button 
                            onClick={() => { setActiveMetaIdForReview(null); setLeaderReviewText(''); }}
                            className="px-4 py-2 text-[0.8em] font-bold uppercase text-pclr7"
                          >
                            Cancelar
                          </button>
                          <button 
                            onClick={() => handleLeaderReviewGoal(meta.id, false)}
                            className="px-4 py-2 bg-pclr10 hover:bg-pclr10 text-pclr4 dark:text-pdclr4 dark:bg-pdclr10 dark:text-pdclr4 dark:bg-pdclr10 dark:text-pdclr4 rounded-xl text-[0.8em] font-bold uppercase"
                          >
                            Pedir Cambios
                          </button>
                          <button 
                            onClick={() => handleLeaderReviewGoal(meta.id, true)}
                            className="px-4 py-2 bg-pclr6 hover:brightness-110 text-pclr12 rounded-xl text-[0.8em] font-bold uppercase"
                          >
                            Marcar Logrado
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
              {agendaObjetivos.length === 0 && (
                <p className="col-span-full text-center py-6 text-pclr7 font-bold italic">No has agregado metas personales.</p>
              )}
            </div>
          </div>
        )}

        {/* Acordeón de Objetivos Educativos Terminales de la Unidad */}
        {renderObjetivosEducativosSection()}

        {/* Modal: Añadir Meta */}
        {showAddGoalModal && (
          <div className="fixed inset-0 bg-pclr2 dark:bg-pdclr2 backdrop-blur-md z-[140] flex items-center justify-center p-4">
            <div className="bg-pclr1 dark:bg-pdclr1 w-full max-w-xl rounded-[2rem] p-6 shadow-2xl space-y-6">
              <h4 className="text-xl font-bold uppercase tracking-tight text-pclr4 dark:text-pdclr4">
                ➕ Añadir Meta a mi Agenda de Vida
              </h4>
              
              <div className="space-y-1">
                <label className="text-[0.8em] font-bold uppercase tracking-wider text-pclr7 block ml-2">Selecciona un Objetivo Educativo</label>
                <select
                  value={selectedObjId}
                  onChange={e => setSelectedObjId(e.target.value)}
                  className="w-full p-4 rounded-2xl border dark:border-pclr1 bg-pclr3 dark:bg-pdclr3 text-[0.9em] font-bold"
                >
                  <option value="">Seleccione un objetivo...</option>
                  {todosObjetivosClan
                    .filter(obj => !agendaObjetivos.some(meta => meta.objetivo_id === obj.id))
                    .map(obj => (
                      <option key={obj.id} value={obj.id}>
                        [{obj.progresion_areas?.nombre || 'General'}] {obj.texto_infantil || obj.texto_terminal}
                      </option>
                    ))
                  }
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[0.8em] font-bold uppercase tracking-wider text-pclr7 block ml-2">Mi Meta Personal (Cómo planeo lograrlo)</label>
                <textarea 
                  value={metaPersonalText}
                  onChange={e => setMetaPersonalText(e.target.value)}
                  placeholder="Escribe aquí tu meta personal en base al objetivo seleccionado..."
                  className="w-full p-4 rounded-2xl border dark:border-pclr1 bg-pclr3 dark:bg-pdclr3 text-[0.9em] font-bold h-32"
                />
              </div>

              <div className="flex gap-4 pt-2">
                <button 
                  onClick={handleSaveGoalMeta}
                  className="flex-1 py-4 text-pclr12 font-bold uppercase rounded-2xl shadow-xl hover:brightness-110 active:scale-95 transition-all"
                  style={{ backgroundColor: colorHighlight }}
                >
                  Guardar Meta
                </button>
                <button 
                  onClick={() => { setShowAddGoalModal(false); setSelectedObjId(''); setMetaPersonalText(''); }}
                  className="px-6 py-4 bg-pclr3 dark:bg-pdclr3 text-pclr7 rounded-2xl font-bold uppercase"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        )}
        </>)}

      </div>
    )
  }

  // ==========================================
  // RENDER - AVANZADA (PIONEROS)
  // ==========================================
  const renderPioneroProgression = () => {

    return (
      <div className="space-y-12 animate-in fade-in duration-500 pb-20">
        {renderProgressionHeader()}

        

        {esp.subTab === 'ceremonias' ? (
          renderCeremoniasSection()
        ) : esp.especialidadesSupervisadas.length > 0 && esp.subTab === 'especialidades' ? (
          renderEspecialidadesSectionOnlyTutorias()
        ) : esp.subTab === 'especialidades' ? (
          renderEspecialidadesSection()
        ) : (
          <>
            {/* Mis Competencias (7 Rumbos) */}
            <div className="space-y-2">
          <div className="flex justify-between items-center border-b pb-4 border-pclr13 dark:border-pdclr13">
            <div>
              <h3 className="font-bold uppercase text-[1.5em] text-pclr4 dark:text-pdclr4">Mis Competencias</h3>
              <p className="text-[0.9em] font-bold text-pclr7">Los rumbos de competencia adquiridos en las aventuras con tu comunidad.</p>
            </div>
            {isOwner && canSeeAllTabs(perfil) && !inactive && (
              <button 
                onClick={() => {
                  setEditingSolicitudId(null);
                  setSelectedCompetenciaArea('');
                  setJustificacionNnj('');
                  setEvidenciaCompUrl('');
                  setCompProyectoId('');
                  setShowCompetenciaModal(true);
                }}
                className="p-2 rounded-2xl text-[0.8em] font-bold uppercase tracking-wider text-pclr12 shadow-xl hover:scale-102 transition-all"
                style={{ backgroundColor: themePrimary, color: themeSecondary }}
              >
                🎓 Solicitar Competencia
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-7 gap-2">
            {['cultura', 'actividad_fisica', 'trabajo_equipo', 'innovacion', 'comunicacion', 'ciudadania', 'medioambiente'].map(area => {
              const areaRows = competencias.filter(c => c.area_competencia === area)
              const isAprobada = areaRows.some(c => c.estado === 'aprobada')
              const isPendiente = areaRows.some(c => c.estado === 'pendiente')
              const isCambio = areaRows.some(c => c.estado === 'solicitud_cambio')
              const isRechazada = areaRows.some(c => c.estado === 'rechazada')
              
              const detailsMap: Record<string, { image: string; label: string }> = {
                cultura: { image: '/images/competencias/Cultura.svg', label: 'Cultura' },
                actividad_fisica: { image: '/images/competencias/ActividadFisica.svg', label: 'Actividad Física' },
                trabajo_equipo: { image: '/images/competencias/TrabajoEnEquipo.svg', label: 'Trabajo en Equipo' },
                innovacion: { image: '/images/competencias/Innovacion.svg', label: 'Innovación' },
                comunicacion: { image: '/images/competencias/Comunicacion.svg', label: 'Comunicación' },
                ciudadania: { image: '/images/competencias/Ciudadania.svg', label: 'Ciudadanía' },
                medioambiente: { image: '/images/competencias/MedioAmbiente.svg', label: 'Medioambiente' }
              }

              const areaDetails = detailsMap[area]

              return (
                <div 
                  key={area} 
                  className={`p-2 rounded-[1rem] border-2 flex flex-col items-center justify-between text-center shadow-md relative transition-all ${
                    isAprobada 
                      ? 'scale-102' 
                      : isPendiente 
                        ? 'bg-pclr10 border-pclr14 dark:border-pdclr14' 
                        : isCambio
                          ? 'bg-pclr5 border-pclr5 dark:border-pdclr5'
                          : isRechazada
                            ? 'bg-pclr10 border-pclr14 dark:border-pdclr14'
                            : 'bg-pclr3 dark:bg-pdclr3 border-pclr13 dark:border-pdclr13 grayscale opacity-45'
                  }`}
                  style={isAprobada ? { borderColor: themePrimary, backgroundColor: `${themePrimary}10` } : {}}
                >
                  <div className="flex flex-col items-center w-full">
                    {areaDetails.image ? (
                      <img 
                        src={areaDetails.image} 
                        alt="" 
                        className="w-30 h-30 mb-2 object-contain"
                      />
                    ) : (
                      <span className="text-4xl mb-2">✨</span>
                    )}
                    <h5 className="font-bold uppercase text-[1em] leading-tight mt-1 text-pclr4 dark:text-pdclr4">
                      {areaDetails.label}
                    </h5>
                  </div>

                  <span className={`text-[0.9em] font-bold uppercase mt-2 ${
                    isAprobada 
                      ? 'text-pclr6' 
                      : isPendiente 
                        ? 'text-pclr4 dark:text-pdclr4' 
                        : isCambio 
                          ? 'text-pclr5' 
                          : isRechazada
                            ? 'text-pclr4 dark:text-pdclr4'
                            : 'text-pclr7'
                  }`}>
                    {isAprobada ? 'Aprobada' : isPendiente ? 'Pendiente' : isCambio ? 'Cambio Solicitado' : isRechazada ? 'Rechazada' : 'Inactiva'}
                  </span>

                  {/* Botones de acción visibles dentro de la tarjeta */}
                  <div className="mt-3 w-full z-10">
                    {isAprobada ? (
                      <button
                        onClick={() => {
                          const approvedRow = areaRows.find(c => c.estado === 'aprobada')
                          if (approvedRow) {
                            setActiveMetaIdForReview(approvedRow.id)
                          }
                        }}
                        className="w-full py-1 text-[0.9em] font-bold uppercase rounded-lg border border-pclr6 text-pclr6 dark:text-pdclr6 hover:bg-pclr6 transition-colors"
                      >
                        🔎 Detalles
                      </button>
                    ) : isPendiente ? (
                      isLeader ? (
                        <button
                          onClick={() => {
                            const pendingRow = areaRows.find(c => c.estado === 'pendiente')
                            if (pendingRow) {
                              setActiveMetaIdForReview(pendingRow.id)
                              setLeaderReviewText('')
                            }
                          }}
                          className="w-full py-1 text-[0.9em] font-bold uppercase rounded-lg bg-pclr10 hover:bg-pclr10 dark:bg-pdclr10 text-pclr12 dark:text-pdclr12 shadow-sm transition-colors"
                        >
                          ✅ Resolver
                        </button>
                      ) : (
                        <div className="w-full flex gap-1 justify-center items-center">
                          <span className="flex-1 text-[0.9em] font-bold text-pclr7 block py-1 uppercase tracking-tight">⏳ En Espera</span>
                          {isOwner && (
                            <button
                              onClick={() => {
                                const pendingRow = areaRows.find(c => c.estado === 'pendiente')
                                if (pendingRow) handleDeleteCompetencia(pendingRow.id)
                              }}
                              className="px-2 py-1 text-[0.9em] font-bold uppercase rounded-lg bg-pclr10 hover:bg-pclr10 text-pclr4 dark:text-pdclr4 dark:bg-pdclr10 dark:text-pdclr4 dark:bg-pdclr10 dark:text-pdclr4 transition-colors"
                              title="Retirar solicitud"
                            >
                              ❌
                            </button>
                          )}
                        </div>
                      )
                    ) : isCambio ? (
                      isOwner ? (
                        <div className="w-full flex gap-1 justify-center items-center">
                          <button
                            onClick={() => {
                              const activeRow = areaRows.find(c => c.estado === 'solicitud_cambio')
                              if (activeRow) {
                                setEditingSolicitudId(activeRow.id)
                                setSelectedCompetenciaArea(activeRow.area_competencia)
                                setJustificacionNnj(activeRow.justificacion_nnj || '')
                                setEvidenciaCompUrl(activeRow.evidencia_url || '')
                                setCompProyectoId(activeRow.proyecto_id || '')
                                setShowCompetenciaModal(true)
                              }
                            }}
                            className="flex-1 py-1 text-[0.9em] font-bold uppercase rounded-lg bg-pclr5 hover:bg-pclr5 text-pclr12 shadow-sm transition-colors"
                          >
                            ✏️ Corregir
                          </button>
                          <button
                            onClick={() => {
                              const activeRow = areaRows.find(c => c.estado === 'solicitud_cambio')
                              if (activeRow) handleDeleteCompetencia(activeRow.id)
                            }}
                            className="px-2 py-1 text-[0.9em] font-bold uppercase rounded-lg bg-pclr10 hover:bg-pclr10 text-pclr4 dark:text-pdclr4 dark:bg-pdclr10 dark:text-pdclr4 dark:bg-pdclr10 dark:text-pdclr4 transition-colors"
                            title="Retirar solicitud"
                          >
                            ❌
                          </button>
                        </div>
                      ) : isLeader ? (
                        <button
                          onClick={() => {
                            const activeRow = areaRows.find(c => c.estado === 'solicitud_cambio')
                            if (activeRow) {
                              setActiveMetaIdForReview(activeRow.id)
                              setLeaderReviewText(activeRow.evaluacion_lider || '')
                            }
                          }}
                          className="w-full py-1 text-[0.9em] font-bold uppercase rounded-lg bg-pclr3 dark:bg-pdclr3 hover:bg-pclr3 dark:hover:bg-pdclr3 dark:bg-pdclr1 dark:hover:bg-pdclr1 text-pclr4 dark:text-pdclr4 transition-colors"
                        >
                          🔍 Resolver
                        </button>
                      ) : (
                        <span className="text-[0.9em] font-bold text-pclr5 block py-1 uppercase tracking-tight">⏳ Pendiente</span>
                      )
                    ) : isRechazada ? (
                      <div className="w-full flex gap-1 justify-center items-center">
                        <button
                          onClick={() => {
                            const rejectedRow = areaRows.find(c => c.estado === 'rechazada')
                            if (rejectedRow) {
                              setActiveMetaIdForReview(rejectedRow.id)
                            }
                          }}
                          className="flex-1 py-1 text-[0.9em] font-bold uppercase rounded-lg border border-pclr14 text-pclr4 dark:text-pdclr4 hover:bg-pclr10 transition-colors"
                        >
                          🔎 Detalles
                        </button>
                        {isOwner && (
                          <button
                            onClick={() => {
                              const rejectedRow = areaRows.find(c => c.estado === 'rechazada')
                              if (rejectedRow) handleDeleteCompetencia(rejectedRow.id)
                            }}
                            className="px-2.5 py-1 text-[0.9em] font-bold uppercase rounded-lg bg-pclr10 hover:bg-pclr10 dark:bg-pdclr10 text-pclr12 dark:text-pdclr12 shadow-sm transition-colors"
                            title="Eliminar solicitud rechazada"
                          >
                            🗑️
                          </button>
                        )}
                      </div>
                    ) : (
                      // Inactiva
                      isLeader ? (
                        <button
                          onClick={() => {
                            setSelectedDirectCompetenciaArea(area)
                            setDirectLeaderReviewText('')
                            setDirectCompProyectoId('')
                            setShowDirectCompetenciaModal(true)
                          }}
                          className="w-full py-1 text-[0.9em] font-bold uppercase rounded-lg bg-pclr6 hover:bg-pclr6 text-pclr12 shadow-sm transition-colors"
                        >
                          ➕ Entregar
                        </button>
                      ) : isOwner ? (
                        <button
                          onClick={() => {
                            setEditingSolicitudId(null)
                            setSelectedCompetenciaArea(area)
                            setJustificacionNnj('')
                            setEvidenciaCompUrl('')
                            setCompProyectoId('')
                            setShowCompetenciaModal(true)
                          }}
                          className="w-full py-1 text-[0.9em] font-bold uppercase rounded-lg bg-pclr3 dark:bg-pdclr3 hover:bg-pclr10 dark:bg-pdclr1 dark:hover:bg-dclr4 text-pclr4 dark:text-pdclr4 transition-colors"
                        >
                          🚀 Solicitar
                        </button>
                      ) : null
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Detalle de Solicitudes de Competencia (Bitácora) */}
        {competencias.length > 0 && (
          <div className="space-y-4">
            <h4 className="font-bold uppercase text-[1.2em] text-pclr4 dark:text-pdclr4 border-b pb-2 border-pclr13 dark:border-pdclr13">
              Historial de Solicitudes de Competencia
            </h4>
            
            <div className="space-y-4">
              {competencias.map(c => (
                <div key={c.id} className="p-6 bg-pclr3 dark:bg-pdclr3 border dark:border-pclr1 rounded-3xl flex flex-col md:flex-row justify-between gap-6">
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center gap-3">
                      <span className="px-3 py-1 rounded-full text-pclr12 text-[0.8em] font-bold uppercase" style={{ backgroundColor: themePrimary }}>
                        {c.area_competencia.replace('_', ' ')}
                      </span>
                      <span className={`text-[0.8em] font-bold uppercase ${
                        c.estado === 'aprobada' ? 'text-pclr6' : c.estado === 'solicitud_cambio' ? 'text-pclr5' : c.estado === 'rechazada' ? 'text-pclr4 dark:text-pdclr4' : 'text-pclr4 dark:text-pdclr4'
                      }`}>
                        ● {c.estado === 'solicitud_cambio' ? 'cambios solicitados' : c.estado}
                      </span>
                    </div>

                    {c.proyectos && (
                      <p className="text-[0.8em] font-bold text-pclr7">
                        Proyecto de Respaldo: <span className="text-pclr4 dark:text-pdclr4">{c.proyectos.titulo}</span>
                      </p>
                    )}

                    <div className="p-3 bg-pclr1 dark:bg-pdclr1 rounded-xl text-[0.85em] font-bold">
                      <span className="text-[0.8em] font-bold uppercase text-pclr7 block mb-1">Justificación del Pionero:</span>
                      "{c.justificacion_nnj}"
                    </div>

                    {c.evaluacion_lider && (
                      <div className="p-3 bg-pclr5 dark:bg-pdclr5 rounded-xl text-[0.85em] font-bold text-pclr5 dark:text-pdclr5">
                        <span className="text-[0.8em] font-bold uppercase text-pclr5 block mb-1">Aprobación de la Reunión de Coordinadores:</span>
                        "{c.evaluacion_lider}"
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row md:flex-col gap-2 shrink-0 md:justify-center">
                    {/* Dirigente resolviendo solicitudes */}
                    {isLeader && (c.estado === 'pendiente' || c.estado === 'solicitud_cambio') && (
                      <button
                        onClick={() => setActiveMetaIdForReview(c.id)}
                        className="px-4 py-2.5 bg-pclr6 text-pclr12 rounded-xl text-[0.8em] font-bold uppercase tracking-tight hover:brightness-110"
                      >
                        Resolver Solicitud
                      </button>
                    )}

                    {/* Ver detalles (Aprobadas o Rechazadas) */}
                    {(c.estado === 'aprobada' || c.estado === 'rechazada') && (
                      <button
                        onClick={() => setActiveMetaIdForReview(c.id)}
                        className="px-4 py-2 bg-pclr3 dark:bg-pdclr1 hover:bg-pclr3 dark:hover:bg-pdclr3 dark:bg-pdclr3 dark:hover:bg-pdclr1 text-pclr4 dark:text-pdclr4 rounded-xl text-[0.8em] font-bold uppercase tracking-tight"
                      >
                        🔎 Ver Detalles
                      </button>
                    )}

                    {/* Retirar o eliminar solicitud por el dueño */}
                    {isOwner && (
                      c.estado === 'pendiente' ? (
                        <button
                          onClick={() => handleDeleteCompetencia(c.id)}
                          className="px-4 py-2 bg-pclr10 hover:bg-pclr10 text-pclr4 dark:text-pdclr4 dark:bg-pdclr10 dark:text-pdclr4 dark:bg-pdclr10 dark:text-pdclr4 rounded-xl text-[0.8em] font-bold uppercase tracking-tight"
                        >
                          ❌ Retirar Solicitud
                        </button>
                      ) : c.estado === 'solicitud_cambio' ? (
                        <div className="flex flex-col gap-2 w-full">
                          <button
                            onClick={() => {
                              setEditingSolicitudId(c.id)
                              setSelectedCompetenciaArea(c.area_competencia)
                              setJustificacionNnj(c.justificacion_nnj || '')
                              setEvidenciaCompUrl(c.evidencia_url || '')
                              setCompProyectoId(c.proyecto_id || '')
                              setShowCompetenciaModal(true)
                            }}
                            className="px-4 py-2 bg-pclr5 hover:bg-pclr5 text-pclr12 rounded-xl text-[0.8em] font-bold uppercase tracking-tight text-center"
                          >
                            ✏️ Corregir
                          </button>
                          <button
                            onClick={() => handleDeleteCompetencia(c.id)}
                            className="px-4 py-2 bg-pclr10 hover:bg-pclr10 text-pclr4 dark:text-pdclr4 dark:bg-pdclr10 dark:text-pdclr4 dark:bg-pdclr10 dark:text-pdclr4 rounded-xl text-[0.8em] font-bold uppercase tracking-tight text-center"
                          >
                            ❌ Retirar
                          </button>
                        </div>
                      ) : c.estado === 'rechazada' ? (
                        <button
                          onClick={() => handleDeleteCompetencia(c.id)}
                          className="px-4 py-2 bg-pclr10 hover:bg-pclr10 dark:bg-pdclr10 text-pclr12 dark:text-pdclr12 rounded-xl text-[0.8em] font-bold uppercase tracking-tight"
                        >
                          🗑️ Eliminar Registro
                        </button>
                      ) : null
                    )}
                  </div>

                  {/* Formulario de Aprobación de Competencia */}
                  {activeMetaIdForReview === c.id && (
                    <div className="fixed inset-0 bg-pclr2 dark:bg-pdclr2 backdrop-blur-md z-[150] flex items-center justify-center p-4">
                      <div className="bg-pclr1 dark:bg-pdclr1 w-full max-w-lg rounded-[2rem] p-6 shadow-2xl space-y-6">
                        <h4 className="text-xl font-bold uppercase tracking-tight text-pclr4 dark:text-pdclr4">
                          🎓 Resolver Competencia ({c.area_competencia.replace('_', ' ')})
                        </h4>

                        {/* Detalle de la solicitud para que el dirigente lo revise */}
                        <div className="p-4 rounded-2xl bg-pclr3 dark:bg-pdclr3 border border-pclr13 dark:border-pdclr13 space-y-3 text-[0.85em] text-left">
                          <span className="text-[0.8em] font-black uppercase text-pclr7 block">Detalles de la Solicitud</span>
                          
                          <div>
                            <strong className="text-pclr7 block uppercase text-[0.8em] mb-1">Autoevaluación del Joven:</strong>
                            <p className="text-pclr4 dark:text-pdclr4 italic font-bold leading-relaxed whitespace-pre-line bg-pclr1 dark:bg-pdclr1 p-2.5 rounded-xl border dark:border-pclr1">
                              "{c.justificacion_nnj}"
                            </p>
                          </div>

                          {c.proyectos && (
                            <div>
                              <strong className="text-pclr7 block uppercase text-[0.8em] mb-0.5">Proyecto de Respaldo:</strong>
                              <span className="font-bold text-pclr4 dark:text-pdclr4">
                                📁 {c.proyectos.titulo}
                              </span>
                            </div>
                          )}

                          {c.evidencia_url && (
                            <div>
                              <strong className="text-pclr7 block uppercase text-[0.8em] mb-0.5">Evidencia Externa:</strong>
                              <a 
                                href={c.evidencia_url} 
                                target="_blank" 
                                rel="noopener noreferrer" 
                                className="text-pclr4 dark:text-pdclr4 hover:text-pclr4 dark:hover:text-pdclr4 dark:text-pdclr4 underline font-bold inline-flex items-center gap-1"
                              >
                                🔗 Ver portafolio/evidencia
                              </a>
                            </div>
                          )}
                        </div>
                        
                        {c.estado === 'aprobada' || c.estado === 'rechazada' ? (
                          <div className="space-y-4">
                            {c.evaluacion_lider && (
                              <div className="p-3.5 bg-pclr3 dark:bg-pdclr3 rounded-xl border dark:border-pclr1 text-[0.9em]">
                                <strong className="text-pclr7 block uppercase text-[0.8em] mb-1">Fundamentos del Consejo:</strong>
                                <p className="text-pclr4 dark:text-pdclr4 italic font-bold">
                                  "{c.evaluacion_lider}"
                                </p>
                              </div>
                            )}
                            <div className="flex justify-end pt-2">
                              <button 
                                onClick={() => setActiveMetaIdForReview(null)}
                                className="px-6 py-3 bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 rounded-2xl font-bold uppercase text-[0.8em]"
                              >
                                Cerrar
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="space-y-1">
                              <label className="text-[0.8em] font-bold uppercase tracking-wider text-pclr7 block ml-2">Comentarios del Consejo / Resolución</label>
                              <textarea 
                                value={leaderReviewText}
                                onChange={e => setLeaderReviewText(e.target.value)}
                                placeholder="Escribe la justificación pedagógica del Consejo..."
                                className="w-full p-4 rounded-2xl border dark:border-pclr1 bg-pclr3 dark:bg-pdclr3 text-[0.9em] font-bold h-32"
                              />
                            </div>

                            <div className="flex flex-wrap gap-2 pt-2 justify-end">
                              <button 
                                onClick={() => { setActiveMetaIdForReview(null); setLeaderReviewText(''); }}
                                className="px-4 py-3 bg-pclr3 dark:bg-pdclr3 text-pclr7 rounded-2xl font-bold uppercase text-[0.8em]"
                              >
                                Cancelar
                              </button>
                              <button 
                                onClick={() => handleLeaderReviewCompetencia(c.id, 'pedir_cambios')}
                                className="px-4 py-3 bg-pclr5 hover:bg-pclr5 text-pclr12 dark:bg-pdclr5 dark:text-pdclr12 rounded-2xl font-bold uppercase text-[0.8em]"
                              >
                                Pedir Cambios
                              </button>
                              <button 
                                onClick={() => {
                                  if (confirm('¿Estás seguro de que deseas RECHAZAR esta solicitud?')) {
                                    handleLeaderReviewCompetencia(c.id, 'rechazar');
                                  }
                                }}
                                className="px-4 py-3 bg-pclr10 hover:bg-pclr10 text-pclr4 dark:text-pdclr4 dark:bg-pdclr10 dark:text-pdclr4 dark:bg-pdclr10 dark:text-pdclr4 rounded-2xl font-bold uppercase text-[0.8em]"
                              >
                                Rechazar
                              </button>
                              <button 
                                onClick={() => handleLeaderReviewCompetencia(c.id, 'aprobar')}
                                className="flex-1 px-4 py-3 bg-pclr6 text-pclr12 font-bold uppercase rounded-2xl shadow-xl hover:brightness-110 active:scale-95 transition-all text-[0.8em]"
                              >
                                Aprobar
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  )}

                </div>
              ))}
            </div>
          </div>
        )}

        {/* Pre-proyecto (4 Preguntas) */}
        {!agenda ? (
          renderAgendaNotInitializedCard()
        ) : (
          renderPreProyectoSection()
        )}

        {/* Mis Proyectos (12 Pasos) */}
        {renderProyectosSection(avanzadaProyectos)}

        {/* Acordeón de Objetivos Educativos Terminales de la Unidad */}
        {renderObjetivosEducativosSection()}

        {/* Modal: Solicitar Competencia */}
        {showCompetenciaModal && (
          <div className="fixed inset-0 bg-pclr2 dark:bg-pdclr2 backdrop-blur-md z-[140] flex items-center justify-center p-4">
            <div className="bg-pclr1 dark:bg-pdclr1 w-full max-w-xl rounded-[2rem] p-6 shadow-2xl space-y-6">
              <h4 className="text-xl font-bold uppercase tracking-tight text-pclr4 dark:text-pdclr4">
                {editingSolicitudId ? '✏️ Corregir Solicitud de Competencia' : '🎓 Solicitar Competencia (Rumbo)'}
              </h4>
              
              {editingSolicitudId && (() => {
                const activeSolicitud = competencias.find(c => c.id === editingSolicitudId);
                return activeSolicitud?.evaluacion_lider ? (
                  <div className="p-4 bg-pclr5 dark:bg-pdclr5 border border-pclr5 dark:border-pdclr5 rounded-2xl text-[0.85em] text-pclr5 dark:text-pdclr5 space-y-1">
                    <span className="font-extrabold uppercase text-[0.8em] tracking-wider block text-pclr5 dark:text-pdclr5">⚠️ Observaciones del Dirigente:</span>
                    <p className="italic font-bold">"{activeSolicitud.evaluacion_lider}"</p>
                  </div>
                ) : null;
              })()}
              
              <div className="space-y-1">
                <label className="text-[0.8em] font-bold uppercase tracking-wider text-pclr7 block ml-2">Área de Competencia</label>
                <select
                  value={selectedCompetenciaArea}
                  onChange={e => setSelectedCompetenciaArea(e.target.value)}
                  className="w-full p-4 rounded-2xl border dark:border-pclr1 bg-pclr3 dark:bg-pdclr3 text-[0.9em] font-bold uppercase tracking-tight"
                  disabled={!!editingSolicitudId}
                >
                  <option value="">Seleccione rumbo...</option>
                  {['cultura', 'actividad_fisica', 'trabajo_equipo', 'innovacion', 'comunicacion', 'ciudadania', 'medioambiente']
                    .filter(area => {
                      if (editingSolicitudId) return true; // Si está editando, mostrar la seleccionada
                      const areaRows = competencias.filter(c => c.area_competencia === area)
                      const isAprobada = areaRows.some(c => c.estado === 'aprobada')
                      const isPendiente = areaRows.some(c => c.estado === 'pendiente')
                      return !isAprobada && !isPendiente
                    })
                    .map(area => (
                      <option key={area} value={area}>
                        {area === 'cultura' ? '🎭 Cultura' :
                         area === 'actividad_fisica' ? '🏃 Actividad Física' :
                         area === 'trabajo_equipo' ? '🤝 Trabajo en Equipo' :
                         area === 'innovacion' ? '🚀 Innovación' :
                         area === 'comunicacion' ? '📣 Comunicación' :
                         area === 'ciudadania' ? '🗳️ Ciudadanía' :
                         '🌿 Medioambiente'}
                      </option>
                    ))
                  }
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[0.8em] font-bold uppercase tracking-wider text-pclr7 block ml-2">Proyecto de la Avanzada (Opcional)</label>
                <select
                  value={compProyectoId}
                  onChange={e => setCompProyectoId(e.target.value)}
                  className="w-full p-4 rounded-2xl border dark:border-pclr1 bg-pclr3 dark:bg-pdclr3 text-[0.9em] font-bold"
                >
                  <option value="">Seleccione proyecto...</option>
                  {avanzadaProyectos.map(p => (
                    <option key={p.id} value={p.id}>{p.titulo}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[0.8em] font-bold uppercase tracking-wider text-pclr7 block ml-2">Mi Autoevaluación (Mínimo 150 caracteres)</label>
                <textarea 
                  value={justificacionNnj}
                  onChange={e => setJustificacionNnj(e.target.value)}
                  placeholder="Detalla de forma madura y seria qué rol desempeñaste, qué aprendiste..."
                  className="w-full p-4 rounded-2xl border dark:border-pclr1 bg-pclr3 dark:bg-pdclr3 text-[0.9em] font-bold h-32"
                />
                <span className={`text-[0.8em] font-bold block text-right ${justificacionNnj.length >= 150 ? 'text-pclr6' : 'text-pclr4 dark:text-pdclr4'}`}>
                  {justificacionNnj.length} / 150 caracteres
                </span>
              </div>

              <div className="space-y-1">
                <label className="text-[0.8em] font-bold uppercase tracking-wider text-pclr7 block ml-2">Enlace a portafolio digital o evidencias</label>
                <input 
                  type="url"
                  value={evidenciaCompUrl}
                  onChange={e => setEvidenciaCompUrl(e.target.value)}
                  placeholder="https://drive.google.com/..."
                  className="w-full p-4 rounded-2xl border dark:border-pclr1 bg-pclr3 dark:bg-pdclr3 text-[0.9em] font-bold"
                />
              </div>

              <div className="flex gap-4 pt-2">
                <button 
                  onClick={handleRequestCompetencia}
                  className="flex-1 py-4 text-pclr12 font-bold uppercase rounded-2xl shadow-xl hover:brightness-110 active:scale-95 transition-all"
                  style={{ backgroundColor: colorHighlight }}
                >
                  Enviar Solicitud
                </button>
                <button 
                  onClick={() => { setShowCompetenciaModal(false); setSelectedCompetenciaArea(''); setJustificacionNnj(''); setEvidenciaCompUrl(''); setCompProyectoId(''); }}
                  className="px-6 py-4 bg-pclr3 dark:bg-pdclr3 text-pclr7 rounded-2xl font-bold uppercase"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Entregar Competencia Directamente (Líder) */}
        {showDirectCompetenciaModal && (
          <div className="fixed inset-0 bg-pclr2 dark:bg-pdclr2 backdrop-blur-md z-[140] flex items-center justify-center p-4">
            <div className="bg-pclr1 dark:bg-pdclr1 w-full max-w-xl rounded-[2rem] p-6 shadow-2xl space-y-6">
              <h4 className="text-xl font-bold uppercase tracking-tight text-pclr4 dark:text-pdclr4">
                🎓 Entregar Competencia Directamente ({selectedDirectCompetenciaArea.replace('_', ' ')})
              </h4>
              
              <div className="space-y-1">
                <label className="text-[0.8em] font-bold uppercase tracking-wider text-pclr7 block ml-2">Proyecto de Respaldo (Opcional)</label>
                <select
                  value={directCompProyectoId}
                  onChange={e => setDirectCompProyectoId(e.target.value)}
                  className="w-full p-4 rounded-2xl border dark:border-pclr1 bg-pclr3 dark:bg-pdclr3 text-[0.9em] font-bold"
                >
                  <option value="">Seleccione proyecto...</option>
                  {avanzadaProyectos.map(p => (
                    <option key={p.id} value={p.id}>{p.titulo}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[0.8em] font-bold uppercase tracking-wider text-pclr7 block ml-2">Fundamentos de la Reunión de Coordinadores (Obligatorio)</label>
                <textarea 
                  value={directLeaderReviewText}
                  onChange={e => setDirectLeaderReviewText(e.target.value)}
                  placeholder="Detalla los motivos acordados en la Reunión de Coordinadores..."
                  className="w-full p-4 rounded-2xl border dark:border-pclr1 bg-pclr3 dark:bg-pdclr3 text-[0.9em] font-bold h-32"
                />
              </div>

              <div className="flex gap-4 pt-2">
                <button 
                  onClick={handleDirectDeliverCompetencia}
                  className="flex-1 py-4 text-pclr12 font-bold uppercase rounded-2xl shadow-xl hover:brightness-110 active:scale-95 transition-all"
                  style={{ backgroundColor: colorHighlight }}
                >
                  Entregar Competencia
                </button>
                <button 
                  onClick={() => { setShowDirectCompetenciaModal(false); setSelectedDirectCompetenciaArea(''); setDirectLeaderReviewText(''); setDirectCompProyectoId(''); }}
                  className="px-6 py-4 bg-pclr3 dark:bg-pdclr3 text-pclr7 rounded-2xl font-bold uppercase"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        )}
        </>)}

      </div>
    )
  }

  // ==========================================
  // RENDER - DEFAULT (LOBATOS / SCOUTS / GUIAS)
  // ==========================================
  const renderDefaultProgression = () => {
    return (
      <div className="space-y-8 animate-in fade-in duration-500 pb-20">
        {renderProgressionHeader()}
        

        {esp.subTab === 'ceremonias' ? (
          renderCeremoniasSection()
        ) : esp.subTab === 'especialidades' ? (
          renderEspecialidadesSection()
        ) : (
          renderObjetivosEducativosSection()
        )}
      </div>
    )
  }

  const refreshSelectedProjectSheet = useCallback(async (projectId: string) => {
    const { data, error } = await supabase
      .from('proyectos')
      .select('*')
      .eq('id', projectId)
      .single()
    if (!error && data) {
      setSelectedProjectSheet(data)
      await loadSheetParticipants(projectId)
    }
  }, [])

  const loadSheetParticipants = useCallback(async (projectId: string) => {
    const { data, error } = await supabase
      .from('proyecto_participantes')
      .select('*, perfiles(nombres, apellidos)')
      .eq('proyecto_id', projectId)
    if (!error && data) {
      setSheetParticipants(data)
    } else {
      setSheetParticipants([])
    }
  }, [])

  const handleDeleteProyecto = async () => {
    if (!selectedProjectSheet) return
    const p = selectedProjectSheet
    const isConfirm = window.confirm(`¿Estás seguro de que deseas eliminar el proyecto "${p.titulo}"? Esta acción no se puede deshacer.`)
    if (!isConfirm) return

    const { error } = await supabase
      .from('proyectos')
      .delete()
      .eq('id', p.id)

    if (error) {
      toast.error('Error al eliminar el proyecto: ' + error.message)
    } else {
      setSelectedProjectSheet(null)
      try {
        await fetchInitialData()
      } catch (err) {
        toast.error('Error al actualizar: ' + getErrorMessage(err))
      }
    }
  }

  const getRadarData = useCallback(() => {
    return areas.map(area => {
      const areaObjs = objetivosDefault.filter(o => o.area_id === area.id);
      const areaAvances = avanceDefault.filter(a => areaObjs.some(o => o.id === a.objetivo_id));

      // 1. Autoevaluación
      const selfEvals = areaAvances.filter(a => a.valor !== null && a.valor !== undefined);
      const selfSum = selfEvals.reduce((acc, curr) => acc + (curr.valor || 0), 0);
      const selfAvg = selfEvals.length > 0 ? parseFloat((selfSum / selfEvals.length).toFixed(1)) : 0;

      // 2. Dirigente
      const leaderEvals = areaAvances.filter(a => a.valor_dirigente !== null && a.valor_dirigente !== undefined);
      const leaderSum = leaderEvals.reduce((acc, curr) => acc + (curr.valor_dirigente || 0), 0);
      const leaderAvg = leaderEvals.length > 0 ? parseFloat((leaderSum / leaderEvals.length).toFixed(1)) : 0;

      // 3. Apoderado
      const parentEvals = areaAvances.filter(a => a.valor_apoderado !== null && a.valor_apoderado !== undefined);
      const parentSum = parentEvals.reduce((acc, curr) => acc + (curr.valor_apoderado || 0), 0);
      const parentAvg = parentEvals.length > 0 ? parseFloat((parentSum / parentEvals.length).toFixed(1)) : 0;

      return {
        subject: area.nombre.split(' ')[0], // Corporalidad, Creatividad, etc.
        Autoevaluacion: selfAvg,
        Dirigente: leaderAvg,
        Apoderado: parentAvg,
        fullMark: 8
      };
    });
  }, [areas, objetivosDefault, avanceDefault]);

  const renderObjetivosEducativosSection = () => {
    return (
      <ProgresionObjetivos
        areas={areas}
        objetivosDefault={objetivosDefault}
        avanceDefault={avanceDefault}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        expandedAreas={expandedAreas}
        setExpandedAreas={setExpandedAreas}
        isMounted={isMounted}
        getRadarData={getRadarData}
        termObj={termObj}
        themePrimary={themePrimary}
        themeSecondary={themeSecondary}
        perfil={perfil}
        isOwner={isOwner}
        isParent={isParent}
        isLeader={isLeader}
        inactive={inactive}
        handleLeaderValidateDefault={handleLeaderValidateDefault}
        handleSelfEvalValue={handleSelfEvalValue}
        handleLeaderEvalValue={handleLeaderEvalValue}
        handleParentEvalValue={handleParentEvalValue}
        onOpenEvalModal={handleOpenObjEvalModal}
        isManada={isManada}
        isCompania={isCompania}
        isTropa={isTropa}
        isAvanzada={isAvanzada}
        isClan={isClan}
        isBandada={isBandada}
      />
    )
  }

  const renderProjectSheet = () => {
    if (!selectedProjectSheet) return null

    const p = selectedProjectSheet
    const acts = parseJsonField(p.paso7_cuales_actividades, [])
    const partsManual = parseJsonField(p.participantes_manuales, [])
    const presItems = parseJsonField(p.paso10_cuanto_presupuesto, [])
    const finItems = parseJsonField(p.paso11_con_que_financiamiento, [])
    const evals = parseJsonField(p.paso12_como_lo_hicimos, {})
    const comps = parseJsonField(p.competencias_asociadas, [])

    const totalGastos = presItems.filter((i: PresupuestoItem) => i.tipo === 'gasto').reduce((acc: number, curr: PresupuestoItem) => acc + (curr.cantidad * curr.costo_unitario), 0)
    const totalIngresos = presItems.filter((i: PresupuestoItem) => i.tipo === 'ingreso').reduce((acc: number, curr: PresupuestoItem) => acc + (curr.cantidad * curr.costo_unitario), 0)
    const balance = totalIngresos - totalGastos

    return (
      <div className="space-y-2 animate-in fade-in duration-500 pb-20">
        
        {/* Cabecera Presentación Proyecto */}
        <div className="relative overflow-hidden p-2 rounded-[1rem] shadow-2xl border-2 flex flex-col md:flex-row items-center gap-2 transition-all" style={{ backgroundColor: themePrimary, borderColor: themeSecondary }}>
          {/* Background Unit Logo Watermark */}
          {perfil.unidades?.logo_unidad_url && (
            <img 
              src={perfil.unidades.logo_unidad_url} 
              alt="" 
              className="absolute right-[-2rem] bottom-[-2rem] w-64 h-64 opacity-15 pointer-events-none select-none object-contain"
            />
          )}

          {/* Text & Button Area */}
          <div className="relative z-10 text-center md:text-left flex-1 w-full">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 mb-2">
              <span className="p-2 rounded-full text-[0.8em] font-bold uppercase tracking-widest text-gray-900 dark:text-zinc-100 bg-white/90 dark:bg-zinc-800/90 border border-gray-200 dark:border-zinc-700 shadow-sm">
                {p.es_grupal ? 'Proyecto Colectivo' : 'Proyecto Individual'}
              </span>
              <span className="p-2 rounded-full border text-[0.8em] font-bold uppercase tracking-widest text-gray-900 dark:text-zinc-100 border-gray-300 dark:border-zinc-700 bg-gray-100/90 dark:bg-zinc-800/80 shadow-sm">
                Fase: {p.fase}
              </span>
            </div>

            <h2 className="text-[2.2em] font-bold uppercase tracking-tighter leading-none mb-2" style={{ color: themeSecondary }}>
              {p.titulo}
            </h2>
            
            <div className="flex flex-wrap justify-center md:justify-start gap-4 text-[0.85em] font-bold opacity-90 mb-4" style={{ color: themeSecondary }}>
              {p.campo_prioritario && (
                <span>📍 Campo Prioritario: <strong className="uppercase">{p.campo_prioritario}</strong></span>
              )}
              {comps.length > 0 && (
                <span>🎓 Competencias: <strong className="uppercase">{comps.join(', ')}</strong></span>
              )}
            </div>

            {/* Botones de acción de la Cabecera */}
            <div className="pt-2 flex flex-wrap justify-center md:justify-start gap-2">
              <button 
                onClick={() => setSelectedProjectSheet(null)}
                className="p-2 bg-white/90 dark:bg-zinc-800/90 hover:bg-white dark:hover:bg-zinc-700 text-gray-900 dark:text-zinc-100 rounded-xl font-bold uppercase tracking-wider text-[0.8em] transition-all border border-gray-300 dark:border-zinc-600 shadow-sm"
                style={{ borderColor: themeSecondary }}
              >
                ← Volver a Progresión
              </button>
              
              {isOwner && p.fase !== 'completado' && (
                <button 
                  onClick={() => { 
                    setWizardProyecto(p); 
                    setWizardEsGrupal(p.es_grupal ?? false); 
                    setWizardInitialStep(1);
                    setIsWizardOpen(true); 
                  }}
                  className="p-2 bg-pclr1 dark:bg-pdclr1 hover:bg-pclr3 dark:hover:bg-pdclr3 dark:bg-pdclr3 rounded-xl font-bold uppercase tracking-wider text-[0.8em] transition-all shadow-lg"
                  style={{ color: themeTextDark }}
                >
                  ✏️ Editar Formulación
                </button>
              )}

              {(isOwner || isLeader) && p.fase !== 'completado' && (
                <button 
                  onClick={() => { 
                    setWizardProyecto(p); 
                    setWizardEsGrupal(p.es_grupal ?? false); 
                    setWizardInitialStep(12);
                    setIsWizardOpen(true); 
                  }}
                  className="p-2 bg-pclr6 hover:bg-pclr6 text-pclr12 rounded-xl font-bold uppercase tracking-wider text-[0.8em] transition-all shadow-lg"
                >
                  🏁 Evaluar y Concluir (Paso 12)
                </button>
              )}

              {/* Botón de eliminar */}
              {(userPerfil.id === p.perfil_id || isLeader) && (
                <button 
                  onClick={handleDeleteProyecto}
                  className="p-2 bg-pclr10 hover:bg-pclr10 dark:bg-pdclr10 text-pclr12 dark:text-pdclr12 rounded-xl font-bold uppercase tracking-wider text-[0.8em] transition-all border border-pclr14 shadow-lg flex items-center gap-1.5"
                >
                  🗑️ Eliminar Proyecto
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Desglose de los 11/12 Pasos */}
        <div className="grid grid-cols-1 gap-2">
          
          {/* Paso 1: Qué Haremos */}
          <div className="p-2 bg-pclr3 dark:bg-pdclr3 border border-pclr13 dark:border-pdclr13 rounded-[1rem] shadow-sm space-y-2">
            <h4 className="font-bold uppercase text-[1.1em] text-pclr4 dark:text-pdclr4 flex items-center gap-2 border-b border-pclr13 dark:border-pdclr13">
              <span className="w-6 h-6 rounded-full text-pclr12 text-[1em] flex items-center justify-center font-bold" style={{ backgroundColor: themePrimary }}>1</span>
              ¿Qué Haremos?
            </h4>
            <p className="text-[1em] font-bold text-pclr4 dark:text-pdclr4 leading-relaxed">
              {p.paso1_que_haremos || 'No detallado.'}
            </p>
          </div>

          {/* Paso 2: Por Qué */}
          <div className="p-2 bg-pclr3 dark:bg-pdclr3 border border-pclr13 dark:border-pdclr13 rounded-[1rem] shadow-sm space-y-4">
            <h4 className="font-bold uppercase text-[1.1em] text-pclr4 dark:text-pdclr4 flex items-center gap-2 border-b border-pclr13 dark:border-pdclr13">
              <span className="w-6 h-6 rounded-full text-pclr12 text-[1em] flex items-center justify-center font-bold" style={{ backgroundColor: themePrimary }}>2</span>
              ¿Por Qué?
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              <div className="p-2 rounded-2xl bg-pclr1 dark:bg-pdclr1 border border-pclr13 dark:border-pdclr13">
                <span className="text-[1em] font-bold uppercase block mb-1" style={{ color: themePrimary }}>Diagnóstico Inicial:</span>
                <p className="text-[1em] font-bold text-pclr4 dark:text-pdclr4">
                  {p.paso2_por_que_diagnostico || 'No detallado.'}
                </p>
              </div>
              <div className="p-2 rounded-2xl bg-pclr1 dark:bg-pdclr1 border border-pclr13 dark:border-pdclr13">
                <span className="text-[1em] font-bold uppercase block mb-1" style={{ color: themePrimary }}>Justificación y Fundamentos:</span>
                <p className="text-[1em] font-bold text-pclr4 dark:text-pdclr4">
                  {p.paso2_por_que_justificacion || 'No detallado.'}
                </p>
              </div>
            </div>
          </div>

          {/* Paso 3: Para Qué */}
          <div className="p-2 bg-pclr3 dark:bg-pdclr3 border border-pclr13 dark:border-pdclr13 rounded-[1rem] shadow-sm space-y-4">
            <h4 className="font-bold uppercase text-[1.1em] text-pclr4 dark:text-pdclr4 flex items-center gap-2 border-b border-pclr13 dark:border-pdclr13">
              <span className="w-6 h-6 rounded-full text-pclr12 text-[1em] flex items-center justify-center font-bold" style={{ backgroundColor: themePrimary }}>3</span>
              ¿Para Qué?
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              <div className="p-2 rounded-[1rem] bg-pclr1 dark:bg-pdclr1 border border-pclr13 dark:border-pdclr13">
                <span className="text-[1em] font-bold uppercase block mb-1" style={{ color: themePrimary }}>Objetivo General:</span>
                <p className="text-[1em] font-bold text-pclr4 dark:text-pdclr4">
                  {p.paso3_para_que_general || 'No detallado.'}
                </p>
              </div>
              <div className="p-2 rounded-[1rem] bg-pclr1 dark:bg-pdclr1 border border-pclr13 dark:border-pdclr13">
                <span className="text-[1em] font-bold uppercase block mb-1" style={{ color: themePrimary }}>Objetivos Específicos:</span>
                <p className="text-[1em] font-bold text-pclr4 dark:text-pdclr4 whitespace-pre-line">
                  {p.paso3_para_que_especificos || 'No detallado.'}
                </p>
              </div>
            </div>
          </div>

          {/* Pasos 4, 5, 6 en Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <div className="p-2 bg-pclr3 dark:bg-pdclr3 border border-pclr13 dark:border-pdclr13 rounded-[1rem] shadow-sm space-y-2">
              <h4 className="font-bold uppercase text-[1.1em] text-pclr4 dark:text-pdclr4 flex items-center gap-2 border-b border-pclr13 dark:border-pdclr13">
                <span className="w-6 h-6 rounded-full text-pclr12 text-[0.8em] flex items-center justify-center font-bold" style={{ backgroundColor: themePrimary }}>4</span>
                ¿Para Quiénes?
              </h4>
              <p className="text-[0.85em] font-bold text-pclr4 dark:text-pdclr4">
                {p.paso4_para_quienes || 'No detallado.'}
              </p>
            </div>

            <div className="p-2 bg-pclr3 dark:bg-pdclr3 border border-pclr13 dark:border-pdclr13 rounded-[1rem] shadow-sm space-y-2">
              <h4 className="font-bold uppercase text-[1.1em] text-pclr4 dark:text-pdclr4 flex items-center gap-2 border-b border-pclr13 dark:border-pdclr13">
                <span className="w-6 h-6 rounded-full text-pclr12 text-[0.8em] flex items-center justify-center font-bold" style={{ backgroundColor: themePrimary }}>5</span>
                ¿Dónde?
              </h4>
              <p className="text-[0.85em] font-bold text-pclr4 dark:text-pdclr4">
                {p.paso5_donde || 'No detallado.'}
              </p>
            </div>

            <div className="p-2 bg-pclr3 dark:bg-pdclr3 border border-pclr13 dark:border-pdclr13 rounded-[1rem] shadow-sm space-y-2">
              <h4 className="font-bold uppercase text-[1.1em] text-pclr4 dark:text-pdclr4 flex items-center gap-2 border-b border-pclr13 dark:border-pdclr13">
                <span className="w-6 h-6 rounded-full text-pclr12 text-[0.8em] flex items-center justify-center font-bold" style={{ backgroundColor: themePrimary }}>6</span>
                ¿Cómo lo haremos?
              </h4>
              <p className="text-[0.85em] font-bold text-pclr4 dark:text-pdclr4">
                {p.paso6_como_lo_haremos || 'No detallado.'}
              </p>
            </div>
          </div>

          {/* Paso 7 & 8: Actividades y Cronograma */}
          <div className="p-2 bg-pclr3 dark:bg-pdclr3 border border-pclr13 dark:border-pdclr13 rounded-[1rem] shadow-sm space-y-2">
            <h4 className="font-bold uppercase text-[1.1em] text-pclr4 dark:text-pdclr4 flex items-center gap-2 border-b border-pclr13 dark:border-pdclr13">
              <span className="w-12 h-6 rounded-full text-pclr12 text-[0.8em] flex items-center justify-center font-bold" style={{ backgroundColor: themePrimary }}>7 & 8</span>
              ¿Cuáles Actividades? y ¿Cuándo?
            </h4>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {acts.map((act: ProjectActivity, idx: number) => (
                <div key={act.id} className="p-4 bg-pclr1 dark:bg-pdclr1 rounded-2xl border border-pclr13 dark:border-pdclr13 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-[0.8em] font-bold uppercase tracking-wider text-pclr7">Actividad #{idx + 1}</span>
                      {act.fecha && (
                        <span className="px-2.5 py-1 rounded-lg bg-pclr10 dark:bg-pdclr10 text-[0.8em] font-bold uppercase" style={{ backgroundColor: themePrimary, color: themeSecondary }}>
                          📅 {act.fecha}
                        </span>
                      )}
                    </div>
                    <h5 className="font-bold uppercase text-[1em] text-pclr4 dark:text-pdclr4 mb-1">{act.nombre || '(Sin Nombre)'}</h5>
                    <p className="text-[0.8em] font-bold text-pclr4 dark:text-pdclr4">{act.descripcion || 'Sin descripción.'}</p>
                  </div>
                  
                  {act.articulo_id && (
                    <div className="mt-3 pt-3 border-t border-pclr13 dark:border-pdclr13 flex items-center gap-1.5 text-[0.8em] font-bold text-pclr4 dark:text-pdclr4">
                      <span>🔗 Vinculada a Ficha de Actividad</span>
                    </div>
                  )}
                </div>
              ))}
              {acts.length === 0 && (
                <p className="col-span-full text-center py-6 text-pclr7 font-bold italic">No hay actividades planificadas.</p>
              )}
            </div>
          </div>

          {/* Paso 9: Quiénes lo haremos */}
          <div className="p-2 bg-pclr3 dark:bg-pdclr3 border border-pclr13 dark:border-pdclr13 rounded-[1rem] shadow-sm space-y-4">
            <h4 className="font-bold uppercase text-[1.1em] text-pclr4 dark:text-pdclr4 flex items-center gap-2 border-b pb-2 border-pclr13 dark:border-pdclr13">
              <span className="w-6 h-6 rounded-full text-pclr12 text-[0.8em] flex items-center justify-center font-bold" style={{ backgroundColor: themePrimary }}>9</span>
              ¿Quiénes lo Haremos?
            </h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              
              {/* Participantes Internos */}
              {sheetParticipants.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[0.8em] font-bold uppercase text-pclr7 block ml-1">
                    {p.es_grupal ? 'Equipo del Grupo Scout' : 'Responsable / Participantes'}
                  </span>
                  <div className="rounded-2xl border border-pclr13 dark:border-pdclr13 divide-y divide-clr7 dark:divide-dclr7 max-h-[200px] overflow-y-auto pr-2" style={{ backgroundColor: themePrimary, color: themeSecondary }}>
                    {sheetParticipants.map((pReg: SheetParticipant) => (
                      <div key={pReg.perfil_id} className="p-2 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 text-[1em] font-bold">
                        <div className="space-y-0.5">
                          <span>{pReg.perfiles ? `${pReg.perfiles.nombres} ${pReg.perfiles.apellidos}` : 'Cargando...'}</span>
                          {pReg.tarea_asignada && (
                            <div className="flex flex-wrap gap-1 mt-0.5">
                              {pReg.tarea_asignada.split(',').map((t: string, idx: number) => (
                                <span key={idx} className="px-2 py-0.5 rounded-full text-[0.8em] font-black uppercase tracking-wider" style={{ backgroundColor: themeSecondary, color: themePrimary }}>
                                  {t.trim()}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <span className="px-2 py-0.5 rounded bg-pclr3 dark:bg-pdclr3 text-[0.8em] font-bold uppercase text-pclr7 dark:text-pdclr7 self-start sm:self-auto shrink-0">
                          {pReg.rol_en_proyecto}
                        </span>
                      </div>
                    ))}
                    {sheetParticipants.length === 0 && (
                      <p className="p-3 text-center text-pclr7 font-bold italic">No hay miembros del grupo asignados.</p>
                    )}
                  </div>
                </div>
              )}

              {/* Colaboradores Externos */}
              <div className="space-y-2">
                <span className="text-[0.8em] font-bold uppercase text-pclr7 block ml-1">Colaboradores Externos / Contactos</span>
                <div className="rounded-2xl border border-pclr13 dark:border-pdclr13 divide-y divide-clr7 dark:divide-dclr7 max-h-[200px] overflow-y-auto pr-2" style={{ backgroundColor: themePrimary, color: themeSecondary }}>
                  {partsManual.map((pMan: { nombre?: string; tarea_asignada?: string; telefono?: string; email?: string }, idx: number) => (
                    <div key={idx} className="p-3 flex flex-col gap-1 text-[0.85em] font-bold text-pclr4 dark:text-pdclr4">
                      <div className="flex justify-between items-start gap-2">
                        <span>{pMan.nombre || '(Sin Nombre)'}</span>
                        {pMan.tarea_asignada && (
                          <div className="flex flex-wrap gap-1 justify-end max-w-[60%]">
                            {pMan.tarea_asignada.split(',').map((t: string, idx: number) => (
                              <span key={idx} className="px-2 py-0.5 rounded-full bg-pclr6 dark:bg-pdclr6 text-pclr6 dark:text-pdclr6 text-[0.8em] font-black uppercase tracking-wider">
                                {t.trim()}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex gap-4 text-[0.8em] text-pclr7">
                        {pMan.telefono && <span>📞 {pMan.telefono}</span>}
                        {pMan.email && <span>✉️ {pMan.email}</span>}
                      </div>
                    </div>
                  ))}
                  {partsManual.length === 0 && (
                    <p className="p-3 text-center text-pclr7 font-bold italic">No hay colaboradores externos agregados.</p>
                  )}
                </div>
              </div>

            </div>
          </div>

          {/* Paso 10: ¿Cuánto? */}
          <div className="p-2 bg-pclr3 dark:bg-pdclr3 border border-pclr13 dark:border-pdclr13 rounded-[1rem] shadow-sm space-y-2">
            <h4 className="font-bold uppercase text-[1.1em] text-pclr4 dark:text-pdclr4 flex items-center gap-2 border-b pb-2 border-pclr13 dark:border-pdclr13">
              <span className="w-6 h-6 rounded-full text-pclr12 text-[0.8em] flex items-center justify-center font-bold" style={{ backgroundColor: themePrimary }}>10</span>
              ¿Cuánto Presupuesto? (Desglose de Materiales)
            </h4>
            
            <div className="bg-pclr1 dark:bg-pdclr1 rounded-2xl border border-pclr13 dark:border-pdclr13 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[0.85em] font-bold text-pclr4 dark:text-pdclr4">
                  <thead>
                    <tr className="bg-pclr3 dark:bg-pdclr3 text-pclr7 uppercase text-[0.9em]">
                      <th className="p-3">Ítem / Material</th>
                      <th className="p-3 text-center">Tipo</th>
                      <th className="p-3 text-center">Fuente</th>
                      <th className="p-3">Actividad</th>
                      <th className="p-3 text-center">Cant.</th>
                      <th className="p-3 text-right">Unitario</th>
                      <th className="p-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-clr7 dark:divide-dclr7">
                    {presItems.map((item: PresupuestoItem, idx: number) => (
                      <tr key={idx}>
                        <td className="p-3">{item.descripcion || 'Sin descripción'}</td>
                        <td className="p-3 text-center">
                          <span className={`px-2 py-0.5 rounded text-[0.9em] uppercase ${item.tipo === 'ingreso' ? 'bg-pclr6 text-pclr12 dark:bg-pdclr6 dark:text-pdclr12' : 'bg-pclr10 text-pclr4 dark:text-pdclr4 dark:bg-pdclr10 dark:text-pdclr4'}`}>
                            {item.tipo}
                          </span>
                        </td>
                        <td className="p-3 text-center uppercase text-[0.8em]">{item.fuente}</td>
                        <td className="p-3">{item.actividad_nombre || '--'}</td>
                        <td className="p-3 text-center">{item.cantidad}</td>
                        <td className="p-3 text-right">${item.costo_unitario.toLocaleString()}</td>
                        <td className="p-3 text-right font-bold">${(item.cantidad * item.costo_unitario).toLocaleString()}</td>
                      </tr>
                    ))}
                    {presItems.length === 0 && (
                      <tr>
                        <td colSpan={7} className="p-2 text-center text-pclr7 italic">No hay ítems presupuestados.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Balances */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="p-4 rounded-2xl bg-pclr1 dark:bg-pdclr1 border border-pclr13 dark:border-pdclr13 flex flex-col justify-between">
                <span className="text-[0.8em] font-bold uppercase text-pclr7">Total Ingresos</span>
                <span className="text-xl font-bold text-pclr6">${totalIngresos.toLocaleString()}</span>
              </div>
              <div className="p-4 rounded-2xl bg-pclr1 dark:bg-pdclr1 border border-pclr13 dark:border-pdclr13 flex flex-col justify-between">
                <span className="text-[0.8em] font-bold uppercase text-pclr7">Total Gastos</span>
                <span className="text-xl font-bold text-pclr4 dark:text-pdclr4">${totalGastos.toLocaleString()}</span>
              </div>
              <div className="p-4 rounded-2xl bg-pclr1 dark:bg-pdclr1 border border-pclr13 dark:border-pdclr13 flex flex-col justify-between">
                <span className="text-[0.8em] font-bold uppercase text-pclr7">Balance Estimado</span>
                <span className={`text-xl font-bold ${balance >= 0 ? 'text-pclr6' : 'text-pclr4 dark:text-pdclr4'}`}>
                  ${balance.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Paso 11: ¿Con Qué? */}
          <div className="p-2 bg-pclr3 dark:bg-pdclr3 border border-pclr13 dark:border-pdclr13 rounded-[1rem] shadow-sm space-y-2">
            <h4 className="font-bold uppercase text-[1.1em] text-pclr4 dark:text-pdclr4 flex items-center gap-2 border-b border-pclr13 dark:border-pdclr13">
              <span className="w-6 h-6 rounded-full text-pclr12 text-[0.8em] flex items-center justify-center font-bold" style={{ backgroundColor: themePrimary }}>11</span>
              ¿Con qué Financiamiento?
            </h4>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {finItems.map((item: FinanciamientoItem, idx: number) => (
                <div key={idx} className="p-4 bg-pclr1 dark:bg-pdclr1 rounded-2xl border border-pclr13 dark:border-pdclr13 flex flex-col justify-between">
                  <div>
                    <span className="text-[0.8em] font-bold uppercase text-pclr7 block mb-1">Financiamiento #{idx + 1}</span>
                    <h5 className="font-bold uppercase text-[1em] text-pclr4 dark:text-pdclr4 mb-1">{item.nombre || '(Sin Nombre)'}</h5>
                    <div className="space-y-1 text-[0.8em] font-bold text-pclr4 dark:text-pdclr4 mt-2">
                      <p>📍 Lugar: {item.lugar || '--'}</p>
                      <p>🛠️ Recursos: {item.recursos || '--'}</p>
                    </div>
                  </div>
                  {item.fecha && (
                    <div className="mt-3 pt-3 border-t border-pclr13 dark:border-pdclr13 text-[0.8em] font-bold text-pclr4 dark:text-pdclr4 uppercase">
                      📅 Fecha Estimada: {item.fecha}
                    </div>
                  )}
                </div>
              ))}
              {finItems.length === 0 && (
                <p className="col-span-full text-center py-6 text-pclr7 font-bold italic">No hay actividades de financiamiento agregadas.</p>
              )}
            </div>
          </div>

          {/* Paso 12: ¿Cómo lo hicimos? (Evaluación) */}
          {(p.fase === 'completado' || Object.keys(evals).length > 0) && (
            <div className="p-2 bg-pclr6 dark:bg-pdclr6 border-2 border-pclr6 rounded-[1rem] shadow-sm space-y-2">
              <h4 className="font-bold uppercase text-[1.1em] text-pclr6 dark:text-pdclr6 flex items-center gap-2 border-b border-pclr6">
                <span className="w-6 h-6 rounded-full bg-pclr6 text-pclr12 text-[0.8em] flex items-center justify-center font-bold">12</span>
                ¿Cómo lo hicimos? (Evaluación de Actividades)
              </h4>
              
              <div className="space-y-4">
                {Object.entries(evals).map(([name, comment], idx: number) => (
                  <div key={idx} className="p-4 bg-pclr1 dark:bg-pdclr1 rounded-[1rem] border border-pclr13 dark:border-pdclr13 space-y-1">
                    <span className="text-[0.8em] font-bold uppercase" style={{ color: themePrimary }}>{name}</span>
                    <p className="text-[0.85em] font-bold text-pclr4 dark:text-pdclr4 italic">
                      "{String(comment) || 'Sin comentarios.'}"
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

      </div>
    )
  }

  // --- Render General ---
  return (
    <div className="space-y-4">
      {/* Carga del Wizard de Proyectos */}
      <DashModProyectoWizard 
        isOpen={isWizardOpen}
        onClose={() => { 
          setIsWizardOpen(false); 
          setWizardProyecto(null); 
          if (selectedProjectSheet) {
            refreshSelectedProjectSheet(selectedProjectSheet.id)
          }
        }}
        perfil={perfil}
        proyecto={wizardProyecto}
        esGrupal={wizardEsGrupal}
        initialStep={wizardInitialStep}
        onSuccess={() => {
          if (isClan) fetchClanProgresion()
          else if (isAvanzada) fetchAvanzadaProgresion()
        }}
      />

      {/* Modal de Evaluación de Objetivo (1 a 8) */}
      {showObjEvalModal && activeObjForEval && (() => {
        const objText = activeObjForEval.texto_infantil || activeObjForEval.texto_terminal;
        const areaId = activeObjForEval.area_id;
        const areaObj = areas.find(a => a.id === areaId);
        const areaName = areaObj ? areaObj.nombre : 'Área de Desarrollo';

        const handleSaveEval = async () => {
          if (tempEvalValue === null) {
            toast.warning('Por favor, selecciona una calificación del 1 al 8.');
            return;
          }
          if (evalModalRole === 'self') {
            await handleSelfEvalValue(activeObjForEval.id, tempEvalValue);
          } else if (evalModalRole === 'parent') {
            await handleParentEvalValue(activeObjForEval.id, tempEvalValue);
          } else {
            await handleLeaderEvalValue(activeObjForEval.id, tempEvalValue);
          }
          setShowObjEvalModal(false);
          setActiveObjForEval(null);
          setTempEvalValue(null);
        };

        return (
          <div className="fixed inset-0 z-[999] flex items-center justify-center p-2 bg-pclr2 dark:bg-pdclr2 backdrop-blur-md animate-in fade-in duration-300">
            <div className="bg-pclr1 dark:bg-pdclr1 w-full max-w-2xl rounded-[1rem] shadow-2xl overflow-hidden border-4 border-pclr1 dark:border-pdclr1 animate-in zoom-in duration-300 flex flex-col max-h-[90vh]">
              
              <div className="p-4 pb-3 space-y-2 border-b border-pclr13 dark:border-pdclr13">
                <span className="text-[0.8em] font-black uppercase tracking-wider text-pclr4 dark:text-pdclr4 block">
                  {evalModalRole === 'self' ? 'Autoevaluación de Objetivo' : evalModalRole === 'parent' ? 'Evaluación de Apoderado' : `Evaluando a ${perfil.nombres}`}
                </span>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 rounded-full text-[0.8em] font-bold uppercase">
                    {areaName}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-pclr4 dark:text-pdclr4 leading-tight mt-1">
                  {objText}
                </h3>
                
                <p className="text-[0.8em] text-pclr7 italic">
                  {isOwner 
                    ? `Selecciona el nivel que mejor represente tu desarrollo en esta ${termObjSingular}.`
                    : `Evalúa el desarrollo de esta ${termObjSingular} para el beneficiario.`}
                </p>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-2.5 custom-scrollbar">
                <div className="grid grid-cols-1 gap-2">
                  {EVAL_SCALE.map((step) => {
                    const label = step.label.replace(/{term}/g, termObjSingular);
                    const isSelected = tempEvalValue === step.value;
                    
                    return (
                      <button
                        key={step.value}
                        type="button"
                        onClick={() => setTempEvalValue(step.value)}
                        className={`p-3 text-left text-[0.95em] rounded-xl border-2 transition-all flex items-center gap-3 ${
                          isSelected 
                            ? 'bg-pclr10 dark:bg-pdclr10 border-pclr14 dark:border-pdclr14 text-pclr12 dark:text-pdclr12 shadow-md scale-[1.01]' 
                            : 'bg-pclr1 dark:bg-pdclr1 border-pclr13 dark:border-pdclr13 text-pclr4 dark:text-pdclr4 hover:border-pclr10/50 hover:bg-pclr2 dark:hover:bg-pdclr2'
                        }`}
                      >
                        <span className={`w-7 h-7 rounded-full flex items-center justify-center font-black shrink-0 text-[0.9em] ${
                          isSelected ? 'bg-pclr12 text-pclr10 font-black shadow-sm' : 'bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 border border-pclr13 dark:border-pdclr13'
                        }`}>
                          {step.value}
                        </span>
                        <span className="font-bold leading-snug">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-4 border-t border-pclr13 dark:border-pdclr13 flex gap-3 bg-pclr3 dark:bg-pdclr3 shrink-0">
                <button 
                  type="button"
                  onClick={() => {
                    setShowObjEvalModal(false);
                    setActiveObjForEval(null);
                    setTempEvalValue(null);
                  }}
                  className="flex-1 py-3 bg-pclr1 dark:bg-pdclr1 text-pclr4 dark:text-pdclr4 border border-pclr13 dark:border-pdclr13 text-[0.85em] font-black uppercase tracking-wider rounded-xl shadow-sm hover:bg-pclr2 dark:hover:bg-pdclr2 transition-all"
                >
                  Cancelar
                </button>
                <button 
                  type="button"
                  onClick={handleSaveEval}
                  disabled={tempEvalValue === null}
                  className="flex-[2] py-3 bg-pclr10 dark:bg-pdclr10 text-pclr12 dark:text-pdclr12 text-[0.85em] font-black uppercase rounded-xl shadow-lg hover:brightness-110 active:scale-95 transition-all tracking-wider disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  🚀 Guardar Evaluación
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Modal de Crear Ceremonia */}
      {cer.activeCeremonyType && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 w-full max-w-lg rounded-[2rem] shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in duration-200">
            <div className="p-6 border-b border-gray-200 dark:border-zinc-800 flex justify-between items-center bg-gray-50 dark:bg-zinc-900/50">
              <h3 className="font-extrabold uppercase text-[1.25em] text-gray-900 dark:text-zinc-100">
                {cer.activeCeremonyType === 'etapa' ? '🎖️ Entregar Insignia Etapa' : cer.activeCeremonyType === 'promesa' ? '🕯️ Registrar Promesa' : '👣 Registrar Paso'}
              </h3>
              <button 
                onClick={() => cer.setActiveCeremonyType(null)} 
                className="text-gray-400 hover:text-gray-700 dark:hover:text-zinc-200 font-black text-xl cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-[0.9em]">
              {cer.activeCeremonyType === 'etapa' ? (
                <div>
                  <label className="block font-extrabold uppercase text-[0.8em] tracking-wider text-gray-700 dark:text-zinc-300 mb-1.5 ml-0.5">Nombre de la Etapa</label>
                  <select
                    value={cer.cNombreHito}
                    onChange={(e) => cer.setCNombreHito(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-zinc-800/80 border border-gray-300 dark:border-zinc-700 p-3 rounded-xl font-bold uppercase tracking-tight text-gray-900 dark:text-zinc-100 cursor-pointer outline-none focus:ring-2 focus:ring-[#cb3327] transition-all"
                  >
                    <option value="" className="bg-white dark:bg-zinc-900 text-gray-900 dark:text-zinc-100">Selecciona etapa...</option>
                    {cer.getStageOptionsForDropdown().map(opt => (
                      <option key={opt} value={opt} className="bg-white dark:bg-zinc-900 text-gray-900 dark:text-zinc-100">{opt}</option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block font-extrabold uppercase text-[0.8em] tracking-wider text-gray-700 dark:text-zinc-300 mb-1.5 ml-0.5">Nombre del Hito</label>
                  <input
                    type="text"
                    value={cer.cNombreHito}
                    disabled
                    className="w-full bg-gray-100 dark:bg-zinc-800/50 border border-gray-300 dark:border-zinc-700 p-3 rounded-xl font-bold uppercase text-gray-800 dark:text-zinc-200 cursor-not-allowed opacity-90 outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block font-extrabold uppercase text-[0.8em] tracking-wider text-gray-700 dark:text-zinc-300 mb-1.5 ml-0.5">Campamento (Opcional)</label>
                <input
                  type="text"
                  value={cer.cCampamento}
                  onChange={(e) => cer.setCCampamento(e.target.value)}
                  placeholder="Ej: Campamento de Verano Picarquín"
                  className="w-full bg-gray-50 dark:bg-zinc-800/80 border border-gray-300 dark:border-zinc-700 p-3 rounded-xl font-bold text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500 outline-none focus:ring-2 focus:ring-[#cb3327] transition-all"
                />
              </div>

              <div>
                <label className="block font-extrabold uppercase text-[0.8em] tracking-wider text-gray-700 dark:text-zinc-300 mb-1.5 ml-0.5">Lugar (Opcional)</label>
                <input
                  type="text"
                  value={cer.cLugar}
                  onChange={(e) => cer.setCLugar(e.target.value)}
                  placeholder="Ej: Local de Grupo o Picarquín"
                  className="w-full bg-gray-50 dark:bg-zinc-800/80 border border-gray-300 dark:border-zinc-700 p-3 rounded-xl font-bold text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500 outline-none focus:ring-2 focus:ring-[#cb3327] transition-all"
                />
              </div>

              <div>
                <label className="block font-extrabold uppercase text-[0.8em] tracking-wider text-gray-700 dark:text-zinc-300 mb-1.5 ml-0.5">Fecha</label>
                <input
                  type="date"
                  value={cer.cFecha}
                  onChange={(e) => cer.setCFecha(e.target.value)}
                  className="w-full bg-gray-50 dark:bg-zinc-800/80 border border-gray-300 dark:border-zinc-700 p-3 rounded-xl font-bold text-gray-900 dark:text-zinc-100 cursor-pointer outline-none focus:ring-2 focus:ring-[#cb3327] transition-all"
                />
              </div>

              {cer.activeCeremonyType === 'promesa' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-extrabold uppercase text-[0.8em] tracking-wider text-gray-700 dark:text-zinc-300 mb-1.5 ml-0.5">Padrino</label>
                    <select
                      value={cer.cPadrinoId}
                      onChange={(e) => cer.setCPadrinoId(e.target.value)}
                      className="w-full bg-gray-50 dark:bg-zinc-800/80 border border-gray-300 dark:border-zinc-700 p-3 rounded-xl font-bold text-gray-900 dark:text-zinc-100 cursor-pointer outline-none focus:ring-2 focus:ring-[#cb3327] transition-all"
                    >
                      <option value="" className="bg-white dark:bg-zinc-900 text-gray-900 dark:text-zinc-100">Ninguno...</option>
                      {cer.availablePadrinos.map(p => (
                        <option key={p.id} value={p.id} className="bg-white dark:bg-zinc-900 text-gray-900 dark:text-zinc-100">{p.nombres} {p.apellidos}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-extrabold uppercase text-[0.8em] tracking-wider text-gray-700 dark:text-zinc-300 mb-1.5 ml-0.5">Madrina</label>
                    <select
                      value={cer.cMadrinaId}
                      onChange={(e) => cer.setCMadrinaId(e.target.value)}
                      className="w-full bg-gray-50 dark:bg-zinc-800/80 border border-gray-300 dark:border-zinc-700 p-3 rounded-xl font-bold text-gray-900 dark:text-zinc-100 cursor-pointer outline-none focus:ring-2 focus:ring-[#cb3327] transition-all"
                    >
                      <option value="" className="bg-white dark:bg-zinc-900 text-gray-900 dark:text-zinc-100">Ninguna...</option>
                      {cer.availablePadrinos.map(p => (
                        <option key={p.id} value={p.id} className="bg-white dark:bg-zinc-900 text-gray-900 dark:text-zinc-100">{p.nombres} {p.apellidos}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label className="block font-extrabold uppercase text-[0.8em] tracking-wider text-gray-700 dark:text-zinc-300 mb-1.5 ml-0.5">Fotografía del Momento</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => cer.setCFotoFile(e.target.files?.[0] || null)}
                  className="w-full file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-[0.8em] file:font-black file:uppercase file:bg-gray-200 dark:file:bg-zinc-700 file:text-gray-900 dark:file:text-zinc-100 hover:file:bg-gray-300 dark:hover:file:bg-zinc-600 cursor-pointer font-bold text-gray-700 dark:text-zinc-300"
                />
              </div>

              {cer.activeCeremonyType === 'paso' && (
                <div className="p-3.5 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 rounded-2xl text-blue-900 dark:text-blue-200 font-bold text-[0.85em] leading-relaxed shadow-xs flex items-start gap-2.5">
                  <span className="text-xl shrink-0 leading-none">💡</span>
                  <span>
                    Al confirmar el paso, se cambiará automáticamente al beneficiario a su siguiente unidad y rol en la base de datos, y se enviará una notificación a sus pares para que dejen sus despedidas.
                  </span>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-gray-200 dark:border-zinc-800 flex gap-3 bg-gray-50 dark:bg-zinc-900/50 shrink-0">
              <button 
                type="button"
                onClick={() => cer.setActiveCeremonyType(null)} 
                disabled={cer.cLoading}
                className="flex-1 py-3 text-[0.8em] font-black uppercase tracking-wider text-gray-600 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-100 transition-all disabled:opacity-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button 
                type="button"
                onClick={cer.handleSaveCeremonia}
                disabled={cer.cLoading || (cer.activeCeremonyType === 'etapa' && !cer.cNombreHito)}
                className="flex-[2] py-3 bg-[#2c3e50] hover:bg-[#1a252f] dark:bg-zinc-800 dark:hover:bg-zinc-700 text-white text-[0.8em] font-black uppercase rounded-xl shadow-lg hover:brightness-110 active:scale-95 transition-all tracking-wider disabled:opacity-50 cursor-pointer"
              >
                {cer.cLoading ? 'Guardando...' : '🏆 Registrar Ceremonia'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal para dejar Mensaje (por url de notificación) */}
      {cer.activeCeremonyForMessage && (
        <div className="fixed inset-0 bg-pclr2 dark:bg-pdclr2 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-pclr1 dark:bg-pdclr1 border dark:border-pclr1 w-full max-w-md rounded-[2rem] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in duration-200">
            <div className="p-6 border-b border-pclr13 dark:border-pdclr13 flex justify-between items-center bg-pclr3 dark:bg-pdclr3">
              <h3 className="font-extrabold uppercase text-[1.1em] text-pclr4 dark:text-pdclr4">
                💬 Escribir Mensaje Scout
              </h3>
              <button 
                onClick={cer.handleCloseMessageModal} 
                className="text-pclr7 hover:text-pclr4 dark:hover:text-pdclr4 dark:text-pdclr4 dark:hover:text-pclr12 font-black text-xl"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 text-[0.9em]">
              <p className="font-bold text-pclr4 dark:text-pdclr4">
                Deja tus palabras para <span className="text-pclr4 dark:text-pdclr4 uppercase font-extrabold">{cer.activeCeremonyForMessage.perfil?.nombres} {cer.activeCeremonyForMessage.perfil?.apellidos}</span> en su ceremonia de <span className="text-pclr4 dark:text-pdclr4 font-extrabold uppercase">{cer.activeCeremonyForMessage.nombre_hito}</span>:
              </p>
              <textarea
                value={cer.farewellMessageText}
                onChange={(e) => cer.setFarewellMessageText(e.target.value)}
                placeholder="Escribe tus mejores deseos, anécdotas o felicitaciones aquí..."
                rows={4}
                className="w-full bg-pclr3 dark:bg-pdclr3 border dark:border-pclr1 p-3 rounded-xl font-bold text-pclr4 dark:text-pdclr4 placeholder-clr3"
              />
            </div>

            <div className="p-4 border-t border-pclr13 dark:border-pdclr13 flex gap-3 bg-pclr3 dark:bg-pdclr3 shrink-0">
              <button 
                type="button"
                onClick={cer.handleCloseMessageModal}
                className="flex-1 py-3 text-[0.8em] font-black uppercase tracking-wider text-pclr7 hover:text-pclr4 dark:hover:text-pdclr4 dark:text-pdclr4 transition-all"
              >
                Cancelar
              </button>
              <button 
                type="button"
                onClick={cer.handleSaveCeremonyMessage}
                disabled={!cer.farewellMessageText.trim()}
                className="flex-[2] py-3 bg-pclr10 dark:bg-pdclr10 text-pclr12 dark:text-pdclr12 text-[0.8em] font-black uppercase rounded-xl shadow-lg hover:brightness-110 active:scale-95 transition-all tracking-wider disabled:opacity-50 cursor-pointer"
              >
                🚀 Enviar Mensaje
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Informe de Paso (Transition report) */}
      {cer.viewingReportCeremony && (
        <div className="fixed inset-0 bg-pclr2 dark:bg-pdclr2 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-pclr1 dark:bg-pdclr1 border dark:border-pclr1 w-full max-w-xl rounded-[2rem] shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in duration-200">
            <div className="p-6 border-b border-pclr13 dark:border-pdclr13 flex justify-between items-center bg-pclr3 dark:bg-pdclr3">
              <div>
                <h3 className="font-extrabold uppercase text-[1.25em] text-pclr4 dark:text-pdclr4 leading-none">
                  📄 Informe de Hitos y Logros de Paso
                </h3>
                <p className="text-[0.8em] font-bold text-pclr7 uppercase mt-1">
                  Beneficiario: {perfil.nombres} {perfil.apellidos}
                </p>
              </div>
              <button 
                onClick={() => cer.setViewingReportCeremony(null)} 
                className="text-pclr7 hover:text-pclr4 dark:hover:text-pdclr4 dark:text-pdclr4 dark:hover:text-pclr12 font-black text-xl"
              >
                ✕
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 text-[0.9em]">
              <div className="p-4 bg-blue-50 dark:bg-blue-950/40 rounded-2xl border border-blue-200 dark:border-blue-800/60 text-blue-900 dark:text-blue-200 font-bold uppercase text-[0.8em] flex justify-between items-center shadow-xs">
                <span>Unidad de Origen: {cer.viewingReportCeremony.unidad_origen?.nombre || 'Origen'}</span>
                <span>➡️</span>
                <span>Unidad de Destino: {cer.viewingReportCeremony.unidad_destino?.nombre || 'Destino'}</span>
              </div>

              {/* Radar snapshot briefing */}
              <div>
                <h4 className="font-extrabold uppercase text-pclr7 border-b pb-2 mb-3">📊 Nivel de Desarrollo Alcanzado</h4>
                {cer.viewingReportCeremony.radar_snapshot && Array.isArray(cer.viewingReportCeremony.radar_snapshot) ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {cer.viewingReportCeremony.radar_snapshot.map((item: RadarSnapshotItem) => {
                      const score = item.Dirigente || item.Autoevaluacion || 0;
                      return (
                        <div key={item.subject} className="p-3 bg-pclr3 dark:bg-pdclr3 rounded-xl border dark:border-pclr1 flex justify-between items-center">
                          <span className="font-bold text-[0.9em]">{item.subject}</span>
                          <span className="font-black text-pclr4 dark:text-pdclr4 text-[1em]">{score} / 8</span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-pclr7 italic">No hay snapshot de radar grabado para esta ceremonia.</p>
                )}
              </div>

              {/* Achieved objectives */}
              <div>
                <h4 className="font-extrabold uppercase text-pclr7 border-b pb-2 mb-3">🎯 Objetivos y Desafíos Completados</h4>
                {(() => {
                  const achieved = cer.reportObjectives.filter(obj => {
                    const av = cer.reportAvances.find(a => a.objetivo_id === obj.id);
                    return av && (av.valor_dirigente != null && av.valor_dirigente >= 6 || av.estado === 'logrado');
                  });
                  return achieved.length > 0 ? (
                    <ul className="space-y-2">
                      {achieved.map(obj => (
                        <li key={obj.id} className="p-3 bg-pclr3 dark:bg-pdclr3 rounded-xl border dark:border-pclr1 text-[0.85em] font-medium leading-relaxed">
                          ✅ {obj.texto_infantil || obj.texto_terminal}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-pclr7 italic">No se registraron objetivos completados en esta etapa.</p>
                  );
                })()}
              </div>
            </div>

            <div className="p-4 border-t border-pclr13 dark:border-pdclr13 flex bg-pclr3 dark:bg-pdclr3 shrink-0">
              <button 
                type="button"
                onClick={() => cer.setViewingReportCeremony(null)} 
                className="w-full py-3 bg-pclr1 dark:bg-pdclr1 text-pclr4 dark:text-pdclr4 border border-pclr13 dark:border-pdclr13 text-[0.85em] font-black uppercase rounded-xl shadow-sm hover:bg-pclr10 hover:text-pclr12 active:scale-95 transition-all tracking-wider cursor-pointer"
              >
                Cerrar Informe
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Captura de Firma Digital (Especialidades) */}
      <DashModFirmaDigital
        isOpen={esp.showSignatureModal}
        onClose={() => { esp.setShowSignatureModal(false); esp.setSigModalType(null); }}
        title={esp.sigModalType === 'monitor' ? '✍️ Firma del Monitor' : '✍️ Firma del Dirigente'}
        description={esp.sigModalType === 'monitor' 
          ? 'Dibuja tu firma a continuación para autorizar la aprobación técnica de esta especialidad.' 
          : 'Dibuja tu firma a continuación para confirmar la finalización y agendamiento de esta especialidad.'}
        onConfirm={async (signature) => {
          const targetId = esp.sigModalTargetId;
          const modalType = esp.sigModalType;
          // Cerrar modal
          esp.setShowSignatureModal(false);
          esp.setSigModalType(null);
          
          // Ejecutar la acción respectiva
          if (modalType === 'monitor') {
            await esp.handleMonitorApproveSpecialty(targetId, signature);
          } else {
            const ep = esp.especialidadesPersonales.find((item: EspecialidadPersonal) => item.id === targetId);
            if (ep) {
              await esp.handleFinalizeSpecialty(ep, signature);
            }
          }
        }}
      />

      {loading ? (
        <div className="p-10 text-center opacity-50 uppercase tracking-widest text-[0.8em]">Cargando Progresión Personal...</div>
      ) : selectedProjectSheet ? (
        renderProjectSheet()
      ) : isClan ? (
        renderCaminanteProgression()
      ) : isAvanzada ? (
        renderPioneroProgression()
      ) : (
        renderDefaultProgression()
      )}
    </div>
  )
});

export default DashmodProgresion;
