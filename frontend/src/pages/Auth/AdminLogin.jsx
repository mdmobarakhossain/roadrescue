import { useState } from 'react'
import { signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth'
import { auth } from '../../firebase'
import { useNavigate } from 'react-router-dom'

const ADMIN_EMAIL = 'mdmobarakhossain003@gmail.com' // তোমার Gmail দাও

export default function AdminLogin() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [resetMsg, setResetMsg] = useState('')
  const [showForgot, setShowForgot] = useState(false)
  const [forgotEmail, setForgotEmail] = useState('')
  const [forgotLoading, setForgotLoading] = useState(false)

  const handleLogin = async () => {
    setError('')
    if (!form.email || !form.password) return setError('Please fill all fields!')
    if (form.email !== ADMIN_EMAIL) return setError('Access denied! Not an admin account.')
    setLoading(true)
    try {
      await signInWithEmailAndPassword(auth, form.email, form.password)
      navigate('/admin/dashboard')
    } catch { setError('Invalid email or password!') }
    setLoading(false)
  }

  const handleForgot = async () => {
    setError('')
    if (!forgotEmail) return setError('Please enter your email!')
    setForgotLoading(true)
    try {
      await sendPasswordResetEmail(auth, forgotEmail)
      setResetMsg('✅ Password reset email sent!')
      setShowForgot(false)
      setForgotEmail('')
    } catch { setError('Failed to send reset email.') }
    setForgotLoading(false)
  }

  const inp = {
    width: '100%', padding: '14px 18px', borderRadius: 14,
    border: '1.5px solid #e2eded', background: '#f8fffe',
    fontSize: 15, outline: 'none', boxSizing: 'border-box', transition: 'border 0.2s'
  }

  return (
    <div style={{ minHeight: '100vh', background: '#DFF1F1', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: '5%', left: '5%', width: 450, height: 450, borderRadius: '50%', background: 'radial-gradient(circle,rgba(168,85,247,0.1),transparent 70%)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: '5%', right: '5%', width: 450, height: 450, borderRadius: '50%', background: 'radial-gradient(circle,rgba(99,102,241,0.1),transparent 70%)', pointerEvents: 'none' }} />

      <style>{`
        @keyframes fadeIn { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
        @keyframes slideUp { from { opacity:0; transform:translateY(30px); } to { opacity:1; transform:translateY(0); } }
        .fade-in { animation: fadeIn 0.3s ease forwards; }
        .slide-up { animation: slideUp 0.5s cubic-bezier(0.22,1,0.36,1) forwards; }
      `}</style>

      {/* FORGOT MODAL */}
      {showForgot && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }} onClick={() => setShowForgot(false)}>
          <div className="fade-in" style={{ background: '#fff', borderRadius: 24, padding: '40px 36px', width: '100%', maxWidth: 420, boxShadow: '0 24px 60px rgba(0,0,0,0.2)' }} onClick={e => e.stopPropagation()}>
            <div style={{ textAlign: 'center', marginBottom: 24 }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>🔑</div>
              <h2 style={{ fontSize: 22, fontWeight: 900, color: '#1a2a2a', marginBottom: 6 }}>Forgot Password?</h2>
              <p style={{ color: '#8a9a9a', fontSize: 14 }}>Enter admin email to receive reset link.</p>
            </div>
            {error && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', padding: '10px 14px', borderRadius: 11, fontSize: 13, marginBottom: 14 }}>⚠️ {error}</div>}
            <input style={{ ...inp, marginBottom: 14 }} placeholder="📧 Admin Email" type="email"
              value={forgotEmail} onChange={e => setForgotEmail(e.target.value)}
              onFocus={e => e.target.style.borderColor = '#a855f7'}
              onBlur={e => e.target.style.borderColor = '#e2eded'} />
            <button onClick={handleForgot} disabled={forgotLoading}
              style={{ width: '100%', padding: '14px 0', background: 'linear-gradient(to right,#a855f7,#6366f1)', color: '#fff', border: 'none', borderRadius: 13, fontWeight: 700, fontSize: 14, cursor: 'pointer', marginBottom: 12, transition: 'all 0.3s' }}>
              {forgotLoading ? '⏳ Sending...' : '📨 Send Reset Link'}
            </button>
            <button onClick={() => { setShowForgot(false); setError('') }}
              style={{ width: '100%', padding: '13px 0', background: 'transparent', border: '1.5px solid #e2eded', borderRadius: 13, fontWeight: 600, fontSize: 14, cursor: 'pointer', color: '#8a9a9a' }}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="slide-up" style={{ width: '100%', maxWidth: 900, borderRadius: 28, overflow: 'hidden', boxShadow: '0 32px 80px rgba(0,0,0,0.13)', display: 'flex', minHeight: 520, background: '#fff' }}>

        {/* LEFT PANEL */}
        <div style={{ flex: 1, background: 'linear-gradient(145deg,#7c3aed 0%,#a855f7 40%,#6366f1 100%)', padding: '52px 44px', display: 'flex', flexDirection: 'column', justifyContent: 'center', position: 'relative', overflow: 'hidden', minWidth: 280 }}>
          <div style={{ position: 'absolute', top: -60, right: -60, width: 240, height: 240, borderRadius: '50%', background: 'rgba(255,255,255,0.07)' }} />
          <div style={{ position: 'absolute', bottom: -40, left: -40, width: 180, height: 180, borderRadius: '50%', background: 'rgba(255,255,255,0.06)' }} />
          <div style={{ position: 'absolute', top: '50%', right: 30, width: 100, height: 100, borderRadius: '50%', background: 'rgba(255,255,255,0.05)' }} />

          <div style={{ width: 60, height: 60, borderRadius: 20, background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, marginBottom: 28, backdropFilter: 'blur(10px)' }}>👨‍💼</div>
          <h2 style={{ color: '#fff', fontSize: 32, fontWeight: 900, marginBottom: 14, lineHeight: 1.2 }}>Admin<br />Portal 🔐</h2>
          <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 14, lineHeight: 1.7, marginBottom: 24, maxWidth: 220 }}>Restricted access for platform administrators only.</p>

          <div style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 14, padding: '14px 18px', backdropFilter: 'blur(10px)' }}>
            <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: 12, fontWeight: 600, marginBottom: 8 }}>🛡️ Admin Access Only</p>
            <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12, lineHeight: 1.6 }}>This portal is exclusively for RoadRescue platform administrators.</p>
          </div>

          <div style={{ marginTop: 28, display: 'flex', gap: 8 }}>
            {['📊', '👥', '💬', '🗺️'].map((icon, i) => (
              <div key={i} style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>{icon}</div>
            ))}
          </div>
        </div>

        {/* RIGHT PANEL */}
        <div style={{ flex: 1.2, padding: '52px 52px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ marginBottom: 32 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '6px 14px', borderRadius: 100, background: 'rgba(168,85,247,0.08)', border: '1px solid rgba(168,85,247,0.2)', marginBottom: 16 }}>
              <span style={{ fontSize: 12 }}>🔒</span>
              <span style={{ color: '#9333ea', fontSize: 12, fontWeight: 700 }}>Secure Admin Access</span>
            </div>
            <h1 style={{ fontSize: 28, fontWeight: 900, color: '#1a2a2a', marginBottom: 6 }}>Welcome, Admin!</h1>
            <p style={{ color: '#8a9a9a', fontSize: 14 }}>Sign in to manage the RoadRescue platform.</p>
          </div>

          {error && !showForgot && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', padding: '11px 16px', borderRadius: 12, fontSize: 13, marginBottom: 18 }}>⚠️ {error}</div>}
          {resetMsg && <div style={{ background: '#faf5ff', border: '1px solid #e9d5ff', color: '#9333ea', padding: '11px 16px', borderRadius: 12, fontSize: 13, marginBottom: 18 }}>✅ {resetMsg}</div>}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 10 }}>
            <input style={inp} placeholder="📧 Admin Email" type="email" value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
              onFocus={e => e.target.style.borderColor = '#a855f7'}
              onBlur={e => e.target.style.borderColor = '#e2eded'} />
            <div style={{ position: 'relative' }}>
              <input style={{ ...inp, paddingRight: 50 }} placeholder="🔒 Password" type={showPass ? 'text' : 'password'} value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })}
                onFocus={e => e.target.style.borderColor = '#a855f7'}
                onBlur={e => e.target.style.borderColor = '#e2eded'} />
              <button onClick={() => setShowPass(!showPass)} style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 16 }}>{showPass ? '🙈' : '👁️'}</button>
            </div>
          </div>

          <div style={{ textAlign: 'right', marginBottom: 24 }}>
            <span onClick={() => { setError(''); setShowForgot(true) }} style={{ color: '#a855f7', fontSize: 13, fontWeight: 600, cursor: 'pointer', textDecoration: 'underline' }}>Forgot Password?</span>
          </div>

          <button onClick={handleLogin} disabled={loading}
            style={{ width: '100%', padding: '15px 0', background: 'linear-gradient(to right,#7c3aed,#6366f1)', color: '#fff', border: 'none', borderRadius: 14, fontWeight: 700, fontSize: 15, cursor: 'pointer', boxShadow: '0 8px 24px rgba(124,58,237,0.3)', transition: 'all 0.3s', marginBottom: 20 }}
            onMouseEnter={e => { e.target.style.transform = 'translateY(-2px)'; e.target.style.boxShadow = '0 12px 32px rgba(124,58,237,0.4)' }}
            onMouseLeave={e => { e.target.style.transform = 'translateY(0)'; e.target.style.boxShadow = '0 8px 24px rgba(124,58,237,0.3)' }}>
            {loading ? '⏳ Signing in...' : '🔐 Admin Sign In'}
          </button>

          <button onClick={() => navigate('/')}
            style={{ width: '100%', padding: '13px 0', background: 'transparent', border: '1.5px solid #e2eded', borderRadius: 14, fontWeight: 600, fontSize: 14, cursor: 'pointer', color: '#8a9a9a', transition: 'all 0.2s' }}
            onMouseEnter={e => { e.target.style.borderColor = '#a855f7'; e.target.style.color = '#a855f7' }}
            onMouseLeave={e => { e.target.style.borderColor = '#e2eded'; e.target.style.color = '#8a9a9a' }}>
            ← Back to Home
          </button>
        </div>
      </div>
    </div>
  )
}