interface FormInputProps {
  label: string
  id: string
  type?: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

export function FormInput({ label, id, type = 'text', value, onChange, placeholder }: FormInputProps) {
  return (
    <label htmlFor={id} className="space-y-2 block text-sm font-medium text-slate-800">
      <span>{label}</span>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
      />
    </label>
  )
}
