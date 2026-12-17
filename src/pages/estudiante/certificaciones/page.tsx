import { CertificacionesPanel } from '../certificaciones-panel'

export function EstudianteCertificacionesPage() {
  return (
    <div className="w-full max-w-none space-y-5 sm:space-y-6">
      <section className="relative overflow-hidden rounded-2xl rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white px-5 py-6 sm:px-8 sm:py-8">
        <div className="relative">
          <p className="text-xs uppercase tracking-[0.3em] text-violet-600 dark:text-violet-400">Portal del alumno</p>
          <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">Certificaciones</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Solicitá tus certificados al finalizar una cursada.</p>
        </div>
      </section>

      <CertificacionesPanel />
    </div>
  )
}