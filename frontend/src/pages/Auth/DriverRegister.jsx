import { useState } from 'react'
import { createUserWithEmailAndPassword } from 'firebase/auth'
import { doc, setDoc } from 'firebase/firestore'
import { auth, db } from '../../firebase'
import { useNavigate } from 'react-router-dom'

const vehicleTypes = ['Bike', 'Car', 'Auto Rickshaw', 'Taxi', 'Truck', 'Bus', 'Lorry', 'Others']

export default function DriverRegister() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirmPassword: '' })
  const [vehicles, setVehicles] = useState([])
  const [showPass, setShowPass] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [step, setStep] = useState(1)

  const handleVehicle = (v) => {
    setVehicles(prev => prev.includes(v) ? prev.filter(x => x !== v) : [...prev, v])
  }

  const validatePassword = (pass) => {
    return /[A-Z]/.test(pass) && /[a-z]/.test(pass) && /[0-9]/.test(pass) && pass.length >= 8
  }

  const handleNext = () => {
    setError('')
    if (!form.name || !form.email || !form.phone) return setError('Please fill all fields!')
    setStep(2)
  }

  const handleSubmit = async () => {
    setError('')
    if (!form.password) return setError('Please enter password!')
    if (!validatePassword(form.password)) return setError('Password must have 8+ chars, uppercase, lowercase & number!')
    if (form.password !== form.confirmPassword) return setError('Passwords do not match!')
    if (vehicles.length === 0) return setError('Please select at least one vehicle type!')
    setLoading(true)
    try {
      const userCred = await createUserWithEmailAndPassword(auth, form.email, form.password)
      await setDoc(doc(db, 'drivers', userCred.user.uid), {
        uid: userCred.user.uid,
        name: form.name,
        email: form.email,
        phone: form.phone,
        vehicleTypes: vehicles,
        role: 'driver',
        createdAt: new Date().toISOString()
      })
      navigate('/driver/login')
    } catch (err) {
      setError(err.message)
    }
    setLoading(false)
  }

  const cardStyle = {
    background: 'rgba(255,255,255,0.85)',
    border: '1px solid rgba(34,197,94,0.15)',
    borderRadius: 28,
    backdropFilter: 'blur(24px)',
    boxShadow: '0 20px 60px rgba(0,0,0,0.08)',
    padding: '48px 40px',
    width: '100%',
    maxWidth: 480,
  }

  const inputStyle = {
    width: '100%',
    padding: '14px 18px',
    borderRadius: 14,
    border: '1.5px solid rgba(34,197,94,0.2)',
    background: 'rgba(255,255,255,0.9)',
    fontSize: 15,
    outline: 'none',
    transition: 'border 0.2s',
    boxSizing: 'border-box',
  }

  const btnPrimary = {
    width: '100%',
    padding: '15px 0',
    background: 'linear-gradient(to right,#22c55e,#3b82f6)',
    color: '#fff',
    border: 'none',
    borderRadius: 14,
    fontWeight: 700,
    fontSize: 15,
    cursor: 'pointer',
    boxShadow: '0 8px 24px rgba(34,197,94,0.3)',
    transition: 'all 0.3s',
  }

  return (
    <div style={{ minHeight: '100vh', background: '#DFF1F1', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 16px', position: 'relative', overflow: 'hidden' }}>
      {/* BG Radiance */}
      <div style={{ position: 'absolute', top: '30%', left: '50%', transform: 'translate(-50%,-50%)', width: 600, height: 600, borderRadius: '50%', background: 'radial-gradient(circle,rgba(34,197,94,0.1),rgba(59,130,246,0.06),transparent 70%)', pointerEvents: 'none' }} />

      <div style={cardStyle}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{ width: 64, height: 64, borderRadius: 20, background: 'linear-gradient(135deg,#22c55e,#3b82f6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, margin: '0 auto 16px', boxShadow: '0 8px 24px rgba(34,197,94,0.3)' }}>🚗</div>
          <h1 style={{ fontSize: 28, fontWeight: 900, color: '#1a2a2a', marginBottom: 6 }}>Driver Registration</h1>
          <p style={{ color: '#6b8a8a', fontSize: 14 }}>Join RoadRescue and get help instantly!</p>

          {/* Step indicator */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 20 }}>
            {[1, 2].map(s => (
              <div key={s} style={{ height: 6, width: step >= s ? 48 : 24, borderRadius: 10, background: step >= s ? 'linear-gradient(to right,#22c55e,#3b82f6)' : '#e2e8f0', transition: 'all 0.3s' }} />
            ))}
          </div>
        </div>

        {error && (
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', padding: '12px 16px', borderRadius: 12, fontSize: 13, marginBottom: 20 }}>
            ⚠️ {error}
          </div>
        )}

        {step === 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <input style={inputStyle} placeholder="👤 Full Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} onFocus={e => e.target.style.borderColor = '#22c55e'} onBlur={e => e.target.style.borderColor = 'rgba(34,197,94,0.2)'} />
            <input style={inputStyle} placeholder="📧 Email Address" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} onFocus={e => e.target.style.borderColor = '#22c55e'} onBlur={e => e.target.style.borderColor = 'rgba(34,197,94,0.2)'} />
            <input style={inputStyle} placeholder="📱 Phone Number" type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} onFocus={e => e.target.style.borderColor = '#22c55e'} onBlur={e => e.target.style.borderColor = 'rgba(34,197,94,0.2)'} />
            <button onClick={handleNext} style={btnPrimary}
              onMouseEnter={e => e.target.style.transform = 'translateY(-2px)'}
              onMouseLeave={e => e.target.style.transform = 'translateY(0)'}>
              Next → Select Vehicle & Password
            </button>
          </div>
        )}

        {step === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Password */}
            <div style={{ position: 'relative' }}>
              <input style={{ ...inputStyle, paddingRight: 50 }} placeholder="🔒 Password (A-Z + a-z + 0-9)" type={showPass ? 'text' : 'password'} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} onFocus={e => e.target.style.borderColor = '#22c55e'} onBlur={e => e.target.style.borderColor = 'rgba(34,197,94,0.2)'} />
              <button onClick={() => setShowPass(!showPass)} style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 16 }}>{showPass ? '🙈' : '👁️'}</button>
            </div>
            <div style={{ position: 'relative' }}>
              <input style={{ ...inputStyle, paddingRight: 50 }} placeholder="🔒 Confirm Password" type={showConfirm ? 'text' : 'password'} value={form.confirmPassword} onChange={e => setForm({ ...form, confirmPassword: e.target.value })} onFocus={e => e.target.style.borderColor = '#22c55e'} onBlur={e => e.target.style.borderColor = 'rgba(34,197,94,0.2)'} />
              <button onClick={() => setShowConfirm(!showConfirm)} style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 16 }}>{showConfirm ? '🙈' : '👁️'}</button>
            </div>

            {/* Vehicle Types */}
            <div>
              <p style={{ fontWeight: 700, fontSize: 14, color: '#2d5a5a', marginBottom: 10 }}>🚙 Select Your Vehicle Type:</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {vehicleTypes.map(v => (
                  <label key={v} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderRadius: 12, border: `2px solid ${vehicles.includes(v) ? '#22c55e' : 'rgba(34,197,94,0.15)'}`, background: vehicles.includes(v) ? 'rgba(34,197,94,0.08)' : '#fff', cursor: 'pointer', transition: 'all 0.2s', fontSize: 13, fontWeight: 600 }}>
                    <input type="checkbox" checked={vehicles.includes(v)} onChange={() => handleVehicle(v)} style={{ accentColor: '#22c55e' }} />
                    {v}
                  </label>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setStep(1)} style={{ flex: 1, padding: '14px 0', background: 'transparent', border: '2px solid rgba(34,197,94,0.25)', borderRadius: 14, fontWeight: 700, fontSize: 14, cursor: 'pointer', color: '#2d5a5a', transition: 'all 0.2s' }}>← Back</button>
              <button onClick={handleSubmit} disabled={loading} style={{ ...btnPrimary, flex: 2 }}
                onMouseEnter={e => e.target.style.transform = 'translateY(-2px)'}
                onMouseLeave={e => e.target.style.transform = 'translateY(0)'}>
                {loading ? '⏳ Registering...' : '🚀 Register Now'}
              </button>
            </div>
          </div>
        )}

        <p style={{ textAlign: 'center', fontSize: 14, color: '#6b8a8a', marginTop: 24 }}>
          Already have an account?{' '}
          <span onClick={() => navigate('/driver/login')} style={{ color: '#22c55e', fontWeight: 700, cursor: 'pointer' }}>Login here</span>
        </p>
        <p style={{ textAlign: 'center', fontSize: 14, color: '#6b8a8a', marginTop: 8 }}>
          <span onClick={() => navigate('/')} style={{ color: '#3b82f6', fontWeight: 600, cursor: 'pointer' }}>← Back to Home</span>
        </p>
      </div>
    </div>
  )
}