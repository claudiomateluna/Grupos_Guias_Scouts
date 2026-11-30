import { useState } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import type { Unidad } from '@/types';

interface RamaDefault {
  ramaKey: string;
  nombre: string;
  nombre_unidad: string;
  lema: string;
  rango_edad: string;
  marco_simbolico: string;
  descripcion: string;
  descripcion_larga: string;
  primario: string;
  secundario: string;
  fondo: string;
  fondo_oscuro: string;
  hero_gradient_from: string;
  hero_gradient_via: string;
  hero_gradient_to: string;
  logo_unidad_url: string;
  logo_rama_url: string;
  bandera_url: string;
  simbolo_url: string;
}

const RAMAS_DEFAULTS: Record<string, RamaDefault> = {
  bandada: {
    ramaKey: 'bandada',
    nombre: 'Bandada',
    nombre_unidad: 'Golondrinas',
    lema: '¡Siempre Mejor!',
    rango_edad: '7 a 11 años',
    marco_simbolico: 'Antú y Solsiré',
    descripcion: 'Niñas de 7 a 11 años',
    descripcion_larga: 'La Bandada de Golondrinas reúne a niñas de 7 a 11 años que despliegan sus alas viviendo el marco simbólico de Antú y Solsiré.',
    primario: '#2b2c77',
    secundario: '#ffffff',
    fondo: '#fffdf0',
    fondo_oscuro: '#191500',
    hero_gradient_from: 'rgba(0, 183, 220, 0.95)',
    hero_gradient_via: 'rgba(0, 183, 220, 0.8)',
    hero_gradient_to: 'rgba(245, 205, 22, 0.4)',
    logo_unidad_url: '/images/logos/iconos_UnidadesBandada.webp',
    logo_rama_url: '/images/logos/iconos_golondrinas.svg',
    bandera_url: '/images/logos/iconos_UnidadesBandada.webp',
    simbolo_url: '/images/logos/iconos_golondrinas.svg',
  },
  manada: {
    ramaKey: 'manada',
    nombre: 'Manada',
    nombre_unidad: 'Lobatos y Lobeznas',
    lema: '¡Siempre Mejor!',
    rango_edad: '7 a 11 años',
    marco_simbolico: 'El Libro de las Tierras Vírgenes (Mowgli)',
    descripcion: 'Niños y niñas de 7 a 11 años',
    descripcion_larga: 'La Manada de Lobatos es la primera etapa del camino scout.',
    primario: '#f5cd16',
    secundario: '#2b2c77',
    fondo: '#fffdf0',
    fondo_oscuro: '#191500',
    hero_gradient_from: 'rgba(43, 44, 119, 0.95)',
    hero_gradient_via: 'rgba(43, 44, 119, 0.8)',
    hero_gradient_to: 'rgba(245, 205, 22, 0.4)',
    logo_unidad_url: '/images/logos/iconos_UnidadesManada.webp',
    logo_rama_url: '/images/logos/iconos_lobatos.svg',
    bandera_url: '/images/logos/iconos_UnidadesManada.webp',
    simbolo_url: '/images/logos/iconos_lobatos.svg',
  },
  compania: {
    ramaKey: 'compania',
    nombre: 'Compañía',
    nombre_unidad: 'Guías',
    lema: '¡Siempre Listas!',
    rango_edad: '11 a 15 años',
    marco_simbolico: 'Sistema de Patrullas para Guiadoras',
    descripcion: 'Guías de 11 a 15 años',
    descripcion_larga: 'La Compañía de Guías reúne a jóvenes de 11 a 15 años.',
    primario: '#00b7dc',
    secundario: '#e7a913',
    fondo: '#f0faff',
    fondo_oscuro: '#001b22',
    hero_gradient_from: 'rgba(8, 51, 68, 0.95)',
    hero_gradient_via: 'rgba(8, 51, 68, 0.8)',
    hero_gradient_to: 'rgba(0, 183, 220, 0.4)',
    logo_unidad_url: '/images/logos/iconos_UnidadesCia.webp',
    logo_rama_url: '/images/logos/iconos_guias.svg',
    bandera_url: '/images/logos/iconos_UnidadesCia.webp',
    simbolo_url: '/images/logos/iconos_guias.svg',
  },
  tropa: {
    ramaKey: 'tropa',
    nombre: 'Tropa',
    nombre_unidad: 'Scouts',
    lema: '¡Siempre Listos!',
    rango_edad: '11 a 15 años',
    marco_simbolico: 'Sistema de Patrullas y Vida al Aire Libre',
    descripcion: 'Scouts de 11 a 15 años',
    descripcion_larga: 'La Tropa de Scouts es el espacio para jóvenes de 11 a 15 años.',
    primario: '#1e592d',
    secundario: '#FFFFFF',
    fondo: '#f2f8f3',
    fondo_oscuro: '#091c0e',
    hero_gradient_from: 'rgba(20, 83, 45, 0.95)',
    hero_gradient_via: 'rgba(20, 83, 45, 0.8)',
    hero_gradient_to: 'rgba(30, 89, 45, 0.4)',
    logo_unidad_url: '/images/logos/iconos_UnidadesTropa.webp',
    logo_rama_url: '/images/logos/iconos_scouts.svg',
    bandera_url: '/images/logos/iconos_UnidadesTropa.webp',
    simbolo_url: '/images/logos/iconos_scouts.svg',
  },
  avanzada: {
    ramaKey: 'avanzada',
    nombre: 'Avanzada',
    nombre_unidad: 'Pioneros y Pioneras',
    lema: '¡Siempre Adelante!',
    rango_edad: '15 a 17 años',
    marco_simbolico: 'Comunidad de Pioneros y los 7 Rumbos',
    descripcion: 'Pioneros y pioneras de 15 a 17 años',
    descripcion_larga: 'La Avanzada de Pioneros reúne a jóvenes de 15 a 17 años.',
    primario: '#4a3f8c',
    secundario: '#FFFFFF',
    fondo: '#f5f3fa',
    fondo_oscuro: '#131024',
    hero_gradient_from: 'rgba(20, 83, 45, 0.95)',
    hero_gradient_via: 'rgba(20, 83, 45, 0.8)',
    hero_gradient_to: 'rgba(74, 63, 140, 0.4)',
    logo_unidad_url: '/images/logos/iconos_UnidadesAvanzada.webp',
    logo_rama_url: '/images/logos/iconos_pioneres.svg',
    bandera_url: '/images/logos/iconos_UnidadesAvanzada.webp',
    simbolo_url: '/images/logos/iconos_pioneres.svg',
  },
  clan: {
    ramaKey: 'clan',
    nombre: 'Clan',
    nombre_unidad: 'Caminantes',
    lema: 'Servir',
    rango_edad: '17 a 20 años',
    marco_simbolico: 'Remar Tu Propia Canoa y La Partida',
    descripcion: 'Caminantes de 17 a 20 años',
    descripcion_larga: 'El Clan de Caminantes es la etapa terminal para jóvenes de 17 a 20 años.',
    primario: '#cb3327',
    secundario: '#1b1b1b',
    fondo: '#fcf6f5',
    fondo_oscuro: '#180f0e',
    hero_gradient_from: 'rgba(27, 27, 27, 0.95)',
    hero_gradient_via: 'rgba(27, 27, 27, 0.8)',
    hero_gradient_to: 'rgba(203, 51, 39, 0.4)',
    logo_unidad_url: '/images/logos/iconos_UnidadesClan.webp',
    logo_rama_url: '/images/logos/iconos_rovers.svg',
    bandera_url: '/images/logos/iconos_UnidadesClan.webp',
    simbolo_url: '/images/logos/iconos_rovers.svg',
  },
};

interface CreateUnitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUnitCreated: (createdUnit: Unidad) => void;
}

export function CreateUnitModal({ isOpen, onClose, onUnitCreated }: CreateUnitModalProps) {
  const [rama, setRama] = useState('manada');
  const [nombre, setNombre] = useState('');
  const [nombreUnidad, setNombreUnidad] = useState('');
  const [slug, setSlug] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNombre = nombre.trim();
    if (!cleanNombre) {
      toast.error('Ingresa un nombre para la unidad (Ej: Segunda Manada)');
      return;
    }

    const cleanSlug = (slug || cleanNombre)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const ramaDef = RAMAS_DEFAULTS[rama] || RAMAS_DEFAULTS.manada;

    setSubmitting(true);
    try {
      const payload = {
        nombre: cleanNombre,
        nombre_unidad: nombreUnidad.trim() || cleanNombre,
        rama,
        slug: cleanSlug,
        lema: ramaDef.lema,
        rango_edad: ramaDef.rango_edad,
        marco_simbolico: ramaDef.marco_simbolico,
        descripcion: ramaDef.descripcion,
        descripcion_larga: ramaDef.descripcion_larga,
        colores: {
          primario: ramaDef.primario,
          secundario: ramaDef.secundario,
          fondo: ramaDef.fondo,
          fondo_oscuro: ramaDef.fondo_oscuro,
          hero_gradient_from: ramaDef.hero_gradient_from,
          hero_gradient_via: ramaDef.hero_gradient_via,
          hero_gradient_to: ramaDef.hero_gradient_to,
        },
        logo_unidad_url: ramaDef.logo_unidad_url,
        logo_rama_url: ramaDef.logo_rama_url,
        bandera_url: ramaDef.bandera_url,
        simbolo_url: ramaDef.simbolo_url,
      };

      const { data, error } = await supabase
        .from('unidades')
        .insert(payload)
        .select()
        .single();

      if (error) throw error;

      toast.success(`Unidad "${cleanNombre}" creada exitosamente`);
      onUnitCreated(data as Unidad);
      onClose();
    } catch (err: any) {
      console.error(err);
      toast.error(`Error al crear la unidad: ${err.message || err}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-clr1 dark:bg-dclr1 border border-clr7 dark:border-dclr7 rounded-3xl p-6 md:p-8 max-w-lg w-full shadow-2xl space-y-6">
        <div className="flex justify-between items-center border-b border-clr7 dark:border-dclr7 pb-4">
          <div>
            <h3 className="text-xl font-black font-display uppercase tracking-tight text-clr4 dark:text-dclr4">
              Crear Nueva Unidad
            </h3>
            <p className="text-xs text-clr3 font-semibold mt-1">
              Agrega una nueva unidad o sección a tu grupo scout.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-clr3 hover:text-clr4 hover:bg-clr7/20 transition-all text-lg font-bold"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-clr3 mb-1">
              Rama Institucional *
            </label>
            <select
              value={rama}
              onChange={(e) => setRama(e.target.value)}
              className="w-full p-3 bg-clr1 dark:bg-dclr1 border border-clr7 dark:border-dclr7 rounded-xl text-sm font-bold text-clr4 dark:text-dclr4 outline-none cursor-pointer"
            >
              <option value="bandada">Bandada (Golondrinas, 7-11 años)</option>
              <option value="manada">Manada (Lobatos y Lobeznas, 7-11 años)</option>
              <option value="compania">Compañía (Guías, 11-15 años)</option>
              <option value="tropa">Tropa (Scouts, 11-15 años)</option>
              <option value="avanzada">Avanzada (Pioneros/as, 15-17 años)</option>
              <option value="clan">Clan (Caminantes/Rovers, 17-20 años)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-clr3 mb-1">
              Nombre Institucional * (Debe ser único)
            </label>
            <input
              type="text"
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej: Segunda Manada, Tropa Femenina, Clan Mayor"
              className="w-full p-3 bg-clr1 dark:bg-dclr1 border border-clr7 dark:border-dclr7 rounded-xl text-sm font-semibold text-clr2 dark:text-dclr2 outline-none focus:border-clr4"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-clr3 mb-1">
              Nombre Propio de la Unidad
            </label>
            <input
              type="text"
              value={nombreUnidad}
              onChange={(e) => setNombreUnidad(e.target.value)}
              placeholder="Ej: Seeonee, San Francisco, Antú y Solsiré"
              className="w-full p-3 bg-clr1 dark:bg-dclr1 border border-clr7 dark:border-dclr7 rounded-xl text-sm font-semibold text-clr2 dark:text-dclr2 outline-none focus:border-clr4"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-clr3 mb-1">
              Slug / Identificador URL (opcional)
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="Ej: segunda-manada (se auto-genera si queda vacío)"
              className="w-full p-3 bg-clr1 dark:bg-dclr1 border border-clr7 dark:border-dclr7 rounded-xl text-xs font-mono text-clr2 dark:text-dclr2 outline-none"
            />
          </div>

          <div className="p-3 bg-clr7/10 dark:bg-dclr7/10 rounded-xl text-xs text-clr3 space-y-1">
            <p className="font-bold text-clr4 dark:text-dclr4">ℹ️ Configuración inicial automática:</p>
            <p>La nueva unidad heredará automáticamente los colores, lema, rango de edad y logos por defecto de la rama seleccionada. Podrás modificarlos en cualquier momento desde este panel.</p>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-clr3 hover:text-clr4 border border-clr7 dark:border-dclr7 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 bg-clr4 hover:bg-clr4/90 text-clr1 rounded-xl text-xs font-black uppercase tracking-wider shadow-md hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Creando...' : 'Crear Unidad'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
