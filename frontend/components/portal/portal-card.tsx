import Link from 'next/link'
import type { LucideIcon } from 'lucide-react'

type PortalCardProps = {
  title: string
  href: string
  icon: LucideIcon
  watermark: LucideIcon
}

export function PortalCard({ title, href, icon: Icon, watermark: Watermark }: PortalCardProps) {
  return (
    <Link
      href={href}
      aria-label={`Open ${title} portal`}
      className="portal-card group relative flex min-h-[250px] items-center justify-center overflow-hidden rounded-2xl border border-white/[0.09] bg-[#111a22]/90 p-7 shadow-[0_24px_80px_rgba(0,0,0,0.24)] transition duration-300 hover:-translate-y-1 hover:border-cyan-300/40 hover:shadow-[0_28px_90px_rgba(0,0,0,0.36),0_0_35px_rgba(34,211,238,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#080e14] sm:min-h-[285px] sm:p-8"
    >
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/60 to-transparent opacity-0 transition group-hover:opacity-100" />
      <Watermark className="pointer-events-none absolute left-1/2 top-1/2 size-48 -translate-x-1/2 -translate-y-1/2 text-cyan-300/[0.045] transition duration-300 group-hover:text-cyan-300/[0.09]" strokeWidth={0.8} aria-hidden="true" />
      <div className="relative z-10 flex flex-col items-center gap-5">
        <div className="flex size-14 items-center justify-center rounded-xl border border-cyan-300/25 bg-cyan-300/[0.08] text-cyan-300 transition duration-300 group-hover:scale-105">
          <Icon size={25} strokeWidth={1.5} aria-hidden="true" />
        </div>
        <h2 className="text-2xl font-medium tracking-[0.12em] text-slate-50">{title}</h2>
      </div>
    </Link>
  )
}

