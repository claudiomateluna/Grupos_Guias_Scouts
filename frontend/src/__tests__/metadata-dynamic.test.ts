import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('next/font/google', () => ({
  Inika: () => ({ variable: '--font-inika' }),
  Quicksand: () => ({ variable: '--font-quicksand' }),
  Roboto_Slab: () => ({ variable: '--font-roboto-slab' }),
}));

let mockConfig: any;

vi.mock('@/lib/site-config', async () => {
  const actual = await vi.importActual<typeof import('@/lib/site-config')>('@/lib/site-config');
  return {
    ...actual,
    loadSiteConfig: async () => mockConfig,
  };
});

import { generateMetadata } from '@/app/layout';

describe('Dynamic Metadata & Title in Root Layout', () => {
  beforeEach(async () => {
    const actual = await vi.importActual<typeof import('@/lib/site-config')>('@/lib/site-config');
    mockConfig = {
      ...actual.DEFAULT_SITE_CONFIG,
      branding: {
        ...actual.DEFAULT_SITE_CONFIG.branding,
        nombre_grupo: 'Grupo Guías y Scouts San Jorge',
        nombre_corto: 'San Jorge',
        slogan: 'Siempre Listos',
        logo_header: '/agsch.svg',
      },
      seo: {
        title: 'Grupo San Jorge - Siempre Listos en la Aventura',
        description: 'Sitio oficial del Grupo San Jorge.',
      },
      pwa: {
        name: 'San Jorge PWA',
        short_name: 'San Jorge',
        description: 'PWA San Jorge',
        lang: 'es',
        icon_192: '/icon-192x192.png',
        icon_512: '/icon-512x512.png',
        icon_1024: '/icon-1024x1024.png',
      },
    };
  });

  it('toma el título directamente desde Global -> SEO -> Title en Administración', async () => {
    const metadata = await generateMetadata();

    // En Next.js con template, title es un objeto { default, template }
    const titleObj = metadata.title as { default: string; template: string };
    expect(titleObj.default).toBe('Grupo San Jorge - Siempre Listos en la Aventura');
    expect(titleObj.template).toBe('%s | San Jorge');
  });

  it('hace fallback al nombre del grupo y slogan si seo.title está vacío', async () => {
    mockConfig.seo.title = '';
    const metadata = await generateMetadata();

    const titleObj = metadata.title as { default: string; template: string };
    expect(titleObj.default).toBe('Grupo Guías y Scouts San Jorge - Siempre Listos');
  });

  it('utiliza /favicon.ico y los iconos AGSCh/PWA por defecto', async () => {
    const metadata = await generateMetadata();

    expect(metadata.icons).toBeDefined();
    const icons = metadata.icons as any;
    expect(icons.shortcut).toBe('/favicon.ico');
    expect(icons.icon).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ url: '/favicon.ico' }),
        expect.objectContaining({ url: '/icon-192x192.png' }),
        expect.objectContaining({ url: '/icon-512x512.png' }),
      ])
    );
  });

  it('utiliza el logo configurable en OpenGraph', async () => {
    const metadata = await generateMetadata();

    expect(metadata.openGraph?.images).toEqual([
      expect.objectContaining({ url: '/agsch.svg' }),
    ]);
  });
});
