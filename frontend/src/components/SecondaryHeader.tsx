'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import Menubar from './ui/menu';
import { IconoMenu, IconoAcceso } from './ui/iconos';
import { useTheme } from '@/contexts/theme-context';
import { useSiteConfigSafe } from '@/contexts/site-config-context';
import { supabase } from '@/lib/supabase';

const SecondaryHeader = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [user, setUser] = useState<any>(null);
  const router = useRouter();
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const config = useSiteConfigSafe();
  const logoHeader = config?.branding.logo_header ?? '/images/logos/agsch.webp';
  const pretitulo = config?.branding.pretitulo ?? 'Guías y Scouts';
  const nombreCorto = config?.branding.nombre_corto ?? 'Mi Grupo';
  const slogan = config?.branding.slogan ?? 'Siempre Guia - Siempre Scout';
  const [title, setTitle] = useState('');

  // Notificaciones
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const pageTitles: Record<string, string> = {
      '/acerca-de': 'Acerca de',
      '/acerca-de/quienes-somos': 'Quiénes Somos',
      '/acerca-de/nuestra-historia': 'Nuestra Historia',
      '/acerca-de/mision-y-vision': 'Misión y Visión',
      '/acerca-de/nuestro-equipo': 'Nuestro Equipo',
      '/acerca-de/nuestros-apoderados': 'Nuestros Apoderados',
      '/acerca-de/institucion-patrocinante': 'Institución Patrocinante',
      '/lo-que-hacemos': 'Lo que Hacemos',
      '/lo-que-hacemos/ley-y-promesa': 'Ley y Promesa',
      '/lo-que-hacemos/metodo-scout': 'Método Scout',
      '/lo-que-hacemos/aprender-haciendo': 'Aprender Haciendo',
      '/lo-que-hacemos/sistema-de-equipos': 'Sistema de Equipos',
      '/lo-que-hacemos/vida-al-aire-libre': 'Vida al Aire Libre',
      '/lo-que-hacemos/habilidades-y-tecnicas': 'Habilidades y Técnicas',
      '/lo-que-hacemos/vida-reflexiva': 'Vida Reflexiva',
      '/lo-que-hacemos/programa-y-actividades': 'Programa y Actividades',
      '/blog': 'Blog',
      '/recuperar-contrasena': 'Recuperar Contraseña',
      '/cambiar-contrasena': 'Nueva Contraseña',
    };
    
    if (pathname.startsWith('/blog')) {
      setTitle(pageTitles[pathname] || 'Blog');
    } else {
      setTitle(pageTitles[pathname] || '');
    }
  }, [pathname]);

  const fetchNotifications = async (userId: string) => {
    const { data } = await supabase
      .from('notificaciones')
      .select('*')
      .eq('perfil_id', userId)
      .order('created_at', { ascending: false });
    
    if (data) {
      setNotifications(data);
      setUnreadCount(data.filter(n => !n.leido).length);
    }
  };

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    
    supabase.auth.getSession().then(({ data: { session } }) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser) fetchNotifications(currentUser.id);
    }).catch(() => {}); // Silenciar errores de red durante cold start

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser) fetchNotifications(currentUser.id);
    });

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      subscription.unsubscribe();
    }
  }, []);

  useEffect(() => {
    if (user) {
      import('@/utils/push-notifications').then(({ subscribeUserToPush }) => {
        subscribeUserToPush();
      });
    }
  }, [user]);


  const markAsRead = async (id: string) => {
    await supabase.from('notificaciones').update({ leido: true }).eq('id', id);
    if (user) fetchNotifications(user.id);
  };

  const deleteNotification = async (id: string) => {
    await supabase.from('notificaciones').delete().eq('id', id);
    if (user) fetchNotifications(user.id);
  };

  const handleNotifClick = async (notif: { id: string; leido: boolean; link_url?: string }) => {
    if (!notif.leido) {
      await supabase.from('notificaciones').update({ leido: true }).eq('id', notif.id);
      if (user) fetchNotifications(user.id);
    }
    setIsNotificationsOpen(false);
    if (notif.link_url) {
      window.location.href = notif.link_url;
    }
  };

  const getTipoEmoji = (tipo: string) => {
    switch(tipo) {
      case 'progresion': return '🐾';
      case 'inventario': return '📦';
      case 'tesoreria': return '💰';
      case 'ceremonia_etapa': return '🎉';
      case 'ceremonia_promesa': return '⛪';
      case 'ceremonia_paso': return '👣';
      case 'ceremonia': return '🏆';
      case 'perfil': return (
        <div className="w-4 h-4 bg-current" style={{ WebkitMaskImage: 'url(/images/iconos/icono_panel.svg)', maskImage: 'url(/images/iconos/icono_panel.svg)', WebkitMaskSize: 'contain', maskSize: 'contain', WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat', WebkitMaskPosition: 'center', maskPosition: 'center' }}></div>
      );
      default: return '🔔';
    }
  };

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 w-full z-[90] transform-gpu [transform:translateZ(0)] transition-[padding,background-color,background-image,box-shadow] duration-500 ${
          isScrolled
            ? 'bg-gradient-to-br from-shclr12 dark:from-shdclr12 via-shclr13 dark:via-shdclr13 to-shclr14 dark:to-shdclr14 backdrop-blur-lg shadow-xl py-1'
            : 'bg-transparent py-4'
        }`}
      >
        <div className="max-w-[1080px] mx-auto px-2 flex justify-between items-center">
          <div className="flex items-center gap-2 md:gap-4">
            <div className="border-r-2 border-shclr2 dark:border-shdclr2 pr-2 md:pr-4">
              <button
                onClick={() => setIsMenuOpen(true)}
                className="p-2 text-shclr1 dark:text-shdclr1 hover:bg-shclr6 dark:hover:bg-shdclr6 rounded-xl transition-colors focus:outline-none"
              >
                <IconoMenu className="h-7 w-7" />
              </button>
            </div>
            
            <Link href="/" className="flex items-center gap-2 group">
              <img
                src={logoHeader}
                alt="Logo"
                style={{ height: '60px', width: 'auto' }}
                className="object-contain group-hover:scale-110 transition-transform duration-500"
              />
              <div className="sm:flex flex-col justify-center">
                <div className="text-[0.7em] md:text-[0.85em] text-shclr3 dark:text-shdclr3 uppercase tracking-widest leading-none mb-[-1px] md:mb-[-3px]">{pretitulo}</div>
                <div className="text-[1.2em] md:text-[1.5em] text-shclr4 dark:text-shdclr4 font-black uppercase leading-none tracking-tighter font-inika">{nombreCorto}</div>
                <div className="text-[0.7em] md:text-[0.87em] text-shclr5 dark:text-shdclr5 italic leading-none mt-[-3px] md:mt-[-6px]">{slogan}</div>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-2 md:gap-6">
            <div className="hidden lg:block text-right">
              <h2 className="text-lg font-black font-display text-shclr10 dark:text-shdclr10 uppercase tracking-widest leading-none">{title}</h2>
            </div>

            <div className="flex items-center gap-1 md:gap-4 border-l border-clr7 dark:border-dclr7 pl-2 md:pl-6">
              
              {user && (
                <button
                  onClick={() => setIsNotificationsOpen(true)}
                  className="relative p-1 bg-shclr6 dark:bg-shdclr6 rounded-2xl text-shclr8 dark:text-shdclr8 hover:bg-shclr7 dark:hover:bg-shdclr7 hover:text-shclr9 dark:hover:text-shdclr9 transition-all shadow-md group"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                  </svg>
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-shclr4 text-[9px] font-bold text-clr1 shadow-lg animate-pulse">
                      {unreadCount}
                    </span>
                  )}
                </button>
              )}

              {user ? (
                <Link href="/panel" className="hidden sm:flex items-center gap-2 text-shclr10 dark:text-shdclr10 font-black uppercase text-[0.8em] tracking-widest hover:text-shclr11 dark:hover:text-shdclr11 transition-colors">
                  <div className="w-6 h-6 bg-current" style={{ WebkitMaskImage: 'url(/images/iconos/icono_panel.svg)', maskImage: 'url(/images/iconos/icono_panel.svg)', WebkitMaskSize: 'contain', maskSize: 'contain', WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat', WebkitMaskPosition: 'center', maskPosition: 'center' }}></div>
                  <span>Mi Panel</span>
                </Link>
              ) : (
                <Link href="/login" className="hidden sm:flex items-center gap-2 text-shclr10 dark:text-shdclr10 font-black uppercase text-xs tracking-widest hover:text-shclr11 dark:hover:text-shdclr11 transition-colors">
                  <IconoAcceso className="w-5 h-5" />
                  <span>Acceder</span>
                </Link>
              )}

              <button
                onClick={toggleTheme}
                className="p-1 bg-shclr6 dark:bg-shdclr6 rounded-2xl text-shclr8 dark:text-shdclr8 hover:bg-shclr7 dark:hover:bg-shdclr7 hover:text-shclr9 dark:hover:text-shdclr9 transition-all shadow-md"
              >
                {theme === 'dark' ? (
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </div>

        <Menubar isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />
      </header>

      {/* Drawer de Notificaciones */}
      {isNotificationsOpen && (
        <div className="fixed inset-0 z-[100] flex justify-end">
          {/* Overlay */}
          <div 
            className="absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
            onClick={() => setIsNotificationsOpen(false)}
          ></div>

          {/* Panel */}
          <div className="relative w-full max-w-sm bg-gray-50 dark:bg-zinc-950 border-l border-gray-200 dark:border-zinc-800 h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
            <div className="p-6 border-b border-gray-200 dark:border-zinc-800 flex justify-between items-center bg-white dark:bg-zinc-900">
              <div className="flex items-center gap-3">
                <span className="text-2xl">🔔</span>
                <h2 className="text-[1.2em] font-black uppercase text-gray-900 dark:text-zinc-100 tracking-widest">Notificaciones</h2>
              </div>
              <button 
                onClick={() => setIsNotificationsOpen(false)}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-zinc-200 hover:bg-[#cb3327] hover:text-white transition-all font-bold cursor-pointer"
                aria-label="Cerrar notificaciones"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
              {notifications.length === 0 ? (
                <div className="text-center p-10 text-gray-500 dark:text-zinc-400">
                  <span className="text-4xl block mb-2">📭</span>
                  <p className="font-bold uppercase text-[0.8em] tracking-widest">No hay notificaciones</p>
                </div>
              ) : (
                notifications.map(notif => (
                  <div 
                    key={notif.id} 
                    onClick={() => handleNotifClick(notif)}
                    className={`p-4 rounded-2xl border border-l-4 transition-all cursor-pointer hover:bg-gray-100 dark:hover:bg-zinc-800/80 hover:scale-[1.01] ${
                      notif.leido 
                        ? 'bg-white/80 dark:bg-zinc-900/60 border-gray-200 dark:border-zinc-800 border-l-gray-400 dark:border-l-zinc-600 opacity-80' 
                        : 'bg-white dark:bg-zinc-900 border-gray-200 dark:border-zinc-800 border-l-[#cb3327] shadow-md'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{getTipoEmoji(notif.tipo)}</span>
                        <h4 className="font-black text-[0.9em] text-gray-900 dark:text-zinc-100 leading-tight">{notif.titulo}</h4>
                      </div>
                    </div>
                    <p className="text-[0.85em] text-gray-700 dark:text-zinc-300 mb-3 leading-snug">{notif.mensaje}</p>
                    
                    <div className="flex justify-between items-center">
                      <span className="text-[0.8em] font-bold uppercase text-gray-500 dark:text-zinc-400">
                        {new Date(notif.created_at).toLocaleDateString('es-CL', { day: '2-digit', month: 'short', hour: '2-digit', minute:'2-digit' })}
                      </span>
                      <div className="flex gap-2">
                        {!notif.leido && (
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              markAsRead(notif.id);
                            }}
                            className="p-1.5 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-600 hover:text-white dark:hover:bg-emerald-600 dark:hover:text-white rounded-lg transition-colors cursor-pointer"
                            title="Marcar como leída"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                          </button>
                        )}
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteNotification(notif.id);
                          }}
                          className="p-1.5 bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 hover:bg-red-600 hover:text-white dark:hover:bg-red-600 dark:hover:text-white rounded-lg transition-colors cursor-pointer"
                          title="Eliminar"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default SecondaryHeader;
