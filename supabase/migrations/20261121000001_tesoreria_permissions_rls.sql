-- Actualizar permisos y RLS para tesoreria_movimientos y tesoreria_comprobantes
-- Regla: solo pueden editar/eliminar el usuario autor que generó el registro, tesorero/a (rol 5) y admin (rol 1)

-- 1. tesoreria_movimientos
DROP POLICY IF EXISTS "Movimientos staff access final" ON tesoreria_movimientos;
DROP POLICY IF EXISTS "tesoreria_movimientos_select" ON tesoreria_movimientos;
DROP POLICY IF EXISTS "tesoreria_movimientos_insert" ON tesoreria_movimientos;
DROP POLICY IF EXISTS "tesoreria_movimientos_update" ON tesoreria_movimientos;
DROP POLICY IF EXISTS "tesoreria_movimientos_delete" ON tesoreria_movimientos;

ALTER TABLE tesoreria_movimientos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tesoreria_movimientos_select" ON tesoreria_movimientos
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM perfiles
    WHERE perfiles.id = auth.uid()
    AND (perfiles.rol_id IN (1, 2, 3, 4, 5, 6, 7, 8) OR perfiles.rol_id IS NULL)
  )
);

CREATE POLICY "tesoreria_movimientos_insert" ON tesoreria_movimientos
FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM perfiles
    WHERE perfiles.id = auth.uid()
    AND perfiles.rol_id IN (1, 2, 3, 5)
  )
);

CREATE POLICY "tesoreria_movimientos_update" ON tesoreria_movimientos
FOR UPDATE USING (
  registrado_por = auth.uid()
  OR EXISTS (
    SELECT 1 FROM perfiles
    WHERE perfiles.id = auth.uid()
    AND perfiles.rol_id IN (1, 5)
  )
);

CREATE POLICY "tesoreria_movimientos_delete" ON tesoreria_movimientos
FOR DELETE USING (
  registrado_por = auth.uid()
  OR EXISTS (
    SELECT 1 FROM perfiles
    WHERE perfiles.id = auth.uid()
    AND perfiles.rol_id IN (1, 5)
  )
);

-- 2. tesoreria_comprobantes
DROP POLICY IF EXISTS "Comprobantes staff access" ON tesoreria_comprobantes;
DROP POLICY IF EXISTS "tesoreria_comprobantes_select" ON tesoreria_comprobantes;
DROP POLICY IF EXISTS "tesoreria_comprobantes_insert" ON tesoreria_comprobantes;
DROP POLICY IF EXISTS "tesoreria_comprobantes_update" ON tesoreria_comprobantes;
DROP POLICY IF EXISTS "tesoreria_comprobantes_delete" ON tesoreria_comprobantes;

ALTER TABLE tesoreria_comprobantes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tesoreria_comprobantes_select" ON tesoreria_comprobantes
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM perfiles
    WHERE perfiles.id = auth.uid()
    AND (perfiles.rol_id IN (1, 2, 3, 4, 5, 6, 7, 8) OR perfiles.rol_id IS NULL)
  )
);

CREATE POLICY "tesoreria_comprobantes_insert" ON tesoreria_comprobantes
FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM perfiles
    WHERE perfiles.id = auth.uid()
    AND perfiles.rol_id IN (1, 2, 3, 5)
  )
);

CREATE POLICY "tesoreria_comprobantes_update" ON tesoreria_comprobantes
FOR UPDATE USING (
  hecho_por = auth.uid()
  OR EXISTS (
    SELECT 1 FROM perfiles
    WHERE perfiles.id = auth.uid()
    AND perfiles.rol_id IN (1, 5)
  )
);

CREATE POLICY "tesoreria_comprobantes_delete" ON tesoreria_comprobantes
FOR DELETE USING (
  hecho_por = auth.uid()
  OR EXISTS (
    SELECT 1 FROM perfiles
    WHERE perfiles.id = auth.uid()
    AND perfiles.rol_id IN (1, 5)
  )
);

-- 3. tesoreria_comprobante_detalles
DROP POLICY IF EXISTS "Comprobante detalles staff access" ON tesoreria_comprobante_detalles;
DROP POLICY IF EXISTS "tesoreria_comprobante_detalles_select" ON tesoreria_comprobante_detalles;
DROP POLICY IF EXISTS "tesoreria_comprobante_detalles_insert" ON tesoreria_comprobante_detalles;
DROP POLICY IF EXISTS "tesoreria_comprobante_detalles_modify" ON tesoreria_comprobante_detalles;

ALTER TABLE tesoreria_comprobante_detalles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tesoreria_comprobante_detalles_select" ON tesoreria_comprobante_detalles
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM perfiles
    WHERE perfiles.id = auth.uid()
    AND (perfiles.rol_id IN (1, 2, 3, 4, 5, 6, 7, 8) OR perfiles.rol_id IS NULL)
  )
);

CREATE POLICY "tesoreria_comprobante_detalles_insert" ON tesoreria_comprobante_detalles
FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM perfiles
    WHERE perfiles.id = auth.uid()
    AND perfiles.rol_id IN (1, 2, 3, 5)
  )
);

CREATE POLICY "tesoreria_comprobante_detalles_modify" ON tesoreria_comprobante_detalles
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM tesoreria_comprobantes tc
    WHERE tc.id = tesoreria_comprobante_detalles.comprobante_id
    AND (
      tc.hecho_por = auth.uid()
      OR EXISTS (
        SELECT 1 FROM perfiles
        WHERE perfiles.id = auth.uid()
        AND perfiles.rol_id IN (1, 5)
      )
    )
  )
);
