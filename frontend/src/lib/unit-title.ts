// Constante de mapeo slug → id (replica del mapa en unidad/[slug]/page.tsx)
// Usada por la action server-side donde no tenemos la función del page.tsx
export const UNIT_SLUG_TO_ID: Record<string, number> = {
  bandada: 6, manada: 1, compania: 2, tropa: 3, avanzada: 4, clan: 5
};

export const UNIT_ID_TO_SLUG: Record<number, string> = {
  1: 'manada', 2: 'compania', 3: 'tropa', 4: 'avanzada', 5: 'clan', 6: 'bandada'
};

export const RAMA_ORDER: Record<string, number> = {
  bandada: 1,
  golondrina: 1,
  golondrinas: 1,
  manada: 2,
  lobato: 2,
  lobatos: 2,
  compania: 3,
  guia: 3,
  guias: 3,
  tropa: 4,
  scout: 4,
  scouts: 4,
  avanzada: 5,
  pionero: 5,
  pioneros: 5,
  clan: 6,
  caminante: 6,
  caminantes: 6,
};

export const DEFAULT_RAMA_ICONS: Record<string, string> = {
  bandada: '/images/logos/iconos_golondrinas.svg',
  golondrina: '/images/logos/iconos_golondrinas.svg',
  golondrinas: '/images/logos/iconos_golondrinas.svg',
  manada: '/images/logos/iconos_lobatos.svg',
  lobato: '/images/logos/iconos_lobatos.svg',
  lobatos: '/images/logos/iconos_lobatos.svg',
  compania: '/images/logos/iconos_guias.svg',
  guia: '/images/logos/iconos_guias.svg',
  guias: '/images/logos/iconos_guias.svg',
  tropa: '/images/logos/iconos_scouts.svg',
  scout: '/images/logos/iconos_scouts.svg',
  scouts: '/images/logos/iconos_scouts.svg',
  avanzada: '/images/logos/iconos_pioneres.svg',
  pionero: '/images/logos/iconos_pioneres.svg',
  pioneros: '/images/logos/iconos_pioneres.svg',
  clan: '/images/logos/iconos_caminantes.svg',
  caminante: '/images/logos/iconos_caminantes.svg',
  caminantes: '/images/logos/iconos_caminantes.svg',
};

// Tipo de la fila de unidades
export interface UnitNameRow {
  id: number;
  nombre: string;
  nombre_unidad?: string | null;
  rama?: string | null;
  slug?: string | null;
  logo_unidad_url?: string | null;
  logo_rama_url?: string | null;
  activa?: boolean;
}

// Extrae el slug de un href de unidad: '/unidad/manada' → 'manada', null si no es href de unidad
export function extractUnitSlug(href: string | null): string | null {
  if (!href) return null;
  const match = /^\/unidad\/([^/?#]+)/.exec(href);
  return match ? match[1] : null;
}

// Compone el título: "Compañía (Põ Nui Vaikava)" — o "Compañía" si no hay nombre_unidad o es idéntico al nombre
export function composeUnitTitle(
  nombre: string,
  nombreUnidad: string | null | undefined,
): string {
  if (!nombreUnidad) return nombre;
  const trimmed = nombreUnidad.trim();
  if (!trimmed || trimmed.toLowerCase() === nombre.trim().toLowerCase()) {
    return nombre;
  }
  return `${nombre} (${trimmed})`;
}

// Construye dinámicamente los items de menú hijos para "Nuestras Unidades"
export function buildUnitMenuItems<T extends { id?: string; parent_id?: string | null; titulo: string; href?: string | null; icono?: string | null; orden?: number; visible?: boolean; roles_permitidos?: string[]; children?: T[] }>(
  unidades: UnitNameRow[],
  parentId: string = 'menu-nuestras-unidades',
): T[] {
  const activeUnidades = unidades.filter(u => u.activa !== false);
  const sorted = [...activeUnidades].sort((a, b) => {
    const keyA = (a.rama || a.slug || a.nombre).toLowerCase();
    const keyB = (b.rama || b.slug || b.nombre).toLowerCase();
    const orderA = RAMA_ORDER[keyA] ?? 99;
    const orderB = RAMA_ORDER[keyB] ?? 99;
    if (orderA !== orderB) return orderA - orderB;
    return a.id - b.id;
  });

  return sorted.map((u, idx) => {
    const slug = u.slug || u.nombre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const ramaKey = (u.rama || slug || u.nombre).toLowerCase();
    const icono = u.logo_unidad_url || u.logo_rama_url || DEFAULT_RAMA_ICONS[ramaKey] || '/images/logos/agsch.webp';

    return {
      id: `menu-unidades-${slug}`,
      parent_id: parentId,
      titulo: composeUnitTitle(u.nombre, u.nombre_unidad),
      href: `/unidad/${slug}`,
      icono,
      orden: idx + 1,
      visible: true,
      roles_permitidos: [],
      children: [],
    } as unknown as T;
  });
}

// Aplica composición recursiva sobre un árbol MenuItemNode[]:
// Si encuentra el contenedor "Nuestras Unidades" y se pasa unidadesList, reemplaza sus hijos por las unidades reales.
// Para otros nodos cuyo href matchea /unidad/<slug>, reemplaza titulo con composeUnitTitle.
export function enhanceMenuTitles<T extends { id?: string; titulo: string; href?: string | null; icono?: string | null; children?: T[] }>(
  items: T[],
  unidadesMap: Record<string, UnitNameRow>,
  unidadesList?: UnitNameRow[],
): T[] {
  return items.map((item) => {
    const isUnidadesParent =
      item.id === 'menu-nuestras-unidades' ||
      item.icono === 'IconoUnidades' ||
      item.titulo.trim().toLowerCase() === 'nuestras unidades';

    if (isUnidadesParent && unidadesList && unidadesList.length > 0) {
      const dynamicChildren = buildUnitMenuItems<T>(unidadesList, item.id || 'menu-nuestras-unidades');
      return {
        ...item,
        children: dynamicChildren,
      };
    }

    const slug = extractUnitSlug(item.href ?? null);
    const unidad = slug ? unidadesMap[slug] : undefined;
    const titulo = unidad ? composeUnitTitle(unidad.nombre, unidad.nombre_unidad ?? null) : item.titulo;
    const children = item.children && item.children.length > 0
      ? enhanceMenuTitles(item.children, unidadesMap, unidadesList)
      : item.children;
    if (children === item.children && titulo === item.titulo) return item;
    return { ...item, titulo, children };
  });
}

// Construye el mapa slug→row desde un array de unidades
export function buildUnitNameMap(unidades: UnitNameRow[]): Record<string, UnitNameRow> {
  const map: Record<string, UnitNameRow> = {};
  for (const unidad of unidades) {
    if (unidad.slug) {
      map[unidad.slug.toLowerCase()] = unidad;
    }
    const legacySlug = UNIT_ID_TO_SLUG[unidad.id];
    if (legacySlug) {
      map[legacySlug] = unidad;
    }
    if (unidad.rama) {
      map[unidad.rama.toLowerCase()] = unidad;
    }
    map[String(unidad.id)] = unidad;
  }
  return map;
}
