
import { useState } from 'react'

export default function InputField({
  label,
  id,
  name,
  type = 'text',
  value,
  onChange,
  error,
  placeholder,
  autoComplete,
  showPasswordToggle = false,
}) {
  const [showPassword, setShowPassword] = useState(false)

  const inputType =
    type === 'password' && showPasswordToggle && showPassword
      ? 'text'
      : type

  return (
    <div className="field-group">
      {label ? (
        <label className="field-label" htmlFor={id}>
          {label}
        </label>
      ) : null}

      <div style={{ position: 'relative', width: '100%' }}>
        <input
          id={id}
          name={name}
          type={inputType}
          className={`form-input ${error ? 'is-invalid' : ''}`.trim()}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          style={showPasswordToggle ? { paddingRight: '45px' } : undefined}
        />

        
        
      </div>

      {error ? <span className="field-error">{error}</span> : null}
    </div>
  )
}
