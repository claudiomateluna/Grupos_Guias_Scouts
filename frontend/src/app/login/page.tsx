'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import SecondaryHeader from '@/components/SecondaryHeader'
import { validarRut } from '@/lib/validation-utils'
import { checkIsFirstRun } from '@/app/setup/actions'
import { resolveAuthEmailAction } from './actions'

const loginSchema = z.object({
  rut: z.string().min(8, 'RUT inválido').refine(validarRut, { message: 'RUT inválido' }),
  password: z.string().min(6, 'Mínimo 6 caracteres'),
})

type LoginFormData = z.infer<typeof loginSchema>

export default function LoginPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [setupSuccess, setSetupSuccess] = useState(false)
  const [isFirstRun, setIsFirstRun] = useState(false)

  useEffect(() => {
    let isSuccess = false
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      if (params.get('setup') === 'success') {
        setSetupSuccess(true)
        isSuccess = true
      }
      if (params.get('reason') === 'pendiente') {
        setError('La directiva aún no valida su cuenta.')
      }
    }

    if (!isSuccess) {
      checkIsFirstRun()
        .then((res) => setIsFirstRun(res.isFirstRun))
        .catch(() => setIsFirstRun(false))
    } else {
      setIsFirstRun(false)
    }
  }, [])

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = async (data: LoginFormData) => {
    setLoading(true)
    setError(null)
    try {
      const cleanRut = data.rut.trim().toUpperCase().replace(/\./g, '').toLowerCase()

      // 1. Resolver el email exacto registrado en Supabase Auth mediante Server Action
      const resolved = await resolveAuthEmailAction(data.rut)

      const candidateDomains = [
        process.env.NEXT_PUBLIC_AUTH_DOMAIN,
        process.env.NEXT_PUBLIC_SITE_DOMAIN,
        'migrupoguiascout.cl',
        'nuamana.cl',
        'gruposcout.internal',
      ].filter((d): d is string => typeof d === 'string' && !d.includes(':'))

      const domainCandidates = candidateDomains.map((d) => `${cleanRut}@${d}`)
      const allCandidates = [
        resolved.email,
        ...(resolved.candidateEmails || []),
        ...domainCandidates,
      ].filter((e): e is string => Boolean(e))

      const uniqueEmails = Array.from(new Set(allCandidates))

      let lastError: any = null
      let authenticatedUserId: string | null = null

      for (const email of uniqueEmails) {
        const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
          email,
          password: data.password,
        })

        if (!authError && authData?.user) {
          authenticatedUserId = authData.user.id
          break
        } else {
          lastError = authError
        }
      }

      if (!authenticatedUserId) {
        throw lastError
      }

      // Verificar si la cuenta está pendiente de validación por la directiva
      const { data: perfilEstado } = await supabase
        .from('perfiles')
        .select('estado')
        .eq('id', authenticatedUserId)
        .maybeSingle()

      if (perfilEstado?.estado === 'pendiente') {
        await supabase.auth.signOut()
        setError('La directiva aún no valida su cuenta.')
        return
      }

      window.location.href = '/panel' 
    } catch {
      setError('Credenciales inválidas. Verifica tu RUT y contraseña.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-clr1 dark:bg-dclr1 font-body transition-colors">
      <SecondaryHeader />
      
      <main className="max-w-[1080px] mx-auto px-6 py-32 flex justify-center">
        <div className="w-full max-w-md bg-clr1 dark:bg-dclr1 rounded-[3rem] p-10 shadow-2xl border border-clr7 dark:border-dclr7 animate-in fade-in zoom-in duration-700">
          
          <div className="text-center mb-10">
            <div className="inline-block p-4 bg-clr4 dark:bg-dclr4 rounded-full mb-4 shadow-lg">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-clr1 dark:text-dclr1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <h1 className="text-3xl font-black font-display text-clr4 dark:text-dclr4 uppercase leading-none">Entra a la Aplicación</h1>
            <p className="text-clr2 dark:text-dclr2 text-xs font-bold uppercase tracking-widest mt-3 italic">Comienza a Vivir tu Aventura</p>
          </div>

          {setupSuccess && (
            <div className="mb-6 p-4 rounded-2xl bg-green-500/10 border border-green-500/30 text-green-700 dark:text-green-400 text-[0.85em] text-center font-bold">
              🎉 ¡Instalación completada exitosamente! Ingresa ahora con tu R.U.T. y contraseña recién creados.
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div>
              <label className="block text-[0.8em] font-black uppercase tracking-widest text-clr4 dark:text-dclr4 mb-2 ml-4">R.U.N. de Usuario</label>
              <input 
                type="text" 
                {...register('rut', {
                  onChange: (e) => {
                    let v = e.target.value.toUpperCase().replace(/[^0-9K]/g, ''); 
                    if (v.length > 1) v = v.slice(0, -1) + '-' + v.slice(-1); 
                    setValue('rut', v, { shouldValidate: true });
                  }
                })} 
                placeholder="12345678-9"
                className="w-full bg-clr1 dark:bg-dclr1 border-2 border-transparent border-clr7 dark:border-dclr7 focus:border-clr6 dark:focus:border-dclr6 rounded-2xl p-4 text-clr2 dark:text-dclr2 outline-none transition-all font-bold text-lg text-center tracking-widest shadow-inner placeholder:text-clr3/50 dark:placeholder:text-dclr3/50" 
              />
              {errors.rut && <p className="text-clr7 dark:text-dclr7 text-[0.8em] mt-2 ml-4 font-black uppercase tracking-wider">{errors.rut.message}</p>}
            </div>

            <div>
              <div className="flex justify-between items-center mb-2 ml-4">
                <label className="text-[0.8em] font-black uppercase tracking-widest text-clr4 dark:text-dclr4">Contraseña</label>
                <Link href="/recuperar-contrasena" className="text-[0.75em] text-clr3 dark:text-dclr3 hover:text-clr4 font-bold tracking-wider uppercase transition-colors">¿Olvidaste tu contraseña?</Link>
              </div>
              <input 
                type="password" 
                {...register('password')} 
                className="w-full bg-clr1 dark:bg-dclr1 border-2 border-transparent border-clr7 dark:border-dclr7 focus:border-clr6 dark:focus:border-dclr6 rounded-2xl p-4 text-clr2 dark:text-dclr2 outline-none transition-all font-bold text-lg tracking-widest shadow-inner" 
              />
              {errors.password && <p className="text-clr7 dark:text-dclr7 text-[0.8em] mt-2 ml-4 font-black uppercase tracking-wider">{errors.password.message}</p>}
            </div>

            {error && (
              <div className="p-4 bg-red-50 dark:bg-red-950/40 border-2 border-red-400 dark:border-red-700 rounded-2xl text-red-700 dark:text-red-300 text-[0.85em] font-bold text-center">
                {error}
              </div>
            )}

            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-clr4 dark:bg-dclr4 hover:bg-clr6 dark:hover:bg-dclr6 text-clr1 dark:text-dclr1 font-black font-display py-5 rounded-2xl transition-all shadow-xl hover:shadow-2xl uppercase tracking-widest text-lg disabled:opacity-50"
            >
              {loading ? 'Entrando...' : 'Ingresar'}
            </button>
          </form>

          <div className="mt-8 text-center pt-6 border-t border-clr7/30 space-y-3">
            <p className="text-[0.85em] text-clr2 dark:text-dclr2 font-medium">
              ¿Aún no tienes una cuenta?{' '}
              <Link 
                href="/registro" 
                className="text-clr4 dark:text-dclr4 font-black hover:underline uppercase tracking-wider text-[0.9em]"
              >
                Regístrate aquí ➔
              </Link>
            </p>

            {isFirstRun && !setupSuccess && (
              <Link 
                href="/setup" 
                className="text-[0.75em] text-clr3 dark:text-dclr3 hover:text-clr4 font-bold uppercase tracking-wider transition-colors block"
              >
                ¿Primera instalación? Asistente Inicial (/setup) ⚜️
              </Link>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
