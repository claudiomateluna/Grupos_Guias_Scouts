import { describe, it, expect } from 'vitest';
import {
  composeUnitTitle,
  buildUnitNameMap,
  buildUnitMenuItems,
  enhanceMenuTitles,
  extractUnitSlug,
  RAMA_ORDER,
  type UnitNameRow,
} from '@/lib/unit-title';
import { HARDCODED_MENU_TREE } from '@/lib/menu-fallback';
import type { MenuItemNode } from '@/lib/menu-items.types';

describe('unit-title utilities', () => {
  describe('composeUnitTitle', () => {
    it('returns just nombre when nombre_unidad is null or empty', () => {
      expect(composeUnitTitle('Manada', null)).toBe('Manada');
      expect(composeUnitTitle('Manada', undefined)).toBe('Manada');
      expect(composeUnitTitle('Manada', '')).toBe('Manada');
      expect(composeUnitTitle('Manada', '   ')).toBe('Manada');
    });

    it('returns just nombre when nombre_unidad equals nombre (case-insensitive)', () => {
      expect(composeUnitTitle('Manada', 'Manada')).toBe('Manada');
      expect(composeUnitTitle('Compañía', 'compañía')).toBe('Compañía');
      expect(composeUnitTitle('Tropa', '  tropa  ')).toBe('Tropa');
    });

    it('returns nombre (nombre_unidad) when a custom unit name is provided', () => {
      expect(composeUnitTitle('Manada', 'Seeonee')).toBe('Manada (Seeonee)');
      expect(composeUnitTitle('Bandada', 'Antupillán')).toBe('Bandada (Antupillán)');
      expect(composeUnitTitle('Compañía', 'Põ Nui Vaikava')).toBe('Compañía (Põ Nui Vaikava)');
    });
  });

  describe('extractUnitSlug', () => {
    it('extracts the unit slug from /unidad/[slug]', () => {
      expect(extractUnitSlug('/unidad/manada')).toBe('manada');
      expect(extractUnitSlug('/unidad/bandada-san-patricio')).toBe('bandada-san-patricio');
      expect(extractUnitSlug('/blog/noticias')).toBeNull();
      expect(extractUnitSlug(null)).toBeNull();
    });
  });

  describe('buildUnitMenuItems', () => {
    const sampleUnits: UnitNameRow[] = [
      { id: 5, nombre: 'Clan', nombre_unidad: 'Rover', rama: 'clan', slug: 'clan' },
      { id: 1, nombre: 'Manada', nombre_unidad: 'Seeonee', rama: 'manada', slug: 'manada' },
      { id: 6, nombre: 'Bandada', nombre_unidad: 'Sol Naciente', rama: 'bandada', slug: 'bandada' },
      { id: 4, nombre: 'Avanzada', nombre_unidad: null, rama: 'avanzada', slug: 'avanzada' },
      { id: 2, nombre: 'Compañía', nombre_unidad: '', rama: 'compania', slug: 'compania' },
      { id: 3, nombre: 'Tropa', nombre_unidad: 'Tropa', rama: 'tropa', slug: 'tropa' },
    ];

    it('orders units by scout pedagogical progression (Bandada -> Manada -> Compañía -> Tropa -> Avanzada -> Clan)', () => {
      const items = buildUnitMenuItems(sampleUnits);
      expect(items.map((i) => i.titulo)).toEqual([
        'Bandada (Sol Naciente)',
        'Manada (Seeonee)',
        'Compañía',
        'Tropa',
        'Avanzada',
        'Clan (Rover)',
      ]);
    });

    it('generates correct hrefs pointing to /unidad/[slug]', () => {
      const items = buildUnitMenuItems(sampleUnits);
      expect(items.map((i) => i.href)).toEqual([
        '/unidad/bandada',
        '/unidad/manada',
        '/unidad/compania',
        '/unidad/tropa',
        '/unidad/avanzada',
        '/unidad/clan',
      ]);
    });

    it('assigns custom unit or branch logo if present, or falls back to official rama SVG', () => {
      const customUnit: UnitNameRow = {
        id: 10,
        nombre: 'Manada',
        nombre_unidad: 'Custom',
        rama: 'manada',
        slug: 'manada-custom',
        logo_unidad_url: '/custom-badge.webp',
      };
      const items = buildUnitMenuItems([customUnit]);
      expect(items[0].icono).toBe('/custom-badge.webp');
    });
  });

  describe('enhanceMenuTitles with dynamic units', () => {
    it('dynamically replaces the children of Nuestras Unidades when unidadesList is provided', () => {
      const registeredUnits: UnitNameRow[] = [
        { id: 6, nombre: 'Bandada', nombre_unidad: 'Antú', rama: 'bandada', slug: 'bandada' },
        { id: 1, nombre: 'Manada', nombre_unidad: 'Waingunga', rama: 'manada', slug: 'manada' },
      ];
      const map = buildUnitNameMap(registeredUnits);

      const enhanced = enhanceMenuTitles(HARDCODED_MENU_TREE, map, registeredUnits);
      const unidadesNode = enhanced.find((n) => n.id === 'menu-nuestras-unidades');

      expect(unidadesNode).toBeDefined();
      expect(unidadesNode!.children.length).toBe(2);
      expect(unidadesNode!.children[0].titulo).toBe('Bandada (Antú)');
      expect(unidadesNode!.children[1].titulo).toBe('Manada (Waingunga)');
    });

    it('omits inactive units (activa: false) from the dynamic menu', () => {
      const registeredUnits: UnitNameRow[] = [
        { id: 6, nombre: 'Bandada', nombre_unidad: 'Antú', rama: 'bandada', slug: 'bandada', activa: false },
        { id: 1, nombre: 'Manada', nombre_unidad: 'Waingunga', rama: 'manada', slug: 'manada', activa: true },
      ];
      const map = buildUnitNameMap(registeredUnits);

      const enhanced = enhanceMenuTitles(HARDCODED_MENU_TREE, map, registeredUnits);
      const unidadesNode = enhanced.find((n) => n.id === 'menu-nuestras-unidades');

      expect(unidadesNode).toBeDefined();
      expect(unidadesNode!.children.length).toBe(1);
      expect(unidadesNode!.children[0].titulo).toBe('Manada (Waingunga)');
    });

    it('preserves existing children if unidadesList is empty or omitted (backward compatibility)', () => {
      const map = buildUnitNameMap([]);
      const enhanced = enhanceMenuTitles(HARDCODED_MENU_TREE, map, []);
      const unidadesNode = enhanced.find((n) => n.id === 'menu-nuestras-unidades');

      expect(unidadesNode).toBeDefined();
      expect(unidadesNode!.children.length).toBe(6);
    });
  });
});
