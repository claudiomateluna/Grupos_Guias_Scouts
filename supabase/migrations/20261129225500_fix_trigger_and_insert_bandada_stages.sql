-- 1. Arreglar función de clonación para evitar error 'column rama does not exist'
CREATE OR REPLACE FUNCTION public.clonar_progresion_nueva_unidad()
RETURNS TRIGGER AS $$
DECLARE
  v_base_unidad_id integer;
BEGIN
  SELECT id INTO v_base_unidad_id
  FROM public.unidades
  WHERE LOWER(nombre) = LOWER(NEW.nombre) AND id <= 6
  ORDER BY id ASC
  LIMIT 1;

  IF v_base_unidad_id IS NOT NULL AND NEW.id != v_base_unidad_id THEN
    INSERT INTO public.progresion_etapas (unidad_id, nombre, orden, rango_edad, color_etapa, descripcion, imagen_url)
    SELECT NEW.id, nombre, orden, rango_edad, color_etapa, descripcion, imagen_url
    FROM public.progresion_etapas
    WHERE unidad_id = v_base_unidad_id
    ON CONFLICT (unidad_id, nombre) DO NOTHING;

    INSERT INTO public.progresion_objetivos (area_id, unidad_id, etapa_id, rango_edad, texto_infantil, texto_terminal)
    SELECT area_id, NEW.id, NULL, rango_edad, texto_infantil, texto_terminal
    FROM public.progresion_objetivos
    WHERE unidad_id = v_base_unidad_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Insertar Unidad Bandada canónica (id: 6) si no existe
INSERT INTO public.unidades (
  id, nombre, nombre_unidad, descripcion, rango_edad, lema, marco_simbolico, colores, logo_unidad_url, logo_rama_url, bandera_url
) VALUES (
  6,
  'Bandada',
  'Kotahi Rangi',
  'Las Golondrinas son la unidad de niñas de 7 a 11 años.',
  '7 a 11 años',
  '¡Siempre Mejor!',
  'Antu y los secretos del bosque',
  '{"primario": "#2b2c77", "secundario": "#ffffff", "textoDark": "#1b1b1b", "textoLight": "#ffffff"}'::jsonb,
  '/images/logos/iconos_UnidadesBandada.webp',
  '/images/logos/iconos_golondrinas.svg',
  '/images/unidades/bandera_bandada.webp'
)
ON CONFLICT (id) DO UPDATE SET
  nombre = EXCLUDED.nombre,
  colores = EXCLUDED.colores;

-- 3. Insertar las 4 Etapas oficiales de Bandada en progresion_etapas
INSERT INTO public.progresion_etapas (id, unidad_id, nombre, orden, rango_edad, imagen_url)
VALUES 
  (50, 6, 'Pichón', 1, 'Infancia Media', '/images/progresion/bandada/etapa_pichon.png'),
  (51, 6, 'Aprendiz', 2, 'Infancia Media', '/images/progresion/bandada/etapa_aprendiz.png'),
  (52, 6, 'Viajera', 3, 'Infancia Tardía', '/images/progresion/bandada/etapa_viajera.png'),
  (53, 6, 'Guía de Vuelo', 4, 'Infancia Tardía', '/images/progresion/bandada/etapa_guiaDeVuelo.png')
ON CONFLICT (id) DO UPDATE SET
  imagen_url = EXCLUDED.imagen_url,
  nombre = EXCLUDED.nombre,
  rango_edad = EXCLUDED.rango_edad;

-- 4. Actualizar la secuencia de progresion_etapas
SELECT pg_catalog.setval('public.progresion_etapas_id_seq', 53, true);

-- 5. Poblar objetivos educativos para Bandada si no existen (mismos objetivos pedagógicos de Infancia Media e Infancia Tardía de la Rama)
INSERT INTO public.progresion_objetivos (area_id, unidad_id, etapa_id, rango_edad, texto_infantil, texto_terminal)
SELECT area_id, 6, NULL, rango_edad, texto_infantil, texto_terminal
FROM public.progresion_objetivos
WHERE unidad_id = 1
  AND NOT EXISTS (SELECT 1 FROM public.progresion_objetivos WHERE unidad_id = 6);

