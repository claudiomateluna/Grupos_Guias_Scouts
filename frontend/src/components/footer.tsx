'use client';

import Link from 'next/link';
import { 
  IconoRRSSInstagram, 
  IconoRRSSFacebook, 
  IconoRRSSYoutube, 
  IconoRRSSTiktok, 
  IconoRRSSGoogle, 
  IconoRRSSEmail, 
  IconoRRSSWhatsApp 
} from './ui/iconos';
import UnitSlideShow from './unit-slideshow';
import { useSiteConfigSafe } from '@/contexts/site-config-context';

const SOCIAL_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  instagram: IconoRRSSInstagram,
  facebook: IconoRRSSFacebook,
  whatsapp: IconoRRSSWhatsApp,
  youtube: IconoRRSSYoutube,
  tiktok: IconoRRSSTiktok,
  google: IconoRRSSGoogle,
  email: IconoRRSSEmail,
};

const FALLBACK = {
  logo_footer: '/images/logos/agsch.svg',
  nombre_grupo: 'Grupo de Guías y Scouts',
  slogan: 'Siempre Guia - Siempre Scout',
  mision: 'Nuestra misión es contribuir a la educación de jóvenes para que participen en la construcción de un mundo mejor, donde las personas se desarrollen plenamente y jueguen un papel constructivo en la sociedad.',
  copyright: 'Grupo de Guías y Scouts',
  motto: 'Educación para la vida • Empoderamiento juvenil • Un mundo mejor',
  social: [
    { href: '', key: 'instagram' },
    { href: '', key: 'facebook' },
    { href: '', key: 'youtube' },
    { href: '', key: 'tiktok' },
    { href: '', key: 'google' },
    { href: 'mailto:contacto@migruposcout.cl', key: 'email' },
    { href: '', key: 'whatsapp' },
  ] as const,
  sede_nombre: 'Sede San José',
  direccion: 'San José de la Estrella 1004<br/>La Granja, Santiago, Chile',
  maps_embed: 'https://maps.google.com/maps?q=Guias%20y%20Scouts%20Nua%20Mana&t=&z=17&ie=UTF8&iwloc=&output=embed',
};

const NuaManaFooter = () => {
  const config = useSiteConfigSafe();
  const logoFooter = config?.branding.logo_footer ?? FALLBACK.logo_footer;
  const nombreGrupo = config?.branding.nombre_grupo ?? FALLBACK.nombre_grupo;
  const slogan = config?.branding.slogan ?? FALLBACK.slogan;
  const mision = config?.branding.mision ?? FALLBACK.mision;
  const copyright = config?.branding.copyright ?? FALLBACK.copyright;
  const motto = config?.branding.motto ?? FALLBACK.motto;
  const sedeNombre = config?.contact.sede_nombre ?? FALLBACK.sede_nombre;
  const direccion = config?.contact.direccion ?? FALLBACK.direccion;
  const mapsEmbed = config?.contact.maps_embed ?? FALLBACK.maps_embed;

  const socialLinks = (config?.social_list?.items ?? [])
    .filter(item => item.enabled && (item.placement || '').split(',').includes('footer'))
    .sort((a, b) => a.order - b.order)
    .map(item => ({
      href: item.url,
      icon: SOCIAL_ICONS[item.icon],
    }))
    .filter(item => item.icon) as { href: string; icon: React.ComponentType<{ className?: string }> }[];

  const direccionLines = direccion.split(/<br\s*\/?>/i);

  return (
    <footer className="no-print print:hidden bg-gradient-to-br from-foclr1 via-foclr2 to-foclr3 dark:from-fodclr1 dark:via-fodclr2 dark:to-fodclr3 text-foclr4 dark:text-fodclr4 py-16 px-6">
      <div className="max-w-[1080px] mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
          
          {/* Brand Section */}
          <div className="hidden sm:block space-y-6 col-span-2">
            <div className="flex justify-center md:justify-start">
              <img
                src={logoFooter}
                alt="Logo Nua Mana"
                className="h-20 w-auto object-contain"
              />
            </div>
            <div className="text-center md:text-left">
              <h4 className="text-xl text-center font-black uppercase font-(--inika) leading-none text-foclr4 dark:text-fodclr4">{nombreGrupo}</h4>
              <h5 className="text-lg text-center italic font-body text-foclr5 dark:text-fodclr5 font-bold mt-1">{slogan}</h5>
            </div>
            <p className="text-sm text-foclr6 dark:text-fodclr6 text-justify leading-relaxed font-body">
              {mision}
            </p>
            <div className="flex flex-wrap gap-3 justify-center md:justify-cenmter pt-4">
              {socialLinks.map((social, idx) => (
                <a key={idx} href={social.href} target="_blank" rel="noopener noreferrer" className="p-2.5 bg-foclr7 dark:bg-fodclr7 text-foclr8 dark:text-fodclr8 rounded-full hover:bg-foclr7 hover:scale-110 transition-all shadow-md">
                  <social.icon className="w-5 h-5" />
                </a>
              ))}
            </div>
          </div>

          {/* Contact Section */}
          <div className="space-y-6 text-center md:text-left">
            <h4 className="text-lg font-black uppercase font-display tracking-widest text-foclr9 dark:text-fodclr9">Encuéntranos</h4>
            <div className="flex flex-col sm:flex-row items-center md:items-start">
              <div className="shrink-0">
                <Link href="#">
                </Link>
              </div>
              <div className="text-center sm:text-left">
                <Link href="#" className="block text-foclr4 dark:text-fodclr5 font-black font-display uppercase text-sm hover:text-foclr9 dark:hover:text-fodclr9 transition-colors">
                  {sedeNombre}
                </Link>
                <p className="text-sm font-body mt-1 leading-relaxed">
                  {direccionLines.map((line, i) => (
                    <span key={i}>
                      {line}
                      {i < direccionLines.length - 1 && <br />}
                    </span>
                  ))}
                </p>
              </div>
            </div>
            <div className="rounded-3xl overflow-hidden shadow-lg h-48 dark:grayscale hover:grayscale-0 transition-all duration-500">
              <iframe
                src={mapsEmbed}
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen={true}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>

          {/* Units Section */}
          <div className="hidden lg:block space-y-6">
            <h4 className="text-lg font-black uppercase font-display tracking-widest text-foclr9 dark:text-fodclr9 text-center">Nuestras Unidades</h4>
            <div className="p-1">
              <UnitSlideShow />
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-foclr10 dark:border-fodclr10 text-center space-y-2">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-foclr4 dark:text-fodclr4">
            🅮 {new Date().getFullYear()} {copyright}
          </p>
          <p className="text-[0.8em] font-body dark:text-fodclr5 uppercase tracking-widest">
            {motto}
          </p>
        </div>
        <div className="text-center mt-4">
          <p className="text-[0.7em] font-body dark:text-fodclr5 uppercase tracking-widest">
            Basado en la PWA de <a href="https://www.nuamana.cl" target="_blank" rel="noopener noreferrer" className="underline hover:text-foclr9 dark:hover:text-fodclr9 transition-colors">Nua Mana</a> obten la tuya en Github: <a href="https://github.com/claudiomateluna/Grupos_Guias_Scouts" target="_blank" rel="noopener noreferrer" className="underline hover:text-foclr9 dark:hover:text-fodclr9 transition-colors">PWA Grupos Guias Scouts</a> o <a href="https://github.com/claudiomateluna/Distritos_Guias_Scouts" target="_blank" rel="noopener noreferrer" className="underline hover:text-foclr9 dark:hover:text-fodclr9 transition-colors">PWA Distritos Guias Scouts</a>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default NuaManaFooter;
