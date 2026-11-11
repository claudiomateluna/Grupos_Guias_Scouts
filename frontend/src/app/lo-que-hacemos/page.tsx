import { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import PageTemplate from '@/components/PageTemplate';
import { JsonLd } from '@/components/json-ld';
import MarkdownRenderer from '@/components/markdown-renderer';
import { readContentFile, getAllContentMetadata } from '@/lib/content-service';

export async function generateMetadata(): Promise<Metadata> {
  const { metadata } = await readContentFile('lo-que-hacemos', 'lo-que-hacemos');
  return {
    title: metadata.title || 'Lo que hacemos',
    description: metadata.description || 'Actividades, proyectos y vida al aire libre',
    openGraph: {
      title: metadata.title || 'Lo que hacemos',
      description: metadata.description || 'Actividades, proyectos y vida al aire libre',
      images: metadata.image ? [{ url: metadata.image, width: 1200, height: 630 }] : undefined,
      type: 'website',
    },
  };
}

export default async function LoQueHacemosPage() {
  const { content, metadata, format } = await readContentFile('lo-que-hacemos', 'lo-que-hacemos');
  const allContent = await getAllContentMetadata('lo-que-hacemos');

  const subPages = allContent
    .filter(item => item.slug !== 'lo-que-hacemos')
    .map(item => ({
      slug: item.slug,
      title: item.metadata.title || item.slug,
      description: item.metadata.description || '',
      image: item.metadata.image || '/agsch.svg'
    }));

  const hasContent = content && content.trim().length > 0 && content.trim() !== '## Lo que hacemos';

  return (
    <PageTemplate title={metadata.title || 'Lo que Hacemos'}>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        'itemListElement': [
          { '@type': 'ListItem', 'position': 1, 'name': 'Inicio', 'item': '/' },
          { '@type': 'ListItem', 'position': 2, 'name': metadata.title || 'Lo que hacemos' },
        ],
      }} />
      <section className="space-y-12">
        {hasContent ? (
          <MarkdownRenderer content={content} format={format} />
        ) : (
          <div className="p-12 text-center bg-pclr1 dark:bg-pdclr1 rounded-3xl border border-dashed border-pclr13 dark:border-pdclr13 space-y-4">
            <span className="text-4xl block">🏕️</span>
            <h2 className="text-2xl font-black uppercase text-pclr4 dark:text-pdclr4 font-display">
              {metadata.title || 'Lo Que Hacemos'}
            </h2>
            <p className="text-[0.9em] text-pclr4 dark:text-pdclr4 opacity-75 max-w-xl mx-auto leading-relaxed">
              Esta sección se encuentra actualmente en configuración por el equipo directivo.
              Pronto encontrarás aquí el detalle de nuestras actividades, métodos y proyectos al aire libre.
            </p>
          </div>
        )}

        {subPages.length > 0 && (
          <div className="pt-12 border-t border-clr7 dark:border-dclr7">
            <h2 className="text-3xl font-black font-display text-clr4 dark:text-dclr4 uppercase tracking-tighter mb-8">
              Nuestra Metodología
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {subPages.map((item) => (
                <Link
                  key={item.slug}
                  href={`/lo-que-hacemos/${item.slug}`}
                  className="group p-6 bg-clr1 dark:bg-dclr1 rounded-[2rem] border border-transparent hover:border-clr4 hover:bg-clr1 dark:hover:bg-dclr1 transition-all shadow-sm hover:shadow-xl flex gap-4 items-center"
                >
                  <div className="shrink-0 w-24 h-24 rounded-2xl overflow-hidden bg-clr1 dark:bg-dclr1 shadow-md border-2 border-clr1 dark:border-dclr1 group-hover:scale-110 transition-transform duration-500">
                    <Image src={item.image} alt={item.title} width={100} height={100} className="w-full h-full object-contain" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black font-display text-clr4 dark:text-dclr4 uppercase group-hover:text-clr4 transition-colors leading-none mb-2">
                      {item.title}
                    </h3>
                    <p className="text-xs text-clr3 dark:text-dclr3 line-clamp-2 font-bold">{item.description}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>
    </PageTemplate>
  );
}
