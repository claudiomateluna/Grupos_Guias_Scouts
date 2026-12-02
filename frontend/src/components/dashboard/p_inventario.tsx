'use client'

import { useState } from 'react'

interface DashInventarioProps {
  items: any[]
  isAdmin: boolean
  onEdit: (item: any) => void
  onDelete: (id: string) => void
  onNuevo: () => void
}

type SortKey =
  | 'etiqueta_inventario'
  | 'nombre'
  | 'descripcion'
  | 'categoria'
  | 'unidad'
  | 'marca'
  | 'modelo'
  | 'numero_serie'
  | 'cantidad'
  | 'ubicacion'
  | 'estado'
  | 'condicion'
  | 'origen'
  | 'fecha_adquisicion'
  | 'fecha_caducidad'
  | 'fecha_garantia'
  | 'boleta_garantia_url'

export default function DashInventario({ items, isAdmin, onEdit, onDelete, onNuevo }: DashInventarioProps) {
  const [filter, setFilter] = useState('todos')
  const [catFilter, setCatFilter] = useState('todas')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('nombre')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [viewingImages, setViewingImages] = useState<string[] | null>(null)

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
  }

  const filtered = items.filter(i => {
    const matchEstado = filter === 'todos' || i.estado === filter
    const matchCat = catFilter === 'todas' || i.categoria === catFilter
    const q = searchQuery.trim().toLowerCase()
    const matchSearch = !q || [
      i.nombre,
      i.etiqueta_inventario,
      i.marca,
      i.modelo,
      i.numero_serie,
      i.ubicacion,
      i.categoria,
      i.unidades?.nombre,
      i.descripcion,
      i.origen,
      i.condicion
    ].some(val => typeof val === 'string' && val.toLowerCase().includes(q))
    return matchEstado && matchCat && matchSearch
  })

  const sorted = [...filtered].sort((a, b) => {
    const dir = sortDir === 'asc' ? 1 : -1

    if (sortKey === 'cantidad') {
      return (Number(a.cantidad || 0) - Number(b.cantidad || 0)) * dir
    }

    const getVal = (item: any): string => {
      switch (sortKey) {
        case 'etiqueta_inventario':
          return (item.etiqueta_inventario || '').trim()
        case 'nombre':
          return (item.nombre || '').trim()
        case 'descripcion':
          return (item.descripcion || '').trim()
        case 'categoria':
          return (item.categoria || '').trim()
        case 'unidad':
          return item.unidad_id ? (item.unidades?.nombre || 'Unidad').trim() : 'Grupal'
        case 'marca':
          return (item.marca || '').trim()
        case 'modelo':
          return (item.modelo || '').trim()
        case 'numero_serie':
          return (item.numero_serie || '').trim()
        case 'ubicacion':
          return (item.ubicacion || '').trim()
        case 'estado':
          return (item.estado || '').trim()
        case 'condicion':
          return (item.condicion || '').trim()
        case 'origen':
          return (item.origen || '').trim()
        case 'fecha_adquisicion':
          return (item.fecha_adquisicion || '').trim()
        case 'fecha_caducidad':
          return (item.fecha_caducidad || '').trim()
        case 'fecha_garantia':
          return item.tiene_garantia ? (item.fecha_garantia || '9999-12-31') : ''
        case 'boleta_garantia_url':
          return item.tiene_garantia && item.boleta_garantia_url ? '1' : ''
        default:
          return ''
      }
    }

    const valA = getVal(a)
    const valB = getVal(b)

    // Mantener celdas vacías siempre al final para mayor claridad
    if (!valA && !valB) return 0
    if (!valA) return 1
    if (!valB) return -1

    return valA.localeCompare(valB, 'es', { numeric: true, sensitivity: 'base' }) * dir
  })

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) {
      return <span className="opacity-35 text-[0.9em] ml-1">⇅</span>
    }
    return <span className="text-[#cb3327] dark:text-amber-400 text-[0.9em] ml-1">{sortDir === 'asc' ? '▲' : '▼'}</span>
  }

  const totalUnidades = sorted.reduce((acc, item) => acc + (Number(item.cantidad) || 0), 0)

  const getEstadoColor = (estado: string) => {
    switch (estado) {
      case 'Disponible':
        return 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
      case 'En Uso':
        return 'bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
      case 'En Reparación':
        return 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
      case 'Baja/Perdido':
        return 'bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-800'
      default:
        return 'bg-gray-100 dark:bg-zinc-800 text-gray-800 dark:text-zinc-200 border border-gray-200 dark:border-zinc-700'
    }
  }

  const emptyCell = <span className="opacity-35">—</span>
  const thSortableClass =
    'p-1 border-r border-gray-200 dark:border-zinc-700 whitespace-nowrap cursor-pointer select-none hover:bg-gray-200/70 dark:hover:bg-zinc-700/70 transition-colors'
  const tdBaseClass =
    'p-1 border-r border-gray-100 dark:border-zinc-800 align-middle'

  return (
    <div className="space-y-2 animate-in fade-in duration-500 text-[1em]">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <h2 className="text-2xl font-black font-display uppercase text-pclr4 dark:text-pdclr4">Inventario de Materiales</h2>
        {isAdmin && (
          <button onClick={onNuevo} className="px-5 py-2.5 bg-pclr6 text-pclr12 uppercase rounded-xl text-[0.8em] font-inika font-bold tracking-widest shadow-lg hover:brightness-110 transition-all cursor-pointer">
            ➕ Nuevo Artículo
          </button>
        )}
      </div>

      {/* Filtros y Buscador */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="🔍 Buscar artículo, etiqueta, marca, serie o ubicación..."
          className="flex-1 min-w-[220px] px-3.5 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-gray-300 dark:border-zinc-700 text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500 text-[0.85em] font-semibold outline-none focus:ring-2 focus:ring-[#cb3327]"
        />
        <select
          value={catFilter}
          onChange={e => setCatFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-gray-300 dark:border-zinc-700 text-gray-800 dark:text-zinc-200 font-bold uppercase text-[0.8em] outline-none cursor-pointer"
        >
          <option value="todas">Todas las Categorías</option>
          {['Camping', 'Cocina', 'Material Didáctico', 'Herramientas', 'Uniformes/Mística', 'Alimentos', 'Otros'].map(c => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <div className="flex flex-wrap gap-1">
          {['todos', 'Disponible', 'En Uso', 'En Reparación', 'Baja/Perdido'].map(s => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-3 py-2 rounded-xl text-[0.8em] uppercase font-bold tracking-wider transition-all cursor-pointer ${
                filter === s
                  ? 'bg-[#2c3e50] dark:bg-zinc-100 text-white dark:text-zinc-900 shadow-sm'
                  : 'bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-zinc-300 hover:bg-gray-200 dark:hover:bg-zinc-700'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Tabla estilo Excel (1 columna por dato) */}
      {filtered.length > 0 ? (
        <div className="rounded-[0.6rem] border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[0.85em]">
              <thead>
                <tr className="bg-gray-100 dark:bg-zinc-800/90 text-gray-700 dark:text-zinc-200 border-b border-gray-200 dark:border-zinc-700 text-[0.8em] font-black uppercase tracking-wider">
                  <th className="p-1 border-r border-gray-200 dark:border-zinc-700 w-12 text-center">Foto</th>
                  <th onClick={() => handleSort('etiqueta_inventario')} className={thSortableClass} title="Ordenar por Etiqueta">
                    Etiqueta{renderSortIcon('etiqueta_inventario')}
                  </th>
                  <th onClick={() => handleSort('nombre')} className={`${thSortableClass} min-w-[150px]`} title="Ordenar por Artículo">
                    Artículo{renderSortIcon('nombre')}
                  </th>
                  <th onClick={() => handleSort('descripcion')} className={`${thSortableClass} min-w-[150px]`} title="Ordenar por Descripción">
                    Descripción{renderSortIcon('descripcion')}
                  </th>
                  <th onClick={() => handleSort('categoria')} className={thSortableClass} title="Ordenar por Categoría">
                    Categoría{renderSortIcon('categoria')}
                  </th>
                  <th onClick={() => handleSort('unidad')} className={thSortableClass} title="Ordenar por Unidad">
                    Unidad{renderSortIcon('unidad')}
                  </th>
                  <th onClick={() => handleSort('marca')} className={thSortableClass} title="Ordenar por Marca">
                    Marca{renderSortIcon('marca')}
                  </th>
                  <th onClick={() => handleSort('modelo')} className={thSortableClass} title="Ordenar por Modelo">
                    Modelo{renderSortIcon('modelo')}
                  </th>
                  <th onClick={() => handleSort('numero_serie')} className={thSortableClass} title="Ordenar por N° Serie">
                    N° Serie{renderSortIcon('numero_serie')}
                  </th>
                  <th onClick={() => handleSort('cantidad')} className={`${thSortableClass} text-center`} title="Ordenar por Cantidad">
                    Cant.{renderSortIcon('cantidad')}
                  </th>
                  <th onClick={() => handleSort('ubicacion')} className={`${thSortableClass} min-w-[120px]`} title="Ordenar por Ubicación">
                    Ubicación{renderSortIcon('ubicacion')}
                  </th>
                  <th onClick={() => handleSort('estado')} className={thSortableClass} title="Ordenar por Estado">
                    Estado{renderSortIcon('estado')}
                  </th>
                  <th onClick={() => handleSort('condicion')} className={thSortableClass} title="Ordenar por Condición">
                    Condición{renderSortIcon('condicion')}
                  </th>
                  <th onClick={() => handleSort('origen')} className={thSortableClass} title="Ordenar por Origen">
                    Origen{renderSortIcon('origen')}
                  </th>
                  <th onClick={() => handleSort('fecha_adquisicion')} className={thSortableClass} title="Ordenar por Fecha de Adquisición">
                    Adquisición{renderSortIcon('fecha_adquisicion')}
                  </th>
                  <th onClick={() => handleSort('fecha_caducidad')} className={thSortableClass} title="Ordenar por Caducidad">
                    Caducidad{renderSortIcon('fecha_caducidad')}
                  </th>
                  <th onClick={() => handleSort('fecha_garantia')} className={thSortableClass} title="Ordenar por Garantía">
                    Garantía{renderSortIcon('fecha_garantia')}
                  </th>
                  <th onClick={() => handleSort('boleta_garantia_url')} className={`${thSortableClass} text-center`} title="Ordenar por Boleta">
                    Boleta{renderSortIcon('boleta_garantia_url')}
                  </th>
                  {isAdmin && <th className="p-1 text-center whitespace-nowrap">Acciones</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-zinc-800">
                {sorted.map((item) => {
                  const images = item.imagen_url ? [item.imagen_url] : (item.imagenes || [])
                  const isCaducado = item.fecha_caducidad && new Date(item.fecha_caducidad) < new Date()
                  return (
                    <tr
                      key={item.id}
                      className="even:bg-gray-50/70 dark:even:bg-zinc-800/30 hover:bg-blue-50/50 dark:hover:bg-zinc-800/70 transition-colors"
                    >
                      {/* Foto */}
                      <td className={`${tdBaseClass} text-center`}>
                        {images.length > 0 ? (
                          <button
                            type="button"
                            onClick={() => setViewingImages(images)}
                            className="w-9 h-9 rounded-lg overflow-hidden border border-gray-200 dark:border-zinc-700 mx-auto block hover:scale-105 transition-transform cursor-pointer"
                            title="Ver foto"
                          >
                            <img src={images[0]} alt={item.nombre} className="w-full h-full object-cover" />
                          </button>
                        ) : (
                          emptyCell
                        )}
                      </td>

                      {/* Etiqueta */}
                      <td className={`${tdBaseClass} whitespace-nowrap font-mono font-bold text-[0.9em] text-gray-800 dark:text-zinc-200`}>
                        {item.etiqueta_inventario ? (
                          <span className="px-2 py-0.5 rounded bg-gray-100 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700">
                            {item.etiqueta_inventario}
                          </span>
                        ) : (
                          emptyCell
                        )}
                      </td>

                      {/* Artículo */}
                      <td className={`${tdBaseClass} font-bold text-gray-900 dark:text-zinc-100 uppercase leading-snug`}>
                        {item.nombre || emptyCell}
                      </td>

                      {/* Descripción */}
                      <td className={`${tdBaseClass} text-gray-600 dark:text-zinc-400 max-w-[220px]`}>
                        {item.descripcion ? (
                          <span className="line-clamp-2 text-[0.9em]" title={item.descripcion}>{item.descripcion}</span>
                        ) : (
                          emptyCell
                        )}
                      </td>

                      {/* Categoría */}
                      <td className={`${tdBaseClass} whitespace-nowrap font-semibold text-gray-800 dark:text-zinc-200`}>
                        {item.categoria || emptyCell}
                      </td>

                      {/* Unidad */}
                      <td className={`${tdBaseClass} whitespace-nowrap font-semibold uppercase text-[0.85em] text-gray-700 dark:text-zinc-300`}>
                        {item.unidad_id ? (item.unidades?.nombre || 'Unidad') : '⚜️ Grupal'}
                      </td>

                      {/* Marca */}
                      <td className={`${tdBaseClass} whitespace-nowrap font-semibold text-gray-800 dark:text-zinc-200`}>
                        {item.marca || emptyCell}
                      </td>

                      {/* Modelo */}
                      <td className={`${tdBaseClass} whitespace-nowrap font-semibold text-gray-800 dark:text-zinc-200`}>
                        {item.modelo || emptyCell}
                      </td>

                      {/* N° Serie */}
                      <td className={`${tdBaseClass} whitespace-nowrap font-mono text-[0.85em] text-gray-700 dark:text-zinc-300`}>
                        {item.numero_serie || emptyCell}
                      </td>

                      {/* Cantidad */}
                      <td className={`${tdBaseClass} text-center font-black text-gray-900 dark:text-zinc-100 whitespace-nowrap`}>
                        {item.cantidad ?? emptyCell}
                      </td>

                      {/* Ubicación */}
                      <td className={`${tdBaseClass} font-semibold text-gray-800 dark:text-zinc-200 whitespace-nowrap`}>
                        {item.ubicacion || emptyCell}
                      </td>

                      {/* Estado */}
                      <td className={`${tdBaseClass} whitespace-nowrap`}>
                        {item.estado ? (
                          <span className={`inline-block px-2 py-0.5 rounded-full text-[0.8em] font-bold uppercase ${getEstadoColor(item.estado)}`}>
                            {item.estado}
                          </span>
                        ) : (
                          emptyCell
                        )}
                      </td>

                      {/* Condición */}
                      <td className={`${tdBaseClass} whitespace-nowrap font-semibold text-gray-700 dark:text-zinc-300`}>
                        {item.condicion || emptyCell}
                      </td>

                      {/* Origen */}
                      <td className={`${tdBaseClass} whitespace-nowrap font-semibold text-gray-700 dark:text-zinc-300`}>
                        {item.origen || emptyCell}
                      </td>

                      {/* Fecha Adquisición */}
                      <td className={`${tdBaseClass} whitespace-nowrap text-gray-700 dark:text-zinc-300`}>
                        {item.fecha_adquisicion
                          ? new Date(item.fecha_adquisicion + 'T00:00:00').toLocaleDateString('es-CL')
                          : emptyCell}
                      </td>

                      {/* Fecha Caducidad */}
                      <td className={`${tdBaseClass} whitespace-nowrap`}>
                        {item.fecha_caducidad ? (
                          <span className={`font-bold ${isCaducado ? 'text-red-600 dark:text-red-400' : 'text-amber-700 dark:text-amber-400'}`}>
                            {new Date(item.fecha_caducidad + 'T00:00:00').toLocaleDateString('es-CL')}
                          </span>
                        ) : (
                          emptyCell
                        )}
                      </td>

                      {/* Garantía */}
                      <td className={`${tdBaseClass} whitespace-nowrap`}>
                        {item.tiene_garantia ? (
                          <span className="inline-block px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[0.8em] font-bold">
                            🛡️ {item.fecha_garantia ? new Date(item.fecha_garantia + 'T00:00:00').toLocaleDateString('es-CL') : 'Sí'}
                          </span>
                        ) : (
                          emptyCell
                        )}
                      </td>

                      {/* Boleta */}
                      <td className={`${tdBaseClass} whitespace-nowrap text-center`}>
                        {item.tiene_garantia && item.boleta_garantia_url ? (
                          <a
                            href={item.boleta_garantia_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-block px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-600 hover:text-white text-[0.8em] font-bold transition-colors"
                            title="Ver boleta de garantía"
                          >
                            🧾 Ver
                          </a>
                        ) : (
                          emptyCell
                        )}
                      </td>

                      {/* Acciones */}
                      {isAdmin && (
                        <td className="p-1 align-middle whitespace-nowrap text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onEdit(item)}
                              className="p-1 rounded-[0.6rem] bg-gray-100 dark:bg-zinc-800 text-gray-800 dark:text-zinc-200 hover:bg-emerald-600 hover:text-white text-[0.8em] font-bold uppercase transition-colors cursor-pointer"
                              title="Editar"
                            >
                              ✏️
                            </button>
                            <button
                              type="button"
                              onClick={() => { if (window.confirm('¿Eliminar este item del inventario?')) onDelete(item.id); }}
                              className="p-1 rounded-[0.6rem] bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 hover:bg-red-600 hover:text-white text-[0.8em] font-bold transition-colors cursor-pointer"
                              title="Eliminar"
                            >
                              🗑️
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-2.5 bg-gray-50 dark:bg-zinc-800/60 border-t border-gray-200 dark:border-zinc-800 flex justify-between items-center text-[0.8em] font-bold text-gray-600 dark:text-zinc-400">
            <span>Mostrando {filtered.length} {filtered.length === 1 ? 'artículo' : 'artículos'}</span>
            <span>Total unidades: {totalUnidades}</span>
          </div>
        </div>
      ) : (
        <div className="py-24 text-center border-2 border-dashed border-gray-300 dark:border-zinc-700 rounded-2xl text-gray-500 dark:text-zinc-400">
          <p className="italic uppercase tracking-widest font-bold text-[0.85em]">No hay artículos que coincidan con el filtro.</p>
        </div>
      )}

      {/* Modal Galería Simple */}
      {viewingImages && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[200] flex flex-col items-center justify-center p-4 animate-in fade-in duration-300" onClick={() => setViewingImages(null)}>
          <button onClick={() => setViewingImages(null)} className="absolute top-6 right-6 text-white text-3xl opacity-75 hover:opacity-100 transition-all cursor-pointer">✕</button>
          <div className="w-full max-w-4xl h-[75vh] flex items-center justify-center overflow-x-auto gap-4 snap-x" onClick={e => e.stopPropagation()}>
            {viewingImages.map((img, idx) => (
              <img key={idx} src={img} className="max-h-full max-w-full object-contain snap-center rounded-xl shadow-2xl" alt="Vista completa" />
            ))}
          </div>
          {viewingImages.length > 1 && (
            <p className="text-white/80 mt-4 font-bold uppercase tracking-widest text-[0.8em]">Desliza para ver más fotos ({viewingImages.length})</p>
          )}
        </div>
      )}
    </div>
  )
}
