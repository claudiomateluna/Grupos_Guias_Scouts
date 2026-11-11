export interface ScoutActivityPackage {
  schema_version: '1.0';
  exportado_desde: {
    nombre_grupo: string;
    url_sitio?: string;
    fecha_exportacion: string;
  };
  actividad: {
    titulo: string;
    slug: string;
    extracto?: string;
    contenido_html: string;
    imagen_destacada?: string;
    etiquetas: string[];
    categorias_slugs: string[];
    metadata: {
      unidades: string[];
      areas_desarrollo: string[];
      duracion?: string;
      cantidad?: string;
      lugares?: string[];
      materiales?: string;
      objetivos_generales?: string;
      variaciones?: string;
      recomendaciones?: string;
      justificacion_areas?: string;
      objetivos_educativos?: Array<{
        codigo?: string;
        texto: string;
        unidad: string;
        area: string;
        rango_edad?: string;
        color?: string;
        como_se_cumple?: string;
      }>;
      descargas?: Array<{ nombre: string; url: string }>;
      origen_atribucion?: {
        autor_nombre?: string;
        grupo_origen?: string;
        url_original?: string;
      };
    };
  };
}
