'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Dashboard from '@/components/dashboard/dashboard'

export default function Page() {
  const router = useRouter()
  const [authorized, setAuthorized] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem('access_token')

    if (!token) {
      router.replace('/authority/login')
      return
    }

    setAuthorized(true)
  }, [router])

  if (!authorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080e14] text-sm text-slate-400">
        Checking authentication...
      </div>
    )
  }

  return <Dashboard />
}