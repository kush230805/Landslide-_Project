
'use client';

import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useRouter } from 'next/navigation';

interface CitizenLoginScreenProps {}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000';

export const CitizenLoginScreen = ({}: CitizenLoginScreenProps) => {
  const router = useRouter();

  const [authMethod, setAuthMethod] = useState<'otp' | 'password'>('otp');
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otpCountdown, setOtpCountdown] = useState(0);
  const [otpStatus, setOtpStatus] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (otpCountdown <= 0) return;

    const timer = window.setInterval(() => {
      setOtpCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [otpCountdown]);

  // Common API error handler
  const getErrorMessage = async (response: Response) => {
    try {
      const data = await response.json();
      return data.detail || data.message || 'Authentication failed.';
    } catch {
      return 'Authentication failed. Please try again.';
    }
  };

  // Save JWT and redirect to citizen dashboard
  const handleLoginSuccess = (accessToken: string) => {
    if (!accessToken) {
      throw new Error('Access token was not received from the server.');
    }

    localStorage.setItem('access_token', accessToken);

    router.replace('/citizen');
  };

  // Send OTP through backend
  const handleSendOtp = async () => {
    const cleanMobile = mobile.replace(/\D/g, '');

    if (cleanMobile.length !== 10) {
      setErrorMessage('Enter a valid 10-digit mobile number.');
      return;
    }

    setErrorMessage('');
    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/otp/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mobile: cleanMobile,
        }),
      });

      if (!response.ok) {
        throw new Error(await getErrorMessage(response));
      }

      setOtpCountdown(30);
      setOtpStatus('OTP sent successfully');
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Unable to send OTP.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Handle login using password or OTP
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const cleanMobile = mobile.replace(/\D/g, '');

    if (cleanMobile.length !== 10) {
      setErrorMessage('Enter your registered 10-digit mobile number.');
      return;
    }

    if (authMethod === 'otp' && otp.replace(/\D/g, '').length !== 6) {
      setErrorMessage('Enter the 6-digit SMS OTP code.');
      return;
    }

    if (authMethod === 'password' && !password.trim()) {
      setErrorMessage('Enter your account password.');
      return;
    }

    setErrorMessage('');
    setIsLoading(true);

    try {
      const endpoint =
        authMethod === 'otp'
          ? '/auth/otp/verify'
          : '/auth/login';

      const payload =
        authMethod === 'otp'
          ? {
              mobile: cleanMobile,
              otp: otp,
            }
          : {
              mobile: cleanMobile,
              password: password,
            };

      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(await getErrorMessage(response));
      }

      const data = await response.json();

      if (!data.access_token) {
        throw new Error('Server did not return an access token.');
      }

      handleLoginSuccess(data.access_token);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const statusDisplay =
    otpCountdown > 0
      ? `OTP sent · 00:${String(otpCountdown).padStart(2, '0')}`
      : otpStatus;

  return (
    <main className="flex-1 flex items-center justify-center p-gutter-xl">
      <div className="w-full max-w-lg rounded-xl bg-light-surface-container-lowest border border-light-outline-variant shadow-md overflow-hidden">

        <div className="bg-light-primary text-light-on-primary p-gutter-xl flex items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-primary">
              Citizen Sign In
            </h1>
            <p className="font-body text-body-sm text-light-on-primary mt-gutter-xs">
              Access district landslide advisories, shelter maps, and your emergency profile
            </p>
          </div>

          <div className="w-12 h-12 rounded-xl bg-light-primary-container text-light-on-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
              verified_user
            </span>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-gutter-xl flex flex-col gap-gutter-md"
          noValidate
        >

          {/* Authentication method */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-light-surface-container border border-light-outline-variant">

            <button
              type="button"
              onClick={() => {
                setAuthMethod('otp');
                setErrorMessage('');
              }}
              className={`flex-1 py-gutter-sm px-gutter-md rounded-md font-label text-label-md transition-colors duration-state-change whitespace-nowrap ${
                authMethod === 'otp'
                  ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              Mobile OTP
            </button>

            <button
              type="button"
              onClick={() => {
                setAuthMethod('password');
                setErrorMessage('');
              }}
              className={`flex-1 py-gutter-sm px-gutter-md rounded-md font-label text-label-md transition-colors duration-state-change whitespace-nowrap ${
                authMethod === 'password'
                  ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              Password
            </button>

          </div>

          {/* Error message */}
          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg bg-light-error-container text-light-on-error-container p-gutter-md flex items-start gap-gutter-sm"
            >
              <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">
                error
              </span>
              <p className="font-body text-body-sm">{errorMessage}</p>
            </div>
          )}

          {/* Mobile number */}
          <div className="flex flex-col gap-gutter-xs">

            <label
              htmlFor="login-mobile"
              className="font-label text-label-md text-light-on-surface"
            >
              Registered Mobile Number
            </label>

            <div className="flex items-center gap-gutter-sm">

              <div className="flex-1 flex items-center rounded-md border border-light-outline-variant bg-light-surface-container-low overflow-hidden focus-within:border-light-primary focus-within:ring-1 focus-within:ring-light-primary">

                <span className="px-gutter-md py-gutter-sm bg-light-surface-container text-light-on-surface font-mono text-mono-md border-r border-light-outline-variant tabular-nums">
                  +91
                </span>

                <input
                  id="login-mobile"
                  type="tel"
                  maxLength={10}
                  value={mobile}
                  onChange={(e) =>
                    setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))
                  }
                  placeholder="10-digit mobile number"
                  className="w-full border-0 bg-transparent px-gutter-md py-gutter-sm font-mono text-mono-md text-light-on-surface tabular-nums focus:outline-none focus:ring-0"
                />

              </div>

              {authMethod === 'otp' && (
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={isLoading || otpCountdown > 0}
                  className="px-gutter-md py-gutter-sm rounded-md bg-light-secondary-container text-light-on-secondary-container font-label text-label-md shrink-0 hover:bg-light-surface-container-high transition-colors duration-state-change whitespace-nowrap disabled:opacity-50"
                >
                  {isLoading
                    ? 'Sending...'
                    : otpCountdown > 0
                      ? 'Resend'
                      : 'Send OTP'}
                </button>
              )}

            </div>
          </div>

          {/* OTP authentication */}
          {authMethod === 'otp' ? (

            <div className="flex flex-col gap-gutter-xs">

              <div className="flex items-center justify-between">
                <label
                  htmlFor="login-otp"
                  className="font-label text-label-md text-light-on-surface"
                >
                  6-Digit OTP
                </label>

                <span className="font-mono text-mono-sm text-risk-low tabular-nums">
                  {statusDisplay}
                </span>
              </div>

              <input
                id="login-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
                }
                placeholder="Enter 6-digit SMS code"
                className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm font-mono text-mono-md text-light-on-surface tracking-widest tabular-nums focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />

            </div>

          ) : (

            /* Password authentication */
            <div className="flex flex-col gap-gutter-xs">

              <label
                htmlFor="login-password"
                className="font-label text-label-md text-light-on-surface"
              >
                Account Password
              </label>

              <div className="flex items-center rounded-md border border-light-outline-variant bg-light-surface-container-low pr-gutter-sm focus-within:border-light-primary focus-within:ring-1 focus-within:ring-light-primary">

                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full border-0 bg-transparent px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:outline-none focus:ring-0"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label="Show or hide password"
                  className="p-gutter-xs text-light-on-surface-variant hover:text-light-on-surface"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>

              </div>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-gutter-md rounded-full bg-light-primary text-light-on-primary font-label text-label-lg text-center hover:bg-light-primary-container transition-colors duration-state-change mt-gutter-xs cursor-pointer disabled:opacity-50"
          >
            {isLoading
              ? 'Authenticating...'
              : 'Sign In to Citizen Portal'}
          </button>

          {/* Register navigation */}
          <div className="pt-gutter-md border-t border-light-outline-variant text-center">

            <p className="font-body text-body-sm text-light-on-surface-variant">
              Don&apos;t have an account yet?{' '}

              <button
                type="button"
                onClick={() => router.push('/register')}
                className="font-label text-label-md text-light-primary hover:underline cursor-pointer"
              >
                Create Citizen Account
              </button>
            </p>

          </div>

        </form>
      </div>
    </main>
  );
};
