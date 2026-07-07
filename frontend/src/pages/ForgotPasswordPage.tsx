import { useNavigate } from 'react-router-dom'
import { AuthLayout } from '../components/AuthLayout'

export function ForgotPasswordPage() {
  const navigate = useNavigate()

  return (
    <AuthLayout title="Forgot Password" subtitle="Reset will be available in the next milestone.">
      <div className="space-y-4">
        <p className="text-sm text-slate-600">For now, please contact support or use the registered mobile number to reset your password once the feature is implemented.</p>
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="w-full rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700"
        >
          Back to Login
        </button>
      </div>
    </AuthLayout>
  )
}
