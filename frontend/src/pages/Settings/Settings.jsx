import { useState, useEffect } from 'react'
import { doc, getDoc, updateDoc, deleteDoc } from 'firebase/firestore'
import { auth, db } from '../../firebase'
import { signOut, deleteUser, updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth'
import { useNavigate, useParams } from 'react-router-dom'

export default function Settings() {
  const navigate = useNavigate()
  const { role } = useParams()
  const [userData, setUserData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [darkMode, setDarkMode] = useState(false)
  const [activeTab, setActiveTab] = useState('profile')
  const [editForm, setEditForm] = useState({})
  const [passwordForm, setPasswordForm] = useState({ current: '', newPass: '', confirm: '' })
  const [showPass, setShowPass] = useState({ current: false, new: false, confirm: false })
  const [updateMsg, setUpdateMsg] = useState('')
  const [error, setError] = useState('')
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')

  const dk = darkMode
  const bg = dk ? '#0d1117' : '#DFF1F1'
  const card = dk ? 'rgba(22,32,48,0.95)' : 'rgba(255,255,255,0.95)'
  const border = dk ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.9)'
  const muted = dk ? '#8b9ab0' : '#6b8a8a'
  const text = dk ? '#e8f0fe' : '#1a2a2a'

  const collection = role === 'shop' ? 'shops' : 'drivers'
  const dashboardPath = role === 'shop' ? '/shop/dashboard' : role === 'admin' ? '/admin/dashboard' : '/driver/dashboard'

  useEffect(() => {
    const fetchData = async () => {
      const user = auth.currentUser
      if (!user) return navigate('/')
      if (role !== 'admin') {
        const snap = await getDoc(doc(db, collection, user.uid))
        if (snap.exists()) {
          setUserData(snap.data())
          setEditForm(snap.data())
        }
      } else {
        setUserData({ name: 'Admin', email: user.email, role: 'admin' })
        setEditForm({ name: 'Admin', email: user.email })
      }
      setLoading(false)
    }
    fetchData()
  }, [])

  const handleUpdate = async () => {
    setError(''); setUpdateMsg('')
    const user = auth.currentUser
    if (!user) return
    try {
      if (role !== 'admin') {
        await updateDoc(doc(db, collection, user.uid), editForm)
      }
      setUserData(editForm)
      setUpdateMsg('✅ Profile updated successfully!')
      setTimeout(() => setUpdateMsg(''), 3000)
    } catch { setError('Failed to update profile.') }
  }

  const handleChangePassword = async () => {
    setError(''); setUpdateMsg('')
    if (!passwordForm.newPass || !passwordForm.current) return setError('Please fill all fields!')
    if (passwordForm.newPass !== passwordForm.confirm) return setError('New passwords do not match!')
    if (passwordForm.newPass.length < 8) return setError('Password must be at least 8 characters!')
    try {
      const user = auth.currentUser
      const credential = EmailAuthProvider.credential(user.email, passwordForm.current)
      await reauthenticateWithCredential(user, credential)
      await updatePassword(user, passwordForm.newPass)
      setUpdateMsg('✅ Password changed successfully!')
      setPasswordForm({ current: '', newPass: '', confirm: '' })
      setTimeout(() => setUpdateMsg(''), 3000)
    } catch { setError('Current password is incorrect!') }
  }

  const handleDeleteAccount = async () => {
    const user = auth.currentUser
    if (!user) return
    try {
      if (role !== 'admin') {
        const credential = EmailAuthProvider.credential(user.email, deletePassword)
        await reauthenticateWithCredential(user, credential)
        await deleteDoc(doc(db, collection, user.uid))
      }
      await deleteUser(user)
      navigate('/')
    } catch { setError('Incorrect password. Please try again.') }
  }

  const handleLogout = async () => {
    await signOut(auth)
    navigate('/')
  }

  if (loading) return (
    <div style={{ minHeight: '100vh', background: '#DFF1F1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <p style={{ fontSize: 18, fontWeight: 700, color: '#2d5a5a' }}>Loading...</p>
    </div>
  )

  const inp = {
    width: '100%', padding: '13px 18px', borderRadius: 13,
    border: `1.5px solid ${dk ? 'rgba(255,255,255,0.1)' : '#e2eded'}`,
    background: dk ? 'rgba(255,255,255,0.05)' : '#f8fffe',
    color: text, fontSize: 14, outline: 'none', boxSizing: 'border-box', transition: 'border 0.2s'
  }

  const tabs = [
    { id: 'profile', icon: '👤', label: 'Profile' },
    { id: 'password', icon: '🔒', label: 'Password' },
    { id: 'danger', icon: '⚠️', label: 'Danger Zone' },
  ]

  return (
    <div style={{ minHeight: '100vh', background: bg, color: text, transition: 'all 0.3s', fontFamily: 'sans-serif' }}>

      {/* DELETE CONFIRM MODAL */}
      {showDeleteConfirm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <div style={{ background: '#fff', borderRadius: 24, padding: '40px 36px', maxWidth: 420, width: '100%', textAlign: 'center' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>⚠️</div>
            <h2 style={{ fontSize: 22, fontWeight: 900, color: '#1a2a2a', marginBottom: 8 }}>Delete Account?</h2>
            <p style={{ color: '#6b8a8a', fontSize: 14, marginBottom: 20 }}>This is permanent and cannot be undone!</p>
            {error && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', padding: '10px', borderRadius: 10, fontSize: 13, marginBottom: 14 }}>⚠️ {error}</div>}
            {role !== 'admin' && (
              <input style={{ ...inp, marginBottom: 16, textAlign: 'center' }}
                type="password" placeholder="Enter your password to confirm"
                value={deletePassword} onChange={e => setDeletePassword(e.target.value)} />
            )}
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => { setShowDeleteConfirm(false); setError(''); setDeletePassword('') }}
                style={{ flex: 1, padding: '13px 0', background: 'transparent', border: '1.5px solid #e2eded', borderRadius: 13, fontWeight: 700, cursor: 'pointer', color: '#6b8a8a' }}>Cancel</button>
              <button onClick={handleDeleteAccount}
                style={{ flex: 1, padding: '13px 0', background: '#ef4444', color: '#fff', border: 'none', borderRadius: 13, fontWeight: 700, cursor: 'pointer' }}>
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NAVBAR */}
      <nav style={{ position: 'sticky', top: 0, zIndex: 40, background: dk ? 'rgba(13,17,23,0.95)' : 'rgba(255,255,255,0.95)', backdropFilter: 'blur(20px)', borderBottom: `1px solid ${border}`, padding: '14px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button onClick={() => navigate(dashboardPath)}
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 20, color: muted }}>←</button>
          <span style={{ fontWeight: 900, fontSize: 18 }}>⚙️ Settings</span>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={() => setDarkMode(!dk)} style={{ width: 34, height: 34, borderRadius: 10, border: `1px solid ${border}`, background: 'transparent', cursor: 'pointer', fontSize: 16 }}>{dk ? '☀️' : '🌙'}</button>
          <button onClick={handleLogout} style={{ padding: '8px 16px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>Logout</button>
        </div>
      </nav>

      <div style={{ maxWidth: 700, margin: '0 auto', padding: '32px 16px' }}>

        {/* User Card */}
        <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 24, padding: '28px 32px', backdropFilter: 'blur(20px)', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 20 }}>
          <div style={{ width: 64, height: 64, borderRadius: 20, background: role === 'admin' ? 'linear-gradient(135deg,#7c3aed,#6366f1)' : role === 'shop' ? 'linear-gradient(135deg,#3b82f6,#22c55e)' : 'linear-gradient(135deg,#22c55e,#3b82f6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, flexShrink: 0 }}>
            {userData?.photoURL ? <img src={userData.photoURL} alt="" style={{ width: '100%', height: '100%', borderRadius: 20, objectFit: 'cover' }} /> : role === 'admin' ? '👨‍💼' : role === 'shop' ? '🔧' : '🚗'}
          </div>
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 900, marginBottom: 4 }}>{userData?.name || userData?.shopName || 'User'}</h2>
            <p style={{ color: muted, fontSize: 14 }}>{userData?.email}</p>
            <span style={{ padding: '3px 10px', background: role === 'admin' ? 'rgba(124,58,237,0.1)' : role === 'shop' ? 'rgba(59,130,246,0.1)' : 'rgba(34,197,94,0.1)', color: role === 'admin' ? '#7c3aed' : role === 'shop' ? '#3b82f6' : '#16a34a', borderRadius: 8, fontSize: 12, fontWeight: 700, textTransform: 'capitalize' }}>{role}</span>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 20, background: card, border: `1px solid ${border}`, borderRadius: 16, padding: 6, backdropFilter: 'blur(20px)' }}>
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              style={{ flex: 1, padding: '10px 0', borderRadius: 12, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: 13, background: activeTab === tab.id ? (tab.id === 'danger' ? '#ef4444' : 'linear-gradient(to right,#22c55e,#3b82f6)') : 'transparent', color: activeTab === tab.id ? '#fff' : muted, transition: 'all 0.2s' }}>
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        {/* PROFILE TAB */}
        {activeTab === 'profile' && (
          <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 24, padding: '28px 32px', backdropFilter: 'blur(20px)' }}>
            <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 20 }}>👤 Edit Profile</h2>
            {updateMsg && <div style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.3)', color: '#16a34a', padding: '10px 14px', borderRadius: 12, fontSize: 13, marginBottom: 16 }}>{updateMsg}</div>}
            {error && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', padding: '10px 14px', borderRadius: 12, fontSize: 13, marginBottom: 16 }}>⚠️ {error}</div>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {role === 'shop' && (
                <>
                  <div>
                    <p style={{ fontWeight: 700, fontSize: 13, color: muted, marginBottom: 6 }}>🏪 Shop Name:</p>
                    <input style={inp} value={editForm.shopName || ''} onChange={e => setEditForm({ ...editForm, shopName: e.target.value })} onFocus={e => e.target.style.borderColor = '#22c55e'} onBlur={e => e.target.style.borderColor = dk ? 'rgba(255,255,255,0.1)' : '#e2eded'} />
                  </div>
                  <div>
                    <p style={{ fontWeight: 700, fontSize: 13, color: muted, marginBottom: 6 }}>👤 Owner Name:</p>
                    <input style={inp} value={editForm.ownerName || ''} onChange={e => setEditForm({ ...editForm, ownerName: e.target.value })} onFocus={e => e.target.style.borderColor = '#22c55e'} onBlur={e => e.target.style.borderColor = dk ? 'rgba(255,255,255,0.1)' : '#e2eded'} />
                  </div>
                  <div>
                    <p style={{ fontWeight: 700, fontSize: 13, color: muted, marginBottom: 6 }}>📍 Address:</p>
                    <input style={inp} value={editForm.address || ''} onChange={e => setEditForm({ ...editForm, address: e.target.value })} onFocus={e => e.target.style.borderColor = '#22c55e'} onBlur={e => e.target.style.borderColor = dk ? 'rgba(255,255,255,0.1)' : '#e2eded'} />
                  </div>
                </>
              )}
              {role === 'driver' && (
                <>
                  <div>
                    <p style={{ fontWeight: 700, fontSize: 13, color: muted, marginBottom: 6 }}>👤 Full Name:</p>
                    <input style={inp} value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} onFocus={e => e.target.style.borderColor = '#22c55e'} onBlur={e => e.target.style.borderColor = dk ? 'rgba(255,255,255,0.1)' : '#e2eded'} />
                  </div>
                </>
              )}
              <div>
                <p style={{ fontWeight: 700, fontSize: 13, color: muted, marginBottom: 6 }}>📱 Phone:</p>
                <input style={inp} value={editForm.phone || ''} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} onFocus={e => e.target.style.borderColor = '#22c55e'} onBlur={e => e.target.style.borderColor = dk ? 'rgba(255,255,255,0.1)' : '#e2eded'} />
              </div>
              <button onClick={handleUpdate}
                style={{ width: '100%', padding: '14px 0', background: 'linear-gradient(to right,#22c55e,#3b82f6)', color: '#fff', border: 'none', borderRadius: 13, fontWeight: 700, fontSize: 15, cursor: 'pointer', transition: 'all 0.3s' }}
                onMouseEnter={e => { e.target.style.transform = 'translateY(-2px)'; e.target.style.boxShadow = '0 8px 24px rgba(34,197,94,0.3)' }}
                onMouseLeave={e => { e.target.style.transform = 'translateY(0)'; e.target.style.boxShadow = 'none' }}>
                💾 Save Changes
              </button>
            </div>
          </div>
        )}

        {/* PASSWORD TAB */}
        {activeTab === 'password' && (
          <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 24, padding: '28px 32px', backdropFilter: 'blur(20px)' }}>
            <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 20 }}>🔒 Change Password</h2>
            {updateMsg && <div style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.3)', color: '#16a34a', padding: '10px 14px', borderRadius: 12, fontSize: 13, marginBottom: 16 }}>{updateMsg}</div>}
            {error && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', padding: '10px 14px', borderRadius: 12, fontSize: 13, marginBottom: 16 }}>⚠️ {error}</div>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                { key: 'current', label: '🔒 Current Password', show: 'current' },
                { key: 'newPass', label: '🔑 New Password', show: 'new' },
                { key: 'confirm', label: '🔑 Confirm New Password', show: 'confirm' },
              ].map(field => (
                <div key={field.key}>
                  <p style={{ fontWeight: 700, fontSize: 13, color: muted, marginBottom: 6 }}>{field.label}:</p>
                  <div style={{ position: 'relative' }}>
                    <input style={{ ...inp, paddingRight: 46 }}
                      type={showPass[field.show] ? 'text' : 'password'}
                      value={passwordForm[field.key]}
                      onChange={e => setPasswordForm({ ...passwordForm, [field.key]: e.target.value })}
                      onFocus={e => e.target.style.borderColor = '#22c55e'}
                      onBlur={e => e.target.style.borderColor = dk ? 'rgba(255,255,255,0.1)' : '#e2eded'} />
                    <button onClick={() => setShowPass({ ...showPass, [field.show]: !showPass[field.show] })}
                      style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 15 }}>
                      {showPass[field.show] ? '🙈' : '👁️'}
                    </button>
                  </div>
                </div>
              ))}
              <div style={{ background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: 10, padding: '8px 14px', fontSize: 12, color: '#16a34a' }}>
                💡 8+ characters, uppercase, lowercase & number required
              </div>
              <button onClick={handleChangePassword}
                style={{ width: '100%', padding: '14px 0', background: 'linear-gradient(to right,#22c55e,#3b82f6)', color: '#fff', border: 'none', borderRadius: 13, fontWeight: 700, fontSize: 15, cursor: 'pointer', transition: 'all 0.3s' }}
                onMouseEnter={e => { e.target.style.transform = 'translateY(-2px)'; e.target.style.boxShadow = '0 8px 24px rgba(34,197,94,0.3)' }}
                onMouseLeave={e => { e.target.style.transform = 'translateY(0)'; e.target.style.boxShadow = 'none' }}>
                🔒 Change Password
              </button>
            </div>
          </div>
        )}

        {/* DANGER ZONE TAB */}
        {activeTab === 'danger' && (
          <div style={{ background: card, border: '1px solid rgba(239,68,68,0.2)', borderRadius: 24, padding: '28px 32px', backdropFilter: 'blur(20px)' }}>
            <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 6, color: '#ef4444' }}>⚠️ Danger Zone</h2>
            <p style={{ color: muted, fontSize: 14, marginBottom: 24 }}>These actions are permanent and cannot be undone.</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ padding: '20px', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 16 }}>
                <h3 style={{ fontWeight: 700, fontSize: 15, marginBottom: 6, color: '#ef4444' }}>🗑️ Delete Account</h3>
                <p style={{ color: muted, fontSize: 13, marginBottom: 14 }}>Permanently delete your account and all associated data from RoadRescue.</p>
                <button onClick={() => { setShowDeleteConfirm(true); setError('') }}
                  style={{ padding: '11px 24px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: 12, fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
                  🗑️ Delete My Account
                </button>
              </div>
              <div style={{ padding: '20px', border: `1px solid ${border}`, borderRadius: 16 }}>
                <h3 style={{ fontWeight: 700, fontSize: 15, marginBottom: 6 }}>🚪 Logout</h3>
                <p style={{ color: muted, fontSize: 13, marginBottom: 14 }}>Sign out from your account on this device.</p>
                <button onClick={handleLogout}
                  style={{ padding: '11px 24px', background: dk ? 'rgba(255,255,255,0.08)' : '#f0f0f0', color: text, border: 'none', borderRadius: 12, fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
                  🚪 Logout
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}