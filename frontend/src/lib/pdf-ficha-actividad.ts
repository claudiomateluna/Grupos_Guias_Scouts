import { PDFDocument, StandardFonts } from 'pdf-lib';
import type { Articulo } from '@/types';

export interface OpcionesGeneracionPdf {
  articulo: Articulo;
  unidadSeleccionada: string;
  areaSeleccionada: string;
  objetivosPorRango: Record<string, string>; // { "Infancia Media": "Texto...", "Infancia Tardía": "Texto..." }
  logoUrl?: string; // Ruta del logo configurado en Logo Sidebar (path)
}

const WIN_ANSI_EXTRAS = new Set([
  338, 339, 352, 353, 376, 381, 382, 402, 710, 732,
  8211, 8212, 8216, 8217, 8218, 8220, 8221, 8222, 8224, 8225,
  8226, 8230, 8240, 8249, 8250, 8364, 8482
]);

/**
 * Capitaliza la primera letra de una palabra o frase manteniendo el resto.
 */
export function capitalizar(texto?: string | null): string {
  if (!texto) return '';
  const s = texto.trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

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

/**
 * Limpia HTML y optimiza el espaciado vertical para PDF:
 * Elimina etiquetas, colapsa líneas vacías consecutivas e impide que queden
 * renglones en blanco entre viñetas seguidas, maximizando el tamaño de fuente legible.
 */
export function limpiarHtmlParaPdf(html?: string | null): string {
  if (!html) return '';
  const rawClean = html
    .replace(/<\/?(?:p|div|h[1-6]|ul|ol|table|tr)[^>]*>/gi, '\n')
    .replace(/<li[^>]*>/gi, '\n• ')
    .replace(/<\/li>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

  const cleanLines: string[] = [];
  for (const line of rawClean.split('\n')) {
    const s = line.trim();
    if (!s) {
      if (cleanLines.length > 0 && cleanLines[cleanLines.length - 1] !== '') {
        cleanLines.push('');
      }
    } else {
      if (
        s.startsWith('•') &&
        cleanLines.length >= 2 &&
        cleanLines[cleanLines.length - 1] === '' &&
        cleanLines[cleanLines.length - 2].startsWith('•')
      ) {
        cleanLines.pop();
      }
      cleanLines.push(s);
    }
  }

  while (cleanLines.length > 0 && cleanLines[0] === '') cleanLines.shift();
  while (cleanLines.length > 0 && cleanLines[cleanLines.length - 1] === '') cleanLines.pop();

  return sanitizarParaPdf(cleanLines.join('\n'));
}

/**
 * Carga cualquier formato de imagen (SVG, PNG, WebP, JPG) en el navegador
 * y la convierte a bytes PNG estándar para incrustarla en pdf-lib.
 */
export async function cargarImagenComoPng(url: string): Promise<Uint8Array | null> {
  if (typeof window === 'undefined') return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const naturalW = img.naturalWidth > 0 ? img.naturalWidth : 300;
        const naturalH = img.naturalHeight > 0 ? img.naturalHeight : 300;
        const scale = naturalW < 300 ? 300 / naturalW : 1;

        canvas.width = Math.round(naturalW * scale);
        canvas.height = Math.round(naturalH * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(async (blob) => {
          if (!blob) return resolve(null);
          const buf = await blob.arrayBuffer();
          resolve(new Uint8Array(buf));
        }, 'image/png');
      } catch (err) {
        console.warn('[pdf-ficha] Error rasterizando logo para PDF:', err);
        resolve(null);
      }
    };
    img.onerror = () => {
      console.warn('[pdf-ficha] No se pudo cargar el logo desde:', url);
      resolve(null);
    };
    img.src = url;
  });
}

export async function generarFichaActividadPdf(opciones: OpcionesGeneracionPdf): Promise<Uint8Array> {
  const { articulo, unidadSeleccionada, areaSeleccionada, objetivosPorRango, logoUrl } = opciones;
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

  // 5. Materiales (setFontSize a 11 para evitar tipografía gigante desproporcionada)
  try {
    const fMat = form.getTextField('materiales');
    fMat.setFontSize(11);
    const matVal = Array.isArray(meta.materiales)
      ? meta.materiales.join(', ')
      : (meta.materiales || '');
    fMat.setText(sanitizarParaPdf(matVal));
  } catch {}

  // 6. Unidad seleccionada (Capitalizada)
  try {
    form.getTextField('unidad').setText(capitalizar(unidadSeleccionada));
  } catch {}

  // 7. Área de desarrollo seleccionada (Capitalizada)
  try {
    form.getTextField('area_desarrollo').setText(capitalizar(areaSeleccionada));
  } catch {}

  // 8. Objetivos generales (Auto-size)
  try {
    const objGen = Array.isArray(meta.objetivos)
      ? meta.objetivos.join('\n')
      : (meta.objetivos || '');
    form.getTextField('objetivos').setText(sanitizarParaPdf(objGen));
  } catch {}

  // 9. Objetivos educativos elegidos por rango de edad (setFontSize a 10 para equilibrio visual)
  try {
    const fObjEd = form.getTextField('objetivos_educativos');
    fObjEd.setFontSize(10);
    const lineasObj = Object.entries(objetivosPorRango)
      .filter(([_, txt]) => Boolean(txt && txt.trim()))
      .map(([rango, txt]) => `• [${rango}]: ${txt.trim()}`)
      .join('\n');
    fObjEd.setText(sanitizarParaPdf(lineasObj));
  } catch {}

  // 10. Descripción (Limpieza HTML optimizada sin renglones redundantes + setFontSize a 8.5)
  try {
    const fDesc = form.getTextField('descripcion');
    const descText = limpiarHtmlParaPdf(articulo.contenido);
    fDesc.setFontSize(8.5);
    fDesc.setText(descText);
  } catch {}

  // 11. Recomendaciones (Limpieza HTML + setFontSize a 9)
  try {
    const fRec = form.getTextField('recomendaciones');
    fRec.setFontSize(9);
    fRec.setText(limpiarHtmlParaPdf(meta.recomendaciones || ''));
  } catch {}

  // 12. Variaciones (Limpieza HTML + setFontSize a 8.5)
  try {
    const fVar = form.getTextField('variaciones');
    fVar.setFontSize(8.5);
    fVar.setText(limpiarHtmlParaPdf(meta.variaciones || ''));
  } catch {}

  // 13. Incrustar logo en el cuadro #F1F1F1 (superior izquierdo, junto al título)
  const targetLogoUrl = logoUrl || '/images/logos/LogoColor.svg';
  try {
    const pngBytes = await cargarImagenComoPng(targetLogoUrl);
    if (pngBytes) {
      const logoImg = await pdfDoc.embedPng(pngBytes);
      const firstPage = pdfDoc.getPages()[0];

      // Bounding box exacto del cuadro #F1F1F1 en coordenadas pdf-lib (origen inferior izquierdo):
      // x0 = 13.92, y0 = 750.48, ancho = 76.80, alto = 76.32
      const boxX = 13.92;
      const boxY = 750.48;
      const boxW = 76.80;
      const boxH = 76.32;
      const padding = 2.0;

      const maxW = boxW - padding * 2; // ~72.8 pt
      const maxH = boxH - padding * 2; // ~72.3 pt

      const imgW = logoImg.width;
      const imgH = logoImg.height;
      const aspect = imgW / imgH;

      let drawW = maxW;
      let drawH = drawW / aspect;

      if (drawH > maxH) {
        drawH = maxH;
        drawW = drawH * aspect;
      }

      const drawX = boxX + (boxW - drawW) / 2;
      const drawY = boxY + (boxH - drawH) / 2;

      firstPage.drawImage(logoImg, {
        x: drawX,
        y: drawY,
        width: drawW,
        height: drawH,
      });
    }
  } catch (logoErr) {
    console.warn('[pdf-ficha] No se pudo incrustar el logo en el PDF:', logoErr);
  }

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
