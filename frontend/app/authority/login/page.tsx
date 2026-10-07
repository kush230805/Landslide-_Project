'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, LockKeyhole, Mountain } from 'lucide-react'

export default function AuthorityLoginPage() {
  const router = useRouter()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    setError('')
    setLoading(true)

    try {
      const response = await fetch(
        'http://127.0.0.1:8000/auth/login',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email,
            password,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.detail || 'Invalid email or password'
        )
      }

      localStorage.setItem(
        'access_token',
        data.access_token
      )

      router.push('/authority/dashboard')
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message)
      } else {
        setError('Something went wrong. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#080e14] px-5 text-slate-50">
      <section className="w-full max-w-md rounded-2xl border border-white/[0.09] bg-[#111a22] p-8 shadow-2xl">

        <div className="mb-8 flex size-12 items-center justify-center rounded-xl border border-cyan-300/25 bg-cyan-300/[0.08] text-cyan-300">
          <Mountain size={22} />
        </div>

        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-cyan-300/80">
          Protected operations
        </p>

        <h1 className="mt-2 text-2xl font-medium">
          Authority sign in
        </h1>

        <p className="mt-3 text-sm leading-6 text-slate-400">
          Sign in to access authority monitoring and
          operational controls.
        </p>

        <form
          onSubmit={handleLogin}
          className="mt-6 space-y-4"
        >
          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-xs font-medium uppercase tracking-wider text-slate-400"
            >
              Email
            </label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="authority@example.com"
              required
              autoComplete="email"
              className="w-full rounded-lg border border-white/[0.10] bg-[#080e14] px-4 py-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-cyan-300/50 focus:ring-1 focus:ring-cyan-300/20"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-xs font-medium uppercase tracking-wider text-slate-400"
            >
              Password
            </label>

            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              autoComplete="current-password"
              className="w-full rounded-lg border border-white/[0.10] bg-[#080e14] px-4 py-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-cyan-300/50 focus:ring-1 focus:ring-cyan-300/20"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-red-400/20 bg-red-400/[0.06] px-4 py-3 text-sm text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg border border-cyan-300/30 bg-cyan-300/[0.08] px-4 py-3 text-sm font-medium text-cyan-200 transition hover:border-cyan-300/60 hover:bg-cyan-300/[0.14] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <div className="mt-6 flex items-center gap-3 rounded-lg border border-cyan-300/15 bg-cyan-300/[0.05] p-4 text-sm text-slate-300">
          <LockKeyhole
            size={16}
            className="shrink-0 text-cyan-300"
          />
          Authority access is protected.
        </div>

        <Link
          href="/"
          className="mt-8 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-cyan-300"
        >
          <ArrowLeft size={15} />
          Back to portal selection
        </Link>
      </section>
    </main>
  )
}