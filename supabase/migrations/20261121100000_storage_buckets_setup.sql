-- =========================================================================
-- STORAGE BUCKETS AND RLS POLICIES SEEDING
-- =========================================================================

-- 1. Create storage buckets
INSERT INTO storage.buckets (id, name, public) 
VALUES ('tesoreria', 'tesoreria', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public) 
VALUES ('articulos', 'articulos', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public) 
VALUES ('bitacoras', 'bitacoras', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public) 
VALUES ('inventario', 'inventario', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public) 
VALUES ('ceremonias', 'ceremonias', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public) 
VALUES ('publicidad', 'publicidad', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public) 
VALUES ('comprobantes_recaudacion', 'comprobantes_recaudacion', false)
ON CONFLICT (id) DO NOTHING;

-- 2. Storage security policies
DROP POLICY IF EXISTS "Tesoreria storage access" ON storage.objects;
CREATE POLICY "Tesoreria storage access" ON storage.objects
FOR ALL USING (
  bucket_id = 'tesoreria' 
  AND (SELECT rol_id FROM public.perfiles WHERE id = auth.uid()) IN (1, 2, 3, 5)
);

DROP POLICY IF EXISTS "Allow public select on public buckets" ON storage.objects;
CREATE POLICY "Allow public select on public buckets" ON storage.objects
FOR SELECT USING (bucket_id IN ('articulos', 'bitacoras', 'inventario', 'ceremonias', 'publicidad'));

DROP POLICY IF EXISTS "Allow authenticated manage on public buckets" ON storage.objects;
CREATE POLICY "Allow authenticated manage on public buckets" ON storage.objects
FOR ALL TO authenticated USING (bucket_id IN ('articulos', 'bitacoras', 'inventario', 'ceremonias', 'publicidad')) 
WITH CHECK (bucket_id IN ('articulos', 'bitacoras', 'inventario', 'ceremonias', 'publicidad'));

DROP POLICY IF EXISTS "Acceso de subida de comprobantes" ON storage.objects;
CREATE POLICY "Acceso de subida de comprobantes" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'comprobantes_recaudacion' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Lectura de comprobantes para dueños y administración" ON storage.objects;
CREATE POLICY "Lectura de comprobantes para dueños y administración" ON storage.objects
FOR SELECT USING (
  bucket_id = 'comprobantes_recaudacion' AND (
    owner = auth.uid() OR 
    ((SELECT perfiles.rol_id FROM public.perfiles WHERE perfiles.id = auth.uid()) <= 5)
  )
);

DROP POLICY IF EXISTS "Eliminación de comprobantes por administración" ON storage.objects;
CREATE POLICY "Eliminación de comprobantes por administración" ON storage.objects
FOR DELETE USING (
  bucket_id = 'comprobantes_recaudacion' AND 
  ((SELECT perfiles.rol_id FROM public.perfiles WHERE perfiles.id = auth.uid()) <= 5)
);
