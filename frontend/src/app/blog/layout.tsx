import type { Metadata } from 'next';
import { JsonLd } from '@/components/json-ld';
import { loadSiteConfig } from '@/lib/site-config';

export async function generateMetadata(): Promise<Metadata> {
  const config = await loadSiteConfig();
  const siteName = config.branding?.nombre_corto || config.branding?.nombre_grupo || 'Guías y Scouts';
  const siteDomain = process.env.NEXT_PUBLIC_SITE_DOMAIN || 'migrupoguiascout.cl';
  const siteUrl = `https://${siteDomain}`;

  const title = `Blog de Actividades y Recursos | ${siteName}`;
  const description = `Explora bitácoras, dinámicas, juegos, técnicas scout e historias de ${siteName}. Recursos educativos para todas las unidades.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `${siteUrl}/blog`,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
    },
  };
}

export default async function BlogLayout({ children }: { children: React.ReactNode }) {
  const config = await loadSiteConfig();
  const siteName = config.branding?.nombre_corto || config.branding?.nombre_grupo || 'Guías y Scouts';
  const siteDomain = process.env.NEXT_PUBLIC_SITE_DOMAIN || 'migrupoguiascout.cl';
  const siteUrl = `https://${siteDomain}`;

  const blogJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    '@id': `${siteUrl}/blog#blog`,
    'name': `Blog de Actividades y Recursos ${siteName}`,
    'url': `${siteUrl}/blog`,
    'description': `Bitácoras, dinámicas, juegos, técnicas scout e historias de ${siteName}.`,
    'publisher': { '@id': `${siteUrl}/#organization` },
    'inLanguage': 'es',
  };

  return (
    <>
      <JsonLd data={blogJsonLd} />
      {children}
    </>
  );
}
