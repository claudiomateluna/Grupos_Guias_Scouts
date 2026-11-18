// @vitest-environment node
import { describe, it, expect } from 'vitest'
import path from 'path'
import fs from 'fs'
import { PDFDocument, StandardFonts } from 'pdf-lib'
import {
  generateConstanciaAGSCh,
  generateFormularioMAPFRE,
  wrapText,
  type DatosSiniestro,
} from '@/lib/pdf-seguro-service'

describe('pdf-seguro-service', () => {
  const mockDatos: DatosSiniestro = {
    nombreAfectado: 'Martina Ignacia Tapia González',
    rutAfectado: '22.333.444-5',
    cargoAfectado: 'Beneficiaria',
    unidadAfectado: 'Bandada',
    fechaNacimiento: '14/05/2014',
    edad: 12,
    sexo: 'Femenino',
    telefonoAfectado: '+56 9 8765 4321',
    direccionAfectado: 'Av. Las Industrias 1234',
    comunaAfectado: 'La Granja',
    ciudadAfectado: 'Santiago',
    previsionSalud: 'FONASA B',
    nombreApoderado: 'Claudia González Silva',
    rutApoderado: '14.555.666-7',
    telefonoApoderado: '+56 9 1122 3344',
    nombreResponsable: 'Claudio Mateluna',
    rutResponsable: '12.888.999-0',
    cargoResponsable: 'Responsable de Grupo',
    nombreGrupo: 'Guías y Scouts Nua Mana',
    distrito: 'Distrito La Granja',
    zona: 'Zona Santiago Sur',
    fechaAccidente: '2026-11-03',
    horaAccidente: '16:30',
    lugarAccidente: 'Parque La Bandera',
    descripcionAccidente: 'Durante un juego de acecho al aire libre, sufrió una caída involuntaria presentando torcedura y dolor en tobillo derecho.',
    testigos: 'Juan Pérez (Dirigente de Unidad)',
    testigosDireccion: 'Pasaje Los Aromos 55',
    testigosTelefono: '+56 9 5566 7788',
    centroAsistencial: 'Hospital Padre Hurtado',
    medicoTratante: 'Dr. Roberto Soto',
    fechaConsulta: '03/11/2026',
  }

  const constanciaTemplatePath = path.join(
    process.cwd(),
    'public',
    'templates',
    'seguro',
    'constancia_agsch.pdf'
  )
  const mapfreTemplatePath = path.join(
    process.cwd(),
    'public',
    'templates',
    'seguro',
    'formulario_mapfre.pdf'
  )

  it('wrapText divide un texto largo en líneas dentro del ancho límite', async () => {
    const pdfDoc = await PDFDocument.create()
    const font = await pdfDoc.embedStandardFont(StandardFonts.Helvetica)
    const text = 'Este es un texto de prueba relativamente largo para verificar que el divisor de palabras funcione exactamente como se espera en las descripciones de accidentes.'
    const lines = wrapText(text, 150, font, 10)
    expect(lines.length).toBeGreaterThan(1)
    lines.forEach(l => {
      expect(font.widthOfTextAtSize(l, 10)).toBeLessThanOrEqual(150)
    })
  })

  it('generateConstanciaAGSCh genera un PDF válido de 1 página con los datos incrustados', async () => {
    const templateBytes = fs.readFileSync(constanciaTemplatePath)
    const resultBytes = await generateConstanciaAGSCh(mockDatos, templateBytes.buffer)

    expect(resultBytes).toBeInstanceOf(Uint8Array)
    expect(resultBytes.byteLength).toBeGreaterThan(1000)

    const doc = await PDFDocument.load(resultBytes)
    expect(doc.getPageCount()).toBe(1)
  })

  it('generateFormularioMAPFRE genera un PDF válido de 2 páginas con los datos incrustados', async () => {
    const templateBytes = fs.readFileSync(mapfreTemplatePath)
    const sampleFirma = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
    const resultBytes = await generateFormularioMAPFRE(
      {
        ...mockDatos,
        fechaAccidente: '2026-11-04',
        fechaEmision: '04/11/2026',
        firmaBase64: sampleFirma,
        testigo1Nombre: 'Juan Pérez (Dirigente de Unidad)',
        testigo1Direccion: 'Pasaje Los Aromos 55',
        testigo1Telefono: '+56 9 5566 7788',
        testigo2Nombre: 'María Guiadora',
        testigo2Direccion: 'Calle Scout 123',
        testigo2Telefono: '+56 9 9988 7766',
      },
      templateBytes.buffer
    )

    expect(resultBytes).toBeInstanceOf(Uint8Array)
    expect(resultBytes.byteLength).toBeGreaterThan(1000)

    const doc = await PDFDocument.load(resultBytes)
    expect(doc.getPageCount()).toBe(2)

    const form = doc.getForm()
    // Verificación de fecha desglosada en casillas de un dígito (04/11/26)
    expect(form.getTextField('fecha_accidente_dia_1').getText()).toBe('0')
    expect(form.getTextField('fecha_accidente_dia_2').getText()).toBe('4')
    expect(form.getTextField('fecha_accidente_mes_1').getText()).toBe('1')
    expect(form.getTextField('fecha_accidente_mes_2').getText()).toBe('1')
    expect(form.getTextField('fecha_accidente_ano_1').getText()).toBe('2')
    expect(form.getTextField('fecha_accidente_ano_2').getText()).toBe('6')

    // Verificación de fecha de emisión unificada
    expect(form.getTextField('fecha').getText()).toBe('04/11/2026')

    // Verificación de valores por defecto de ocupación, cargo y funciones para menores/NNJ
    expect(form.getTextField('cargo').getText()).toBe('BENEFICIARIO')
    expect(form.getTextField('empleador_actividad').getText()).toBe('ESTUDIANTE')
    expect(form.getTextField('funciones_cargo').getText()).toBe('ESTUDIANTE Y SCOUT')

    // Verificación de médico y centro asistencial (médico en nombre, hospital/dirección en dirección)
    expect(form.getTextField('doctor_1_nombre').getText()).toBe('DR. ROBERTO SOTO')
    expect(form.getTextField('doctor_1_direccion').getText()).toContain('HOSPITAL PADRE HURTADO')

    // Verificación de testigos vinculados
    expect(form.getTextField('testigo_1_accidente').getText()).toContain('JUAN PEREZ')
    expect(form.getTextField('direccion_testigo_1_accidente').getText()).toContain('PASAJE LOS AROMOS 55')
    expect(form.getTextField('telefono_testigo_1_accidente').getText()).toBe('+56 9 5566 7788')
    expect(form.getTextField('testigo_2_accidente').getText()).toContain('MARIA GUIADORA')

    // Guardar artefacto de verificación para renderizado
    const outArtifact = 'C:/Users/claud/.gemini/antigravity-cli/brain/4d443a24-8ac9-4ef4-9203-722e1b568e56/verificacion_mapfre_acroform.pdf'
    fs.writeFileSync(outArtifact, Buffer.from(resultBytes))
  })
})
