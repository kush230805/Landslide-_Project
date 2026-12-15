'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Eye,
  EyeOff,
  LockKeyhole,
  Mountain,
  ShieldCheck,
} from 'lucide-react'

export default function AuthorityLoginPage() {
  const router = useRouter()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [jurisdiction, setJurisdiction] = useState('All North Eastern Region (NDMA)')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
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

      localStorage.setItem('access_token', data.access_token)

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
    <div className="min-h-screen flex flex-col justify-between bg-civ-ground text-civ-ink">

      {/* Top Civic Header */}
      <header className="bg-civ-surface border-b border-civ-border">
        <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-4">

          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-full bg-civ-cobalt-tint text-civ-cobalt flex items-center justify-center">
              <Mountain className="w-5 h-5" aria-hidden="true" />
            </span>

            <div>
              <div className="text-base font-bold text-civ-ink leading-tight">
                Trinetra
              </div>

              <div className="font-mono text-[11px] tracking-wider text-civ-muted uppercase">
                North Eastern Region · AI Early Warning
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-civ-online-tint text-civ-online font-mono text-xs font-medium whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-civ-online" />
              SYSTEM ONLINE
            </span>

            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-civ-cobalt-tint text-civ-cobalt font-mono text-xs font-medium whitespace-nowrap">
              <Activity className="w-3.5 h-3.5" aria-hidden="true" />
              MONITORING ACTIVE
            </span>

          </div>
        </div>
      </header>

      {/* Authority Login Section */}
      <main className="relative flex-1 flex items-center justify-center px-4 md:px-8 py-10 overflow-hidden">

        {/* Background Image */}
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: "url('/assets/authority_image.png')",
          }}
        />

        <div className="absolute inset-0 bg-civ-ground/45" />

        <div className="relative z-10 w-full max-w-md">

          <section className="relative overflow-hidden bg-civ-surface border border-civ-border rounded-[16px] p-6 sm:p-8 shadow-lg flex flex-col gap-6">

            {/* Background Watermark */}
            <ShieldCheck
              className="pointer-events-none select-none absolute -right-4 -top-4 w-32 h-32 text-civ-cobalt/5"
              strokeWidth={1.25}
              aria-hidden="true"
            />

            {/* Card Header */}
            <div className="relative flex flex-col items-center text-center gap-3">

              <div className="w-12 h-12 rounded-[16px] bg-civ-cobalt-tint text-civ-cobalt flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" aria-hidden="true" />
              </div>

              <div>
                <span className="font-mono text-[11px] tracking-widest uppercase text-civ-cobalt">
                  Official Access
                </span>

                <h1 className="text-2xl font-bold text-civ-ink mt-0.5">
                  Authority Login
                </h1>

                <p className="text-xs text-civ-muted mt-1">
                  Government &amp; Disaster-Management Officials
                </p>
              </div>

            </div>

            {/* Login Form */}
            <form
              onSubmit={handleLogin}
              className="relative flex flex-col gap-4"
            >

              {/* Email */}
              <label className="flex flex-col gap-1.5">

                <span className="text-xs font-semibold text-civ-ink">
                  Official Email or Agency ID
                </span>

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="username"
                  placeholder="officer@sdma.gov.in"
                  className="w-full rounded-[10px] border border-civ-border bg-civ-soft px-3.5 py-2.5 text-sm text-civ-ink placeholder:text-civ-muted focus:border-civ-cobalt focus:ring-civ-cobalt outline-none"
                />

              </label>

              {/* Password */}
              <div className="flex flex-col gap-1.5">

                <div className="flex items-center justify-between">

                  <label
                    htmlFor="auth-password"
                    className="text-xs font-semibold text-civ-ink"
                  >
                    Password
                  </label>

                  <button
                    type="button"
                    onClick={() => setError('Please contact your system administrator to reset your credentials.')}
                    className="text-xs font-medium text-civ-cobalt hover:underline"
                  >
                    Forgot credentials?
                  </button>

                </div>

                <div className="relative">

                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    className="w-full rounded-[10px] border border-civ-border bg-civ-soft pl-3.5 pr-11 py-2.5 text-sm text-civ-ink placeholder:text-civ-muted focus:border-civ-cobalt focus:ring-civ-cobalt outline-none"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 px-3 flex items-center text-civ-muted hover:text-civ-ink"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>

                </div>
              </div>

              {/* Error Message */}
              {error && (
                <div
                  role="alert"
                  className="rounded-[10px] border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[10px] bg-civ-cobalt text-civ-surface text-sm font-semibold hover:opacity-90 transition-opacity mt-1 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>
                  {loading ? 'Signing In...' : 'Sign In to Authority Console'}
                </span>

                {!loading && (
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                )}
              </button>

              {/* Government SSO */}
              <button
                type="button"
                disabled
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[10px] bg-civ-soft border border-civ-border text-civ-ink text-sm font-medium opacity-60 cursor-not-allowed"
                title="Government SSO integration is not configured yet"
              >
                <BadgeCheck className="w-4 h-4 text-civ-cobalt" />
                <span>Sign In with Gov SSO (Parichay)</span>
              </button>

            </form>

            {/* Security Information */}
            <div className="relative pt-4 border-t border-civ-border flex items-center justify-between text-xs text-civ-muted">

              <Link
                href="/"
                className="inline-flex items-center gap-1 font-medium text-civ-ink hover:text-civ-cobalt transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Back to Portals
              </Link>

              <span className="font-mono text-[11px]">
                2FA PROTECTED
              </span>

            </div>

          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-civ-surface border-t border-civ-border py-4 px-4 text-center">
        <p className="font-mono text-[11px] tracking-widest text-civ-muted uppercase">
          Trinetra · AI-Assisted Landslide Risk Monitoring for the North Eastern Region
        </p>
      </footer>

    </div>
  )
}
