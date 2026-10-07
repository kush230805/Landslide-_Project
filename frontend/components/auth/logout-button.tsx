'use client'

import { useRouter } from 'next/navigation'

export default function LogoutButton() {
  const router = useRouter()

  const handleLogout = () => {
    localStorage.removeItem('access_token')
    router.replace('/authority/login')
  }

  return (
    <button
      onClick={handleLogout}
      className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-300 transition hover:border-cyan-300/40 hover:text-cyan-300"
    >
      Logout
    </button>
  )
}