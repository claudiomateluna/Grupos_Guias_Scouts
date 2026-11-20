-- ==============================================================================
-- Migración: Habilitar política de UPDATE en acta_acuerdos
-- Proyecto: Grupos_Guias_Scouts
-- Permite que el responsable asignado, el creador del acta y los dirigentes
-- puedan actualizar el estado de los acuerdos y registrar evidencia de cumplimiento.
-- ==============================================================================

BEGIN;

DROP POLICY IF EXISTS "Acuerdos update policy" ON public.acta_acuerdos;

CREATE POLICY "Acuerdos update policy" ON public.acta_acuerdos
FOR UPDATE TO authenticated
USING (
  responsable_id = auth.uid()
  OR (SELECT perfiles.rol_id FROM public.perfiles WHERE perfiles.id = auth.uid()) = 1
  OR (SELECT perfiles.rol_id FROM public.perfiles WHERE perfiles.id = auth.uid()) IN (2, 3)
  OR EXISTS (
    SELECT 1 FROM public.actas 
    WHERE actas.id = acta_acuerdos.acta_id 
      AND actas.ingresado_por = auth.uid()
  )
)
WITH CHECK (
  responsable_id = auth.uid()
  OR (SELECT perfiles.rol_id FROM public.perfiles WHERE perfiles.id = auth.uid()) = 1
  OR (SELECT perfiles.rol_id FROM public.perfiles WHERE perfiles.id = auth.uid()) IN (2, 3)
  OR EXISTS (
    SELECT 1 FROM public.actas 
    WHERE actas.id = acta_acuerdos.acta_id 
      AND actas.ingresado_por = auth.uid()
  )
);

COMMIT;
