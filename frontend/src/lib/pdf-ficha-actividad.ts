import { PDFDocument } from 'pdf-lib';
import type { Articulo } from '@/types';

export interface OpcionesGeneracionPdf {
  articulo: Articulo;
  unidadSeleccionada: string;
  areaSeleccionada: string;
  objetivosPorRango: Record<string, string>;
}

export function limpiarHtmlParaPdf(html?: string | null): string {
  if (!html) return '';
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/li>/gi, '\n')
    .replace(/<li>/gi, '• ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function generarFichaActividadPdf(opciones: OpcionesGeneracionPdf): Promise<Uint8Array> {
  const { articulo, unidadSeleccionada, areaSeleccionada, objetivosPorRango } = opciones;
  const meta = (articulo.metadata || {}) as Record<string, any>;

  const response = await fetch('/autorizacion/Docs_FichaDeActividad.pdf');
  if (!response.ok) {
    throw new Error('No se pudo cargar la plantilla oficial Docs_FichaDeActividad.pdf');
  }

  const plantillaBytes = await response.arrayBuffer();
  const pdfDoc = await PDFDocument.load(plantillaBytes);
  const form = pdfDoc.getForm();

  // 1. Nombre de la actividad
  try {
    form.getTextField('nombre_actividad').setText(articulo.titulo ? articulo.titulo.toUpperCase() : '');
  } catch {}

  // 2. Lugar
  try {
    const lugarVal = Array.isArray(meta.lugares)
      ? meta.lugares.join(', ')
      : (Array.isArray(meta.lugar) ? meta.lugar.join(', ') : (meta.lugar || ''));
    form.getTextField('lugar').setText(lugarVal);
  } catch {}

  // 3. Duración
  try {
    form.getTextField('duracion').setText(meta.duracion || '');
  } catch {}

  // 4. Cantidad
  try {
    form.getTextField('cantidad').setText(meta.cantidad || '');
  } catch {}

  // 5. Materiales
  try {
    const matVal = Array.isArray(meta.materiales)
      ? meta.materiales.join(', ')
      : (meta.materiales || '');
    form.getTextField('materiales').setText(matVal);
  } catch {}

  // 6. Unidad seleccionada
  try {
    form.getTextField('unidad').setText(unidadSeleccionada || '');
  } catch {}

  // 7. Área de desarrollo seleccionada
  try {
    form.getTextField('area_desarrollo').setText(areaSeleccionada || '');
  } catch {}

  // 8. Objetivos generales
  try {
    const objGen = Array.isArray(meta.objetivos)
      ? meta.objetivos.join('\n')
      : (meta.objetivos || '');
    form.getTextField('objetivos').setText(objGen);
  } catch {}

  // 9. Objetivos educativos elegidos por rango de edad
  try {
    const lineasObj = Object.entries(objetivosPorRango)
      .filter(([_, txt]) => Boolean(txt && txt.trim()))
      .map(([rango, txt]) => `• [${rango}]: ${txt.trim()}`)
      .join('\n');
    form.getTextField('objetivos_educativos').setText(lineasObj);
  } catch {}

  // 10. Descripción (contenido limpio)
  try {
    const descText = limpiarHtmlParaPdf(articulo.contenido);
    form.getTextField('descripcion').setText(descText);
  } catch {}

  // 11. Recomendaciones
  try {
    form.getTextField('recomendaciones').setText(meta.recomendaciones || '');
  } catch {}

  // 12. Variaciones
  try {
    form.getTextField('variaciones').setText(meta.variaciones || '');
  } catch {}

  form.flatten();
  return await pdfDoc.save();
}

export function descargarBlobPdf(pdfBytes: Uint8Array, nombreArchivo: string): void {
  const blob = new Blob([pdfBytes as unknown as BlobPart], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombreArchivo.endsWith('.pdf') ? nombreArchivo : `${nombreArchivo}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
