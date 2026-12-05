import type { Metadata, Viewport } from "next";
import {
  Lato,
  Quicksand,
  Montserrat,
  Poppins,
  Inter,
  Nunito,
  Open_Sans,
  Merriweather,
  Playfair_Display,
  Roboto_Slab,
} from "next/font/google";
import { Toaster } from 'sonner';
import "./globals.css";
import { ThemeProvider } from "@/contexts/theme-context";
import { SiteConfigProvider } from "@/contexts/site-config-context";
import { loadSiteConfig } from "@/lib/site-config";
import { generateThemeCSS, generateHeaderColorsCSS, generateMenuColorsCSS, generatePromoColorsCSS, generateSlideshowColorsCSS, generateTestimonialsColorsCSS, generateVisitColorsCSS, generateFAQColorsCSS, generateSecondaryHeaderColorsCSS, generateFooterColorsCSS, generatePanelColorsCSS, generateBlogColorsCSS } from "@/lib/theme-css";
import { generateTypographyCSS } from "@/lib/fonts-catalog";
import { JsonLd } from "@/components/json-ld";
import Footer from "@/components/footer";

const lato = Lato({
  variable: "--font-lato",
  subsets: ["latin"],
  weight: ["300", "400", "700", "900"],
  display: "swap",
});

const quicksand = Quicksand({
  variable: "--font-quicksand",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "900"],
  display: "swap",
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "900"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "900"],
  display: "swap",
});

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "900"],
  display: "swap",
});

const openSans = Open_Sans({
  variable: "--font-open-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

const merriweather = Merriweather({
  variable: "--font-merriweather",
  subsets: ["latin"],
  weight: ["300", "400", "700", "900"],
  display: "swap",
});

const playfairDisplay = Playfair_Display({
  variable: "--font-playfair-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "900"],
  display: "swap",
});

const robotoSlab = Roboto_Slab({
  variable: "--font-roboto-slab",
  subsets: ["latin"],
  weight: ["300", "400", "700", "900"],
  display: "swap",
});

const FONT_VARIABLES = [
  lato.variable,
  quicksand.variable,
  montserrat.variable,
  poppins.variable,
  inter.variable,
  nunito.variable,
  openSans.variable,
  merriweather.variable,
  playfairDisplay.variable,
  robotoSlab.variable,
].join(" ");

export async function generateMetadata(): Promise<Metadata> {
  const config = await loadSiteConfig();
  const siteDomain = process.env.NEXT_PUBLIC_SITE_DOMAIN || 'migrupoguiascout.cl';
  const siteUrl = `https://${siteDomain}`;

  // El título se obtiene desde Global -> SEO -> Title en Administración, con fallback al nombre institucional
  const title = config.seo?.title || (config.branding?.nombre_grupo ? `${config.branding.nombre_grupo} - ${config.branding.slogan}` : 'Guías y Scouts');
  const description = config.seo?.description || config.branding?.mision || 'Portal oficial del Grupo Guía y Scout. Educación para la vida, empoderamiento juvenil y aventuras al aire libre.';
  const siteName = config.branding?.nombre_corto || config.branding?.nombre_grupo || 'Guías y Scouts';
  const logo = config.branding?.logo_header || '/agsch.svg';
  const icon192 = config.pwa?.icon_192 || '/icon-192x192.png';
  const icon512 = config.pwa?.icon_512 || '/icon-512x512.png';

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: title,
      template: `%s | ${siteName}`,
    },
    description,
    manifest: '/manifest.webmanifest',
    icons: {
      icon: [
        { url: '/favicon.ico', sizes: 'any' },
        { url: icon192, sizes: '192x192', type: 'image/png' },
        { url: icon512, sizes: '512x512', type: 'image/png' },
      ],
      shortcut: '/favicon.ico',
      apple: [
        { url: icon192, sizes: '192x192', type: 'image/png' },
      ],
    },
    openGraph: {
      title,
      description,
      url: siteUrl,
      siteName,
      locale: 'es_CL',
      type: 'website',
      images: [{ url: logo, width: 1200, height: 630 }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [logo],
    },
    appleWebApp: {
      capable: true,
      statusBarStyle: 'default',
      title: siteName,
    },
  };
}

export async function generateViewport(): Promise<Viewport> {
  const config = await loadSiteConfig();
  return {
    themeColor: config.theme_colors.clr7,
    width: "device-width",
    initialScale: 1,
    maximumScale: 1,
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const config = await loadSiteConfig();
  const siteDomain = process.env.NEXT_PUBLIC_SITE_DOMAIN || 'migrupoguiascout.cl';
  const siteUrl = `https://${siteDomain}`;
  const siteTitle = config.seo?.title || config.branding?.nombre_grupo || 'Guías y Scouts';

  // Scout network affiliations (Schema.org memberOf) — admin-editable via
  // Footer → Marca → "Afiliaciones Scout (memberOf)".
  const memberOf = [
    {
      '@type': 'Organization',
      'name': config.branding.omms_name || 'Organización Mundial del Movimiento Scout',
      'url': config.branding.omms_url || 'https://www.scout.org/',
      'department': {
        '@type': 'Organization',
        'name': config.branding.osi_name || 'Organización Scout Interamericana',
      },
    },
    {
      '@type': 'Organization',
      'name': config.branding.wagggs_name || 'World Association of Girl Guides and Girl Scouts',
      'url': config.branding.wagggs_url || 'https://www.wagggs.org/',
    },
  ];

  return (
    <html lang="es" suppressHydrationWarning>
      <body
        className={`${FONT_VARIABLES} antialiased bg-clr1 dark:bg-dclr1 text-clr2 dark:text-dclr2`}
      >
        <JsonLd data={{
          '@context': 'https://schema.org',
          '@type': 'EducationalOrganization',
          '@id': `${siteUrl}/#organization`,
          'name': config.branding.nombre_grupo,
          'legalName': config.branding.legal_name || config.branding.nombre_grupo || 'Grupo de Guías y Scouts',
          'url': siteUrl,
          'logo': {
            '@type': 'ImageObject',
            'url': `${siteUrl}${config.branding.logo_header || '/agsch.svg'}`,
            'width': 512,
            'height': 512,
          },
          'image': `${siteUrl}${config.branding.logo_sidebar || config.branding.logo_header || '/agsch.svg'}`,
          'description': config.seo?.description || config.branding?.mision || 'Portal oficial del Grupo Guía y Scout.',
          'slogan': config.branding.slogan,
          'email': config.visit?.email || `contacto@${siteDomain}`,
          'telephone': config.branding.telefono || undefined,
          'address': {
            '@type': 'PostalAddress',
            'streetAddress': config.contact?.direccion?.replace(/<br\s*\/?>/g, ', ').replace(/<[^>]*>/g, '') || '',
            'addressLocality': config.contact?.ciudad || 'La Granja',
            'addressRegion': config.contact?.region || 'Región Metropolitana',
            'postalCode': config.contact?.codigo_postal || '8801144',
            'addressCountry': config.contact?.pais || 'CL',
          },
          'foundingDate': config.branding.founding_date || '2005-09-23',
          'isFamilyFriendly': true,
          'inLanguage': {
            '@type': 'Language',
            'name': 'Spanish',
            'alternateName': 'es',
          },
          'funder': config.branding.funder_name ? {
            '@type': 'Organization',
            'name': config.branding.funder_name,
            'url': config.branding.funder_url || undefined,
          } : undefined,
          'hasOfferCatalog': {
            '@type': 'OfferCatalog',
            'name': 'Scouts',
            'itemListElement': [
              {
                '@type': 'Offer',
                'itemOffered': {
                  '@type': 'Service',
                  'name': 'Escultismo',
                  'serviceType': 'Voluntariado',
                },
              },
              {
                '@type': 'Offer',
                'itemOffered': {
                  '@type': 'Service',
                  'name': 'Scouts',
                  'serviceType': 'Voluntariado',
                },
              },
              {
                '@type': 'Offer',
                'itemOffered': {
                  '@type': 'Service',
                  'name': 'Guías',
                  'serviceType': 'Voluntariado',
                },
              },
              {
                '@type': 'Offer',
                'itemOffered': {
                  '@type': 'Service',
                  'name': 'Educación para la Vida',
                  'serviceType': 'Voluntariado',
                },
              },
            ],
          },
          'memberOf': memberOf,
          'parentOrganization': config.branding.parent_organization_name ? {
            '@type': 'Organization',
            'name': config.branding.parent_organization_name,
            'url': config.branding.parent_organization_url || undefined,
          } : undefined,
          'sameAs': config.social_list?.items
            ?.filter(item => item.enabled && item.url && !item.url.startsWith('mailto:'))
            .sort((a, b) => a.order - b.order)
            .map(item => item.url) || [],
        }} />
        <JsonLd data={{
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          '@id': `${siteUrl}/#website`,
          'name': siteTitle,
          'url': siteUrl,
          'publisher': { '@id': `${siteUrl}/#organization` },
          'inLanguage': 'es',
        }} />
        {/* SSR theme overrides: emitted before ThemeProvider/children so the
            globals.css :root palette vars are overridden on first paint (zero
            FOUC). Re-rendered on save via revalidatePath('/', 'layout') in saveSiteConfig. */}
        <style dangerouslySetInnerHTML={{ __html: generateThemeCSS(config.theme_colors) }} />
        <style dangerouslySetInnerHTML={{ __html: generateTypographyCSS(config.branding?.font_display, config.branding?.font_body) }} />
        <style dangerouslySetInnerHTML={{ __html: generateHeaderColorsCSS(config.header_colors || {}) }} />
        <style dangerouslySetInnerHTML={{ __html: generateMenuColorsCSS(config.menu_colors || {}) }} />
        <style dangerouslySetInnerHTML={{ __html: generatePromoColorsCSS(config.promo_colors) }} />
        <style dangerouslySetInnerHTML={{ __html: generateSlideshowColorsCSS(config.slideshow_colors || {}) }} />
        <style dangerouslySetInnerHTML={{ __html: generateTestimonialsColorsCSS(config.testimonials_colors || {}) }} />
        <style dangerouslySetInnerHTML={{ __html: generateVisitColorsCSS(config.visit_colors || {}) }} />
        <style dangerouslySetInnerHTML={{ __html: generateFAQColorsCSS(config.faq_colors || {}) }} />
        <style dangerouslySetInnerHTML={{ __html: generateSecondaryHeaderColorsCSS(config.secondary_header_colors || {}) }} />
        <style dangerouslySetInnerHTML={{ __html: generateFooterColorsCSS(config.footer_colors || {}) }} />
        <style dangerouslySetInnerHTML={{ __html: generatePanelColorsCSS(config.panel_colors || {}) }} />
        <style dangerouslySetInnerHTML={{ __html: generateBlogColorsCSS(config.blog_colors || {}) }} />
        <ThemeProvider>
          <SiteConfigProvider config={config}>
            <div className="flex flex-col min-h-screen print:min-h-0 print:block">
              <main className="flex-grow print:grow-0">
                {children}
              </main>
              <Footer />
            </div>
          </SiteConfigProvider>
        </ThemeProvider>
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
