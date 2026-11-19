-- ==============================================================================
-- MIGRATION: Permitir a apoderados y dirigentes gestionar ficha médica de pupilos
-- ==============================================================================

DROP POLICY IF EXISTS "Los usuarios pueden actualizar su propia ficha médica" ON public.perfiles_ficha_medica;
DROP POLICY IF EXISTS "Los usuarios y apoderados pueden gestionar ficha médica" ON public.perfiles_ficha_medica;

CREATE POLICY "Los usuarios y apoderados pueden gestionar ficha médica" ON public.perfiles_ficha_medica
TO authenticated
USING (
  (auth.uid() = perfil_id) 
  OR EXISTS (
    SELECT 1 FROM public.perfiles 
    WHERE perfiles.id = perfiles_ficha_medica.perfil_id 
      AND perfiles.apoderado_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM public.perfiles 
    WHERE perfiles.id = auth.uid() 
      AND perfiles.rol_id <= 3
  )
)
WITH CHECK (
  (auth.uid() = perfil_id) 
  OR EXISTS (
    SELECT 1 FROM public.perfiles 
    WHERE perfiles.id = perfiles_ficha_medica.perfil_id 
      AND perfiles.apoderado_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM public.perfiles 
    WHERE perfiles.id = auth.uid() 
      AND perfiles.rol_id <= 3
  )
);
