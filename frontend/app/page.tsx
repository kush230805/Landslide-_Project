import { Activity, Globe2, Mountain, ShieldCheck } from 'lucide-react'
import { PortalCard } from '@/components/portal/portal-card'

export default function Home() {
  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-[#080e14] text-slate-50">
      <div className="topographic-lines pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
      <div className="pointer-events-none absolute -left-32 top-24 size-96 rounded-full bg-cyan-400/[0.035] blur-3xl" aria-hidden="true" />

      <header className="relative z-10 flex items-center justify-between border-b border-white/[0.07] px-5 py-5 sm:px-8 lg:px-12">
        <div className="flex items-center gap-3.5">
          <div className="flex size-10 items-center justify-center rounded-xl border border-cyan-300/25 bg-cyan-300/[0.08] text-cyan-300 shadow-[0_0_24px_rgba(34,211,238,0.08)]">
            <Mountain size={21} strokeWidth={1.6} aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-medium tracking-tight text-slate-100">NER Landslide Risk Monitoring System</p>
            <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500">North Eastern Region · AI Early Warning</p>
          </div>
        </div>
        <div className="hidden items-center gap-5 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500 sm:flex">
          <span className="flex items-center gap-2"><span className="size-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />System Online</span>
          <span className="flex items-center gap-2"><Activity size={13} className="text-cyan-300" aria-hidden="true" />Monitoring Active</span>
        </div>
      </header>

      <section className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 items-center px-5 py-8 sm:px-8 lg:py-10">
        <div className="grid w-full gap-5 md:grid-cols-2">
          <PortalCard title="AUTHORITY" href="/authority/login" icon={ShieldCheck} watermark={ShieldCheck} />
          <PortalCard title="CITIZEN" href="/citizen" icon={Globe2} watermark={Globe2} />
        </div>
      </section>

      <footer className="relative z-10 border-t border-white/[0.07] px-5 py-5 sm:px-8 lg:px-12">
        <p className="text-center font-mono text-[10px] uppercase tracking-[0.14em] text-slate-600">AI-assisted landslide risk monitoring for the North Eastern Region</p>
      </footer>
    </main>
  )
}
