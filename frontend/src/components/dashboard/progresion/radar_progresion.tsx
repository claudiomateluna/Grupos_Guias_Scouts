'use client'

import { useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { supabase } from '@/lib/supabase'
import { getRoleIds } from '@/lib/roles'

const Radar = dynamic(() => import('recharts').then(m => m.Radar), { ssr: false })
const RadarChart = dynamic(() => import('recharts').then(m => m.RadarChart), { ssr: false })
const PolarGrid = dynamic(() => import('recharts').then(m => m.PolarGrid), { ssr: false })
const PolarAngleAxis = dynamic(() => import('recharts').then(m => m.PolarAngleAxis), { ssr: false })
const PolarRadiusAxis = dynamic(() => import('recharts').then(m => m.PolarRadiusAxis), { ssr: false })
const ResponsiveContainer = dynamic(() => import('recharts').then(m => m.ResponsiveContainer), { ssr: false })
const Legend = dynamic(() => import('recharts').then(m => m.Legend), { ssr: false })
const Tooltip = dynamic(() => import('recharts').then(m => m.Tooltip), { ssr: false })

interface RadarProgresionProps {
  perfilId: string
  unidadColor?: string
}

interface RadarDataPoint {
  subject: string
  nnj: number
  dirigente: number
  apoderado: number
  fullMark: number
}

export default function RadarProgresion({ perfilId, unidadColor = '#001558' }: RadarProgresionProps) {
  const [data, setData] = useState<RadarDataPoint[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (perfilId) {
      fetchData()
    }
  }, [perfilId, unidadColor])

  const fetchData = async () => {
    setLoading(true)
    try {
      const { data: evals, error } = await supabase
        .from('evaluacion_objetivos')
        .select(`
          valor, 
          area, 
          evaluador:perfiles!evaluador_id(rol_id)
        `)
        .eq('perfil_id', perfilId)
      
      if (error) throw error

      const areas = [
        'Corporalidad', 'Creatividad', 'Carácter', 
        'Afectividad', 'Sociabilidad', 'Espiritualidad'
      ]

      const chartData: RadarDataPoint[] = areas.map(area => {
        const areaEvals = evals?.filter(e => e.area === area) || []
        
        const getAvg = (rolIds: number[]) => {
          const filtered = areaEvals.filter(e => {
            const ev = e.evaluador as { rol_id?: number } | { rol_id?: number }[] | null
            const rolId = Array.isArray(ev) ? ev[0]?.rol_id : ev?.rol_id
            return rolId != null && rolIds.includes(rolId)
          })
          if (filtered.length === 0) return 0
          const sum = filtered.reduce((acc, curr) => acc + curr.valor, 0)
          return parseFloat((sum / filtered.length).toFixed(1))
        }

        return {
          subject: area,
          nnj: getAvg(getRoleIds('nnj')),
          dirigente: getAvg(getRoleIds('directivos')),
          apoderado: getAvg(getRoleIds('adultos')),
          fullMark: 8
        }
      })

      setData(chartData)
    } catch (err: unknown) {
      console.error('Error fetching radar data:', err instanceof Error ? err.message : err)
      setData([])
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <div className="h-64 flex items-center justify-center animate-pulse text-[1em] font-bold uppercase opacity-40">Generando Radar...</div>

  return (
    <div className="w-full h-[400px] bg-pclr1 dark:bg-pdclr1 rounded-[1rem] p-4 sm:p-6 border border-pclr13 dark:border-pdclr13">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="75%" data={data}>
          <PolarGrid stroke="#94a3b8" strokeOpacity={0.3} />
          <PolarAngleAxis 
            dataKey="subject" 
            tick={{ fill: '#64748b', fontSize: 13, fontWeight: '800' }} 
          />
          <PolarRadiusAxis angle={30} domain={[0, 8]} tick={false} axisLine={false} />
          
          <Radar
            name="Mi Percepción"
            dataKey="nnj"
            stroke={unidadColor}
            fill={unidadColor}
            fillOpacity={0.28}
            strokeWidth={2.5}
            dot={{ r: 4, fill: unidadColor, strokeWidth: 1.5, stroke: '#ffffff' }}
          />
          <Radar
            name="Dirigentes"
            dataKey="dirigente"
            stroke="#7c3aed"
            fill="#7c3aed"
            fillOpacity={0.18}
            strokeWidth={2.5}
            strokeDasharray="5 5"
            dot={{ r: 4, fill: '#7c3aed', strokeWidth: 1.5, stroke: '#ffffff' }}
          />
          <Radar
            name="Apoderado"
            dataKey="apoderado"
            stroke="#d97706"
            fill="#d97706"
            fillOpacity={0.15}
            strokeWidth={2}
            strokeDasharray="2 2"
            dot={{ r: 3, fill: '#d97706', strokeWidth: 1, stroke: '#ffffff' }}
          />
          
          <Tooltip 
            contentStyle={{ 
              borderRadius: '1rem', 
              border: '1px solid var(--pclr13, #e5e7eb)', 
              boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', 
              fontSize: '0.9em', 
              fontWeight: 'bold',
              backgroundColor: 'var(--pclr1, #ffffff)',
              color: 'var(--pclr4, #1f2937)'
            }}
          />
          <Legend wrapperStyle={{ paddingTop: '16px', fontSize: '0.9em', fontWeight: '800', textTransform: 'uppercase' }} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  )
}
