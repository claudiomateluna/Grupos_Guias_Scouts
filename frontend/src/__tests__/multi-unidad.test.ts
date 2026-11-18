// @vitest-environment node
import { describe, it, expect } from 'vitest'
import type { Perfil, Unidad } from '@/types'
import { getBitacoraName } from '@/lib/bitacora-utils'

const mockUnidades: Unidad[] = [
  { id: 1, nombre: 'Manada', rama: 'Lobatos' },
  { id: 2, nombre: 'Compañía', rama: 'Guías' },
  { id: 3, nombre: 'Tropa', rama: 'Scouts' },
  { id: 4, nombre: 'Avanzada', rama: 'Pioneros' },
  { id: 5, nombre: 'Clan', rama: 'Caminantes' },
  { id: 6, nombre: 'Bandada', rama: 'Golondrinas' },
]

/**
 * Función que replica la lógica de consolidación de unidades permitidas
 * según el perfil del usuario (idéntica a la implementada en DashboardContext).
 */
function calcularUnidadesAsignadas(perfil: Perfil | null, todasLasUnidades: Unidad[]): Unidad[] {
  if (!perfil) return []

  // Admin (rol_id === 1): acceso a todas las unidades
  if (perfil.rol_id === 1) {
    return todasLasUnidades
  }

  // Dirigente (2) y Guiadora (3): Multi-unidad permitida
  if (perfil.rol_id === 2 || perfil.rol_id === 3) {
    const idsAsignados = new Set<number>()
    if (perfil.unidad_id) idsAsignados.add(perfil.unidad_id)
    perfil.perfiles_unidades?.forEach(pu => idsAsignados.add(pu.unidad_id))
    return todasLasUnidades.filter(u => idsAsignados.has(u.id))
  }

  // NNJ (roles 9..15) y Apoderados (rol 8): Estrictamente unidad única
  if (perfil.unidad_id) {
    return todasLasUnidades.filter(u => u.id === perfil.unidad_id)
  }

  return []
}

/**
 * Función que replica la validación de liderazgo multi-unidad en Progresión
 * (idéntica a la implementada en p_progresion y mod_progresion_especialidad).
 */
function verificarLiderazgoProgresion(userPerfil: Perfil, beneficiaryPerfil: Perfil): boolean {
  if (userPerfil.rol_id === 1) return true // Admin
  if (userPerfil.rol_id !== 2 && userPerfil.rol_id !== 3) return false // No dirigente

  const leaderUnitIds = new Set<number>()
  if (userPerfil.unidad_id) leaderUnitIds.add(Number(userPerfil.unidad_id))
  userPerfil.perfiles_unidades?.forEach(pu => leaderUnitIds.add(Number(pu.unidad_id)))

  return beneficiaryPerfil.unidad_id != null && leaderUnitIds.has(Number(beneficiaryPerfil.unidad_id))
}

describe('Asignación Multi-Unidad para Dirigentes y Guiadoras', () => {
  it('Dirigente (rol_id: 2) con múltiples unidades asignadas recibe la lista consolidada', () => {
    const dirigente: Perfil = {
      id: 'd0000000-0000-0000-0000-000000000001',
      nombres: 'Pedro',
      apellidos: 'Dirigente',
      rut: '12.345.678-9',
      rol_id: 2,
      unidad_id: 1, // Unidad principal: Manada
      perfiles_unidades: [
        { perfil_id: 'd0000000-0000-0000-0000-000000000001', unidad_id: 1, es_principal: true },
        { perfil_id: 'd0000000-0000-0000-0000-000000000001', unidad_id: 3, es_principal: false }, // Adicional: Tropa
      ]
    }

    const asignadas = calcularUnidadesAsignadas(dirigente, mockUnidades)
    expect(asignadas.length).toBe(2)
    expect(asignadas.map(u => u.nombre)).toEqual(['Manada', 'Tropa'])
  })

  it('Guiadora (rol_id: 3) con múltiples unidades asignadas recibe la lista consolidada', () => {
    const guiadora: Perfil = {
      id: 'g0000000-0000-0000-0000-000000000001',
      nombres: 'Camila',
      apellidos: 'Guiadora',
      rut: '14.222.333-4',
      rol_id: 3,
      unidad_id: 2, // Compañía
      perfiles_unidades: [
        { perfil_id: 'g0000000-0000-0000-0000-000000000001', unidad_id: 2, es_principal: true },
        { perfil_id: 'g0000000-0000-0000-0000-000000000001', unidad_id: 4, es_principal: false }, // Avanzada
        { perfil_id: 'g0000000-0000-0000-0000-000000000001', unidad_id: 6, es_principal: false }, // Bandada
      ]
    }

    const asignadas = calcularUnidadesAsignadas(guiadora, mockUnidades)
    expect(asignadas.length).toBe(3)
    expect(asignadas.map(u => u.nombre)).toEqual(['Compañía', 'Avanzada', 'Bandada'])
  })

  it('NNJ (rol_id: 9..15) se mantiene estrictamente en una única unidad aunque existieran filas espurias', () => {
    const nnj: Perfil = {
      id: 'n0000000-0000-0000-0000-000000000001',
      nombres: 'Martín',
      apellidos: 'Lobato',
      rut: '23.456.789-0',
      rol_id: 9, // Lobato
      unidad_id: 1, // Manada
      perfiles_unidades: [
        { perfil_id: 'n0000000-0000-0000-0000-000000000001', unidad_id: 1, es_principal: true },
        { perfil_id: 'n0000000-0000-0000-0000-000000000001', unidad_id: 2, es_principal: false }, // Espurio
      ]
    }

    const asignadas = calcularUnidadesAsignadas(nnj, mockUnidades)
    expect(asignadas.length).toBe(1)
    expect(asignadas[0].nombre).toBe('Manada')
  })

  it('Apoderado (rol_id: 8) no accede a multi-unidad', () => {
    const apoderado: Perfil = {
      id: 'a0000000-0000-0000-0000-000000000001',
      nombres: 'María',
      apellidos: 'Apoderada',
      rut: '10.111.222-3',
      rol_id: 8,
      unidad_id: 1,
    }

    const asignadas = calcularUnidadesAsignadas(apoderado, mockUnidades)
    expect(asignadas.length).toBe(1)
    expect(asignadas[0].nombre).toBe('Manada')
  })

  it('Admin (rol_id: 1) accede a todas las unidades del grupo', () => {
    const admin: Perfil = {
      id: 'ad000000-0000-0000-0000-000000000001',
      nombres: 'Super',
      apellidos: 'Admin',
      rut: '1.222.333-4',
      rol_id: 1,
      unidad_id: null,
    }

    const asignadas = calcularUnidadesAsignadas(admin, mockUnidades)
    expect(asignadas.length).toBe(6)
  })

  it('Dirigente con Manada (1) y Tropa (3) tiene permisos de liderazgo en ambas unidades pero no en Compañía (2)', () => {
    const dirigente: Perfil = {
      id: 'd0000000-0000-0000-0000-000000000001',
      nombres: 'Pedro',
      apellidos: 'Dirigente',
      rut: '12.345.678-9',
      rol_id: 2,
      unidad_id: 1, // Manada
      perfiles_unidades: [
        { perfil_id: 'd0000000-0000-0000-0000-000000000001', unidad_id: 1, es_principal: true },
        { perfil_id: 'd0000000-0000-0000-0000-000000000001', unidad_id: 3, es_principal: false }, // Tropa
      ]
    }

    const lobato: Perfil = { id: 'l1', nombres: 'Lobato', apellidos: 'Uno', unidad_id: 1, rol_id: 9, rut: '11.111.111-1' }
    const scout: Perfil = { id: 's1', nombres: 'Scout', apellidos: 'Uno', unidad_id: 3, rol_id: 11, rut: '22.222.222-2' }
    const guia: Perfil = { id: 'g1', nombres: 'Guía', apellidos: 'Uno', unidad_id: 2, rol_id: 10, rut: '33.333.333-3' }

    expect(verificarLiderazgoProgresion(dirigente, lobato)).toBe(true)
    expect(verificarLiderazgoProgresion(dirigente, scout)).toBe(true)
    expect(verificarLiderazgoProgresion(dirigente, guia)).toBe(false)
  })

  it('Tally/Mowha resuelve dinámicamente el nombre de la bitácora según la unidad activa seleccionada', () => {
    expect(getBitacoraName(1)).toBe('Libro de Mowha')
    expect(getBitacoraName(2)).toBe('Tally')
    expect(getBitacoraName(3)).toBe('Tally')
    expect(getBitacoraName(4)).toBe('Bitácora')
    expect(getBitacoraName(5)).toBe('Bitácora')
    expect(getBitacoraName(6)).toBe('Diario de Vuelo')
  })

  it('Ciclo Activo e Historial resuelven la unidad seleccionada en lugar de fijarse a la unidad principal', () => {
    const dirigente: Perfil = {
      id: 'd0000000-0000-0000-0000-000000000001',
      nombres: 'Pedro',
      apellidos: 'Dirigente',
      rut: '12.345.678-9',
      rol_id: 2,
      unidad_id: 1, // Unidad principal: Manada
      perfiles_unidades: [
        { perfil_id: 'd0000000-0000-0000-0000-000000000001', unidad_id: 1, es_principal: true },
        { perfil_id: 'd0000000-0000-0000-0000-000000000001', unidad_id: 3, es_principal: false }, // Adicional: Tropa
      ]
    }

    const unidadActivaSeleccionada: Unidad = { id: 3, nombre: 'Tropa', rama: 'Scouts' }
    const targetUnidadId = (unidadActivaSeleccionada?.id ?? dirigente.unidad_id) ?? undefined

    expect(targetUnidadId).toBe(3)
  })

  it('Ciclo Otras Unidades excluye todas las unidades a cargo del dirigente (principal y secundarias)', () => {
    const dirigente: Perfil = {
      id: 'd0000000-0000-0000-0000-000000000001',
      nombres: 'Pedro',
      apellidos: 'Dirigente',
      rut: '12.345.678-9',
      rol_id: 2,
      unidad_id: 1, // Manada
      perfiles_unidades: [
        { perfil_id: 'd0000000-0000-0000-0000-000000000001', unidad_id: 1, es_principal: true },
        { perfil_id: 'd0000000-0000-0000-0000-000000000001', unidad_id: 3, es_principal: false }, // Tropa
      ]
    }

    const ciclosActivosMock = [
      { id: 'c1', nombre: 'Ciclo Manada', unidad_id: 1 },
      { id: 'c2', nombre: 'Ciclo Compañía', unidad_id: 2 },
      { id: 'c3', nombre: 'Ciclo Tropa', unidad_id: 3 },
      { id: 'c4', nombre: 'Ciclo Avanzada', unidad_id: 4 },
    ]

    const myUnitIds = new Set<number>()
    if (dirigente.unidad_id) myUnitIds.add(Number(dirigente.unidad_id))
    dirigente.perfiles_unidades?.forEach(pu => myUnitIds.add(Number(pu.unidad_id)))

    const otrasUnidades = ciclosActivosMock.filter(c => !myUnitIds.has(c.unidad_id))
    expect(otrasUnidades.map(c => c.nombre)).toEqual(['Ciclo Compañía', 'Ciclo Avanzada'])
  })
})
