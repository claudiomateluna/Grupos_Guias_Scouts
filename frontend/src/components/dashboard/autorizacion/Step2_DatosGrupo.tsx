'use client'

import { useEffect } from 'react'
import DOMPurify from 'dompurify'
import type { StepProps } from '@/types/autorizacion'
import { useSiteConfigSafe } from '@/contexts/site-config-context'
import { ZONAS_AGSCH, ZONAS_DISTRITOS_AGSCH, normalizarZonaAGSCh } from '@/lib/territorio-agsch'

export default function Step2_DatosGrupo({ formData, setFormData, perfil }: StepProps) {
  const siteConfig = useSiteConfigSafe()
  const nombreGrupoConfig = siteConfig?.branding?.nombre_grupo || 'Guías y Scouts'

  // Jerarquía de resolución para Zona y Distrito:
  // 1° Interacción del usuario en wizard (formData)
  // 2° Configuración del grupo en Administración > Header > Marca (branding.zona / branding.distrito)
  // 3° Ficha personal del miembro (perfil.zona / perfil.distrito)
  // 4° Fallback del sistema
  const defaultZona = normalizarZonaAGSCh(siteConfig?.branding?.zona || perfil.zona || 'Santiago Sur')
  const defaultDistrito = siteConfig?.branding?.distrito || perfil.distrito || 'Mapurayen'

  const unidadesMap: Record<number, string> = { 1: 'Manada', 2: 'Compañía', 3: 'Tropa', 4: 'Avanzada', 5: 'Clan', 6: 'Bandada' }

  const titleStyle = "text-[1.2em] font-black text-pclr4 dark:text-pdclr4 uppercase tracking-tighter mb-8 border-b-2 border-pclr14 pb-2"
  const labelContainerStyle = "flex items-center gap-2 mb-1"
  const labelStyle = "text-[0.9em] font-black uppercase text-pclr7 tracking-widest block"
  const inputStyle = "w-full bg-pclr3 dark:bg-pdclr3 dark:text-pdclr4 border-2 border-transparent focus:border-pclr14 rounded-xl p-3 text-[1em] font-bold outline-none transition-all shadow-inner"
  
  const infoIconContainerStyle = "inline-block"
  const infoIconStyle = "text-pclr4 dark:text-pdclr4 cursor-help text-[1.1em] hover:scale-110 transition-transform flex items-center justify-center"
  const tooltipStyle = "fixed z-[300] left-1/2 -translate-x-1/2 top-1/4 w-[90%] max-w-lg p-6 bg-pclr2 dark:bg-pdclr2 text-pclr12 text-[1em] font-medium leading-relaxed rounded-[2rem] shadow-2xl opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-300 border-2 border-pclr14 backdrop-blur-md"

  const unidades = ['No Aplica', 'Bandada', 'Manada', 'Compañía', 'Tropa', 'Avanzada', 'Clan', 'Sin Unidad']
  const zonasDistritos = ZONAS_DISTRITOS_AGSCH

  const currentZona = formData.zona || perfil.zona || defaultZona

  useEffect(() => {
    const updates: Partial<typeof formData> = {}

    if (formData.pertenece_grupo_nua_mana === undefined) {
      updates.pertenece_grupo_nua_mana = perfil.pertenece_grupo_nua_mana ?? true
      updates.nombre_grupo = (perfil.pertenece_grupo_nua_mana ?? true) ? nombreGrupoConfig : (formData.nombre_grupo || 'Otro')
    } else if (formData.pertenece_grupo_nua_mana && (!formData.nombre_grupo || formData.nombre_grupo === 'Guias y Scouts Nua Mana')) {
      updates.nombre_grupo = nombreGrupoConfig
    }

    if (!formData.zona && defaultZona) {
      updates.zona = defaultZona
    }
    if (!formData.distrito && defaultDistrito) {
      updates.distrito = defaultDistrito
    }

    if (Object.keys(updates).length > 0) {
      setFormData({ ...formData, ...updates })
    }
  }, [nombreGrupoConfig, defaultZona, defaultDistrito])

  const Field = ({ label, info, children, fullWidth = false }: { label: string; info: string; children: React.ReactNode; fullWidth?: boolean }) => {
    return (
      <div className={`space-y-1 ${fullWidth ? 'md:col-span-2' : ''}`}>
        <div className={labelContainerStyle}>
          <label className={labelStyle}>{label}</label>
          <div className="group">
            <div className={infoIconContainerStyle}>
              <span className={infoIconStyle}>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/></svg>
              </span>
            </div>
            <div className={tooltipStyle}>
              <div className="text-pclr4 dark:text-pdclr4 font-black uppercase text-[0.8em] tracking-tight mb-3 border-b border-pclr14 pb-2 leading-tight">{label}</div>
              <div className="text-[0.95em]" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(info) }} />
            </div>
          </div>
        </div>
        {children}
      </div>
    )
  }

  const perteneceGrupo = formData.pertenece_grupo_nua_mana !== undefined 
    ? formData.pertenece_grupo_nua_mana 
    : (formData.nombre_grupo ? formData.nombre_grupo === nombreGrupoConfig : (perfil.pertenece_grupo_nua_mana ?? true))

  return (
    <div className="animate-in fade-in duration-500 p-4 pb-10 pt-4">
      <h3 className={titleStyle}>2. Datos de Grupo</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        <Field fullWidth label="¿A que grupo Guía y Scout perteneces?" info={`Seleccione el grupo guía / scout al que pertenece el niño, niña o joven, normalmente debería ser ${nombreGrupoConfig}. *Este Dato es Obligatorio`}>
          <div className="flex gap-4">
            {[nombreGrupoConfig, 'Otro'].map(g => {
              const isChecked = (g === nombreGrupoConfig && perteneceGrupo) || (g === 'Otro' && !perteneceGrupo)
              return (
                <label key={g} className={`flex-1 p-3 border-2 rounded-xl text-center cursor-pointer font-bold uppercase text-[0.9em] tracking-widest transition-all ${isChecked ? 'border-clr4 dark:border-dclr4 bg-clr4 dark:bg-dclr4 text-white shadow-lg scale-105' : 'border-pclr13 dark:border-pdclr13 dark:text-pdclr4 hover:border-clr4'}`}>
                  <input 
                    type="radio" 
                    name="nombre_grupo" 
                    checked={isChecked} 
                    onChange={() => {
                      const esEsteGrupo = g === nombreGrupoConfig
                      setFormData({ 
                        ...formData, 
                        nombre_grupo: esEsteGrupo ? nombreGrupoConfig : (formData.otro_grupo || 'Otro'), 
                        pertenece_grupo_nua_mana: esEsteGrupo 
                      })
                    }} 
                    className="hidden" 
                  /> {g}
                </label>
              )
            })}
          </div>
          {!perteneceGrupo && (
            <div className="mt-3 animate-in fade-in duration-300">
              <input
                type="text"
                placeholder="Indica el nombre de tu grupo Guía y Scout"
                value={formData.nombre_grupo && formData.nombre_grupo !== nombreGrupoConfig && formData.nombre_grupo !== 'Otro' ? formData.nombre_grupo : (formData.otro_grupo || '')}
                onChange={(e) => setFormData({ ...formData, nombre_grupo: e.target.value, otro_grupo: e.target.value })}
                className={inputStyle}
              />
            </div>
          )}
        </Field>

        <Field label="¿A que unidad perteneces?" info="Seleccione la unidad a la que pertenece la niña, niño o joven de acuerdo a la edad del mismo (si es adulto seleccione su unidad)<br></br><br></br><b>Bandada</b> – niñas entre 7 y 11 años (rama Golondrinas)<br></br><b>Manada</b> – niños y niñas entre 7 y 11 años (unidad mixta)<br></br><b>Compañía</b> – niñas y jóvenes mujeres entre 11 y 15 años (unidad femenina)<br></br><b>Tropa</b> – niños y jóvenes entre 11 y 15 años (unidad masculina)<br></br><b>Avanzada</b> – jóvenes entre 15 y 17 años (unidad mixta)<br></br><b>Clan</b> – jóvenes entre 17 y 20 años (unidad mixta)<br></br><br></br><span class='font-black text-pclr4 dark:text-pdclr4'>* Estos campos son obligatorios</span>">
          <select defaultValue={formData.unidad_nombre || (perfil.unidad_id ? unidadesMap[perfil.unidad_id] : undefined) || 'Manada'} onChange={(e) => setFormData({ ...formData, unidad_nombre: e.target.value })} className={inputStyle}>
            {unidades.map(u => <option key={u} value={u}>{u}</option>)}
          </select>
        </Field>

        <Field label="¿En que Zona está tu grupo?" info={`Indica la Zona administrativa de la Asociación de Guías y Scouts de Chile a la que pertenece el grupo Guía y Scout que seleccionaste antes, normalmente es '${defaultZona}'.<br/> *Este Dato es Obligatorio`}>
          <select 
            value={currentZona} 
            onChange={(e) => {
              const nuevaZona = e.target.value
              const distritosDeZona = zonasDistritos[nuevaZona] || []
              const nuevoDistrito = distritosDeZona.includes(defaultDistrito) ? defaultDistrito : distritosDeZona[0]
              setFormData({ ...formData, zona: nuevaZona, distrito: nuevoDistrito })
            }} 
            className={inputStyle}
          >
            {ZONAS_AGSCH.map(z => <option key={z} value={z}>{z}</option>)}
          </select>
        </Field>

        <Field fullWidth label="¿En que Distrito se encuentra tu grupo Guía y Scout?" info={`Indica el Distrito administrativo de la Asociación de Guías y Scouts de Chile a la que pertenece el grupo Guía y Scout que seleccionaste antes, normalmente es '${defaultDistrito}'. *Este Dato es Obligatorio`}>
          <select 
            value={formData.distrito || defaultDistrito} 
            onChange={(e) => setFormData({ ...formData, distrito: e.target.value })} 
            className={inputStyle}
          >
            {zonasDistritos[currentZona]?.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </Field>

      </div>
    </div>
  )
}
