/**
 * Hardcoded Menu Fallback
 * Mirrors the navigation sidebar as pure data,
 * so an empty menu_items table renders the canonical navigation.
 *
 * `icono` values are either iconos.tsx export names (icon string names, e.g.
 * 'IconoInicio', 'IconoBlog', 'IconoUnidades') or `/images/...` paths (the
 * unit badges). ui/menu.tsx resolves names via ICON_MAP/SPECIAL_ICONS
 * and renders paths as <img>.
 */

import type { MenuItemNode } from './menu-items.types';

function node(
  id: string,
  parentId: string | null,
  titulo: string,
  href: string | null,
  icono: string | null,
  orden: number,
  children: MenuItemNode[] = [],
): MenuItemNode {
  return {
    id,
    parent_id: parentId,
    titulo,
    href,
    icono,
    orden,
    visible: true,
    roles_permitidos: [], // empty = public (same semantics as the DB)
    children,
  };
}

export const HARDCODED_MENU_TREE: MenuItemNode[] = [
  node('menu-inicio', null, 'Inicio', '/', 'IconoInicio', 1),
  node('menu-acerca-de', null, 'Acerca de', '/acerca-de', 'IconoAcercaDe', 2, []),
  node('menu-lo-que-hacemos', null, 'Lo que hacemos', '/lo-que-hacemos', 'IconoLoQueHacemos', 3, []),
  node('menu-blog', null, 'Blog', '/blog', 'IconoBlog', 4),
  node('menu-nuestras-unidades', null, 'Nuestras Unidades', null, 'IconoUnidades', 5, [
    node('menu-unidades-bandada', 'menu-nuestras-unidades', 'Bandada', '/unidad/bandada', '/images/logos/iconos_golondrinas.svg', 1),
    node('menu-unidades-manada', 'menu-nuestras-unidades', 'Manada', '/unidad/manada', '/images/logos/iconos_lobatos.svg', 2),
    node('menu-unidades-compania', 'menu-nuestras-unidades', 'Compañía', '/unidad/compania', '/images/logos/iconos_guias.svg', 3),
    node('menu-unidades-tropa', 'menu-nuestras-unidades', 'Tropa', '/unidad/tropa', '/images/logos/iconos_scouts.svg', 4),
    node('menu-unidades-avanzada', 'menu-nuestras-unidades', 'Avanzada', '/unidad/avanzada', '/images/logos/iconos_pioneres.svg', 5),
    node('menu-unidades-clan', 'menu-nuestras-unidades', 'Clan', '/unidad/clan', '/images/logos/iconos_caminantes.svg', 6),
  ]),
];
