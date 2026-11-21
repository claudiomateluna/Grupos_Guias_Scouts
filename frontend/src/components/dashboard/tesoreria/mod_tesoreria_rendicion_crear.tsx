'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import type { Perfil, Unidad, TesoreriaMovimiento } from '@/types'
import { toast } from 'sonner';

interface DashModRendicionCrearProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  perfil: Perfil
  unidades: Unidad[]
}

export default function DashModRendicionCrear({ isOpen, onClose, onSuccess, perfil, unidades }: DashModRendicionCrearProps) {
  const [loading, setLoading] = useState(false)
  const [availableMovs, setAvailableMovs] = useState<any[]>([])
  const [selectedMovs, setSelectedMovs] = useState<string[]>([])
  
  const [form, setForm] = useState({
    nombre_responsable: perfil?.nombres + ' ' + perfil?.apellidos,
    cargo_responsable: perfil?.roles?.name || '',
    fecha: new Date().toISOString().split('T')[0],
    motivo: '',
    unidad_id: '',
    monto_a_rendir: '',
    banco_nombre_titular: '',
    banco_nombre_banco: '',
    banco_tipo_cuenta: '',
    banco_rut: '',
    banco_email: ''
  })

  useEffect(() => {
    const fetchMovs = async () => {
      const { data } = await supabase.from('tesoreria_movimientos').select('*, tesoreria_items(codigo, nombre)').order('fecha_completa', { ascending: false })
      const { data: linked } = await supabase.from('tesoreria_rendicion_movimientos').select('movimiento_id')
      const linkedIds = new Set(linked?.map(l => l.movimiento_id) || [])
      setAvailableMovs(data?.filter(m => !linkedIds.has(m.id)) || [])
    }
    if (isOpen) fetchMovs()
  }, [isOpen])

  if (!isOpen) return null

  // Movimientos seleccionados
  const selectedItems = availableMovs.filter(m => selectedMovs.includes(m.id))

  // Total egresos (gastos que restan al monto a rendir)
  const totalEgresos = selectedItems.reduce((acc, m) => acc + (m.monto_egreso || 0), 0)

  // Total ingresos (reintegros / devoluciones que suman a favor)
  const totalIngresos = selectedItems.reduce((acc, m) => acc + (m.monto_ingreso || 0), 0)

  // TOTAL RENDICIÓN NETO: Gastos reales ejecutados (Egresos menos Ingresos)
  const totalRendicion = totalEgresos - totalIngresos

  const montoARendirNum = parseInt(form.monto_a_rendir) || 0
  const saldoFinal = montoARendirNum - totalRendicion

  const handleCalcularBalance = async () => {
    const anioActual = new Date(form.fecha).getFullYear()
    let query = supabase.from('tesoreria_movimientos').select('monto_ingreso, monto_egreso').eq('anio', anioActual)
    
    if (form.unidad_id) query = query.eq('unidad_id', parseInt(form.unidad_id))
    else query = query.is('unidad_id', null)

    const { data } = await query
    const balance = (data || []).reduce((acc, m) => acc + (m.monto_ingreso || 0) - (m.monto_egreso || 0), 0)
    setForm({...form, monto_a_rendir: Math.max(0, balance).toString()})
  }

  const toggleMov = (id: string) => {
    setSelectedMovs(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id])
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (selectedMovs.length === 0) { toast.warning('Selecciona al menos un movimiento.'); return; }
    
    setLoading(true)
    try {
      const { data: rend, error: rendErr } = await supabase.from('tesoreria_rendiciones').insert({
        ...form,
        monto_a_rendir: montoARendirNum,
        unidad_id: form.unidad_id || null,
        total_rendicion: totalRendicion,
        saldo_final: saldoFinal,
        estado: 'Aprobada'
      }).select().single()

      if (rendErr) throw rendErr

      const links = selectedMovs.map(id => ({ rendicion_id: rend.id, movimiento_id: id }))
      await supabase.from('tesoreria_rendicion_movimientos').insert(links)

      onSuccess()
      onClose()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-pclr2 dark:bg-pdclr2 backdrop-blur-sm z-[120] flex items-center justify-center p-1 md:p-2 animate-in fade-in duration-300">
      <div className="bg-pclr1 dark:bg-pdclr1 w-full max-w-5xl rounded-l-[1rem] p-2 md:p-4 shadow-2xl border-4 border-pclr13 dark:border-pdclr13 overflow-y-auto max-h-[95vh]">
        <h2 className="text-2xl md:text-3xl font-black font-display uppercase text-pclr6 mb-4 tracking-tighter">Nueva Rendición de Cuentas (FOR-03)</h2>

        <form onSubmit={handleSubmit} className="space-y-4 text-[1em]">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 bg-pclr3 dark:bg-pdclr3 p-4 rounded-[1rem] border">
            <div className="space-y-1"><label className="text-[0.8em] font-black uppercase opacity-80">Responsable</label><input required value={form.nombre_responsable} onChange={e => setForm({...form, nombre_responsable: e.target.value})} className="w-full border border-pclr2 dark:border-pdclr2 p-2 rounded-xl bg-pclr1 dark:bg-pdclr1 font-bold" /></div>
            <div className="space-y-1"><label className="text-[0.8em] font-black uppercase opacity-80">Cargo</label><input required value={form.cargo_responsable} onChange={e => setForm({...form, cargo_responsable: e.target.value})} className="w-full border border-pclr2 dark:border-pdclr2 p-2 rounded-xl bg-pclr1 dark:bg-pdclr1 font-bold" /></div>
            <div className="space-y-1"><label className="text-[0.8em] font-black uppercase opacity-80">Fecha Reporte</label><input type="date" required value={form.fecha} onChange={e => setForm({...form, fecha: e.target.value})} className="w-full border border-pclr2 dark:border-pdclr2 p-2 rounded-xl bg-pclr1 dark:bg-pdclr1 font-bold" /></div>
            <div className="md:col-span-2 space-y-1"><label className="text-[0.8em] font-black uppercase opacity-80">Motivo / Actividad</label><input required value={form.motivo} onChange={e => setForm({...form, motivo: e.target.value})} className="w-full border border-pclr2 dark:border-pdclr2 p-2 rounded-xl bg-pclr1 dark:bg-pdclr1 font-bold" placeholder="Ej: Campamento de Verano 2026" /></div>
            <div className="space-y-1"><label className="text-[0.8em] font-black uppercase opacity-80">Unidad</label><select value={form.unidad_id} onChange={e => setForm({...form, unidad_id: e.target.value})} className="w-full border border-pclr2 dark:border-pdclr2 p-2 rounded-xl bg-pclr1 dark:bg-pdclr1 font-bold uppercase"><option value="">⚜️ GRUPO</option>{unidades.map(u => <option key={u.id} value={u.id}>{u.nombre}</option>)}</select></div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center"><h3 className="text-[0.8em] font-black uppercase opacity-80 tracking-widest">Seleccionar Movimientos a Rendir</h3><span className="text-[0.8em] bg-pclr6 text-pclr12 px-3 py-1 rounded-full font-bold">{selectedMovs.length} Seleccionados</span></div>
            <div className="border rounded-[1rem] overflow-hidden max-h-[300px] overflow-y-auto">
              <table className="w-full text-left text-[0.8em]">
                <thead className="sticky top-0 bg-pclr3 dark:bg-pdclr3 font-black uppercase">
                  <tr>
                    <th className="p-3 w-10"></th>
                    <th className="p-3 w-24">Fecha</th>
                    <th className="p-3 w-20 text-center">Tipo</th>
                    <th className="p-3">Descripción</th>
                    <th className="p-3 text-right">Monto</th>
                  </tr>
                </thead>
                <tbody>
                  {availableMovs.map(m => {
                    const isSelected = selectedMovs.includes(m.id)
                    const isIngreso = (m.monto_ingreso || 0) > 0
                    return (
                      <tr
                        key={m.id}
                        onClick={() => toggleMov(m.id)}
                        className={`border-t cursor-pointer hover:bg-pclr3 dark:hover:bg-pdclr3 ${
                          isSelected ? 'bg-pclr6/20 border-l-4 border-l-pclr6 font-bold' : ''
                        }`}
                      >
                        <td className="p-3 text-center">
                          <input type="checkbox" checked={isSelected} readOnly className="w-4 h-4 rounded accent-clr6" />
                        </td>
                        <td className="p-3 font-bold">{new Date(m.fecha_completa).toLocaleDateString('es-CL')}</td>
                        <td className="p-3 text-center">
                          <span className={`px-2 py-0.5 rounded text-[0.85em] font-black uppercase ${
                            isIngreso
                              ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300'
                              : 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'
                          }`}>
                            {isIngreso ? 'Ingreso' : 'Egreso'}
                          </span>
                        </td>
                        <td className="p-3">
                          <p className="font-bold uppercase">{m.descripcion}</p>
                          <p className="opacity-80 text-[1em]">{m.tesoreria_items?.codigo} {m.tesoreria_items?.nombre}</p>
                        </td>
                        <td className={`p-3 text-right font-black ${
                          isIngreso ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                        }`}>
                          {isIngreso ? `+ $${m.monto_ingreso.toLocaleString('es-CL')}` : `- $${(m.monto_egreso || 0).toLocaleString('es-CL')}`}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="p-3 bg-pclr3 dark:bg-pdclr3 rounded-[1rem] border flex flex-col justify-between">
              <div>
                <label className="text-[0.8em] font-black uppercase opacity-80 block mb-1">MONTO A RENDIR $</label>
                <div className="flex items-center gap-2">
                  <span className="text-xl font-black opacity-60">$</span>
                  <input 
                    type="text" inputMode="numeric" pattern="[0-9]*" placeholder="0"
                    value={form.monto_a_rendir} onChange={e => setForm({...form, monto_a_rendir: e.target.value.replace(/\D/g, '')})} 
                    className="w-full text-2xl font-black bg-transparent outline-none text-pclr4 dark:text-pdclr4" 
                  />
                </div>
              </div>
              <div className="text-right pt-2">
                <button type="button" onClick={handleCalcularBalance} className="text-[0.75em] font-black uppercase text-pclr6 underline hover:opacity-80 transition-opacity">
                  Calcular Balance Año
                </button>
              </div>
            </div>

            <div className="space-y-1 p-3 bg-pclr3 dark:bg-pdclr3 rounded-[1rem] border">
              <label className="text-[0.8em] font-black uppercase opacity-60">TOTAL EGRESOS (-)</label>
              <p className="text-xl font-black text-red-600 dark:text-red-400">${totalEgresos.toLocaleString('es-CL')}</p>
              {totalIngresos > 0 && (
                <p className="text-xs font-bold text-green-600 dark:text-green-400">Ingresos: +${totalIngresos.toLocaleString('es-CL')}</p>
              )}
            </div>

            <div className="space-y-1 p-3 bg-pclr3 dark:bg-pdclr3 rounded-[1rem] border">
              <label className="text-[0.8em] font-black uppercase opacity-80">TOTAL RENDICIÓN (NETO) $</label>
              <p className="text-2xl font-black text-pclr4 dark:text-pdclr4">${totalRendicion.toLocaleString('es-CL')}</p>
            </div>

            <div className={`space-y-1 p-3 rounded-[1rem] border shadow-xl transition-colors ${saldoFinal >= 0 ? 'bg-pclr6 text-pclr12' : 'bg-red-600 text-white'}`}>
              <label className="text-[0.8em] font-black uppercase opacity-90">
                SALDO {saldoFinal >= 0 ? '(A DEVOLVER)' : '(A REEMBOLSAR)'}
              </label>
              <p className="text-2xl font-black">${Math.abs(saldoFinal).toLocaleString('es-CL')}</p>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-[0.8em] font-black uppercase opacity-30 tracking-[0.2em] border-b pb-2">Datos para Reembolso (Si aplica)</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <input placeholder="Nombre Titular" value={form.banco_nombre_titular} onChange={e => setForm({...form, banco_nombre_titular: e.target.value})} className="p-3 rounded-xl border bg-pclr3 dark:bg-pdclr3 text-xs font-bold uppercase" />
              <input placeholder="RUT" value={form.banco_rut} onChange={e => setForm({...form, banco_rut: e.target.value})} className="p-3 rounded-xl border bg-pclr3 dark:bg-pdclr3 text-xs font-bold uppercase" />
              <input placeholder="Banco" value={form.banco_nombre_banco} onChange={e => setForm({...form, banco_nombre_banco: e.target.value})} className="p-3 rounded-xl border bg-pclr3 dark:bg-pdclr3 text-xs font-bold uppercase" />
              <input placeholder="Tipo Cuenta" value={form.banco_tipo_cuenta} onChange={e => setForm({...form, banco_tipo_cuenta: e.target.value})} className="p-3 rounded-xl border bg-pclr3 dark:bg-pdclr3 text-xs font-bold uppercase" />
              <input placeholder="Email" value={form.banco_email} onChange={e => setForm({...form, banco_email: e.target.value})} className="p-3 rounded-xl border bg-pclr3 dark:bg-pdclr3 text-xs font-bold" />
            </div>
          </div>

          <div className="flex gap-3 pt-4"><button type="submit" disabled={loading || selectedMovs.length === 0} className="flex-1 py-4 bg-clr4 dark:bg-dclr4 text-white font-black uppercase rounded-2xl shadow-xl hover:brightness-110 active:scale-95 transition-all disabled:opacity-30">{loading ? 'PROCESANDO...' : '💾 Generar Rendición Final'}</button><button type="button" onClick={onClose} className="px-8 py-4 bg-pclr3 dark:bg-pdclr3 text-pclr7 font-bold uppercase rounded-2xl tracking-widest">CANCELAR</button></div>
        </form>
      </div>
    </div>
  )
}
