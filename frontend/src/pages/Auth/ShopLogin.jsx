import { useState } from 'react'
import { signInWithEmailAndPassword, signInWithPopup, sendPasswordResetEmail, createUserWithEmailAndPassword } from 'firebase/auth'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { auth, db, googleProvider } from '../../firebase'
import { useNavigate } from 'react-router-dom'

const bikeServices = ['Puncture Repair', 'Engine Oil Change', 'Chain Repair', 'Battery Replacement', 'Brake Repair', 'Tyre Change']
const carServices = ['Engine Repair', 'AC Repair', 'Tyre Change', 'Battery Replacement', 'Oil Change', 'Brake Repair', 'Clutch Repair']
const lorryServices = ['Engine Overhaul', 'Tyre Change', 'Brake Repair', 'Fuel System Repair', 'Electrical Repair']
const busServices = ['Engine Repair', 'Tyre Change', 'Brake Repair', 'AC Repair', 'Body Repair']

export default function ShopAuth() {
  const navigate = useNavigate()
  const [isLogin, setIsLogin] = useState(true)
  const [form, setForm] = useState({ shopName: '', ownerName: '', email: '', phone: '', address: '', password: '', confirmPassword: '', otherServices: '' })
  const [services, setServices] = useState({ bike: [], car: [], lorry: [], bus: [] })
  const [showPass, setShowPass] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState('')
  const [resetMsg, setResetMsg] = useState('')
  const [showForgot, setShowForgot] = useState(false)
  const [forgotEmail, setForgotEmail] = useState('')
  const [forgotLoading, setForgotLoading] = useState(false)

  const switchMode = (toLogin) => {
    setError(''); setResetMsg(''); setStep(1); setShowForgot(false)
    setForm({ shopName: '', ownerName: '', email: '', phone: '', address: '', password: '', confirmPassword: '', otherServices: '' })
    setServices({ bike: [], car: [], lorry: [], bus: [] })
    setIsLogin(toLogin)
  }

  const toggleService = (cat, s) => setServices(p => ({
    ...p, [cat]: p[cat].includes(s) ? p[cat].filter(x => x !== s) : [...p[cat], s]
  }))

  const validatePassword = (p) => /[A-Z]/.test(p) && /[a-z]/.test(p) && /[0-9]/.test(p) && p.length >= 8

  const handleGoogle = async () => {
    setError(''); setGoogleLoading(true)
    try {
      const result = await signInWithPopup(auth, googleProvider)
      const user = result.user
      const docSnap = await getDoc(doc(db, 'shops', user.uid))
      if (!docSnap.exists()) {
        await setDoc(doc(db, 'shops', user.uid), {
          uid: user.uid, shopName: user.displayName, ownerName: user.displayName,
          email: user.email, phone: '', address: '', services: { bike: [], car: [], lorry: [], bus: [] },
          role: 'shop', photoURL: user.photoURL, isActive: true, createdAt: new Date().toISOString()
        })
      }
      navigate('/shop/dashboard')
    } catch { setError('Google sign-in failed!') }
    setGoogleLoading(false)
  }

  const handleLogin = async () => {
    setError('')
    if (!form.email || !form.password) return setError('Please fill all fields!')
    setLoading(true)
    try {
      const userCred = await signInWithEmailAndPassword(auth, form.email, form.password)
      const docSnap = await getDoc(doc(db, 'shops', userCred.user.uid))
      if (docSnap.exists()) navigate('/shop/dashboard')
      else setError('No shop account found! Please register.')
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

  const handleRegister = async () => {
    setError('')
    if (!validatePassword(form.password)) return setError('Password needs 8+ chars, uppercase, lowercase & number!')
    if (form.password !== form.confirmPassword) return setError('Passwords do not match!')
    if (!form.address) return setError('Please enter shop address!')
    setLoading(true)
    try {
      const userCred = await createUserWithEmailAndPassword(auth, form.email, form.password)
      await setDoc(doc(db, 'shops', userCred.user.uid), {
        uid: userCred.user.uid, shopName: form.shopName, ownerName: form.ownerName,
        email: form.email, phone: form.phone, address: form.address,
        services, otherServices: form.otherServices, role: 'shop',
        isActive: true, createdAt: new Date().toISOString()
      })
      navigate('/shop/dashboard')
    } catch (err) { setError(err.message) }
    setLoading(false)
  }

  const inp = {
    width: '100%', padding: '12px 16px', borderRadius: 12,
    border: '1.5px solid #e2eded', background: '#f8fffe',
    fontSize: 13, outline: 'none', boxSizing: 'border-box', transition: 'border 0.2s'
  }

  const btnPrimary = {
    width: '100%', padding: '13px 0',
    background: 'linear-gradient(to right,#22c55e,#3b82f6)',
    color: '#fff', border: 'none', borderRadius: 13,
    fontWeight: 700, fontSize: 14, cursor: 'pointer',
    boxShadow: '0 8px 24px rgba(34,197,94,0.25)', transition: 'all 0.3s'
  }

  const ServiceSection = ({ title, emoji, cat, list }) => (
    <div style={{ marginBottom: 10 }}>
      <p style={{ fontWeight: 700, fontSize: 11, color: '#2d5a5a', marginBottom: 6 }}>{emoji} {title}:</p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
        {list.map(s => (
          <label key={s} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 10px', borderRadius: 8, border: `1.5px solid ${services[cat].includes(s) ? '#22c55e' : '#e2eded'}`, background: services[cat].includes(s) ? 'rgba(34,197,94,0.06)' : '#fff', cursor: 'pointer', fontSize: 11, fontWeight: 600, transition: 'all 0.2s' }}>
            <input type="checkbox" checked={services[cat].includes(s)} onChange={() => toggleService(cat, s)} style={{ accentColor: '#22c55e' }} />
            {s}
          </label>
        ))}
      </div>
    </div>
  )

  return (
    <div style={{ minHeight: '100vh', background: '#DFF1F1', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, overflow: 'hidden', position: 'relative' }}>
      <div style={{ position: 'absolute', top: '5%', left: '5%', width: 450, height: 450, borderRadius: '50%', background: 'radial-gradient(circle,rgba(34,197,94,0.12),transparent 70%)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: '5%', right: '5%', width: 450, height: 450, borderRadius: '50%', background: 'radial-gradient(circle,rgba(59,130,246,0.1),transparent 70%)', pointerEvents: 'none' }} />

      <style>{`
        @keyframes slideLeft { from { opacity:0; transform:translateX(50px); } to { opacity:1; transform:translateX(0); } }
        @keyframes slideRight { from { opacity:0; transform:translateX(-50px); } to { opacity:1; transform:translateX(0); } }
        @keyframes fadeIn { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
        .slide-left { animation: slideLeft 0.45s cubic-bezier(0.22,1,0.36,1) forwards; }
        .slide-right { animation: slideRight 0.45s cubic-bezier(0.22,1,0.36,1) forwards; }
        .fade-in { animation: fadeIn 0.3s ease forwards; }
      `}</style>

      {/* FORGOT PASSWORD MODAL */}
      {showForgot && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }} onClick={() => setShowForgot(false)}>
          <div className="fade-in" style={{ background: '#fff', borderRadius: 24, padding: '40px 36px', width: '100%', maxWidth: 420, boxShadow: '0 24px 60px rgba(0,0,0,0.2)' }} onClick={e => e.stopPropagation()}>
            <div style={{ textAlign: 'center', marginBottom: 24 }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>🔑</div>
              <h2 style={{ fontSize: 22, fontWeight: 900, color: '#1a2a2a', marginBottom: 6 }}>Forgot Password?</h2>
              <p style={{ color: '#8a9a9a', fontSize: 14 }}>Enter your email to receive a reset link.</p>
            </div>
            {error && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', padding: '10px 14px', borderRadius: 11, fontSize: 13, marginBottom: 14 }}>⚠️ {error}</div>}
            <input style={{ ...inp, marginBottom: 14, padding: '13px 18px', fontSize: 14 }}
              placeholder="📧 Your Email Address" type="email"
              value={forgotEmail} onChange={e => setForgotEmail(e.target.value)}
              onFocus={e => e.target.style.borderColor = '#22c55e'}
              onBlur={e => e.target.style.borderColor = '#e2eded'} />
            <button onClick={handleForgot} disabled={forgotLoading} style={{ ...btnPrimary, marginBottom: 12 }}
              onMouseEnter={e => { e.target.style.transform = 'translateY(-2px)'; e.target.style.boxShadow = '0 12px 28px rgba(34,197,94,0.35)' }}
              onMouseLeave={e => { e.target.style.transform = 'translateY(0)'; e.target.style.boxShadow = '0 8px 24px rgba(34,197,94,0.25)' }}>
              {forgotLoading ? '⏳ Sending...' : '📨 Send Reset Link'}
            </button>
            <button onClick={() => { setShowForgot(false); setError('') }}
              style={{ width: '100%', padding: '13px 0', background: 'transparent', border: '1.5px solid #e2eded', borderRadius: 13, fontWeight: 600, fontSize: 14, cursor: 'pointer', color: '#8a9a9a' }}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <div style={{ width: '100%', maxWidth: 960, borderRadius: 28, overflow: 'hidden', boxShadow: '0 32px 80px rgba(0,0,0,0.13)', display: 'flex', minHeight: 600, background: '#fff', position: 'relative' }}>

        {/* SLIDING PANEL */}
        <div style={{
          position: 'absolute', top: 0, bottom: 0, width: '38%',
          background: 'linear-gradient(145deg,#3b82f6 0%,#14b8a6 45%,#22c55e 100%)',
          transition: 'left 0.65s cubic-bezier(0.77,0,0.18,1)',
          left: isLogin ? '0%' : '62%',
          zIndex: 10,
          borderRadius: isLogin ? '28px 0 0 28px' : '0 28px 28px 0',
          display: 'flex', flexDirection: 'column', justifyContent: 'center',
          padding: '48px 34px', overflow: 'hidden'
        }}>
          <div style={{ position: 'absolute', top: -50, right: -50, width: 200, height: 200, borderRadius: '50%', background: 'rgba(255,255,255,0.07)' }} />
          <div style={{ position: 'absolute', bottom: -40, left: -40, width: 170, height: 170, borderRadius: '50%', background: 'rgba(255,255,255,0.06)' }} />

          <div style={{ width: 52, height: 52, borderRadius: 16, background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, marginBottom: 24 }}>🔧</div>
          <h2 style={{ color: '#fff', fontSize: 26, fontWeight: 900, marginBottom: 10, lineHeight: 1.2, whiteSpace: 'pre-line' }}>
            {isLogin ? 'Welcome\nBack! 🔧' : 'Join\nRoadRescue! 🚀'}
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 13, lineHeight: 1.7, marginBottom: 32, maxWidth: 190 }}>
            {isLogin ? 'New shop? Register to start receiving customers from nearby drivers!' : 'Already registered? Sign in to manage your shop!'}
          </p>
          <button onClick={() => switchMode(!isLogin)}
            style={{ padding: '11px 24px', background: 'rgba(255,255,255,0.15)', border: '2px solid rgba(255,255,255,0.7)', borderRadius: 12, color: '#fff', fontWeight: 800, fontSize: 13, cursor: 'pointer', width: 'fit-content', letterSpacing: 1, transition: 'all 0.3s' }}
            onMouseEnter={e => { e.target.style.background = 'rgba(255,255,255,0.28)'; e.target.style.transform = 'translateY(-2px)' }}
            onMouseLeave={e => { e.target.style.background = 'rgba(255,255,255,0.15)'; e.target.style.transform = 'translateY(0)' }}>
            {isLogin ? 'REGISTER →' : '← SIGN IN'}
          </button>
        </div>

        {/* LOGIN FORM */}
        <div className={isLogin ? 'slide-right' : ''} style={{ position: 'absolute', left: '38%', right: 0, top: 0, bottom: 0, padding: '44px 44px', display: 'flex', flexDirection: 'column', justifyContent: 'center', opacity: isLogin ? 1 : 0, pointerEvents: isLogin ? 'all' : 'none', transition: 'opacity 0.3s', overflowY: 'auto' }}>
          <h1 style={{ fontSize: 26, fontWeight: 900, color: '#1a2a2a', marginBottom: 4 }}>Shop Login</h1>
          <p style={{ color: '#8a9a9a', fontSize: 13, marginBottom: 22 }}>Sign in to manage your shop.</p>

          {error && isLogin && !showForgot && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', padding: '10px 14px', borderRadius: 11, fontSize: 12, marginBottom: 14 }}>⚠️ {error}</div>}
          {resetMsg && <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#16a34a', padding: '10px 14px', borderRadius: 11, fontSize: 12, marginBottom: 14 }}>✅ {resetMsg}</div>}

          <button onClick={handleGoogle} disabled={googleLoading}
            style={{ width: '100%', padding: '12px 0', background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 13, fontWeight: 700, fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, boxShadow: '0 2px 8px rgba(0,0,0,0.05)', transition: 'all 0.25s', marginBottom: 16 }}
            onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.1)'; e.currentTarget.style.transform = 'translateY(-1px)' }}
            onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.05)'; e.currentTarget.style.transform = 'translateY(0)' }}>
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="G" style={{ width: 20, height: 20 }} />
            {googleLoading ? 'Signing in...' : 'Continue with Google'}
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <div style={{ flex: 1, height: 1, background: '#e8f0f0' }} />
            <span style={{ color: '#a0b5b5', fontSize: 11 }}>or with email</span>
            <div style={{ flex: 1, height: 1, background: '#e8f0f0' }} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 8 }}>
            <input style={{ ...inp, padding: '13px 18px', fontSize: 14 }} placeholder="📧 Email Address" type="email" value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
              onFocus={e => e.target.style.borderColor = '#22c55e'}
              onBlur={e => e.target.style.borderColor = '#e2eded'} />
            <div style={{ position: 'relative' }}>
              <input style={{ ...inp, padding: '13px 46px 13px 18px', fontSize: 14 }} placeholder="🔒 Password" type={showPass ? 'text' : 'password'} value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })}
                onFocus={e => e.target.style.borderColor = '#22c55e'}
                onBlur={e => e.target.style.borderColor = '#e2eded'} />
              <button onClick={() => setShowPass(!showPass)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 15 }}>{showPass ? '🙈' : '👁️'}</button>
            </div>
          </div>

          <div style={{ textAlign: 'right', marginBottom: 18 }}>
            <span onClick={() => { setError(''); setShowForgot(true) }} style={{ color: '#3b82f6', fontSize: 12, fontWeight: 600, cursor: 'pointer', textDecoration: 'underline' }}>Forgot Password?</span>
          </div>

          <button onClick={handleLogin} disabled={loading} style={btnPrimary}
            onMouseEnter={e => { e.target.style.transform = 'translateY(-2px)'; e.target.style.boxShadow = '0 12px 28px rgba(34,197,94,0.35)' }}
            onMouseLeave={e => { e.target.style.transform = 'translateY(0)'; e.target.style.boxShadow = '0 8px 24px rgba(34,197,94,0.25)' }}>
            {loading ? '⏳ Signing in...' : '🚀 Sign In'}
          </button>

          <p style={{ textAlign: 'center', fontSize: 12, marginTop: 14 }}>
            <span onClick={() => navigate('/')} style={{ color: '#3b82f6', fontWeight: 600, cursor: 'pointer' }}>← Back to Home</span>
          </p>
        </div>

        {/* REGISTER FORM */}
        <div className={!isLogin ? 'slide-left' : ''} style={{ position: 'absolute', left: 0, width: '62%', top: 0, bottom: 0, padding: '28px 36px', display: 'flex', flexDirection: 'column', justifyContent: 'center', opacity: !isLogin ? 1 : 0, pointerEvents: !isLogin ? 'all' : 'none', transition: 'opacity 0.3s', overflowY: 'auto' }}>

          <h1 style={{ fontSize: 22, fontWeight: 900, color: '#1a2a2a', marginBottom: 2 }}>
            {step === 1 ? 'Register Shop' : step === 2 ? 'Select Services' : 'Password & Address'}
          </h1>
          <p style={{ color: '#8a9a9a', fontSize: 12, marginBottom: 12 }}>Step {step} of 3</p>

          <div style={{ display: 'flex', gap: 5, marginBottom: 16 }}>
            {[1, 2, 3].map(s => (
              <div key={s} style={{ height: 4, flex: 1, borderRadius: 10, background: step >= s ? 'linear-gradient(to right,#22c55e,#3b82f6)' : '#e2eded', transition: 'all 0.4s' }} />
            ))}
          </div>

          {error && !isLogin && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', padding: '8px 12px', borderRadius: 10, fontSize: 12, marginBottom: 10 }}>⚠️ {error}</div>}

          {step === 1 && (
            <>
              <button onClick={handleGoogle} disabled={googleLoading}
                style={{ width: '100%', padding: '11px 0', background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 12, fontWeight: 700, fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, boxShadow: '0 2px 8px rgba(0,0,0,0.05)', transition: 'all 0.25s', marginBottom: 12 }}
                onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.1)'; e.currentTarget.style.transform = 'translateY(-1px)' }}
                onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.05)'; e.currentTarget.style.transform = 'translateY(0)' }}>
                <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="G" style={{ width: 18, height: 18 }} />
                {googleLoading ? 'Please wait...' : 'Register with Google'}
              </button>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <div style={{ flex: 1, height: 1, background: '#e8f0f0' }} />
                <span style={{ color: '#a0b5b5', fontSize: 11 }}>or with email</span>
                <div style={{ flex: 1, height: 1, background: '#e8f0f0' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <input style={inp} placeholder="🏪 Shop Name" value={form.shopName} onChange={e => setForm({ ...form, shopName: e.target.value })} onFocus={e => e.target.style.borderColor = '#22c55e'} onBlur={e => e.target.style.borderColor = '#e2eded'} />
                <input style={inp} placeholder="👤 Owner Name" value={form.ownerName} onChange={e => setForm({ ...form, ownerName: e.target.value })} onFocus={e => e.target.style.borderColor = '#22c55e'} onBlur={e => e.target.style.borderColor = '#e2eded'} />
                <input style={inp} placeholder="📧 Email" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} onFocus={e => e.target.style.borderColor = '#22c55e'} onBlur={e => e.target.style.borderColor = '#e2eded'} />
                <input style={inp} placeholder="📱 Phone" type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} onFocus={e => e.target.style.borderColor = '#22c55e'} onBlur={e => e.target.style.borderColor = '#e2eded'} />
              </div>
              <button onClick={() => { setError(''); if (!form.shopName || !form.ownerName || !form.email || !form.phone) return setError('Please fill all fields!'); setStep(2) }}
                style={{ width: '100%', padding: '12px 0', background: 'linear-gradient(to right,#22c55e,#3b82f6)', color: '#fff', border: 'none', borderRadius: 12, fontWeight: 700, fontSize: 14, cursor: 'pointer', marginTop: 10, transition: 'all 0.3s' }}
                onMouseEnter={e => { e.target.style.transform = 'translateY(-2px)'; e.target.style.boxShadow = '0 8px 24px rgba(34,197,94,0.3)' }}
                onMouseLeave={e => { e.target.style.transform = 'translateY(0)'; e.target.style.boxShadow = 'none' }}>
                Continue →
              </button>
            </>
          )}

          {step === 2 && (
            <div style={{ overflowY: 'auto', maxHeight: 380 }}>
              <ServiceSection title="Bike Services" emoji="🏍️" cat="bike" list={bikeServices} />
              <ServiceSection title="Car Services" emoji="🚗" cat="car" list={carServices} />
              <ServiceSection title="Lorry/Truck" emoji="🚛" cat="lorry" list={lorryServices} />
              <ServiceSection title="Bus Services" emoji="🚌" cat="bus" list={busServices} />
              <div style={{ display: 'flex', gap: 8, marginTop: 10, position: 'sticky', bottom: 0, background: '#fff', paddingTop: 8 }}>
                <button onClick={() => setStep(1)} style={{ flex: 1, padding: '11px 0', background: 'transparent', border: '1.5px solid #e2eded', borderRadius: 12, fontWeight: 700, fontSize: 13, cursor: 'pointer', color: '#5a7a7a' }}>← Back</button>
                <button onClick={() => setStep(3)} style={{ flex: 2, padding: '11px 0', background: 'linear-gradient(to right,#22c55e,#3b82f6)', color: '#fff', border: 'none', borderRadius: 12, fontWeight: 700, fontSize: 13, cursor: 'pointer', transition: 'all 0.3s' }}
                  onMouseEnter={e => { e.target.style.transform = 'translateY(-2px)' }}
                  onMouseLeave={e => { e.target.style.transform = 'translateY(0)' }}>
                  Continue →
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input style={inp} placeholder="📍 Shop Full Address" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} onFocus={e => e.target.style.borderColor = '#22c55e'} onBlur={e => e.target.style.borderColor = '#e2eded'} />
              <div style={{ position: 'relative' }}>
                <input style={{ ...inp, paddingRight: 44 }} placeholder="🔒 Password (A-Z + a-z + 0-9)" type={showPass ? 'text' : 'password'} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} onFocus={e => e.target.style.borderColor = '#22c55e'} onBlur={e => e.target.style.borderColor = '#e2eded'} />
                <button onClick={() => setShowPass(!showPass)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 14 }}>{showPass ? '🙈' : '👁️'}</button>
              </div>
              <div style={{ position: 'relative' }}>
                <input style={{ ...inp, paddingRight: 44 }} placeholder="🔒 Confirm Password" type={showConfirm ? 'text' : 'password'} value={form.confirmPassword} onChange={e => setForm({ ...form, confirmPassword: e.target.value })} onFocus={e => e.target.style.borderColor = '#22c55e'} onBlur={e => e.target.style.borderColor = '#e2eded'} />
                <button onClick={() => setShowConfirm(!showConfirm)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 14 }}>{showConfirm ? '🙈' : '👁️'}</button>
              </div>
              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '7px 12px', fontSize: 11, color: '#15803d' }}>
                💡 8+ characters, 1 uppercase, 1 lowercase, 1 number
              </div>
              <textarea style={{ ...inp, resize: 'none', height: 60 }} placeholder="➕ Other services (optional)" value={form.otherServices} onChange={e => setForm({ ...form, otherServices: e.target.value })} onFocus={e => e.target.style.borderColor = '#22c55e'} onBlur={e => e.target.style.borderColor = '#e2eded'} />
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => setStep(2)} style={{ flex: 1, padding: '11px 0', background: 'transparent', border: '1.5px solid #e2eded', borderRadius: 12, fontWeight: 700, fontSize: 13, cursor: 'pointer', color: '#5a7a7a' }}>← Back</button>
                <button onClick={handleRegister} disabled={loading} style={{ flex: 2, padding: '11px 0', background: 'linear-gradient(to right,#22c55e,#3b82f6)', color: '#fff', border: 'none', borderRadius: 12, fontWeight: 700, fontSize: 13, cursor: 'pointer', transition: 'all 0.3s' }}
                  onMouseEnter={e => { e.target.style.transform = 'translateY(-2px)'; e.target.style.boxShadow = '0 8px 24px rgba(34,197,94,0.3)' }}
                  onMouseLeave={e => { e.target.style.transform = 'translateY(0)'; e.target.style.boxShadow = 'none' }}>
                  {loading ? '⏳ Registering...' : '🚀 Register Shop'}
                </button>
              </div>
            </div>
          )}

          <p style={{ textAlign: 'center', fontSize: 12, marginTop: 12 }}>
            <span onClick={() => navigate('/')} style={{ color: '#3b82f6', fontWeight: 600, cursor: 'pointer' }}>← Back to Home</span>
          </p>
        </div>
      </div>
    </div>
  )
}