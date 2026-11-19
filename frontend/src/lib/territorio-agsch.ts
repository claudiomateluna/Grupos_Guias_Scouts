/**
 * Organización territorial oficial de la Asociación de Guías y Scouts de Chile (AGSCh).
 * Fuente: https://es.wikipedia.org/wiki/Asociaci%C3%B3n_de_Gu%C3%ADas_y_Scouts_de_Chile#Organizaci%C3%B3n_territorial
 */

export const ZONAS_AGSCH = [
  'Arica',
  'Tarapacá',
  'Antofagasta',
  'Atacama',
  'Norte Verde',
  'Valparaíso',
  'Aconcagua',
  'Cajón del Maipo',
  'Santiago Centro',
  'Santiago Cordillera',
  'Santiago La Florida',
  'Santiago Maipo',
  'Santiago Norte',
  'Santiago Oeste',
  'Santiago Oriente',
  'Santiago Sur',
  'del Libertador',
  'del Maule',
  'Ñuble',
  'Biobío',
  'de la Frontera',
  'de los Ríos',
  'Los Lagos',
  'Reloncaví',
  'Chiloé',
  'Aysén',
  'Magallanes'
] as const;

export type ZonaAGSCh = (typeof ZONAS_AGSCH)[number];

export const ZONAS_DISTRITOS_AGSCH: Record<string, string[]> = {
  'Arica': ['Arica'],
  'Tarapacá': ['Alto Hospicio', 'Iquique'],
  'Antofagasta': ['Coloso', 'El Loa', 'La Portada'],
  'Atacama': ['Copayapu', 'Incaripe', 'Valle del Huasco'],
  'Norte Verde': ['Coquimbo', 'Diaguitas', 'Limarí', 'Choapa'],
  'Valparaíso': [
    'José Francisco Vergara',
    'Marga-Marga',
    'Michimalonco',
    'San Antonio',
    'Valparaíso',
    'Villa Alemana',
    'Viña del Mar'
  ],
  'Aconcagua': ['Llay Llay', 'San Felipe'],
  'Cajón del Maipo': ['Camilo Henríquez', 'Las Vizcachas', 'Puente Alto Poniente'],
  'Santiago Centro': ['Cerro Huelén', 'Santiago Centro', 'Providencia'],
  'Santiago Cordillera': ['Apoquindo', 'Los Leones', 'Manquehue', 'Vitacura'],
  'Santiago La Florida': ['Bellavista', 'Mapurayen', 'Peñimahuida'],
  'Santiago Maipo': ['San Bernardo', 'El Bosque', 'Valle del Maipo'],
  'Santiago Norte': ['Chacabuco', 'Conchalí', 'La Cañadilla', 'Quilicura', 'Renca'],
  'Santiago Oeste': [
    'Cerrillos',
    'Maipú Nuevo Extremo',
    'Melipilla',
    'Pila del Ganso',
    'Quilamapu',
    'Quinta Normal-Cerro Navia',
    'Talakanta'
  ],
  'Santiago Oriente': ['La Reina', 'Macul', 'Ñuñoa', 'Pedro de Valdivia', 'Peñalolén'],
  'Santiago Sur': [
    'La Cisterna',
    'La Granja',
    'Pedro Aguirre Cerda',
    'San Joaquín',
    'San Miguel',
    'Santa Rosa'
  ],
  'del Libertador': ['Cachapoal', 'Cipreses', 'Colchagua', "O'Higgins"],
  'del Maule': ['Curicó', 'Linares', 'Talca'],
  'Ñuble': ['Ñuble'],
  'Biobío': ['Biobío', 'Concepción', 'Nahuelbuta', 'Río Andalién', 'Talcahuano'],
  'de la Frontera': ['de la Frontera'],
  'de los Ríos': ['Valdivia'],
  'Los Lagos': ['Osorno'],
  'Reloncaví': ['Lago Llanquihue', 'Puerto Montt'],
  'Chiloé': ['Chiloé'],
  'Aysén': ['Coyhaique'],
  'Magallanes': ['Punta Arenas'],

  // Aliases de compatibilidad hacia atrás
  'La Florida': ['Bellavista', 'Mapurayen', 'Peñimahuida'],
  'Maipo': ['San Bernardo', 'El Bosque', 'Valle del Maipo'],
  'Bio Bio': ['Biobío', 'Concepción', 'Nahuelbuta', 'Río Andalién', 'Talcahuano']
};

export const DISTRITOS_AGSCH: string[] = Array.from(
  new Set(Object.values(ZONAS_DISTRITOS_AGSCH).flat())
).sort();

/**
 * Normaliza nombres históricos o abreviados a la nomenclatura oficial AGSCh.
 */
export function normalizarZonaAGSCh(zona?: string | null): string {
  if (!zona) return 'Santiago La Florida';
  const zTrim = zona.trim();
  if (zTrim === 'La Florida') return 'Santiago La Florida';
  if (zTrim === 'Maipo') return 'Santiago Maipo';
  if (zTrim === 'Bio Bio') return 'Biobío';
  if (zTrim === 'Reloncavi') return 'Reloncaví';
  if (zTrim === 'Chiloe') return 'Chiloé';
  return zTrim;
}


/**
 * Resuelve la Zona y Distrito oficial para un contexto de Grupo/Tenant.
 * Jerarquía estricta:
 * 1. Configuración explícita del Grupo (Header > Marca: branding.zona / branding.distrito o grupo.zona / grupo.distrito)
 * 2. Configuración del Distrito / Sitio (branding.zona / branding.distrito o distrito.nombre)
 * 3. Fallbacks del sistema ('Santiago Sur' / 'Santa Rosa')
 */
export function resolveGrupoTerritorio(
  grupo?: { configuracion?: any } | null,
  distrito?: { nombre?: string; configuracion?: any } | null,
  siteConfig?: { branding?: { zona?: string; distrito?: string } } | null
): { zona: string; distrito: string } {
  const grpConfig = (grupo?.configuracion || {}) as Record<string, any>;
  const distConfig = (distrito?.configuracion || {}) as Record<string, any>;

  const rawZona =
    grpConfig.branding?.zona ||
    grpConfig.zona ||
    distConfig.branding?.zona ||
    distConfig.zona ||
    siteConfig?.branding?.zona ||
    'Santiago Sur';

  const rawDistrito =
    grpConfig.branding?.distrito ||
    grpConfig.distrito ||
    distConfig.branding?.distrito ||
    distConfig.distrito ||
    siteConfig?.branding?.distrito ||
    distrito?.nombre?.replace(/^Distrito\s+/i, '') ||
    'Santa Rosa';

  const zona = normalizarZonaAGSCh(rawZona);
  return { zona, distrito: rawDistrito };
}

export * from './comunas-chile';

