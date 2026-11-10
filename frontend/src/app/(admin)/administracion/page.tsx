/**
 * Administracion Page
 * Client component with auth guard (same pattern as /panel).
 * Only rol_id = 1 (Admin) can access.
 *
 * Top-level tabs are driven by ADMIN_ZONES metadata (Inicio / Header / Footer /
 * Global / Menú de Navegación). Zone tabs render a ZoneConfigForm per zone;
 * the Menú de Navegación tab (tabOnly) renders the existing MenuManager CRUD.
 * Config is loaded through the getSiteConfig() server action — the client must
 * NOT call loadSiteConfig directly (unstable_cache is server-only once re-enabled).
 */

'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Rol } from '@/lib/roles';
import { DEFAULT_SITE_CONFIG } from '@/lib/site-config';
import { ADMIN_ZONES } from '@/lib/admin-zones';
import { getSiteConfig } from '@/app/(admin)/actions/get-site-config';
import SecondaryHeader from '@/components/SecondaryHeader';
import ZoneConfigForm from '@/components/admin/ZoneConfigForm';
import MenuManager from '@/components/admin/MenuManager';
import SocialEditor from '@/components/admin/SocialEditor';
import ContentManager from '@/components/admin/ContentManager';
import UnitManager from '@/components/admin/UnitManager';
import type { SiteConfigRecord } from '@/lib/site-config.types';
import type { MenuItem } from '@/lib/menu-items.types';
import type { PaginaContenido } from '@/lib/paginas-contenido.types';

export default function AdministracionPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [config, setConfig] = useState<SiteConfigRecord>(DEFAULT_SITE_CONFIG);
  const [activeZoneId, setActiveZoneId] = useState<string>(ADMIN_ZONES[0].id);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [pages, setPages] = useState<PaginaContenido[]>([]);

  const fetchMenuItems = async () => {
    const { data } = await supabase
      .from('menu_items')
      .select('*')
      .order('orden');
    if (data) setMenuItems(data as MenuItem[]);
  };

  const fetchPages = async () => {
    const { data } = await supabase
      .from('paginas_contenido')
      .select('*')
      .order('orden');
    if (data) setPages(data as PaginaContenido[]);
  };

  useEffect(() => {
    async function checkAuth() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { router.push('/login'); return; }

      const { data: perfil } = await supabase
        .from('perfiles')
        .select('rol_id')
        .eq('id', session.user.id)
        .single();

      if (!perfil) {
        await supabase.auth.signOut();
        router.push('/login');
        return;
      }

      if (perfil.rol_id !== Rol.Admin) { router.push('/panel'); return; }

      try {
        const loaded = await getSiteConfig();
        setConfig(loaded);
      } catch { setConfig(DEFAULT_SITE_CONFIG); }

      await fetchMenuItems();
      await fetchPages();
      setAuthorized(true);
      setLoading(false);
    }

    checkAuth();
  }, [router]);

  const activeZone = ADMIN_ZONES.find((z) => z.id === activeZoneId) ?? ADMIN_ZONES[0];

  if (loading) {
    return (
      <div className="min-h-screen bg-clr1 dark:bg-dclr1 font-body transition-colors">
        <SecondaryHeader />
        <div className="max-w-[1080px] mx-auto px-4 pt-32 pb-16 text-center font-body text-clr3 italic tracking-widest uppercase text-[0.8em]">
          Cargando administración...
        </div>
      </div>
    );
  }

  if (!authorized) return null;

  return (
    <div className="min-h-screen bg-clr1 dark:bg-dclr1 font-body transition-colors">
      <SecondaryHeader />
      <main className="max-w-[1080px] mx-auto px-4 pt-32 pb-16 animate-in fade-in slide-in-from-bottom-8 duration-700">
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-black font-display text-clr4 dark:text-dclr4 uppercase tracking-tighter">
            Administración del Sitio
          </h1>
          <p className="text-sm text-clr3 font-bold uppercase tracking-widest mt-2">
            Configuración general de la plataforma
          </p>
        </div>

        {/* Top-level tabs: Inicio / Header / Footer / Global / Menú de Navegación */}
        <div className="flex gap-2 mb-6 flex-wrap">
          {ADMIN_ZONES.map((zone) => (
            <button
              key={zone.id}
              onClick={() => setActiveZoneId(zone.id)}
              className={`px-5 py-2.5 rounded-2xl font-black text-sm uppercase tracking-widest transition-all ${
                activeZoneId === zone.id
                  ? 'bg-clr4 text-clr1 shadow-lg'
                  : 'bg-clr1 dark:bg-dclr1 text-clr3 hover:text-clr4'
              }`}
            >
              <span>{zone.icon}</span> {zone.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {activeZone.id === 'social' ? (
          <div className="bg-gradient-to-br from-tclr1 to-tclr2 dark:from-tdclr1 dark:to-tdclr2 rounded-[1rem] p-4 md:p-6 shadow-2xl border border-clr7 dark:border-dclr7">
            <h2 className="text-xl font-black font-display text-tclr3 dark:text-tdclr3 uppercase tracking-tighter mb-4">
              Redes Sociales
            </h2>
            <p className="text-xs text-tclr6 dark:text-tdclr6 mb-6">
              Administra las redes sociales del sitio. Los cambios se reflejan inmediatamente.
            </p>
            <SocialEditor />
          </div>
        ) : activeZone.id === 'menu' ? (
          <div className="bg-gradient-to-br from-tclr1 to-tclr2 dark:from-tdclr1 dark:to-tdclr2 rounded-[1rem] p-4 md:p-6 shadow-2xl border border-clr7 dark:border-dclr7">
            <h2 className="text-xl font-black font-display text-tclr3 dark:text-tdclr3 uppercase tracking-tighter mb-4">
              Menú de Navegación
            </h2>
            <p className="text-xs text-tclr6 dark:text-tdclr6 mb-6">
              Administra los ítems del menú lateral. Los cambios se reflejan inmediatamente en el sitio.
            </p>
            <MenuManager items={menuItems} onUpdate={fetchMenuItems} />
          </div>
        ) : activeZone.id === 'contenido' ? (
          <div className="bg-gradient-to-br from-tclr1 to-tclr2 dark:from-tdclr1 dark:to-tdclr2 rounded-[1rem] p-4 md:p-6 shadow-2xl border border-clr7 dark:border-dclr7">
            <h2 className="text-xl font-black font-display text-tclr3 dark:text-tdclr3 uppercase tracking-tighter mb-4">
              Contenido de Páginas
            </h2>
            <p className="text-xs text-tclr6 dark:text-tdclr6 mb-6">
              Administra el contenido de las páginas estáticas (Acerca De / Lo Que Hacemos). Los cambios se reflejan al recargar.
            </p>
            <ContentManager pages={pages} onUpdate={fetchPages} />
          </div>
        ) : activeZone.id === 'unidades' ? (
          <div className="bg-gradient-to-br from-tclr1 to-tclr2 dark:from-tdclr1 dark:to-tdclr2 rounded-[1rem] p-4 md:p-6 shadow-2xl border border-clr7 dark:border-dclr7">
            <h2 className="text-xl font-black font-display text-tclr3 dark:text-tdclr3 uppercase tracking-tighter mb-4">
              Administración de Unidades
            </h2>
            <p className="text-xs text-tclr6 dark:text-tdclr6 mb-6">
              Administra la identidad, mística, lemas, propuesta pedagógica, colores y logos de cada unidad scout.
            </p>
            <UnitManager />
          </div>
        ) : (
          <ZoneConfigForm key={activeZone.id} zone={activeZone} config={config} />
        )}
      </main>
    </div>
  );
}
