-- ==============================================================================
-- Migración: Fix RLS para INSERT/UPDATE y eliminación de recursión infinita en actas
-- Proyecto: Grupos_Guias_Scouts
-- ==============================================================================

BEGIN;

-- 1. Eliminar políticas redundantes y circulares en las tablas hijas
DROP POLICY IF EXISTS "Participantes visibility" ON public.acta_participantes;
DROP POLICY IF EXISTS "Acuerdos visibility" ON public.acta_acuerdos;
DROP POLICY IF EXISTS "Temas visibility" ON public.acta_temas;
DROP POLICY IF EXISTS "Firmas visibility" ON public.acta_firmas;

-- 2. Crear función helper SECURITY DEFINER para verificar rol Tomador de Notas
CREATE OR REPLACE FUNCTION public.es_tomador_de_notas(p_acta_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.acta_participantes 
    WHERE acta_id = p_acta_id 
      AND perfil_id = p_user_id 
      AND rol_en_reunion = 'Tomador de Notas'
  );
$$;

-- 3. Política SELECT con bypass directo para autor y admin (evita bloqueo en INSERT RETURNING)
DROP POLICY IF EXISTS "Actas select policy" ON public.actas;

CREATE POLICY "Actas select policy" ON public.actas
FOR SELECT TO public
USING (
  ingresado_por = auth.uid()
  OR (SELECT perfiles.rol_id FROM public.perfiles WHERE perfiles.id = auth.uid()) = 1
  OR puede_ver_acta_v2(id)
);

-- 4. Consolidar políticas UPDATE para actas sin recursión
DROP POLICY IF EXISTS "Actas update management" ON public.actas;
DROP POLICY IF EXISTS "Actas update policy" ON public.actas;
DROP POLICY IF EXISTS "Actas update staff" ON public.actas;
DROP POLICY IF EXISTS "Actas update policy v2" ON public.actas;

CREATE POLICY "Actas update policy v2" ON public.actas
FOR UPDATE TO authenticated
USING (
  (SELECT perfiles.rol_id FROM public.perfiles WHERE perfiles.id = auth.uid()) = 1
  OR ingresado_por = auth.uid()
  OR (SELECT perfiles.rol_id FROM public.perfiles WHERE perfiles.id = auth.uid()) IN (2, 3)
  OR public.es_tomador_de_notas(id, auth.uid())
)
WITH CHECK (
  (SELECT perfiles.rol_id FROM public.perfiles WHERE perfiles.id = auth.uid()) = 1
  OR ingresado_por = auth.uid()
  OR (SELECT perfiles.rol_id FROM public.perfiles WHERE perfiles.id = auth.uid()) IN (2, 3)
  OR public.es_tomador_de_notas(id, auth.uid())
);

COMMIT;
