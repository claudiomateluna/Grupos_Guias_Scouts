-- Agregar columna para adjuntar la boleta/comprobante de compra en artículos con garantía
ALTER TABLE public.inventario
ADD COLUMN IF NOT EXISTS boleta_garantia_url text;
