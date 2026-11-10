'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';

interface UnitSlideItem {
  name: string;
  displayName: string;
  image: string | null;
  alt: string;
}

const UNIT_ORDER: Record<string, number> = {
  'bandada': 1,
  'manada': 2,
  'compañía': 3,
  'compania': 3,
  'tropa': 4,
  'avanzada': 5,
  'clan': 6,
};

const units: UnitSlideItem[] = [
  {
    name: 'Bandada',
    displayName: 'Golondrinas',
    image: '/images/logos/iconos_golondrinas.svg',
    alt: 'Bandada'
  },
  {
    name: 'Manada',
    displayName: 'Lobatos',
    image: '/images/logos/iconos_lobatos.svg',
    alt: 'Manada'
  },
  {
    name: 'Compañía',
    displayName: 'Guías',
    image: '/images/logos/iconos_guias.svg',
    alt: 'Compañía'
  },
  {
    name: 'Tropa',
    displayName: 'Scouts',
    image: '/images/logos/iconos_scouts.svg',
    alt: 'Tropa'
  },
  {
    name: 'Avanzada',
    displayName: 'Pioneros y Pioneras',
    image: '/images/logos/iconos_pioneres.svg',
    alt: 'Avanzada'
  },
  {
    name: 'Clan',
    displayName: 'Caminantes',
    image: '/images/logos/iconos_caminantes.svg',
    alt: 'Clan'
  }
];

const UnitSlideShow = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [unitNames, setUnitNames] = useState<UnitSlideItem[]>(units);

  useEffect(() => {
    supabase.from('unidades')
      .select('id, nombre, nombre_unidad, logo_unidad_url, activa')
      .eq('activa', true)
      .then(({ data }) => {
        if (!data || data.length === 0) return;
        const mapped = data.map((row) => {
          const match = units.find(u => u.name.toLowerCase() === row.nombre?.toLowerCase());
          return {
            name: row.nombre,
            displayName: row.nombre_unidad || match?.displayName || row.nombre,
            image: row.logo_unidad_url || match?.image || null,
            alt: row.nombre_unidad ? `${row.nombre} ${row.nombre_unidad}` : row.nombre,
          };
        });

        // Orden institucional scout: Bandada -> Manada -> Compañía -> Tropa -> Avanzada -> Clan
        mapped.sort((a, b) => {
          const orderA = UNIT_ORDER[a.name.toLowerCase()] ?? 99;
          const orderB = UNIT_ORDER[b.name.toLowerCase()] ?? 99;
          return orderA - orderB;
        });

        setUnitNames(mapped);
      });
  }, []);

  useEffect(() => {
    if (unitNames.length === 0) return;
    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % unitNames.length);
    }, 3000);

    return () => clearInterval(interval);
  }, [unitNames.length]);

  return (
    <div className="relative overflow-hidden rounded-lg">
      <div 
        className="flex transition-transform duration-1000 ease-in-out"
        style={{ transform: `translateX(-${currentIndex * 100}%)` }}
      >
        {unitNames.map((unit, index) => (
          <div 
            key={index} 
            className="flex-shrink-0 w-full flex flex-col items-center justify-center p-4"
          >
            {unit.image ? (
              <img
                src={unit.image}
                alt={unit.alt}
                className="w-48 h-48 object-contain mb-4"
              />
            ) : (
              <div className="w-48 h-48 flex items-center justify-center mb-4 bg-foclr1/10 rounded-full">
                <span className="text-4xl">⚜️</span>
              </div>
            )}
            <div className="text-center">
              <p className="font-display font-black text-foclr4 dark:text-fodclr4 uppercase tracking-tighter text-[2em] leading-none">{unit.name}</p>
              <p className="font-display text-foclr5 dark:text-fodclr5 font-bold text-lg">{unit.displayName}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="flex justify-center mt-4 space-x-2">
        {unitNames.map((_, index) => (
          <button
            key={index}
            onClick={() => setCurrentIndex(index)}
            className={`w-2 h-2 rounded-full transition-all ${currentIndex === index ? 'bg-foclr5 w-4' : 'bg-foclr1 dark:bg-fodclr1'}`}
            aria-label={`Ir a slide ${index + 1}`}
          />
        ))}
      </div>
    </div>
  );
};

export default UnitSlideShow;
