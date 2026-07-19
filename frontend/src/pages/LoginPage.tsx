import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AuthLayout } from '../components/AuthLayout'
import { FormInput } from '../components/FormInput'
import { authApi } from '../services/api'
import { parseJwt } from '../utils/jwt'
import { CustomerLoginPayload, OTPRequestPayload, OTPVerifyPayload } from '../types/auth'

interface LoginPageProps {
  onLogin: (token: string) => void
}

export function LoginPage({ onLogin }: LoginPageProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = new URLSearchParams(location.search).get('redirect') || '/home'
  const [mode, setMode] = useState<'password' | 'otp'>('password')
  const [savedRole, setSavedRole] = useState<string | null>(null)
  const [form, setForm] = useState<CustomerLoginPayload>({ mobile_number: '', password: '' })
  const [otp, setOtp] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [testOtp, setTestOtp] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem('uzhavan_mart_token')
    if (token) {
      const role = parseJwt(token)?.role
      setSavedRole(role || null)
    }
  }, [])

  const handleChange = (field: keyof CustomerLoginPayload, value: string) => {
    setForm((current) => ({ ...current, [field]: value }))
  }

  const handlePasswordLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const result = await authApi.login(form)
      onLogin(result.access_token)
      const role = parseJwt(result.access_token)?.role
      if (role === 'admin') {
        navigate('/admin/dashboard')
      } else if (role === 'delivery') {
        navigate('/delivery/dashboard')
      } else {
        navigate(redirectTo)
      }
    } catch (err: any) {
      setError(err.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  const handleRequestOtp = async () => {
    setError('')
    setLoading(true)

    try {
      const payload: OTPRequestPayload = { mobile_number: form.mobile_number }
      const result = await authApi.requestOtp(payload)
      setOtpSent(true)
      setTestOtp(result.otp_code || null)
    } catch (err: any) {
      setError(err.message || 'Unable to send OTP')
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOtp = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const payload: OTPVerifyPayload = { mobile_number: form.mobile_number, otp_code: otp }
      const result = await authApi.verifyOtp(payload)
      onLogin(result.access_token)
      const role = parseJwt(result.access_token)?.role
      if (role === 'admin') {
        navigate('/admin/dashboard')
      } else if (role === 'delivery') {
        navigate('/delivery/dashboard')
      } else {
        navigate(redirectTo)
      }
    } catch (err: any) {
      setError(err.message || 'OTP verification failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Login using password or OTP. Use OTP for password-free access."
    >
      {savedRole && (
        <div className="mb-4 inline-flex items-center rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm">
          Currently signed in as: <span className="ml-2 rounded-full bg-emerald-50 px-3 py-1 text-emerald-700">{savedRole}</span>
        </div>
      )}

      <div className="flex gap-2 rounded-3xl border border-slate-200 bg-slate-50 p-1 text-sm text-slate-700 shadow-sm">
        <button
          type="button"
          onClick={() => {
            setMode('password')
            setOtpSent(false)
            setError('')
          }}
          className={`flex-1 rounded-3xl px-4 py-3 transition ${mode === 'password' ? 'bg-white text-slate-900 shadow' : 'text-slate-600 hover:text-slate-900'}`}
        >
          Password
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('otp')
            setError('')
          }}
          className={`flex-1 rounded-3xl px-4 py-3 transition ${mode === 'otp' ? 'bg-white text-slate-900 shadow' : 'text-slate-600 hover:text-slate-900'}`}
        >
          OTP
        </button>
      </div>

      {mode === 'password' ? (
        <form onSubmit={handlePasswordLogin} className="space-y-5 mt-5">
          <FormInput
            label="Mobile Number"
            id="mobile_number"
            value={form.mobile_number}
            onChange={(value) => handleChange('mobile_number', value)}
            placeholder="e.g. 9876543210"
          />
          <FormInput
            label="Password"
            id="password"
            type="password"
            value={form.password}
            onChange={(value) => handleChange('password', value)}
            placeholder="********"
          />

          {error && (
            <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>
      ) : (
        <form onSubmit={otpSent ? handleVerifyOtp : (event) => event.preventDefault()} className="space-y-5 mt-5">
          <FormInput
            label="Mobile Number"
            id="mobile_number"
            value={form.mobile_number}
            onChange={(value) => handleChange('mobile_number', value)}
            placeholder="e.g. 9876543210"
          />

          {otpSent && (
            <FormInput
              label="Enter OTP"
              id="otp_code"
              value={otp}
              onChange={setOtp}
              placeholder="123456"
            />
          )}

          {error && (
            <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}
          {testOtp && (
            <p className="text-sm text-slate-600">Test OTP: <strong>{testOtp}</strong></p>
          )}

          {otpSent ? (
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? 'Verifying OTP...' : 'Verify OTP'}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleRequestOtp}
              disabled={loading || !form.mobile_number}
              className="w-full rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? 'Sending OTP...' : 'Send OTP'}
            </button>
          )}
        </form>
      )}

      <div className="mt-5 flex items-center justify-between text-sm text-slate-600">
        <button type="button" onClick={() => navigate('/forgot-password')} className="font-semibold text-emerald-600 hover:text-emerald-700">
          Forgot Password?
        </button>
        <button type="button" onClick={() => navigate('/register')} className="font-semibold text-emerald-600 hover:text-emerald-700">
          Register
        </button>
      </div>
    </AuthLayout>
  )
}
