'use client';

import React, { useState } from 'react';
import type { Articulo } from '@/types';
import type { ScoutActivityPackage } from '@/types/interoperabilidad';

interface ModalCompartirActividadProps {
  isOpen: boolean;
  onClose: () => void;
  articulo: Articulo;
}

export default function ModalCompartirActividad({
  isOpen,
  onClose,
  articulo,
}: ModalCompartirActividadProps) {
  const [copiadoUrl, setCopiadoUrl] = useState(false);
  const [copiadoJson, setCopiadoJson] = useState(false);
  const [exportando, setExportando] = useState(false);

  if (!isOpen) return null;

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';

  const generarPackageLocal = (): ScoutActivityPackage => {
    const meta = (articulo.metadata || {}) as Record<string, any>;
    const linkedCats = articulo.articulo_categorias
      ?.map((ac) => ac.categorias?.slug)
      .filter(Boolean) as string[] || [];

    const rawObjs: any[] = Array.isArray(meta.objetivos_educativos) ? meta.objetivos_educativos : [];
    const mappedObjs = rawObjs.map((o: any) => ({
      codigo: o.id || o.codigo,
      id: o.id || o.codigo,
      texto: o.texto || o.texto_infantil || o.texto_terminal || '',
      texto_infantil: o.texto_infantil || o.texto || '',
      texto_terminal: o.texto_terminal || '',
      rango_edad: o.rango_edad || '',
      unidad: typeof o.unidad === 'object' ? o.unidad?.nombre : (o.unidad || ''),
      area: typeof o.area === 'object' ? o.area?.nombre : (o.area || ''),
      color: typeof o.unidad === 'object' ? o.unidad?.colores?.primario : (o.color || ''),
      como_se_cumple: o.como_se_cumple || '',
    }));

    return {
      schema_version: '1.0',
      exportado_desde: {
        nombre_grupo: 'Guías y Scouts',
        url_sitio: typeof window !== 'undefined' ? window.location.origin : '',
        fecha_exportacion: new Date().toISOString(),
      },
      actividad: {
        titulo: articulo.titulo,
        slug: articulo.slug,
        extracto: articulo.extracto || '',
        contenido_html: articulo.contenido || '',
        imagen_destacada: articulo.imagen_destacada || '',
        etiquetas: articulo.etiquetas || [],
        categorias_slugs: linkedCats,
        metadata: {
          unidades: Array.isArray(meta.unidades) ? meta.unidades : [],
          areas_desarrollo: Array.isArray(meta.areas_desarrollo)
            ? meta.areas_desarrollo
            : (Array.isArray(meta.areas) ? meta.areas : []),
          duracion: meta.duracion || '',
          cantidad: meta.cantidad || '',
          lugares: Array.isArray(meta.lugares) ? meta.lugares : (meta.lugar ? [meta.lugar] : []),
          materiales: Array.isArray(meta.materiales) ? meta.materiales.join(', ') : (meta.materiales || ''),
          objetivos_generales: Array.isArray(meta.objetivos_generales || meta.objetivos)
            ? (meta.objetivos_generales || meta.objetivos).join(', ')
            : (typeof (meta.objetivos_generales || meta.objetivos) === 'string' && ((meta.objetivos_generales || meta.objetivos).includes('\n') || (meta.objetivos_generales || meta.objetivos).includes(';'))
                ? (meta.objetivos_generales || meta.objetivos).split(/[\n;]+/).map((s: string) => s.trim()).filter(Boolean).join(', ')
                : (meta.objetivos_generales || meta.objetivos || '')),
          variaciones: meta.variaciones || '',
          recomendaciones: meta.recomendaciones || '',
          justificacion_areas: meta.justificacion_areas || '',
          objetivos_educativos: mappedObjs,
          descargas: meta.descargas || [],
          origen_atribucion: {
            autor_nombre: 'Comunidad Guías y Scouts',
            grupo_origen: 'Guías y Scouts',
            url_original: currentUrl,
          },
        },
      },
    };
  };

  const handleCopiarUrl = async () => {
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopiadoUrl(true);
      setTimeout(() => setCopiadoUrl(false), 2500);
    } catch (e) {
      console.error(e);
    }
  };

  const handleCopiarJson = async () => {
    try {
      setExportando(true);
      const pkg = generarPackageLocal();
      await navigator.clipboard.writeText(JSON.stringify(pkg, null, 2));
      setCopiadoJson(true);
      setTimeout(() => setCopiadoJson(false), 2500);
    } catch (e) {
      console.error(e);
    } finally {
      setExportando(false);
    }
  };

  const handleDescargarJson = () => {
    const pkg = generarPackageLocal();
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(pkg, null, 2));
    const a = document.createElement('a');
    a.href = dataStr;
    a.download = `Ficha_${articulo.slug || 'actividad'}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-[#18181b] border border-gray-200 dark:border-zinc-800 rounded-2xl max-w-lg w-full flex flex-col shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-zinc-800 flex justify-between items-center bg-gray-50 dark:bg-zinc-900/50">
          <div>
            <h3 className="font-display font-bold text-lg text-gray-900 dark:text-white uppercase tracking-wider">
              ⚜️ Compartir Ficha de Actividad
            </h3>
            <p className="text-[0.85em] text-gray-500 dark:text-zinc-400 mt-0.5">
              Estándar de Interoperabilidad Scout (PWA)
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-zinc-200 text-2xl leading-none p-1 cursor-pointer"
            aria-label="Cerrar modal"
          >
            ✕
          </button>
        </div>

        <div className="p-6 space-y-5 text-[0.95em]">
          <p className="text-[0.85em] text-gray-600 dark:text-zinc-300 leading-relaxed">
            Cualquier otro grupo o distrito que utilice esta plataforma puede importar esta actividad directamente a su propio blog y base de datos:
          </p>

          <div className="p-3 bg-gray-50 dark:bg-zinc-900/60 rounded-xl border border-gray-200 dark:border-zinc-800 space-y-2">
            <span className="text-[0.8em] font-bold uppercase tracking-wider text-gray-700 dark:text-zinc-300 block">
              Opción 1: Enlace de Importación Rápida
            </span>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={currentUrl}
                className="flex-1 bg-white dark:bg-black/40 border border-gray-300 dark:border-zinc-700 rounded-lg px-3 py-1.5 text-[0.85em] text-gray-700 dark:text-zinc-300 select-all"
              />
              <button
                type="button"
                onClick={handleCopiarUrl}
                className="px-3 py-1.5 rounded-lg bg-gray-200 dark:bg-zinc-800 hover:bg-gray-300 dark:hover:bg-zinc-700 font-bold text-[0.8em] uppercase transition-colors shrink-0 cursor-pointer"
              >
                {copiadoUrl ? '✓ ¡Copiado!' : 'Copiar URL'}
              </button>
            </div>
          </div>

          <div className="p-3 bg-gray-50 dark:bg-zinc-900/60 rounded-xl border border-gray-200 dark:border-zinc-800 space-y-2">
            <span className="text-[0.8em] font-bold uppercase tracking-wider text-gray-700 dark:text-zinc-300 block">
              Opción 2: Ficha Portable (Código JSON / Offline)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleCopiarJson}
                disabled={exportando}
                className="flex-1 px-3 py-2 rounded-lg bg-[#cb2733] text-white hover:bg-[#a51d27] font-bold text-[0.85em] uppercase transition-colors text-center cursor-pointer"
              >
                {copiadoJson ? '✓ ¡Ficha copiada al portapapeles!' : '📋 Copiar Ficha al Portapapeles'}
              </button>
              <button
                type="button"
                onClick={handleDescargarJson}
                className="px-3 py-2 rounded-lg bg-gray-200 dark:bg-zinc-800 hover:bg-gray-300 dark:hover:bg-zinc-700 font-bold text-[0.85em] uppercase transition-colors cursor-pointer"
                title="Descargar archivo JSON"
              >
                💾 Guardar .json
              </button>
            </div>
          </div>

          <div className="p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 rounded-xl text-blue-800 dark:text-blue-300 text-[0.85em] leading-relaxed">
            💡 <strong>Instrucciones para el otro grupo:</strong> En su panel, van a <em>"Blog ➔ Crear Artículo"</em>, pegan esta URL o código en el asistente superior y presionan <em>"Cargar Actividad"</em>.
          </div>
        </div>

        <div className="px-6 py-3 border-t border-gray-200 dark:border-zinc-800 flex justify-end bg-gray-50 dark:bg-zinc-900/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-[0.85em] font-medium text-gray-700 dark:text-zinc-300 hover:bg-gray-200 dark:hover:bg-zinc-800 cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
