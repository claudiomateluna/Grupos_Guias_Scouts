'use client';

import { useState } from 'react';
import { UnitView } from './UnitView';
import DynamicCicloView from './DynamicCicloView';
import DynamicSimbolosView from './DynamicSimbolosView';
import { SHARED_AREAS, EGRESO_PILARES, ESPECIALIDADES_CAMPOS, ESPECIALIDADES_PRINCIPIOS } from '@/data/unit-configs';
import type { UnidadCicloData, UnidadSimbolosData } from '@/types';

interface Objective {
  id: string;
  area_id: number;
  texto_infantil: string;
  texto_terminal: string;
}

interface BandadaCustomContentProps {
  objectives: Objective[];
  cicloData?: UnidadCicloData | null;
  simbolosData?: UnidadSimbolosData | null;
  primario?: string;
  secundario?: string;
}

export default function BandadaCustomContent({
  objectives = [],
  cicloData,
  simbolosData,
  primario = '#001558',
  secundario = '#FFFFFF',
}: BandadaCustomContentProps) {
  const areas = SHARED_AREAS[6] || SHARED_AREAS[1];

  return (
    <UnitView
      primario={primario}
      secundario={secundario}
      areas={areas}
      objectives={objectives}
      profileTabLabels={{ desarrollo: 'Desarrollo de la Golondrina (7 a 11 años)', egreso: 'Perfil de Egreso (A los 20 años)' }}
      profileContent={{
        desarrollo: <BandadaDesarrollo primario={primario} secundario={secundario} />,
        egreso: <BandadaEgreso primario={primario} secundario={secundario} />,
      }}
      tabs={[
        { key: 'camino', label: 'Etapas del Vuelo', content: <BandadaCamino primario={primario} secundario={secundario} /> },
        { key: 'objetivos', label: 'Objetivos Educativos', content: <BandadaObjetivos primario={primario} secundario={secundario} areas={areas} objectives={objectives} /> },
        {
          key: 'cacerias',
          label: 'Vuelos y Ciclo',
          content: cicloData ? (
            <DynamicCicloView data={cicloData} primario={primario} secundario={secundario} />
          ) : (
            <BandadaVuelos secundario={secundario} />
          ),
        },
        { key: 'especialidades', label: 'Especialidades', content: <BandadaEspecialidades primario={primario} secundario={secundario} /> },
        {
          key: 'mistica',
          label: 'Símbolos',
          content: simbolosData ? (
            <DynamicSimbolosView data={simbolosData} primario={primario} secundario={secundario} />
          ) : (
            <BandadaMistica primario={primario} secundario={secundario} />
          ),
        },
      ]}
    />
  );
}

function BandadaDesarrollo({ primario, secundario }: { primario: string; secundario: string }) {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h3 className="text-[1.5em] font-black uppercase tracking-tight px-2 py-4 rounded-lg" style={{ backgroundColor: primario, color: secundario }}>
          Perfil de la Infancia en la Bandada
        </h3>
        <p className="text-[1.05em] leading-relaxed text-clr2 dark:text-dclr2">
          El desarrollo de las niñas de 7 a 11 años está marcado por la imaginación, la alegría del juego y el descubrimiento del mundo en comunidad:
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
        {[
          { title: "Curiosas y Entusiastas", desc: "Todo despierta su interés: las historias, la naturaleza y las manualidades. Descubren el mundo con asombro constante." },
          { title: "Vida en Seisenas y Nidos", desc: "Aprenden el valor de la amistad sincera, la colaboración y el cuidado mutuo entre compañeras de bandada." },
          { title: "Sentido de Justicia y Verdad", desc: "Valoran la sinceridad en los juegos y normas claras. Aprenden a resolver desacuerdos dialogando." },
          { title: "Pequeñas Responsabilidades", desc: "Se comprometen con entusiasmo en tareas del nido y de la bandada, desarrollando autonomía y confianza." },
          { title: "Sensibilidad y Afectividad", desc: "Expresan sus emociones con franqueza y aprenden a empatizar con los sentimientos de los demás." },
          { title: "Encuentro con la Espiritualidad", desc: "Descubren la presencia de Dios en la belleza de la naturaleza y en la bondad hacia el prójimo." }
        ].map((item, idx) => (
          <div key={idx} className="unit-card border unit-border rounded-3xl p-4 shadow-md space-y-2 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-2 h-full" style={{ backgroundColor: primario }} />
            <h4 className="font-extrabold uppercase text-[1.1em] text-clr2 dark:text-dclr2 pl-2" style={{ backgroundColor: secundario, color: '#ffffff', padding: '0.25rem 0.5rem', borderRadius: '0.5rem' }}>{item.title}</h4>
            <p className="text-[0.95em] text-clr2 dark:text-dclr2 leading-relaxed italic pl-2">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function BandadaEgreso({ primario, secundario }: { primario: string; secundario: string }) {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h3 className="text-[1.5em] font-black uppercase tracking-tight" style={{ backgroundColor: secundario, color: '#ffffff', padding: '0.25rem 0.5rem', borderRadius: '0.5rem' }}>Perfil de Egreso</h3>
        <p className="text-[1.05em] leading-relaxed text-clr2 dark:text-dclr2">Las personas que compartimos en el Movimiento Guía y Scout, aspiramos a hacer todo lo que de nosotros dependa para ser al término del camino:</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
        {EGRESO_PILARES.map((pilar, idx) => (
          <div key={idx} className="unit-card border unit-border rounded-3xl p-4 shadow-md space-y-2 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-2 h-full" style={{ backgroundColor: secundario }} />
            <h4 className="font-extrabold uppercase text-[1.1em] text-clr2 dark:text-dclr2 pl-2" style={{ backgroundColor: primario, color: secundario, padding: '0.25rem 0.5rem', borderRadius: '0.5rem' }}>{pilar.title}</h4>
            <p className="text-[0.95em] text-clr2 dark:text-dclr2 leading-relaxed pl-2">{pilar.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function BandadaCamino({ primario, secundario }: { primario: string; secundario: string }) {
  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <h3 className="text-[1.5em] font-black uppercase tracking-tight p-4 rounded-lg" style={{ backgroundColor: primario, color: secundario }}>Las Etapas del Vuelo</h3>
        <p className="text-[1.05em] leading-relaxed text-clr2 dark:text-dclr2">
          En la Bandada, la niña despliega sus alas progresivamente inspirada por la historia de Antú y Solsiré. El crecimiento personal se reconoce en 4 etapas:
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-4">
        {[
          { title: "Pichón", desc: "La bienvenida al nido y los primeros aleteos en la bandada, descubriendo la alegría de ser golondrina.", img: "/images/progresion/bandada/etapa_pichon.png" },
          { title: "Aprendiz", desc: "Aprende las tradiciones del vuelo, los cantos y la vida en comunidad con sus hermanas de nido.", img: "/images/progresion/bandada/etapa_aprendiz.png" },
          { title: "Viajera", desc: "Emprende vuelos más lejanos, asume responsabilidades y fortalece sus habilidades con decisión.", img: "/images/progresion/bandada/etapa_viajera.png" },
          { title: "Guía de Vuelo", desc: "Con vuelo firme y seguro, orienta y cuida a las golondrinas más pequeñas, preparándose para la Compañía.", img: "/images/progresion/bandada/etapa_guiaDeVuelo.png" }
        ].map((etapa, idx) => (
          <div key={idx} className="unit-card border unit-border rounded-3xl p-2 space-y-4 flex flex-col items-center text-center shadow-md">
            <div className="w-30 h-30 flex items-center justify-center unit-card-b border unit-border rounded-[1.55rem]">
              <img src={etapa.img} alt={etapa.title} className="max-w-full max-h-full object-contain rounded-[0.01rem]" />
            </div>
            <div>
              <h4 className="font-extrabold uppercase text-[1.1em] text-clr2 dark:text-dclr2">{etapa.title}</h4>
              <p className="text-[0.9em] text-clr2 dark:text-dclr2 mt-2 leading-relaxed">{etapa.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function BandadaObjetivos({ primario, secundario, areas, objectives }: { primario: string; secundario: string; areas: typeof SHARED_AREAS[1]; objectives: Objective[] }) {
  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <h3 className="text-[1.5em] font-black uppercase tracking-tight" style={{ backgroundColor: primario, color: secundario, padding: '0.25rem 0.5rem', borderRadius: '0.5rem' }}>Objetivos Educativos de la Bandada</h3>
        <p className="text-[1.05em] leading-relaxed text-clr2 dark:text-dclr2">Conductas previstas que las golondrinas van alcanzando según su madurez y crecimiento personal en las 6 áreas de desarrollo.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {areas.map(area => {
          const areaObjectives = objectives.filter(o => o.area_id === area.id);
          return (
            <div key={area.id} className="unit-card border unit-border rounded-3xl p-2 shadow-md space-y-4 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 flex-shrink-0 unit-card-b border unit-border rounded-2xl p-0">
                    <img src={area.img} alt={area.name} className="w-full h-full object-contain" />
                  </div>
                  <div>
                    <h4 className="font-extrabold uppercase text-[1.25em]" style={{ color: area.color }}>{area.name}</h4>
                    <p className="text-[0.8em] unit-hero-desc font-semibold leading-tight">{area.desc}</p>
                  </div>
                </div>
                <div className="pt-2">
                  {areaObjectives.length === 0 ? (
                    <p className="text-[0.9em] unit-hero-desc italic">No hay objetivos registrados para esta área.</p>
                  ) : (
                    <div className="max-h-64 overflow-y-auto pr-2 space-y-3 scrollbar-thin scrollbar-thumb-zinc-200 dark:scrollbar-thumb-white/10">
                      {areaObjectives.map((obj) => (
                        <div key={obj.id} className="text-[0.95em] text-clr2 dark:text-dclr2 leading-relaxed border-b unit-border pb-2 last:border-0">
                          <div className="flex items-start gap-1">
                            <span className="font-bold text-[1.1em] mt-0.5" style={{ color: area.color }}>•</span>
                            <div>
                              <span className="font-bold text-clr2 dark:text-dclr2">{obj.texto_infantil}</span>
                              <p className="text-[0.85em] unit-hero-desc mt-0.5 leading-snug">Meta terminal: {obj.texto_terminal}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function BandadaVuelos({ secundario }: { secundario: string }) {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h3 className="text-[1.5em] font-black uppercase tracking-tight" style={{ backgroundColor: secundario, color: '#ffffff', padding: '0.25rem 0.5rem', borderRadius: '0.5rem' }}>
          El Ciclo de Programa en la Bandada
        </h3>
        <p className="text-[1.05em] leading-relaxed text-clr2 dark:text-dclr2">
          El ciclo de programa en la Bandada organiza las actividades a través de "Grandes Vuelos" ideados y votados en Consejo de Bandada.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        {[
          { fase: "Fase 1: El Diagnóstico", desc: "Las golondrinas proponen ideas de vuelo, campamentos y talleres que les gustaría vivir." },
          { fase: "Fase 2: El Gran Vuelo", desc: "En Asamblea de Bandada se eligen democráticamente los proyectos del ciclo." },
          { fase: "Fase 3: Preparando el Vuelo", desc: "Cada nido asume tareas de preparación, decoración y materiales." },
          { fase: "Fase 4: Celebración", desc: "Se evalúa lo aprendido, se celebran los progresos y se reconocen los logros." }
        ].map((item, idx) => (
          <div key={idx} className="unit-card border unit-border rounded-2xl p-4 shadow-sm space-y-2">
            <h4 className="font-bold text-[1em] text-clr1 dark:text-dclr1">{item.fase}</h4>
            <p className="text-[0.85em] text-clr2 dark:text-dclr2 leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function BandadaEspecialidades({ primario, secundario }: { primario: string; secundario: string }) {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h3 className="text-[1.5em] font-black uppercase tracking-tight" style={{ backgroundColor: secundario, color: '#ffffff', padding: '0.25rem 0.5rem', borderRadius: '0.5rem' }}>Especialidades de la Golondrina</h3>
        <p className="text-[1.05em] leading-relaxed text-clr2 dark:text-dclr2">Las especialidades permiten explorar gustos, talentos y habilidades en áreas de interés personal.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {ESPECIALIDADES_CAMPOS.map((campo, idx) => (
          <div key={idx} className="unit-card border unit-border rounded-2xl p-4 shadow-sm space-y-2">
            <h4 className="font-bold text-[1em] text-clr1 dark:text-dclr1">{campo.title}</h4>
            <p className="text-[0.85em] text-clr2 dark:text-dclr2 leading-relaxed">{campo.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function BandadaMistica({ primario, secundario }: { primario: string; secundario: string }) {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h3 className="text-[1.5em] font-black uppercase tracking-tight" style={{ backgroundColor: secundario, color: '#ffffff', padding: '0.25rem 0.5rem', borderRadius: '0.5rem' }}>
          Marco Simbólico: Antú y Solsiré
        </h3>
        <p className="text-[1.05em] leading-relaxed text-clr2 dark:text-dclr2">
          La mística de la Bandada se inspira en el relato de Antú y Solsiré: la leyenda de las golondrinas que aprenden a volar juntas superando tempestades guiadas por la sabiduría y el amor.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {[
          { title: "El Lema: ¡Siempre Mejor!", desc: "El impulso de dar lo mejor de sí mismas en cada vuelo, juego y buena acción diaria." },
          { title: "El Nido y la Seisena", desc: "El espacio seguro y cálido donde cada golondrina encuentra apoyo, confianza y amistad fraternal." },
          { title: "Antú y Solsiré", desc: "Símbolos de la luz, la calidez y el vuelo en bandada que guía a las golondrinas hacia horizontes más altos." }
        ].map((item, idx) => (
          <div key={idx} className="unit-card border unit-border rounded-2xl p-4 shadow-sm space-y-2">
            <h4 className="font-bold text-[1em] text-clr1 dark:text-dclr1">{item.title}</h4>
            <p className="text-[0.85em] text-clr2 dark:text-dclr2 leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
