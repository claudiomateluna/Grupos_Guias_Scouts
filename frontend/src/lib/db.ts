import Dexie, { type Table } from 'dexie';
import type { CampamentoMenu, CampamentoReceta, CampamentoPlantillaComida } from '@/types/campamento-menu';
import type { CampamentoPreparacion, CotizacionLugarItem } from '@/types/campamento-preparacion';

export interface PerfilOffline {
  id: string;
  nombres: string;
  apellidos: string;
  rut: string;
  unidad_id: number | null;
  rol_id: number | null;
  created_at?: string;
  roles?: { name: string } | null;
  unidades?: { nombre: string } | null;
}

export interface PerfilUnidadOffline {
  id: string;
  perfil_id: string;
  unidad_id: number;
  es_principal?: boolean;
}

export interface FichaMedicaOffline {
  perfil_id: string;
  grupo_sangre: string | null;
  alergias_medicamentos: string | null;
  alergias_alimentarias: string | null;
  enfermedades_cronicas: string | null;
  prevision: string | null;
  seguro_complementario: string | null;
  comentarios_salud?: string | null;
  medicamentos_uso_comun?: string | null;
  restricciones_alimentarias?: string | null;
}

export interface ContactoEmergenciaOffline {
  id: string;
  perfil_id: string;
  nombre: string;
  telefono: string;
  parentesco: string;
  es_primario: boolean;
}

export interface AutorizacionOffline {
  id: string;
  perfil_id: string;
  actividad_id: string;
  actividad_titulo?: string;
  actividad_nombre?: string;
  lugar?: string;
  fecha_inicio?: string;
  fecha_fin?: string;
  tipo_formulario?: string | null;
  firmado: boolean;
  firmado_por_id?: string | null;
  nombre_firmante: string | null;
  rut_firmante?: string | null;
  firma_digital_b64?: string | null;
  fecha_firma: string | null;
  firma_url?: string | null;
  estado?: string | null;
  created_at?: string;
}

export interface ActividadProgramadaOffline {
  id: string;
  tipo: string;
  nombre: string;
  lugar: string;
  fecha_inicio: string;
  fecha_fin: string;
  unidad_id: number | null;
  creado_por?: string | null;
  estado?: string | null;
  created_at?: string;
  unidades?: { nombre: string } | null;
}

export interface ProgresionAvanceOffline {
  id: string;
  perfil_id: string;
  objetivo_id: string;
  estado: string | null;
  valor: number | null;
  valor_apoderado: number | null;
  comentario_apoderado: string | null;
  fecha_comentario_apoderado: string | null;
  fecha_logro: string | null;
  validado_por: string | null;
}

export interface CicloActivoOffline {
  id: string;
  nombre: string;
  fase_actual: number;
  fecha_inicio: string;
  fecha_fin: string;
  unidad_id: number;
  articulo_juego_id: string | null;
  articulo_juego?: {
    id: string;
    slug: string;
    titulo: string;
    extracto: string;
    imagen_destacada: string | null;
  } | null;
}

export interface PropuestaOffline {
  id: string;
  ciclo_id: string;
  titulo: string;
  descripcion: string;
  seleccionada: boolean;
  fecha_programada: string | null;
  es_especialidad: boolean;
  articulo_id: string | null;
  articulo?: {
    id: string;
    slug: string;
    titulo: string;
    extracto: string;
  } | null;
  autor_nombres?: string | null;
  autor_apellidos?: string | null;
}

export interface ArticuloActividadOffline {
  id: string;
  slug: string;
  titulo: string;
  extracto: string;
  contenido: string;
  categoria: string;
  imagen_destacada: string | null;
}

export interface OutboxItem {
  id?: number;
  tabla: string;
  accion: string;
  payload: any;
  timestamp: number;
  intentos: number;
  error_ultimo?: string;
}

export interface ProgresionObjetivoOffline {
  id: string;
  unidad_id: number;
  nombre: string;
  rango_edad: string;
  area_id: number | null;
  orden?: number;
}

export interface ProgresionEtapaOffline {
  id: number;
  unidad_id: number;
  nombre: string;
  rango_edad?: string;
  orden?: number;
}

export interface ProgresionAreaOffline {
  id: number;
  nombre: string;
  color?: string;
  icono?: string;
}

export interface CampamentoArchivoOffline {
  id: string;
  nombre: string;
  tipo_mime: string;
  tamano_bytes: number;
  data_url: string;
  created_at: string;
}

class NuaManaOfflineDB extends Dexie {
  perfiles!: Table<PerfilOffline, string>;
  perfiles_unidades!: Table<PerfilUnidadOffline, string>;
  fichas_medicas!: Table<FichaMedicaOffline, string>;
  contactos_emergencia!: Table<ContactoEmergenciaOffline, string>;
  autorizaciones!: Table<AutorizacionOffline, string>;
  actividades_programadas!: Table<ActividadProgramadaOffline, string>;
  progresion_avance!: Table<ProgresionAvanceOffline, string>;
  progresion_objetivos!: Table<ProgresionObjetivoOffline, string>;
  progresion_etapas!: Table<ProgresionEtapaOffline, number>;
  progresion_areas!: Table<ProgresionAreaOffline, number>;
  ciclo_activo!: Table<CicloActivoOffline, string>;
  propuestas!: Table<PropuestaOffline, string>;
  articulos_actividades!: Table<ArticuloActividadOffline, string>;
  campamento_menus!: Table<CampamentoMenu, string>;
  campamento_recetas!: Table<CampamentoReceta, string>;
  campamento_plantillas!: Table<CampamentoPlantillaComida, string>;
  campamento_preparaciones!: Table<CampamentoPreparacion, string>;
  campamento_lugares_historico!: Table<CotizacionLugarItem, string>;
  campamento_archivos!: Table<CampamentoArchivoOffline, string>;
  outbox_queue!: Table<OutboxItem, number>;

  constructor() {
    super('GruposOfflineDB');
    this.version(3).stores({
      perfiles: 'id, rut, unidad_id',
      fichas_medicas: 'perfil_id',
      contactos_emergencia: 'id, perfil_id',
      autorizaciones: 'id, perfil_id, actividad_id',
      actividades_programadas: 'id, fecha_inicio, fecha_fin, unidad_id',
      progresion_avance: 'id, perfil_id, objetivo_id',
      progresion_objetivos: 'id, unidad_id',
      progresion_etapas: 'id, unidad_id',
      progresion_areas: 'id',
      ciclo_activo: 'id, unidad_id',
      propuestas: 'id, ciclo_id, seleccionada',
      articulos_actividades: 'id, slug',
      outbox_queue: '++id, tabla, timestamp'
    });

    this.version(4).stores({
      perfiles: 'id, rut, unidad_id',
      fichas_medicas: 'perfil_id',
      contactos_emergencia: 'id, perfil_id',
      autorizaciones: 'id, perfil_id, actividad_id',
      actividades_programadas: 'id, fecha_inicio, fecha_fin, unidad_id',
      progresion_avance: 'id, perfil_id, objetivo_id',
      progresion_objetivos: 'id, unidad_id',
      progresion_etapas: 'id, unidad_id',
      progresion_areas: 'id',
      ciclo_activo: 'id, unidad_id',
      propuestas: 'id, ciclo_id, seleccionada',
      articulos_actividades: 'id, slug',
      campamento_menus: 'id, actividad_id, updated_at',
      campamento_recetas: 'id, nombre, categoria',
      outbox_queue: '++id, tabla, timestamp'
    });

    this.version(5).stores({
      perfiles: 'id, rut, unidad_id',
      fichas_medicas: 'perfil_id',
      contactos_emergencia: 'id, perfil_id',
      autorizaciones: 'id, perfil_id, actividad_id',
      actividades_programadas: 'id, fecha_inicio, fecha_fin, unidad_id',
      progresion_avance: 'id, perfil_id, objetivo_id',
      progresion_objetivos: 'id, unidad_id',
      progresion_etapas: 'id, unidad_id',
      progresion_areas: 'id',
      ciclo_activo: 'id, unidad_id',
      propuestas: 'id, ciclo_id, seleccionada',
      articulos_actividades: 'id, slug',
      campamento_menus: 'id, actividad_id, updated_at',
      campamento_recetas: 'id, nombre, categoria',
      campamento_preparaciones: 'id, fecha_inicio, updated_at',
      outbox_queue: '++id, tabla, timestamp'
    });

    this.version(6).stores({
      perfiles: 'id, rut, unidad_id',
      fichas_medicas: 'perfil_id',
      contactos_emergencia: 'id, perfil_id',
      autorizaciones: 'id, perfil_id, actividad_id',
      actividades_programadas: 'id, fecha_inicio, fecha_fin, unidad_id',
      progresion_avance: 'id, perfil_id, objetivo_id',
      progresion_objetivos: 'id, unidad_id',
      progresion_etapas: 'id, unidad_id',
      progresion_areas: 'id',
      ciclo_activo: 'id, unidad_id',
      propuestas: 'id, ciclo_id, seleccionada',
      articulos_actividades: 'id, slug',
      campamento_menus: 'id, actividad_id, updated_at',
      campamento_recetas: 'id, nombre, categoria',
      campamento_plantillas: 'id, tipo_comida, updated_at',
      campamento_preparaciones: 'id, fecha_inicio, updated_at',
      outbox_queue: '++id, tabla, timestamp'
    });

    this.version(7).stores({
      perfiles: 'id, rut, unidad_id',
      perfiles_unidades: 'id, perfil_id, unidad_id',
      fichas_medicas: 'perfil_id',
      contactos_emergencia: 'id, perfil_id',
      autorizaciones: 'id, perfil_id, actividad_id',
      actividades_programadas: 'id, fecha_inicio, fecha_fin, unidad_id',
      progresion_avance: 'id, perfil_id, objetivo_id',
      progresion_objetivos: 'id, unidad_id',
      progresion_etapas: 'id, unidad_id',
      progresion_areas: 'id',
      ciclo_activo: 'id, unidad_id',
      propuestas: 'id, ciclo_id, seleccionada',
      articulos_actividades: 'id, slug',
      campamento_menus: 'id, actividad_id, updated_at',
      campamento_recetas: 'id, nombre, categoria',
      campamento_plantillas: 'id, tipo_comida, updated_at',
      campamento_preparaciones: 'id, fecha_inicio, updated_at',
      outbox_queue: '++id, tabla, timestamp'
    });

    this.version(8).stores({
      perfiles: 'id, rut, unidad_id',
      perfiles_unidades: 'id, perfil_id, unidad_id',
      fichas_medicas: 'perfil_id',
      contactos_emergencia: 'id, perfil_id',
      autorizaciones: 'id, perfil_id, actividad_id',
      actividades_programadas: 'id, fecha_inicio, fecha_fin, unidad_id',
      progresion_avance: 'id, perfil_id, objetivo_id',
      progresion_objetivos: 'id, unidad_id',
      progresion_etapas: 'id, unidad_id',
      progresion_areas: 'id',
      ciclo_activo: 'id, unidad_id',
      propuestas: 'id, ciclo_id, seleccionada',
      articulos_actividades: 'id, slug',
      campamento_menus: 'id, actividad_id, updated_at',
      campamento_recetas: 'id, nombre, categoria',
      campamento_plantillas: 'id, tipo_comida, updated_at',
      campamento_preparaciones: 'id, fecha_inicio, updated_at',
      campamento_lugares_historico: 'id, nombre_lugar, fecha_cotizacion',
      outbox_queue: '++id, tabla, timestamp'
    });

    this.version(9).stores({
      perfiles: 'id, rut, unidad_id',
      perfiles_unidades: 'id, perfil_id, unidad_id',
      fichas_medicas: 'perfil_id',
      contactos_emergencia: 'id, perfil_id',
      autorizaciones: 'id, perfil_id, actividad_id',
      actividades_programadas: 'id, fecha_inicio, fecha_fin, unidad_id',
      progresion_avance: 'id, perfil_id, objetivo_id',
      progresion_objetivos: 'id, unidad_id',
      progresion_etapas: 'id, unidad_id',
      progresion_areas: 'id',
      ciclo_activo: 'id, unidad_id',
      propuestas: 'id, ciclo_id, seleccionada',
      articulos_actividades: 'id, slug',
      campamento_menus: 'id, actividad_id, updated_at',
      campamento_recetas: 'id, nombre, categoria',
      campamento_plantillas: 'id, tipo_comida, updated_at',
      campamento_preparaciones: 'id, fecha_inicio, updated_at',
      campamento_lugares_historico: 'id, nombre_lugar, fecha_cotizacion',
      campamento_archivos: 'id, created_at',
      outbox_queue: '++id, tabla, timestamp'
    });
  }
}

export const db = new NuaManaOfflineDB();
