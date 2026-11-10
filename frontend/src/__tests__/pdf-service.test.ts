// @vitest-environment node
import { describe, it, expect, vi } from 'vitest';
import path from 'path';
import fs from 'fs';
import { PDFDocument } from 'pdf-lib';
import { generateOfficialPDF, generateSpecialtyCertificate } from '@/lib/pdf-service';
import type { AuthData, PerfilData, FichaMedicaData, EspecialidadData } from '@/types';

// Mock global fetch so it reads directly from local disk in Node.js
global.fetch = vi.fn(async (url: any) => {
  const urlStr = String(url);
  let filePath = '';
  if (urlStr.includes('FichaMedicaAutorizacionesMenoresEdad.pdf')) {
    filePath = path.join(process.cwd(), 'public', 'autorizacion', 'FichaMedicaAutorizacionesMenoresEdad.pdf');
  } else if (urlStr.includes('FichaMedicaAutorizacionMayoresEdad.pdf')) {
    filePath = path.join(process.cwd(), 'public', 'autorizacion', 'FichaMedicaAutorizacionMayoresEdad.pdf');
  } else if (urlStr.includes('CertificadoEspecialidadTemplate.pdf')) {
    filePath = path.join(process.cwd(), 'public', 'autorizacion', 'CertificadoEspecialidadTemplate.pdf');
  }

  if (filePath && fs.existsSync(filePath)) {
    const buffer = fs.readFileSync(filePath);
    return {
      ok: true,
      arrayBuffer: async () => buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength),
    } as any;
  }
  return { ok: false, status: 404 } as any;
});

describe('pdf-service: Ficha Médica y Autorizaciones', () => {
  const mockPerfil: PerfilData = {
    id: 'user-123',
    nombres: 'Benjamín Andrés',
    apellidos: 'Pérez Tapia',
    rut: '23.456.789-0',
    fecha_nacimiento: '2012-05-10',
    sexo: 'Masculino',
    direccion: 'Pasaje Los Olivos 123',
    comuna: 'La Granja',
    telefono: '+56 9 1234 5678',
    rol_id: 4,
    unidad_id: 2,
    estado: 'aprobado',
    contactos_emergencia: [
      { nombre: 'María Tapia', relacion: 'Madre', telefono: '+56 9 8765 4321' },
    ],
  };

  const mockAuthMenor: AuthData = {
    id: 'auth-001',
    perfil_id: 'user-123',
    tipo_formulario: 'Menor de Edad',
    nombre_firmante: 'María Tapia',
    rut_firmante: '15.678.901-2',
    actividad_nombre: 'Campamento de Invierno',
    fecha_inicio: '2026-07-15',
    fecha_fin: '2026-07-18',
    lugar: 'San José de Maipo',
    contacto_emergencia_1: 'María Tapia',
    contacto_emergencia_1_telefono: '+56 9 8765 4321',
  };

  const mockFicha: FichaMedicaData = {
    id: 'ficha-001',
    perfil_id: 'user-123',
    sistema_salud: 'FONASA B',
    grupo_sanguineo: 'O_POSITIVO',
    alergias_alimentarias: ['Maní'],
    alergias_medicamentos: ['Penicilina'],
    enfermedades_cronicas: [],
    vacunas_al_dia: true,
    autoriza_atencion_urgencia: true,
  };

  it('completa y genera exitosamente el PDF de Autorización y Ficha para Menores de Edad', async () => {
    const pdfBytes = await generateOfficialPDF(mockAuthMenor, mockPerfil, mockFicha, false);
    expect(pdfBytes).toBeDefined();

    const pdfDoc = await PDFDocument.load(pdfBytes);
    expect(pdfDoc.getPageCount()).toBeGreaterThanOrEqual(2);
  });

  it('completa y genera exitosamente el PDF de Autorización y Ficha para Mayores de Edad', async () => {
    const mockAuthMayor: AuthData = {
      ...mockAuthMenor,
      tipo_formulario: 'Mayor de Edad',
    };

    const pdfBytes = await generateOfficialPDF(mockAuthMayor, mockPerfil, mockFicha, false);
    expect(pdfBytes).toBeDefined();

    const pdfDoc = await PDFDocument.load(pdfBytes);
    expect(pdfDoc.getPageCount()).toBeGreaterThanOrEqual(2);
  });
});
