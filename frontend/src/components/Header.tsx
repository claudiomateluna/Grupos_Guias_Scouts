'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Menubar from './ui/menu';
import { 
  IconoRRSSInstagram, 
  IconoRRSSFacebook, 
  IconoRRSSYoutube, 
  IconoRRSSTiktok, 
  IconoRRSSGoogle, 
  IconoRRSSEmail, 
  IconoRRSSWhatsApp, 
  IconoMenu, 
  IconoAcceso 
} from './ui/iconos';
import { useTheme } from '@/contexts/theme-context';
import { useSiteConfigSafe } from '@/contexts/site-config-context';
import { supabase } from '@/lib/supabase';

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
  logo_header: '/images/logos/agsch.webp',
  pretitulo: 'Guías y Scouts',
  nombre_corto: 'Mi Grupo',
  slogan: 'Siempre Guia - Siempre Scout',
  label_panel: 'Mi Panel',
  label_login: 'Acceder',
};

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [user, setUser] = useState<any>(null);
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();

  const config = useSiteConfigSafe();
  const logoHeader = config?.branding.logo_header ?? FALLBACK.logo_header;
  const pretitulo = config?.branding.pretitulo ?? FALLBACK.pretitulo;
  const nombreCorto = config?.branding.nombre_corto ?? FALLBACK.nombre_corto;
  const slogan = config?.branding.slogan ?? FALLBACK.slogan;
  const labelPanel = config?.navigation.label_panel ?? FALLBACK.label_panel;
  const labelLogin = config?.navigation.label_login ?? FALLBACK.label_login;

  const socialLinks = (config?.social_list?.items ?? [])
    .filter(item => item.enabled && (item.placement || '').split(',').includes('header'))
    .sort((a, b) => a.order - b.order)
    .map(item => ({
      href: item.url,
      label: item.label,
      Icon: SOCIAL_ICONS[item.icon] ?? IconoRRSSInstagram,
    }));

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };

    window.addEventListener('scroll', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      subscription.unsubscribe();
    };
  }, []);

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 w-full z-[90] transform-gpu [transform:translateZ(0)] transition-[padding,background-color,background-image,box-shadow] duration-500 ${
          isScrolled
            ? 'bg-gradient-to-br from-hclr10 dark:from-hdclr10 via-hclr12 dark:via-hdclr12 to-hclr13 dark:to-hdclr13 backdrop-blur-lg shadow-xl py-1'
            : 'bg-transparent py-4'
        }`}
      >
        <div className="max-w-[1080px] mx-auto px-2 flex justify-between items-center">
          <div className="flex items-center gap-2 md:gap-4">
            <div className="border-r-2 border-hclr2 dark:border-hdclr2 pr-2 md:pr-4">
              <button
                onClick={() => setIsMenuOpen(true)}
                className="p-2 text-hclr1 dark:text-hdclr1 hover:bg-hclr6 dark:hover:bg-hdclr6 rounded-xl transition-colors focus:outline-none"
              >
                <IconoMenu className="h-7 w-7" />
              </button>
            </div>
            
            <Link href="/" className="flex items-center gap-2 group">
              <img
                src={logoHeader}
                alt="Logo"
                style={{ height: '60px', width: 'auto' }}
                className="transform group-hover:scale-105 transition-transform"
              />
              <div className="flex flex-col">
                <span className="text-[0.9em] font-black uppercase tracking-wider text-hclr3 dark:text-hdclr3 leading-none">{pretitulo}</span>
                <span className="text-xl md:text-2xl font-black font-display uppercase tracking-tight text-hclr4 dark:text-hdclr4 leading-tight">{nombreCorto}</span>
                <span className="text-xs font-bold text-hclr5 dark:text-hdclr5 lowercase tracking-wide leading-none">{slogan}</span>
              </div>
            </Link>
          </div>

          <div className="flex items-center space-x-1 md:space-x-3">
            <div className="hidden sm:flex items-center space-x-2 mr-2">
              {socialLinks.map(({ href, label, Icon }, idx) => (
                <a
                  key={`${label}-${idx}`}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 text-hclr7 dark:text-hdclr7 hover:text-hclr9 dark:hover:text-hdclr9 hover:bg-hclr6 dark:hover:bg-hdclr6 rounded-xl transition-colors"
                >
                  <Icon className="h-5 w-5" />
                </a>
              ))}
            </div>

            <button
              onClick={toggleTheme}
              className="p-2 text-hclr8 dark:text-hdclr8 hover:bg-hclr6 dark:hover:bg-hdclr6 rounded-xl transition-colors focus:outline-none"
              aria-label="Cambiar tema"
            >
              {theme === 'dark' ? (
                <svg className="w-6 h-6 text-hdclr5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 9H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              ) : (
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              )}
            </button>

            {user ? (
              <Link
                href="/panel"
                className="bg-hclr11 dark:bg-hdclr11 text-white px-3 py-2 rounded-xl text-[0.8em] font-black uppercase tracking-wider flex items-center space-x-2 hover:bg-hclr9 dark:hover:bg-hdclr9 transition-colors shadow-md"
              >
                <div
                  className="w-4 h-4 bg-current"
                  style={{
                    WebkitMaskImage: 'url(/images/iconos/icono_panel.svg)',
                    maskImage: 'url(/images/iconos/icono_panel.svg)',
                    WebkitMaskSize: 'contain',
                    maskSize: 'contain',
                    WebkitMaskRepeat: 'no-repeat',
                    maskRepeat: 'no-repeat',
                    WebkitMaskPosition: 'center',
                    maskPosition: 'center',
                  }}
                />
                <span className="hidden md:inline">{labelPanel}</span>
              </Link>
            ) : (
              <button
                onClick={() => router.push('/login')}
                className="bg-hclr11 dark:bg-hdclr11 text-white px-3 py-2 rounded-xl text-[0.8em] font-black uppercase tracking-wider flex items-center space-x-2 hover:bg-hclr9 dark:hover:bg-hdclr9 transition-colors shadow-md"
              >
                <IconoAcceso className="w-4 h-4" />
                <span className="hidden md:inline">{labelLogin}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <Menubar isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />
    </>
  );
};

export default Header;
