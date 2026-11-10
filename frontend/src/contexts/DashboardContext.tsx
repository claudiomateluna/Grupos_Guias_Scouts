'use client'
import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react'
import { supabase } from '@/lib/supabase'
import { fetchDashboardData } from '@/services/dashboardService'
import { db } from '@/lib/db'
import { isDirectivo, isNNJ, isAdmin, canSeeTreasury, canActionTreasury } from '@/lib/roles'
import type { Perfil, Unidad } from '@/types'

interface DashboardContextType {
  // Core data
  perfil: Perfil | null
  loading: boolean
  unidades: Unidad[]
  roles: Array<{ id: number; name: string }>
  miembrosUnidad: Perfil[]
  pupilos: Perfil[]
  
  // Multi-unidad (Dirigentes, Guiadoras y Admins)
  unidadesAsignadas: Unidad[]
  unidadActiva: Unidad | null
  setUnidadActiva: (u: Unidad | null) => void

  // Permissions
  directivo: boolean
  nnj: boolean
  canSeeUnits: boolean
  canSeeTeso: boolean
  canActionTeso: boolean
  
  // Actions
  fetchProfile: () => Promise<void>
  lastSyncTime: string | null
}

const DashboardContext = createContext<DashboardContextType | null>(null)

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [loading, setLoading] = useState(true)
  const [unidades, setUnidades] = useState<Unidad[]>([])
  const [roles, setRoles] = useState<Array<{ id: number; name: string }>>([])
  const [miembrosUnidad, setMiembrosUnidad] = useState<Perfil[]>([])
  const [pupilos, setPupilos] = useState<Perfil[]>([])
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null)
  const [unidadActiva, setUnidadActiva] = useState<Unidad | null>(null)

  const directivo = perfil ? isDirectivo(perfil) : false
  const nnj = perfil ? isNNJ(perfil) : false
  const canSeeUnits = directivo
  const canSeeTeso = perfil ? canSeeTreasury(perfil) : false
  const canActionTeso = perfil ? canActionTreasury(perfil) : false

  // Calcular unidadesAsignadas según el rol del usuario
  const unidadesAsignadas = useMemo(() => {
    if (!perfil) return []
    // Admin (1): acceso a todas las unidades del grupo
    if (isAdmin(perfil) || perfil.rol_id === 1) {
      return unidades
    }
    // Dirigente (2) y Guiadora (3): Multi-unidad permitida
    if (perfil.rol_id === 2 || perfil.rol_id === 3) {
      const idsAsignados = new Set<number>()
      if (perfil.unidad_id) idsAsignados.add(perfil.unidad_id)
      perfil.perfiles_unidades?.forEach(pu => idsAsignados.add(pu.unidad_id))
      return unidades.filter(u => idsAsignados.has(u.id))
    }
    // NNJ y Apoderados: Estrictamente su única unidad asignada
    if (perfil.unidad_id) {
      return unidades.filter(u => u.id === perfil.unidad_id)
    }
    return []
  }, [perfil, unidades])

  // Sincronizar unidadActiva cuando cambian las unidades asignadas
  useEffect(() => {
    if (unidadesAsignadas.length === 0) {
      if (unidadActiva) setUnidadActiva(null)
      return
    }
    if (!unidadActiva || !unidadesAsignadas.some(u => u.id === unidadActiva.id)) {
      const principal = unidadesAsignadas.find(u => u.id === perfil?.unidad_id) || unidadesAsignadas[0]
      setUnidadActiva(principal)
    }
  }, [unidadesAsignadas, perfil?.unidad_id, unidadActiva])

  // Sincronizar miembrosUnidad reactivamente cuando cambia unidadActiva para dirigentes y guiadoras
  useEffect(() => {
    let isCancelled = false
    async function loadMembersForActiveUnit() {
      if (!unidadActiva || !directivo) return
      try {
        const { data: u } = await supabase
          .from('perfiles')
          .select('*, roles(name), unidades(nombre, colores, logo_unidad_url, logo_rama_url), contactos_emergencia(*), apoderado:apoderado_id(id, nombres, apellidos, telefono, email)')
          .eq('unidad_id', unidadActiva.id)
          .order('nombres')

        if (u && !isCancelled) {
          setMiembrosUnidad(u as Perfil[])
          return
        }
      } catch (err) {
        console.warn('Fallo online al cargar miembros de unidad activa, probando offline...', err)
      }

      // Fallback IndexedDB (offline)
      if (!isCancelled) {
        try {
          const localMembers = await db.perfiles.where('unidad_id').equals(unidadActiva.id).toArray()
          if (localMembers.length > 0 && !isCancelled) {
            setMiembrosUnidad(localMembers as Perfil[])
          }
        } catch (e) {
          console.warn('Error al leer de Dexie para unidad activa:', e)
        }
      }
    }

    loadMembersForActiveUnit()
    return () => { isCancelled = true }
  }, [unidadActiva?.id, directivo])

  const fetchProfile = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const user = session?.user
      if (!user) { window.location.href = '/login'; return }

      const data = await fetchDashboardData(user.id)
      if (!data.perfil) {
        console.warn('Perfil no encontrado en este proyecto. Cerrando sesión...')
        await supabase.auth.signOut()
        window.location.href = '/login'
        return
      }
      setPerfil(data.perfil)
      setUnidades(data.unidades)
      setRoles(data.roles)
      setMiembrosUnidad(data.miembrosUnidad)
      setPupilos(data.pupilos)
      setLastSyncTime(new Date().toISOString())
    } catch (err) {
      console.warn('Error fetching profile:', err)
      // Fallback a IndexedDB estrictamente cuando el navegador está sin conexión (offline genuino)
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        const { data: { session } } = await supabase.auth.getSession()
        if (session?.user) {
          const localPerfil = await db.perfiles.get(session.user.id)
          if (localPerfil) setPerfil(localPerfil as Perfil)
        }
      } else {
        await supabase.auth.signOut()
        window.location.href = '/login'
        return
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchProfile()
  }, [fetchProfile])

  return (
    <DashboardContext.Provider value={{
      perfil,
      loading,
      unidades,
      roles,
      miembrosUnidad,
      pupilos,
      unidadesAsignadas,
      unidadActiva,
      setUnidadActiva,
      directivo,
      nnj,
      canSeeUnits,
      canSeeTeso,
      canActionTeso,
      fetchProfile,
      lastSyncTime,
    }}>
      {children}
    </DashboardContext.Provider>
  )
}

export function useDashboardContext() {
  const ctx = useContext(DashboardContext)
  if (!ctx) throw new Error('useDashboardContext must be used within DashboardProvider')
  return ctx
}
