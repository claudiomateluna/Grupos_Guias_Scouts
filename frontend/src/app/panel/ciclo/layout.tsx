'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import UnidadActivaSelector from '@/components/dashboard/UnidadActivaSelector'
import { useDashboardContext } from '@/contexts/DashboardContext'

export default function CicloLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { directivo } = useDashboardContext()

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Selector de Unidad Activa para Dirigentes y Guiadoras con múltiples unidades a cargo */}
      <UnidadActivaSelector />

      {/* Sub-tab navigation */}
      <div className="flex bg-pclr3 dark:bg-pdclr3 p-1 rounded-2xl w-fit">
        <Link
          href="/panel/ciclo/activo"
          className={`px-6 py-2 rounded-xl text-[0.8em] font-black uppercase transition-colors ${
            pathname === '/panel/ciclo/activo'
              ? 'bg-pclr8 dark:bg-pdclr8 text-pclr12 dark:text-pdclr12 shadow-md'
              : 'text-pclr7 dark:text-pdclr7 hover:text-pclr4 dark:hover:text-pdclr4 dark:text-pdclr4 dark:hover:text-pdclr4'
          }`}
        >
          Ciclo Activo
        </Link>
        <Link
          href="/panel/ciclo/historial"
          className={`px-6 py-2 rounded-xl text-[0.8em] font-black uppercase transition-colors ${
            pathname === '/panel/ciclo/historial'
              ? 'bg-pclr8 dark:bg-pdclr8 text-pclr12 dark:text-pdclr12 shadow-md'
              : 'text-pclr7 dark:text-pdclr7 hover:text-pclr4 dark:hover:text-pdclr4 dark:text-pdclr4 dark:hover:text-pdclr4'
          }`}
        >
          Historial
        </Link>
        {directivo && (
          <Link
            href="/panel/ciclo/otras-unidades"
            className={`px-6 py-2 rounded-xl text-[0.8em] font-black uppercase transition-colors ${
              pathname === '/panel/ciclo/otras-unidades'
                ? 'bg-pclr8 dark:bg-pdclr8 text-pclr12 dark:text-pdclr12 shadow-md'
                : 'text-pclr7 dark:text-pdclr7 hover:text-pclr4 dark:hover:text-pdclr4 dark:text-pdclr4 dark:hover:text-pdclr4'
            }`}
          >
            Otras Unidades
          </Link>
        )}
      </div>

      {/* Page content */}
      {children}
    </div>
  )
}
