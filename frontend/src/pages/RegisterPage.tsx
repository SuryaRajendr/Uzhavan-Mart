import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthLayout } from '../components/AuthLayout'
import { FormInput } from '../components/FormInput'
import { authApi } from '../services/api'
import { CustomerRegisterPayload } from '../types/auth'

export function RegisterPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState<CustomerRegisterPayload>({
    full_name: '',
    mobile_number: '',
    email: '',
    village: '',
    password: '',
    confirm_password: '',
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (field: keyof CustomerRegisterPayload, value: string) => {
    setForm((current) => ({ ...current, [field]: value }))
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (form.password !== form.confirm_password) {
      setError('Passwords do not match')
      return
    }

    setLoading(true)
    try {
      await authApi.register(form)
      navigate('/login')
    } catch (err: any) {
      setError(err.message || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout title="Create your account" subtitle="Register as a customer for fresh farm products.">
      <form onSubmit={handleSubmit} className="space-y-5">
        <FormInput label="Full Name" id="full_name" value={form.full_name} onChange={(value) => handleChange('full_name', value)} placeholder="e.g. Kannan" />
        <FormInput label="Mobile Number" id="mobile_number" value={form.mobile_number} onChange={(value) => handleChange('mobile_number', value)} placeholder="e.g. 9876543210" />
        <FormInput label="Email Address" id="email" type="email" value={form.email} onChange={(value) => handleChange('email', value)} placeholder="you@example.com" />
        <FormInput label="Village / Location" id="village" value={form.village} onChange={(value) => handleChange('village', value)} placeholder="e.g. Uzhavan Village" />
        <FormInput label="Password" id="password" type="password" value={form.password} onChange={(value) => handleChange('password', value)} placeholder="********" />
        <FormInput label="Confirm Password" id="confirm_password" type="password" value={form.confirm_password} onChange={(value) => handleChange('confirm_password', value)} placeholder="********" />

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
          {loading ? 'Creating account...' : 'Register'}
        </button>
      </form>
      <p className="mt-5 text-center text-sm text-slate-600">
        Already have an account?{' '}
        <button type="button" onClick={() => navigate('/login')} className="font-semibold text-emerald-600 hover:text-emerald-700">
          Login
        </button>
      </p>
    </AuthLayout>
  )
}
