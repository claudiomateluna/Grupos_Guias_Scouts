'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import SecondaryHeader from '@/components/SecondaryHeader';
import { checkIsFirstRun, completeSetupAction, type SetupFormData, type SetupUnitInput } from './actions';
import { validarRut, validarEmail, aplicarMascaraTelefono, validarTelefonoChileno } from '@/lib/validation-utils';
import { supabase } from '@/lib/supabase';
import { ZONAS_AGSCH, ZONAS_DISTRITOS_AGSCH, normalizarZonaAGSCh, COMUNAS_CHILE } from '@/lib/territorio-agsch';

const DEFAULT_UNIDADES: SetupUnitInput[] = [
  { id: 6, activa: true, nombreUnidad: 'Bandada de Golondrinas' },
  { id: 1, activa: true, nombreUnidad: 'Manada Seeonee' },
  { id: 2, activa: true, nombreUnidad: 'Compañía de Guías' },
  { id: 3, activa: true, nombreUnidad: 'Tropa Scout' },
  { id: 4, activa: true, nombreUnidad: 'Avanzada Pioneros' },
  { id: 5, activa: true, nombreUnidad: 'Clan Rover' },
];

export default function SetupWizardPage() {
  const router = useRouter();
  const [loadingCheck, setLoadingCheck] = useState(true);
  const [isFirstRun, setIsFirstRun] = useState(false);
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [confirmPassword, setConfirmPassword] = useState('');

  // Form State
  const [formData, setFormData] = useState<SetupFormData>({
    nombreGrupo: '',
    nombreCorto: '',
    pretitulo: 'Guías y Scouts',
    slogan: '',
    mision: '',
    lema: '',
    zona: '',
    distrito: '',
    comuna: '',
    unidades: DEFAULT_UNIDADES,
    adminNombres: '',
    adminApellidos: '',
    adminRut: '',
    adminEmail: '',
    adminPassword: '',
    adminTelefono: '+56 9 ',
    adminReligion: 'Laica / No profesa',
    adminSexo: 'No especifica',
    adminFechaNacimiento: '1990-01-01',
    claveRegistro: '',
  });

  const isRutValid = validarRut(formData.adminRut);
  const isAdminEmailValid = validarEmail(formData.adminEmail);
  const isAdminPhoneValid = validarTelefonoChileno(formData.adminTelefono);
  const passwordsMatch = formData.adminPassword.length >= 6 && formData.adminPassword === confirmPassword;

  useEffect(() => {
    async function verify() {
      try {
        const res = await checkIsFirstRun();
        setIsFirstRun(res.isFirstRun);

        // Pre-cargar valores por defecto desde configuracion_sitio si existen
        const { data: configRows } = await supabase
          .from('configuracion_sitio')
          .select('categoria, clave, valor')
          .in('categoria', ['branding', 'contact']);

        if (configRows && configRows.length > 0) {
          let bZona = '';
          let bDistrito = '';
          let cCiudad = '';
          let bNombre = '';
          let bNombreCorto = '';
          let bSlogan = '';
          let bMision = '';

          for (const row of configRows) {
            let val = row.valor;
            if (typeof val === 'string') {
              try { val = JSON.parse(val); } catch { /* ya deserializado */ }
            }
            if (row.categoria === 'branding' && row.clave === 'zona' && typeof val === 'string') bZona = val;
            if (row.categoria === 'branding' && row.clave === 'distrito' && typeof val === 'string') bDistrito = val;
            if (row.categoria === 'contact' && row.clave === 'ciudad' && typeof val === 'string') cCiudad = val;
            if (row.categoria === 'branding' && row.clave === 'nombre_grupo' && typeof val === 'string') bNombre = val;
            if (row.categoria === 'branding' && row.clave === 'nombre_corto' && typeof val === 'string') bNombreCorto = val;
            if (row.categoria === 'branding' && row.clave === 'slogan' && typeof val === 'string') bSlogan = val;
            if (row.categoria === 'branding' && row.clave === 'mision' && typeof val === 'string') bMision = val;
          }

          setFormData((prev) => {
            const zNorm = bZona.trim() ? normalizarZonaAGSCh(bZona) : prev.zona;
            const dists = zNorm ? (ZONAS_DISTRITOS_AGSCH[zNorm] || []) : [];
            return {
              ...prev,
              nombreGrupo: bNombre || prev.nombreGrupo,
              nombreCorto: bNombreCorto || prev.nombreCorto,
              slogan: bSlogan || prev.slogan,
              mision: bMision || prev.mision,
              zona: zNorm,
              distrito: bDistrito && dists.includes(bDistrito) ? bDistrito : prev.distrito,
              comuna: cCiudad.trim() || prev.comuna,
            };
          });
        }
      } catch {
        setIsFirstRun(false);
      } finally {
        setLoadingCheck(false);
      }
    }
    verify();
  }, []);

  const handleUnitToggle = (id: number) => {
    setFormData((prev) => ({
      ...prev,
      unidades: prev.unidades.map((u) => (u.id === id ? { ...u, activa: !u.activa } : u)),
    }));
  };

  const handleUnitNameChange = (id: number, name: string) => {
    setFormData((prev) => ({
      ...prev,
      unidades: prev.unidades.map((u) => (u.id === id ? { ...u, nombreUnidad: name } : u)),
    }));
  };

  const validateCurrentStep = (): boolean => {
    setGeneralError(null);
    if (step === 1) {
      if (!formData.nombreGrupo.trim() || !formData.nombreCorto.trim()) {
        setGeneralError('Debes ingresar el nombre oficial y el nombre corto del grupo.');
        return false;
      }
      return true;
    }
    if (step === 2) {
      const activas = formData.unidades.filter((u) => u.activa);
      if (activas.length === 0) {
        setGeneralError('Debes seleccionar al menos una unidad activa para el grupo.');
        return false;
      }
      return true;
    }
    if (step === 3) {
      if (!formData.adminNombres.trim() || !formData.adminApellidos.trim()) {
        setGeneralError('Debes ingresar los nombres y apellidos del administrador.');
        return false;
      }
      if (!formData.adminRut.trim() || !validarRut(formData.adminRut)) {
        setGeneralError('El R.U.T. ingresado no es válido (ejemplo: 12345678-9). Revisa el dígito verificador.');
        return false;
      }
      if (!formData.adminEmail.trim() || !validarEmail(formData.adminEmail)) {
        setGeneralError('Debes ingresar un correo electrónico válido para el administrador (ej: nombre@correo.cl).');
        return false;
      }
      if (formData.adminTelefono && formData.adminTelefono.trim() !== '+56 9 ' && !validarTelefonoChileno(formData.adminTelefono)) {
        setGeneralError('El teléfono de contacto debe tener 9 dígitos válidos (+56 9 XXXX XXXX).');
        return false;
      }
      if (!formData.adminPassword || formData.adminPassword.length < 6) {
        setGeneralError('La contraseña debe tener al menos 6 caracteres.');
        return false;
      }
      if (formData.adminPassword !== confirmPassword) {
        setGeneralError('Las contraseñas no coinciden. Por favor confirma la contraseña exactamente igual.');
        return false;
      }
      return true;
    }
    if (step === 4) {
      if (!formData.claveRegistro.trim()) {
        setGeneralError('Debes definir una clave de registro para los miembros.');
        return false;
      }
      return true;
    }
    return true;
  };

  const handleNext = () => {
    if (validateCurrentStep()) {
      setStep((prev) => Math.min(prev + 1, 4));
    }
  };

  const handleBack = () => {
    setGeneralError(null);
    setStep((prev) => Math.max(prev - 1, 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateCurrentStep()) return;

    setSubmitting(true);
    setGeneralError(null);

    try {
      const res = await completeSetupAction(formData);
      if (!res.success) {
        setGeneralError(res.error || 'Ocurrió un error al procesar la configuración.');
        setSubmitting(false);
        return;
      }

      // Redirigir al login con mensaje exitoso
      router.push('/login?setup=success');
    } catch (err: unknown) {
      setGeneralError(err instanceof Error ? err.message : 'Error inesperado al guardar.');
      setSubmitting(false);
    }
  };

  if (loadingCheck) {
    return (
      <div className="min-h-screen bg-clr1 dark:bg-dclr1 font-body flex items-center justify-center">
        <div className="text-center text-clr3 dark:text-dclr3 italic text-[0.9em]">
          Verificando estado de instalación...
        </div>
      </div>
    );
  }

  // Si ya existen administradores, el asistente se bloquea permanentemente
  if (!isFirstRun) {
    return (
      <div className="min-h-screen bg-clr1 dark:bg-dclr1 font-body text-clr2 dark:text-dclr2">
        <SecondaryHeader />
        <main className="max-w-[700px] mx-auto px-4 pt-36 md:pt-32 pb-16 text-center">
          <div className="bg-white dark:bg-dclr2/10 p-8 rounded-2xl border border-clr3/20 shadow-sm">
            <div className="text-4xl mb-4">🔒</div>
            <h1 className="text-xl font-bold uppercase tracking-wide mb-2 text-clr4 dark:text-dclr4">
              Configuración Inicial Ya Completada
            </h1>
            <p className="text-[0.9em] text-clr3 dark:text-dclr3 mb-6">
              Esta plataforma ya cuenta con un Administrador registrado. Por razones de seguridad, el asistente de primer uso se encuentra permanentemente deshabilitado.
            </p>
            <Link
              href="/login"
              className="inline-block bg-clr4 hover:bg-clr4/90 text-white font-bold py-2.5 px-6 rounded-xl text-[0.9em] transition-colors"
            >
              Iniciar Sesión
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-clr1 dark:bg-dclr1 font-body text-clr2 dark:text-dclr2 transition-colors">
      <SecondaryHeader />

      <main className="max-w-[760px] mx-auto px-4 pt-36 md:pt-32 pb-16">
        {/* Título de bienvenida */}
        <div className="text-center mb-8">
          <div className="inline-block px-3 py-1 rounded-full bg-clr4/10 text-clr4 text-[0.8em] font-bold uppercase tracking-wider mb-2">
            Instalación de Nueva Plataforma ⚜️
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-clr2 dark:text-dclr2">
            Bienvenido a tu Grupo Scout
          </h1>
          <p className="text-[0.9em] text-clr3 dark:text-dclr3 max-w-[500px] mx-auto mt-1">
            Configura la identidad de tu grupo y tu cuenta de Responsable de Grupo en 4 sencillos pasos.
          </p>
        </div>

        {/* Indicador de pasos */}
        <div className="flex items-center justify-between mb-8 max-w-[500px] mx-auto">
          {[
            { num: 1, label: 'Identidad' },
            { num: 2, label: 'Unidades' },
            { num: 3, label: 'Responsable' },
            { num: 4, label: 'Seguridad' },
          ].map((s) => (
            <div key={s.num} className="flex flex-col items-center flex-1">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-[0.85em] transition-all ${
                  step === s.num
                    ? 'bg-clr4 text-white ring-4 ring-clr4/20'
                    : step > s.num
                    ? 'bg-green-600 text-white'
                    : 'bg-clr3/20 text-clr3 dark:text-dclr3'
                }`}
              >
                {step > s.num ? '✓' : s.num}
              </div>
              <span className="text-[0.75em] uppercase font-bold tracking-wider mt-1 text-clr3 dark:text-dclr3">
                {s.label}
              </span>
            </div>
          ))}
        </div>

        {/* Alerta de Error */}
        {generalError && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/40 text-red-700 dark:text-red-400 text-[0.85em] flex items-center gap-3">
            <span>⚠️</span>
            <span>{generalError}</span>
          </div>
        )}

        {/* Formulario del Asistente */}
        <form onSubmit={handleSubmit} className="bg-white dark:bg-dclr2/10 p-6 sm:p-8 rounded-2xl border border-clr3/20 shadow-sm">
          {/* PASO 1: IDENTIDAD DEL GRUPO */}
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold uppercase tracking-wide border-b border-clr3/15 pb-2 text-clr4">
                Paso 1: Identidad Institucional
              </h2>
              <p className="text-[0.85em] text-clr3 dark:text-dclr3 mb-4">
                Define cómo se llamará tu grupo en la plataforma y ante la Asociación de Guías y Scouts de Chile.
              </p>

              <div>
                <label className="block text-[0.8em] font-bold uppercase text-clr3 dark:text-dclr3 mb-1">
                  Nombre Completo del Grupo *
                </label>
                <input
                  type="text"
                  value={formData.nombreGrupo}
                  onChange={(e) => setFormData({ ...formData, nombreGrupo: e.target.value })}
                  placeholder="Ej: Grupo de Guías y Scouts Mi Grupo"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-clr3/30 bg-transparent text-[0.9em] focus:outline-none focus:border-clr4"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[0.8em] font-bold uppercase text-clr3 dark:text-dclr3 mb-1">
                    Nombre Corto *
                  </label>
                  <input
                    type="text"
                    value={formData.nombreCorto}
                    onChange={(e) => setFormData({ ...formData, nombreCorto: e.target.value })}
                    placeholder="Ej: Mi Grupo Scout"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-clr3/30 bg-transparent text-[0.9em] focus:outline-none focus:border-clr4"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[0.8em] font-bold uppercase text-clr3 dark:text-dclr3 mb-1">
                    Pre-título Institucional
                  </label>
                  <input
                    type="text"
                    value={formData.pretitulo}
                    onChange={(e) => setFormData({ ...formData, pretitulo: e.target.value })}
                    placeholder="Ej: Guías y Scouts"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-clr3/30 bg-transparent text-[0.9em] focus:outline-none focus:border-clr4"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[0.8em] font-bold uppercase text-clr3 dark:text-dclr3 mb-1">
                  Slogan del Encabezado (Lema Corto)
                </label>
                <input
                  type="text"
                  value={formData.slogan}
                  onChange={(e) => setFormData({ ...formData, slogan: e.target.value })}
                  placeholder="Ej: Siempre Guia - Siempre Scout o Siempre Listos"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-clr3/30 bg-transparent text-[0.9em] focus:outline-none focus:border-clr4"
                />
                <p className="text-[0.75em] text-clr3/70 mt-1">
                  Frase breve que acompaña al logotipo en la barra de navegación superior.
                </p>
              </div>

              <div>
                <label className="block text-[0.8em] font-bold uppercase text-clr3 dark:text-dclr3 mb-1">
                  Misión o Propósito del Grupo
                </label>
                <textarea
                  rows={2}
                  value={formData.mision}
                  onChange={(e) => setFormData({ ...formData, mision: e.target.value })}
                  placeholder="Ej: Contribuir a la educación integral de niños, niñas y jóvenes mediante el Método Scout..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-clr3/30 bg-transparent text-[0.9em] focus:outline-none focus:border-clr4 resize-none"
                />
                <p className="text-[0.75em] text-clr3/70 mt-1">
                  Declaración institucional que se muestra en el pie de página (footer) y como descripción en motores de búsqueda.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[0.8em] font-bold uppercase text-clr3 dark:text-dclr3 mb-1">
                    Zona Scout
                  </label>
                  <select
                    value={formData.zona}
                    onChange={(e) => {
                      const nuevaZona = e.target.value;
                      const dists = ZONAS_DISTRITOS_AGSCH[normalizarZonaAGSCh(nuevaZona)] || [];
                      setFormData({
                        ...formData,
                        zona: nuevaZona,
                        distrito: dists[0] || ''
                      });
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-clr3/30 bg-transparent text-[0.9em] focus:outline-none focus:border-clr4"
                  >
                    <option value="">Selecciona Zona...</option>
                    {ZONAS_AGSCH.map((z) => (
                      <option key={z} value={z}>{z}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[0.8em] font-bold uppercase text-clr3 dark:text-dclr3 mb-1">
                    Distrito Scout
                  </label>
                  <select
                    value={formData.distrito}
                    onChange={(e) => setFormData({ ...formData, distrito: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-clr3/30 bg-transparent text-[0.9em] focus:outline-none focus:border-clr4"
                  >
                    <option value="">Selecciona Distrito...</option>
                    {(ZONAS_DISTRITOS_AGSCH[normalizarZonaAGSCh(formData.zona)] || []).map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[0.8em] font-bold uppercase text-clr3 dark:text-dclr3 mb-1">
                    Comuna Base
                  </label>
                  <select
                    value={formData.comuna}
                    onChange={(e) => setFormData({ ...formData, comuna: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-clr3/30 bg-transparent text-[0.9em] focus:outline-none focus:border-clr4"
                  >
                    <option value="">Selecciona Comuna...</option>
                    {COMUNAS_CHILE.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* PASO 2: UNIDADES ACTIVAS */}
          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold uppercase tracking-wide border-b border-clr3/15 pb-2 text-clr4">
                Paso 2: Ramas y Unidades del Grupo
              </h2>
              <p className="text-[0.85em] text-clr3 dark:text-dclr3 mb-4">
                Selecciona qué ramas están activas en tu grupo y escribe el nombre propio de cada unidad si lo tienen.
              </p>

              <div className="space-y-3">
                {formData.unidades.map((u) => (
                  <div
                    key={u.id}
                    className={`p-3.5 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      u.activa
                        ? 'border-clr4/40 bg-clr4/5 dark:bg-clr4/10'
                        : 'border-clr3/20 opacity-60 bg-transparent'
                    }`}
                  >
                    <label className="flex items-center gap-3 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={u.activa}
                        onChange={() => handleUnitToggle(u.id)}
                        className="w-4 h-4 accent-clr4 rounded cursor-pointer"
                      />
                      <span className="font-bold text-[0.9em]">
                        {u.id === 6 && 'Golondrinas (Bandada)'}
                        {u.id === 1 && 'Lobatos (Manada)'}
                        {u.id === 2 && 'Guías (Compañía)'}
                        {u.id === 3 && 'Scouts (Tropa)'}
                        {u.id === 4 && 'Pioneros (Avanzada)'}
                        {u.id === 5 && 'Caminantes (Clan)'}
                      </span>
                    </label>

                    {u.activa && (
                      <input
                        type="text"
                        value={u.nombreUnidad}
                        onChange={(e) => handleUnitNameChange(u.id, e.target.value)}
                        placeholder="Nombre de la unidad (ej: Manada Seeonee)"
                        className="w-full sm:w-[280px] px-3 py-1.5 rounded-lg border border-clr3/30 bg-white dark:bg-dclr1 text-[0.85em] focus:outline-none focus:border-clr4"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PASO 3: CUENTA DE RESPONSABLE DE GRUPO (ADMIN) */}
          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold uppercase tracking-wide border-b border-clr3/15 pb-2 text-clr4">
                Paso 3: Cuenta del Responsable de Grupo (Administrador)
              </h2>
              <p className="text-[0.85em] text-clr3 dark:text-dclr3 mb-4">
                Esta cuenta tendrá permisos completos para gestionar usuarios, validar dirigentes, configurar cuotas y supervisar todas las unidades.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[0.8em] font-bold uppercase text-clr3 dark:text-dclr3 mb-1">
                    Nombres *
                  </label>
                  <input
                    type="text"
                    value={formData.adminNombres}
                    onChange={(e) => setFormData({ ...formData, adminNombres: e.target.value })}
                    placeholder="Ej: Claudio Andrés"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-clr3/30 bg-transparent text-[0.9em] focus:outline-none focus:border-clr4"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[0.8em] font-bold uppercase text-clr3 dark:text-dclr3 mb-1">
                    Apellidos *
                  </label>
                  <input
                    type="text"
                    value={formData.adminApellidos}
                    onChange={(e) => setFormData({ ...formData, adminApellidos: e.target.value })}
                    placeholder="Ej: Mateluna González"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-clr3/30 bg-transparent text-[0.9em] focus:outline-none focus:border-clr4"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[0.8em] font-bold uppercase text-clr3 dark:text-dclr3 mb-1">
                    R.U.T. de Ingreso *
                  </label>
                  <input
                    type="text"
                    value={formData.adminRut}
                    onChange={(e) => {
                      let v = e.target.value.toUpperCase().replace(/[^0-9K]/g, '');
                      if (v.length > 1) v = v.slice(0, -1) + '-' + v.slice(-1);
                      setFormData({ ...formData, adminRut: v });
                    }}
                    placeholder="12345678-9"
                    className={`w-full px-3.5 py-2.5 rounded-xl border bg-transparent text-[0.9em] font-mono outline-none transition-colors ${
                      formData.adminRut.length >= 8
                        ? isRutValid
                          ? 'border-green-500 focus:border-green-600'
                          : 'border-red-500 focus:border-red-600'
                        : 'border-clr3/30 focus:border-clr4'
                    }`}
                    required
                  />
                  {formData.adminRut.length >= 3 && (
                    <p className={`text-[0.7em] mt-1 font-bold ${isRutValid ? 'text-green-600 dark:text-green-400' : 'text-red-500'}`}>
                      {isRutValid ? '✓ R.U.T. válido' : '✕ R.U.T. inválido (formato: 12345678-9 o 12345678-K)'}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-[0.8em] font-bold uppercase text-clr3 dark:text-dclr3 mb-1">
                    Correo Electrónico Personal *
                  </label>
                  <input
                    type="email"
                    value={formData.adminEmail}
                    onChange={(e) => setFormData({ ...formData, adminEmail: e.target.value.trim() })}
                    placeholder="responsable@correo.cl"
                    className={`w-full px-3.5 py-2.5 rounded-xl border bg-transparent text-[0.9em] outline-none transition-colors ${
                      formData.adminEmail.length >= 3
                        ? isAdminEmailValid
                          ? 'border-green-500 focus:border-green-600'
                          : 'border-red-500 focus:border-red-600'
                        : 'border-clr3/30 focus:border-clr4'
                    }`}
                    required
                  />
                  {formData.adminEmail.length >= 3 && (
                    <p className={`text-[0.7em] mt-1 font-bold ${isAdminEmailValid ? 'text-green-600 dark:text-green-400' : 'text-red-500'}`}>
                      {isAdminEmailValid ? '✓ Correo válido' : '✕ Ingresa un correo electrónico válido (ej: nombre@correo.cl)'}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[0.8em] font-bold uppercase text-clr3 dark:text-dclr3 mb-1">
                    Contraseña *
                  </label>
                  <input
                    type="password"
                    value={formData.adminPassword}
                    onChange={(e) => setFormData({ ...formData, adminPassword: e.target.value })}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-clr3/30 bg-transparent text-[0.9em] focus:outline-none focus:border-clr4"
                    required
                  />
                  {formData.adminPassword.length > 0 && formData.adminPassword.length < 6 && (
                    <p className="text-[0.7em] mt-1 text-red-500 font-bold">
                      ✕ Mínimo 6 caracteres
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-[0.8em] font-bold uppercase text-clr3 dark:text-dclr3 mb-1">
                    Confirmar Contraseña *
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className={`w-full px-3.5 py-2.5 rounded-xl border bg-transparent text-[0.9em] outline-none transition-colors ${
                      confirmPassword.length > 0
                        ? passwordsMatch
                          ? 'border-green-500 focus:border-green-600'
                          : 'border-red-500 focus:border-red-600'
                        : 'border-clr3/30 focus:border-clr4'
                    }`}
                    required
                  />
                  {confirmPassword.length > 0 && (
                    <p className={`text-[0.7em] mt-1 font-bold ${passwordsMatch ? 'text-green-600 dark:text-green-400' : 'text-red-500'}`}>
                      {passwordsMatch ? '✓ Las contraseñas coinciden' : '✕ Las contraseñas no coinciden'}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[0.8em] font-bold uppercase text-clr3 dark:text-dclr3 mb-1">
                    Teléfono Celular
                  </label>
                  <input
                    type="tel"
                    value={formData.adminTelefono}
                    onChange={(e) => {
                      const masked = aplicarMascaraTelefono(e.target.value);
                      setFormData({ ...formData, adminTelefono: masked });
                    }}
                    placeholder="+56 9 1234 5678"
                    className={`w-full px-3.5 py-2.5 rounded-xl border bg-transparent text-[0.9em] outline-none transition-colors ${
                      formData.adminTelefono.trim() && formData.adminTelefono !== '+56 9 '
                        ? isAdminPhoneValid
                          ? 'border-green-500 focus:border-green-600'
                          : 'border-red-500 focus:border-red-600'
                        : 'border-clr3/30 focus:border-clr4'
                    }`}
                  />
                  {formData.adminTelefono.trim() && formData.adminTelefono !== '+56 9 ' && (
                    <p className={`text-[0.7em] mt-1 font-bold ${isAdminPhoneValid ? 'text-green-600 dark:text-green-400' : 'text-red-500'}`}>
                      {isAdminPhoneValid ? '✓ Teléfono válido (+56 9 XXXX XXXX)' : '✕ Formato requerido: +56 9 XXXX XXXX (9 dígitos)'}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[0.8em] font-bold uppercase text-clr3 dark:text-dclr3 mb-1">
                  Confesión Religiosa / Espiritualidad
                </label>
                <select
                  value={formData.adminReligion}
                  onChange={(e) => setFormData({ ...formData, adminReligion: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-clr3/30 bg-white dark:bg-dclr1 text-[0.9em] focus:outline-none focus:border-clr4"
                >
                  <option value="Católica">Católica</option>
                  <option value="Evangélica / Protestante">Evangélica / Protestante</option>
                  <option value="Judía">Judía</option>
                  <option value="Musulmana">Musulmana</option>
                  <option value="Budista">Budista</option>
                  <option value="Laica / No profesa">Laica / No profesa</option>
                  <option value="Otra">Otra</option>
                </select>
              </div>
            </div>
          )}

          {/* PASO 4: SEGURIDAD Y CLAVE DE REGISTRO */}
          {step === 4 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold uppercase tracking-wide border-b border-clr3/15 pb-2 text-clr4">
                Paso 4: Seguridad y Clave de Registro
              </h2>
              <p className="text-[0.85em] text-clr3 dark:text-dclr3 mb-4">
                Esta clave es el &ldquo;filtro de seguridad&rdquo; del grupo. Solo las personas que la conozcan podrán completar el formulario de registro en la web.
              </p>

              <div className="p-4 rounded-xl bg-clr4/5 border border-clr4/20">
                <label className="block text-[0.8em] font-bold uppercase text-clr4 mb-1">
                  Clave de Registro para Miembros y Apoderados *
                </label>
                <input
                  type="text"
                  value={formData.claveRegistro}
                  onChange={(e) => setFormData({ ...formData, claveRegistro: e.target.value })}
                  placeholder="Ej: 2005 o scout2026"
                  className="w-full sm:w-[320px] px-3.5 py-2.5 rounded-xl border border-clr3/30 bg-white dark:bg-dclr1 text-[1em] font-mono tracking-wider focus:outline-none focus:border-clr4"
                  required
                />
                <p className="text-[0.75em] text-clr3 dark:text-dclr3 mt-2">
                  Consejo: Compártela en tus reuniones de apoderados o canales oficiales de WhatsApp para que nadie ajeno al grupo pueda registrarse.
                </p>
              </div>

              {/* Resumen Final */}
              <div className="p-4 rounded-xl bg-gray-50 dark:bg-dclr2/5 border border-clr3/15 text-[0.85em] space-y-1">
                <p className="font-bold text-clr2 dark:text-dclr2">Resumen de la Instalación:</p>
                <p>• <strong>Grupo:</strong> {formData.nombreGrupo} ({formData.nombreCorto})</p>
                <p>• <strong>Responsable de Grupo:</strong> {formData.adminNombres} {formData.adminApellidos}</p>
                <p>• <strong>RUT de Administrador:</strong> {formData.adminRut}</p>
                <p>• <strong>Unidades Activas:</strong> {formData.unidades.filter((u) => u.activa).length} seleccionadas</p>
              </div>
            </div>
          )}

          {/* Botones de Navegación del Wizard */}
          <div className="flex items-center justify-between pt-6 mt-6 border-t border-clr3/15">
            {step > 1 ? (
              <button
                type="button"
                onClick={handleBack}
                disabled={submitting}
                className="px-5 py-2.5 rounded-xl border border-clr3/30 text-clr3 dark:text-dclr3 hover:bg-clr3/10 font-bold text-[0.85em] transition-all"
              >
                ← Anterior
              </button>
            ) : <div />}

            {step < 4 ? (
              <button
                type="button"
                onClick={handleNext}
                className="bg-clr4 hover:bg-clr4/90 text-white px-6 py-2.5 rounded-xl font-bold text-[0.85em] transition-all shadow-sm"
              >
                Siguiente →
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="bg-green-600 hover:bg-green-700 text-white px-8 py-2.5 rounded-xl font-bold text-[0.9em] transition-all shadow-md disabled:opacity-50"
              >
                {submitting ? 'Finalizando instalación...' : '¡Completar y Comenzar! ⚜️'}
              </button>
            )}
          </div>
        </form>
      </main>
    </div>
  );
}
