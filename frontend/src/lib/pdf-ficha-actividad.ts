import { PDFDocument, StandardFonts } from 'pdf-lib';
import type { Articulo } from '@/types';

export interface OpcionesGeneracionPdf {
  articulo: Articulo;
  unidadSeleccionada: string;
  areaSeleccionada: string;
  objetivosPorRango: Record<string, string>; // { "Infancia Media": "Texto...", "Infancia Tardía": "Texto..." }
}

const WIN_ANSI_EXTRAS = new Set([
  338, 339, 352, 353, 376, 381, 382, 402, 710, 732,
  8211, 8212, 8216, 8217, 8218, 8220, 8221, 8222, 8224, 8225,
  8226, 8230, 8240, 8249, 8250, 8364, 8482
]);

/**
 * Sanitiza cualquier texto para asegurar que solo contenga caracteres codificables
 * en Windows-1252 (WinAnsi) utilizado por las fuentes estándar PDF (Helvetica, etc.).
 * Elimina emojis (📜, 🎯, ⚜️, etc.) y símbolos fuera de rango sin dañar acentos en español ni signos ¿, ¡.
 */
export function sanitizarParaPdf(texto?: string | null): string {
  if (!texto) return '';
  let salida = '';
  for (const char of Array.from(texto)) {
    const codePoint = char.codePointAt(0);
    if (!codePoint) continue;
    if (codePoint === 10 || codePoint === 13 || codePoint === 9) {
      salida += char;
      continue;
    }
    if ((codePoint >= 32 && codePoint <= 126) || (codePoint >= 160 && codePoint <= 255)) {
      salida += char;
      continue;
    }
    if (WIN_ANSI_EXTRAS.has(codePoint)) {
      salida += char;
      continue;
    }
    if (char === '●' || char === '▪' || char === '◆') {
      salida += '•';
    }
  }
  return salida;
}

export function limpiarHtmlParaPdf(html?: string | null): string {
  if (!html) return '';
  const text = html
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

  return sanitizarParaPdf(text);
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
  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const form = pdfDoc.getForm();

  // 1. Nombre de la actividad
  try {
    const titulo = articulo.titulo ? sanitizarParaPdf(articulo.titulo.toUpperCase()) : '';
    form.getTextField('nombre_actividad').setText(titulo);
  } catch {}

  // 2. Lugar
  try {
    const lugarVal = Array.isArray(meta.lugares)
      ? meta.lugares.join(', ')
      : (Array.isArray(meta.lugar) ? meta.lugar.join(', ') : (meta.lugar || ''));
    form.getTextField('lugar').setText(sanitizarParaPdf(lugarVal));
  } catch {}

  // 3. Duración
  try {
    form.getTextField('duracion').setText(sanitizarParaPdf(meta.duracion || ''));
  } catch {}

  // 4. Cantidad
  try {
    form.getTextField('cantidad').setText(sanitizarParaPdf(meta.cantidad || ''));
  } catch {}

  // 5. Materiales
  try {
    const matVal = Array.isArray(meta.materiales)
      ? meta.materiales.join(', ')
      : (meta.materiales || '');
    form.getTextField('materiales').setText(sanitizarParaPdf(matVal));
  } catch {}

  // 6. Unidad seleccionada
  try {
    form.getTextField('unidad').setText(sanitizarParaPdf(unidadSeleccionada || ''));
  } catch {}

  // 7. Área de desarrollo seleccionada
  try {
    form.getTextField('area_desarrollo').setText(sanitizarParaPdf(areaSeleccionada || ''));
  } catch {}

  // 8. Objetivos generales
  try {
    const objGen = Array.isArray(meta.objetivos)
      ? meta.objetivos.join('\n')
      : (meta.objetivos || '');
    form.getTextField('objetivos').setText(sanitizarParaPdf(objGen));
  } catch {}

  // 9. Objetivos educativos elegidos por rango de edad
  try {
    const lineasObj = Object.entries(objetivosPorRango)
      .filter(([_, txt]) => Boolean(txt && txt.trim()))
      .map(([rango, txt]) => `• [${rango}]: ${txt.trim()}`)
      .join('\n');
    form.getTextField('objetivos_educativos').setText(sanitizarParaPdf(lineasObj));
  } catch {}

  // 10. Descripción (contenido limpio)
  try {
    const descText = limpiarHtmlParaPdf(articulo.contenido);
    form.getTextField('descripcion').setText(descText);
  } catch {}

  // 11. Recomendaciones
  try {
    form.getTextField('recomendaciones').setText(sanitizarParaPdf(meta.recomendaciones || ''));
  } catch {}

  // 12. Variaciones
  try {
    form.getTextField('variaciones').setText(sanitizarParaPdf(meta.variaciones || ''));
  } catch {}

  try {
    form.updateFieldAppearances(helvetica);
  } catch {}

  try {
    form.flatten();
  } catch (flattenErr) {
    console.warn('No se pudo aplanar el formulario, guardando con campos completados:', flattenErr);
  }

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
