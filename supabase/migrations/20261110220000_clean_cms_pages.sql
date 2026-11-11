-- Clean Slate: Páginas estáticas y menú en blanco para grupos
-- 1. Limpieza de subpáginas residuales de Nua Mana
DELETE FROM public.paginas_contenido WHERE es_padre = false;

-- 2. Dejar las páginas padre en blanco
UPDATE public.paginas_contenido
SET contenido = NULL,
    descripcion = CASE 
      WHEN categoria = 'acerca-de' THEN 'Información institucional'
      ELSE 'Actividades y metodología'
    END,
    imagen = '/agsch.svg',
    updated_at = NOW()
WHERE es_padre = true;

-- 3. Limpieza de sub-ítems fijos de Nua Mana en menu_items
DELETE FROM public.menu_items 
WHERE parent_id IN ('a0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000003');

-- 4. Asignar href directo a las raíces 'Acerca de' y 'Lo que hacemos'
UPDATE public.menu_items
SET href = '/acerca-de'
WHERE id = 'a0000000-0000-0000-0000-000000000002';

UPDATE public.menu_items
SET href = '/lo-que-hacemos'
WHERE id = 'a0000000-0000-0000-0000-000000000003';
