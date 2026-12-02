-- Agregar campos opcionales de identificación técnica al inventario
ALTER TABLE public.inventario
ADD COLUMN IF NOT EXISTS marca text,
ADD COLUMN IF NOT EXISTS modelo text,
ADD COLUMN IF NOT EXISTS numero_serie text,
ADD COLUMN IF NOT EXISTS etiqueta_inventario text;
