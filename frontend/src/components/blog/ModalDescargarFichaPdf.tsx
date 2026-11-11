'use client';

import React, { useState, useEffect, useMemo } from 'react';
import type { Articulo, ObjEducacionMeta } from '@/types';
import { generarFichaActividadPdf, descargarBlobPdf } from '@/lib/pdf-ficha-actividad';

interface ModalDescargarFichaPdfProps {
  isOpen: boolean;
  onClose: () => void;
  articulo: Articulo;
}

export default function ModalDescargarFichaPdf({
  isOpen,
  onClose,
  articulo,
}: ModalDescargarFichaPdfProps) {
  const meta = (articulo.metadata || {}) as Record<string, any>;

  const unidadesDisponibles = useMemo(() => {
    if (Array.isArray(meta.unidades) && meta.unidades.length > 0) {
      return meta.unidades;
    }
    return ['Manada', 'Tropa', 'Compañía', 'Bandada', 'Avanzada', 'Clan'];
  }, [meta.unidades]);

  const areasDisponibles = useMemo(() => {
    const raw = meta.areas_desarrollo || meta.areas;
    if (Array.isArray(raw) && raw.length > 0) {
      return raw;
    }
    return ['Corporalidad', 'Creatividad', 'Carácter', 'Afectividad', 'Sociabilidad', 'Espiritualidad'];
  }, [meta.areas_desarrollo, meta.areas]);

  const [unidadSeleccionada, setUnidadSeleccionada] = useState<string>('');
  const [areaSeleccionada, setAreaSeleccionada] = useState<string>('');
  const [objetivosPorRango, setObjetivosPorRango] = useState<Record<string, string>>({});
  const [generando, setGenerando] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      const initUnidad = unidadesDisponibles[0] || '';
      setUnidadSeleccionada(initUnidad);
      setAreaSeleccionada(areasDisponibles[0] || '');
      setError(null);
    }
  }, [isOpen, unidadesDisponibles, areasDisponibles]);

  const todosObjetivos: ObjEducacionMeta[] = useMemo(() => {
    return Array.isArray(meta.objetivos_educativos) ? meta.objetivos_educativos : [];
  }, [meta.objetivos_educativos]);

  const objetivosAgrupadosPorRango = useMemo(() => {
    const filtrados = todosObjetivos.filter((obj) => {
      if (!obj.unidad) return true;
      return obj.unidad.toLowerCase() === unidadSeleccionada.toLowerCase();
    });

    const grupos: Record<string, ObjEducacionMeta[]> = {};
    for (const obj of filtrados) {
      const rango = obj.rango_edad || 'General';
      if (!grupos[rango]) grupos[rango] = [];
      grupos[rango].push(obj);
    }
    return grupos;
  }, [todosObjetivos, unidadSeleccionada]);

  useEffect(() => {
    const seleccion: Record<string, string> = {};
    for (const [rango, lista] of Object.entries(objetivosAgrupadosPorRango)) {
      if (lista.length > 0) {
        seleccion[rango] = lista[0].texto || lista[0].texto_terminal || '';
      }
    }
    setObjetivosPorRango(seleccion);
  }, [objetivosAgrupadosPorRango]);

  if (!isOpen) return null;

  const handleDescargar = async () => {
    try {
      setGenerando(true);
      setError(null);

      const pdfBytes = await generarFichaActividadPdf({
        articulo,
        unidadSeleccionada,
        areaSeleccionada,
        objetivosPorRango,
      });

      const safeSlug = (articulo.slug || 'actividad').replace(/[^a-zA-Z0-9_-]/g, '_');
      descargarBlobPdf(pdfBytes, `Ficha_Actividad_${safeSlug}.pdf`);
      onClose();
    } catch (err: any) {
      console.error('Error generando PDF de ficha:', err);
      setError(err.message || 'Error al generar el documento PDF.');
    } finally {
      setGenerando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-[#18181b] border border-gray-200 dark:border-zinc-800 rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-zinc-800 flex justify-between items-center bg-gray-50 dark:bg-zinc-900/50">
          <div>
            <h3 className="font-display font-bold text-lg text-gray-900 dark:text-white uppercase tracking-wider">
              📄 Descargar Ficha de Actividad
            </h3>
            <p className="text-[0.85em] text-gray-500 dark:text-zinc-400 mt-0.5">
              Personaliza los parámetros pedagógicos para la ficha oficial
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

        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-[0.95em]">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl text-red-700 dark:text-red-300 text-[0.85em]">
              ⚠️ {error}
            </div>
          )}

          <div>
            <label className="block text-[0.85em] font-bold uppercase tracking-wider text-gray-700 dark:text-zinc-300 mb-2">
              1. Unidad Guía o Scout:
            </label>
            <div className="flex flex-wrap gap-2">
              {unidadesDisponibles.map((u) => {
                const activo = u.toLowerCase() === unidadSeleccionada.toLowerCase();
                return (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setUnidadSeleccionada(u)}
                    className={`px-3 py-1.5 rounded-lg text-[0.9em] font-medium transition-all cursor-pointer ${
                      activo
                        ? 'bg-[#cb2733] text-white shadow-md shadow-red-900/20'
                        : 'bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-zinc-300 hover:bg-gray-200 dark:hover:bg-zinc-700'
                    }`}
                  >
                    {u}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-[0.85em] font-bold uppercase tracking-wider text-gray-700 dark:text-zinc-300 mb-2">
              2. Área de Desarrollo Principal:
            </label>
            <div className="flex flex-wrap gap-2">
              {areasDisponibles.map((a) => {
                const activo = a.toLowerCase() === areaSeleccionada.toLowerCase();
                return (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setAreaSeleccionada(a)}
                    className={`px-3 py-1.5 rounded-lg text-[0.9em] font-medium transition-all cursor-pointer ${
                      activo
                        ? 'bg-[#cb2733] text-white shadow-md shadow-red-900/20'
                        : 'bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-zinc-300 hover:bg-gray-200 dark:hover:bg-zinc-700'
                    }`}
                  >
                    {a}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-[0.85em] font-bold uppercase tracking-wider text-gray-700 dark:text-zinc-300 mb-2">
              3. Objetivos Educativos ({unidadSeleccionada || 'Unidad'}):
            </label>

            {Object.keys(objetivosAgrupadosPorRango).length === 0 ? (
              <p className="text-[0.85em] text-gray-500 dark:text-zinc-400 italic bg-gray-50 dark:bg-zinc-900 p-3 rounded-xl border border-dashed border-gray-200 dark:border-zinc-800">
                Esta actividad no tiene objetivos educativos específicos registrados para {unidadSeleccionada}. Se incluirán los objetivos generales de la actividad en la ficha.
              </p>
            ) : (
              <div className="space-y-4">
                {Object.entries(objetivosAgrupadosPorRango).map(([rango, objs]) => (
                  <div
                    key={rango}
                    className="p-3 bg-gray-50 dark:bg-zinc-900/60 rounded-xl border border-gray-200 dark:border-zinc-800"
                  >
                    <span className="inline-block text-[0.8em] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-gray-200 dark:bg-zinc-800 text-gray-800 dark:text-zinc-200 mb-2">
                      Rango: {rango}
                    </span>

                    {objs.length === 1 ? (
                      <p className="text-[0.9em] text-gray-700 dark:text-zinc-300 leading-snug">
                        {objs[0].texto || objs[0].texto_terminal}
                      </p>
                    ) : (
                      <div className="space-y-2 mt-1">
                        {objs.map((o, idx) => {
                          const textoObj = o.texto || o.texto_terminal || '';
                          const isChecked = objetivosPorRango[rango] === textoObj;
                          return (
                            <label
                              key={o.id || idx}
                              className={`flex items-start gap-2.5 p-2 rounded-lg cursor-pointer transition-colors text-[0.85em] leading-snug ${
                                isChecked
                                  ? 'bg-red-50/60 dark:bg-red-950/30 text-gray-900 dark:text-zinc-100 font-medium'
                                  : 'text-gray-600 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-800'
                              }`}
                            >
                              <input
                                type="radio"
                                name={`obj_${rango}`}
                                checked={isChecked}
                                onChange={() =>
                                  setObjetivosPorRango({ ...objetivosPorRango, [rango]: textoObj })
                                }
                                className="mt-0.5 text-[#cb2733] focus:ring-[#cb2733]"
                              />
                              <span>{textoObj}</span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-gray-200 dark:border-zinc-800 flex justify-end gap-3 bg-gray-50 dark:bg-zinc-900/50">
          <button
            type="button"
            onClick={onClose}
            disabled={generando}
            className="px-4 py-2 rounded-xl text-[0.9em] font-medium text-gray-700 dark:text-zinc-300 hover:bg-gray-200 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleDescargar}
            disabled={generando}
            className="px-5 py-2 rounded-xl text-[0.9em] font-bold text-white bg-[#cb2733] hover:bg-[#a51d27] transition-all shadow-md flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {generando ? (
              <>
                <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Generando PDF...</span>
              </>
            ) : (
              <span>Generar Ficha PDF ⚜️</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
