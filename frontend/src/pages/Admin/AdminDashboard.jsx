import { useState, useEffect } from 'react'
import { collection, getDocs, deleteDoc, doc } from 'firebase/firestore'
import { ref, onValue } from 'firebase/database'
import { auth, db, realtimeDb } from '../../firebase'
import { signOut } from 'firebase/auth'
import { useNavigate } from 'react-router-dom'

export default function AdminDashboard() {
  const navigate = useNavigate()
  const [shops, setShops] = useState([])
  const [drivers, setDrivers] = useState([])
  const [chats, setChats] = useState([])
  const [activeTab, setActiveTab] = useState('overview')
  const [selectedChat, setSelectedChat] = useState(null)
  const [loading, setLoading] = useState(true)
  const [darkMode, setDarkMode] = useState(false)
  const [searchShop, setSearchShop] = useState('')
  const [searchDriver, setSearchDriver] = useState('')
  const [selectedShop, setSelectedShop] = useState(null)
  const [selectedDriver, setSelectedDriver] = useState(null)
  const [aiInsight, setAiInsight] = useState('')
  const [aiLoading, setAiLoading] = useState(false)

  const dk = darkMode
  const bg = dk ? '#0d1117' : '#DFF1F1'
  const card = dk ? 'rgba(22,32,48,0.95)' : 'rgba(255,255,255,0.95)'
  const border = dk ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.9)'
  const muted = dk ? '#8b9ab0' : '#6b8a8a'
  const text = dk ? '#e8f0fe' : '#1a2a2a'

  useEffect(() => {
    const fetchData = async () => {
      const shopsSnap = await getDocs(collection(db, 'shops'))
      setShops(shopsSnap.docs.map(d => ({ id: d.id, ...d.data() })))
      const driversSnap = await getDocs(collection(db, 'drivers'))
      setDrivers(driversSnap.docs.map(d => ({ id: d.id, ...d.data() })))
      const chatsRef = ref(realtimeDb, 'chats')
      onValue(chatsRef, snap => {
        const data = snap.val()
        if (data) {
          const chatList = Object.entries(data).map(([key, msgs]) => ({
            chatId: key,
            messages: Object.values(msgs).sort((a, b) => a.timestamp - b.timestamp),
            lastMsg: Object.values(msgs).sort((a, b) => b.timestamp - a.timestamp)[0],
            hasCallRequest: Object.values(msgs).some(m => m.text?.includes('CALL ME NOW'))
          }))
          setChats(chatList)
        }
      })
      setLoading(false)
    }
    fetchData()
  }, [])

  const handleDeleteShop = async (id) => {
    if (!window.confirm('Delete this shop?')) return
    await deleteDoc(doc(db, 'shops', id))
    setShops(p => p.filter(s => s.id !== id))
    setSelectedShop(null)
  }

  const handleDeleteDriver = async (id) => {
    if (!window.confirm('Delete this driver?')) return
    await deleteDoc(doc(db, 'drivers', id))
    setDrivers(p => p.filter(d => d.id !== id))
    setSelectedDriver(null)
  }

  const getAiInsight = async () => {
    setAiLoading(true)
    setAiInsight('')
    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${import.meta.env.VITE_GROQ_API_KEY}` },
        body: JSON.stringify({
          model: 'llama3-8b-8192',
          messages: [{
            role: 'user',
            content: `I have a roadside assistance platform with ${shops.length} shops and ${drivers.length} drivers registered, with ${chats.length} total conversations. ${chats.filter(c => c.hasCallRequest).length} have call requests. Give me 3 brief actionable insights to improve the platform. Be concise.`
          }],
          max_tokens: 300
        })
      })
      const data = await res.json()
      setAiInsight(data.choices?.[0]?.message?.content || 'Could not get insights.')
    } catch { setAiInsight('AI insight failed. Check your API key.') }
    setAiLoading(false)
  }

  const handleLogout = async () => {
    await signOut(auth)
    navigate('/')
  }

  const filteredShops = shops.filter(s =>
    s.shopName?.toLowerCase().includes(searchShop.toLowerCase()) ||
    s.address?.toLowerCase().includes(searchShop.toLowerCase())
  )

  const filteredDrivers = drivers.filter(d =>
    d.name?.toLowerCase().includes(searchDriver.toLowerCase()) ||
    d.email?.toLowerCase().includes(searchDriver.toLowerCase())
  )

  if (loading) return (
    <div style={{ minHeight: '100vh', background: '#DFF1F1', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
      <div style={{ fontSize: 60 }}>👨‍💼</div>
      <p style={{ fontSize: 18, fontWeight: 700, color: '#2d5a5a' }}>Loading Admin Panel...</p>
    </div>
  )

  const tabs = [
    { id: 'overview', icon: '📊', label: 'Overview' },
    { id: 'shops', icon: '🏪', label: `Shops (${shops.length})` },
    { id: 'drivers', icon: '🚗', label: `Drivers (${drivers.length})` },
    { id: 'chats', icon: '💬', label: `Chats (${chats.length})` },
    { id: 'ai', icon: '🤖', label: 'AI Insights' },
  ]

  return (
    <div style={{ minHeight: '100vh', background: bg, color: text, transition: 'all 0.3s', fontFamily: 'sans-serif' }}>

      {/* NAVBAR */}
      <nav style={{ position: 'sticky', top: 0, zIndex: 40, background: dk ? 'rgba(13,17,23,0.95)' : 'rgba(255,255,255,0.95)', backdropFilter: 'blur(20px)', borderBottom: `1px solid ${border}`, padding: '14px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg,#7c3aed,#6366f1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>👨‍💼</div>
          <span style={{ fontWeight: 900, fontSize: 18, background: 'linear-gradient(to right,#7c3aed,#6366f1)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Admin Panel</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={() => setDarkMode(!dk)} style={{ width: 34, height: 34, borderRadius: 10, border: `1px solid ${border}`, background: 'transparent', cursor: 'pointer', fontSize: 16 }}>{dk ? '☀️' : '🌙'}</button>
         <button onClick={() => navigate('/settings/admin')}
  style={{ padding: '8px 16px', background: dk ? 'rgba(255,255,255,0.08)' : '#f0f0f0', color: text, border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
  ⚙️ Settings
</button>
          <button onClick={handleLogout} style={{ padding: '8px 16px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>Logout</button>
        </div>
      </nav>

      {/* STATS BAR */}
      <div style={{ background: dk ? 'rgba(13,17,23,0.9)' : 'rgba(255,255,255,0.9)', backdropFilter: 'blur(20px)', borderBottom: `1px solid ${border}`, padding: '12px 24px', display: 'flex', gap: 16, overflowX: 'auto', flexWrap: 'wrap' }}>
        {[
          { icon: '🏪', num: shops.length, label: 'Total Shops', color: '#3b82f6' },
          { icon: '🚗', num: drivers.length, label: 'Total Drivers', color: '#22c55e' },
          { icon: '💬', num: chats.length, label: 'Total Chats', color: '#7c3aed' },
          { icon: '📞', num: chats.filter(c => c.hasCallRequest).length, label: 'Call Requests', color: '#ef4444' },
          { icon: '👥', num: shops.length + drivers.length, label: 'Active Users', color: '#f59e0b' },
        ].map((s, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 16px', background: dk ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)', borderRadius: 12, whiteSpace: 'nowrap' }}>
            <span style={{ fontSize: 20 }}>{s.icon}</span>
            <div>
              <div style={{ fontSize: 18, fontWeight: 900, color: s.color }}>{s.num}</div>
              <div style={{ fontSize: 11, color: muted }}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* TAB BAR */}
      <div style={{ background: dk ? 'rgba(13,17,23,0.9)' : 'rgba(255,255,255,0.9)', backdropFilter: 'blur(20px)', borderBottom: `1px solid ${border}`, display: 'flex', justifyContent: 'center', gap: 4, padding: '8px 16px', position: 'sticky', top: 64, zIndex: 39, flexWrap: 'wrap' }}>
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            style={{ padding: '8px 18px', borderRadius: 12, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: 13, transition: 'all 0.2s', background: activeTab === tab.id ? 'linear-gradient(to right,#7c3aed,#6366f1)' : 'transparent', color: activeTab === tab.id ? '#fff' : muted }}>
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '24px 16px' }}>

        {/* OVERVIEW */}
        {activeTab === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 16 }}>
              {/* Recent Shops */}
              <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 24, padding: '24px', backdropFilter: 'blur(20px)' }}>
                <h3 style={{ fontWeight: 800, fontSize: 16, marginBottom: 16 }}>🏪 Recent Shops</h3>
                {shops.slice(0, 5).map(shop => (
                  <div key={shop.id} onClick={() => { setSelectedShop(shop); setActiveTab('shops') }}
                    style={{ padding: '12px 0', borderBottom: `1px solid ${border}`, cursor: 'pointer', transition: 'all 0.2s' }}
                    onMouseEnter={e => e.currentTarget.style.paddingLeft = '8px'}
                    onMouseLeave={e => e.currentTarget.style.paddingLeft = '0'}>
                    <p style={{ fontWeight: 700, fontSize: 14 }}>{shop.shopName}</p>
                    <p style={{ fontSize: 12, color: muted }}>📍 {shop.address}</p>
                  </div>
                ))}
              </div>

              {/* Recent Drivers */}
              <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 24, padding: '24px', backdropFilter: 'blur(20px)' }}>
                <h3 style={{ fontWeight: 800, fontSize: 16, marginBottom: 16 }}>🚗 Recent Drivers</h3>
                {drivers.slice(0, 5).map(driver => (
                  <div key={driver.id} onClick={() => { setSelectedDriver(driver); setActiveTab('drivers') }}
                    style={{ padding: '12px 0', borderBottom: `1px solid ${border}`, cursor: 'pointer', transition: 'all 0.2s' }}
                    onMouseEnter={e => e.currentTarget.style.paddingLeft = '8px'}
                    onMouseLeave={e => e.currentTarget.style.paddingLeft = '0'}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {driver.photoURL && <img src={driver.photoURL} alt="" style={{ width: 28, height: 28, borderRadius: '50%', objectFit: 'cover' }} />}
                      <div>
                        <p style={{ fontWeight: 700, fontSize: 14 }}>{driver.name}</p>
                        <p style={{ fontSize: 12, color: muted }}>🚙 {driver.vehicleTypes?.join(', ')}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Recent Chats */}
              <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 24, padding: '24px', backdropFilter: 'blur(20px)' }}>
                <h3 style={{ fontWeight: 800, fontSize: 16, marginBottom: 16 }}>💬 Recent Conversations</h3>
                {chats.slice(0, 5).map((chat, i) => (
                  <div key={i} onClick={() => { setSelectedChat(chat); setActiveTab('chats') }}
                    style={{ padding: '12px 0', borderBottom: `1px solid ${border}`, cursor: 'pointer' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <p style={{ fontSize: 13, color: text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '80%' }}>{chat.lastMsg?.text}</p>
                      {chat.hasCallRequest && <span style={{ padding: '2px 6px', background: '#ef4444', color: '#fff', borderRadius: 6, fontSize: 10, fontWeight: 700 }}>📞</span>}
                    </div>
                    <p style={{ fontSize: 11, color: muted }}>{chat.messages.length} messages</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SHOPS TAB */}
        {activeTab === 'shops' && (
          <div>
            <input style={{ width: '100%', padding: '13px 18px', borderRadius: 14, border: `1.5px solid ${dk ? 'rgba(255,255,255,0.1)' : '#e2eded'}`, background: dk ? 'rgba(255,255,255,0.05)' : '#fff', color: text, fontSize: 14, outline: 'none', boxSizing: 'border-box', marginBottom: 16 }}
              placeholder="🔍 Search shops by name or address..." value={searchShop} onChange={e => setSearchShop(e.target.value)} />

            {selectedShop && (
              <div style={{ background: card, border: '1px solid rgba(59,130,246,0.3)', borderRadius: 24, padding: '24px 28px', marginBottom: 16, backdropFilter: 'blur(20px)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                  <h2 style={{ fontSize: 20, fontWeight: 900 }}>🏪 {selectedShop.shopName}</h2>
                  <button onClick={() => setSelectedShop(null)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 18, color: muted }}>✕</button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 16 }}>
                  <p style={{ fontSize: 14, color: muted }}>👤 {selectedShop.ownerName}</p>
                  <p style={{ fontSize: 14, color: muted }}>📧 {selectedShop.email}</p>
                  <p style={{ fontSize: 14, color: muted }}>📱 {selectedShop.phone}</p>
                  <p style={{ fontSize: 14, color: muted }}>📍 {selectedShop.address}</p>
                </div>
                <div style={{ marginBottom: 16 }}>
                  <p style={{ fontWeight: 700, fontSize: 13, color: muted, marginBottom: 8 }}>Services:</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {Object.entries(selectedShop.services || {}).flatMap(([cat, servs]) => servs.map(s => (
                      <span key={s} style={{ padding: '4px 10px', background: 'rgba(34,197,94,0.08)', color: '#16a34a', borderRadius: 8, fontSize: 12, fontWeight: 600 }}>{s}</span>
                    )))}
                  </div>
                </div>
                <button onClick={() => handleDeleteShop(selectedShop.id)}
                  style={{ padding: '10px 20px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: 12, fontWeight: 700, cursor: 'pointer' }}>
                  🗑️ Delete Shop
                </button>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 14 }}>
              {filteredShops.map(shop => (
                <div key={shop.id} onClick={() => setSelectedShop(shop)}
                  style={{ background: card, border: `1px solid ${selectedShop?.id === shop.id ? 'rgba(59,130,246,0.5)' : border}`, borderRadius: 20, padding: '20px', backdropFilter: 'blur(20px)', cursor: 'pointer', transition: 'all 0.3s' }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.1)' }}
                  onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <h3 style={{ fontWeight: 800, fontSize: 15 }}>{shop.shopName}</h3>
                    <span style={{ padding: '3px 8px', background: 'rgba(34,197,94,0.1)', color: '#16a34a', borderRadius: 7, fontSize: 11, fontWeight: 700 }}>✅</span>
                  </div>
                  <p style={{ fontSize: 13, color: muted, marginBottom: 3 }}>👤 {shop.ownerName}</p>
                  <p style={{ fontSize: 13, color: muted, marginBottom: 3 }}>📍 {shop.address}</p>
                  <p style={{ fontSize: 13, color: muted }}>📱 {shop.phone}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* DRIVERS TAB */}
        {activeTab === 'drivers' && (
          <div>
            <input style={{ width: '100%', padding: '13px 18px', borderRadius: 14, border: `1.5px solid ${dk ? 'rgba(255,255,255,0.1)' : '#e2eded'}`, background: dk ? 'rgba(255,255,255,0.05)' : '#fff', color: text, fontSize: 14, outline: 'none', boxSizing: 'border-box', marginBottom: 16 }}
              placeholder="🔍 Search drivers by name or email..." value={searchDriver} onChange={e => setSearchDriver(e.target.value)} />

            {selectedDriver && (
              <div style={{ background: card, border: '1px solid rgba(34,197,94,0.3)', borderRadius: 24, padding: '24px 28px', marginBottom: 16, backdropFilter: 'blur(20px)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    {selectedDriver.photoURL && <img src={selectedDriver.photoURL} alt="" style={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'cover' }} />}
                    <h2 style={{ fontSize: 20, fontWeight: 900 }}>🚗 {selectedDriver.name}</h2>
                  </div>
                  <button onClick={() => setSelectedDriver(null)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 18, color: muted }}>✕</button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 16 }}>
                  <p style={{ fontSize: 14, color: muted }}>📧 {selectedDriver.email}</p>
                  <p style={{ fontSize: 14, color: muted }}>📱 {selectedDriver.phone}</p>
                  <p style={{ fontSize: 14, color: muted }}>🚙 {selectedDriver.vehicleTypes?.join(', ')}</p>
                  <p style={{ fontSize: 14, color: muted }}>📅 {new Date(selectedDriver.createdAt).toLocaleDateString()}</p>
                </div>
                <button onClick={() => handleDeleteDriver(selectedDriver.id)}
                  style={{ padding: '10px 20px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: 12, fontWeight: 700, cursor: 'pointer' }}>
                  🗑️ Delete Driver
                </button>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 14 }}>
              {filteredDrivers.map(driver => (
                <div key={driver.id} onClick={() => setSelectedDriver(driver)}
                  style={{ background: card, border: `1px solid ${selectedDriver?.id === driver.id ? 'rgba(34,197,94,0.5)' : border}`, borderRadius: 20, padding: '20px', backdropFilter: 'blur(20px)', cursor: 'pointer', transition: 'all 0.3s' }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.1)' }}
                  onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                    {driver.photoURL ? <img src={driver.photoURL} alt="" style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover' }} /> : <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg,#22c55e,#3b82f6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>🚗</div>}
                    <div>
                      <h3 style={{ fontWeight: 800, fontSize: 14 }}>{driver.name}</h3>
                      <p style={{ fontSize: 12, color: muted }}>{driver.email}</p>
                    </div>
                  </div>
                  <p style={{ fontSize: 13, color: muted }}>🚙 {driver.vehicleTypes?.join(', ')}</p>
                  <p style={{ fontSize: 13, color: muted }}>📱 {driver.phone}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CHATS TAB */}
        {activeTab === 'chats' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {chats.map((chat, i) => (
              <div key={i} style={{ background: card, border: `1px solid ${chat.hasCallRequest ? 'rgba(239,68,68,0.3)' : border}`, borderRadius: 20, padding: '20px 24px', backdropFilter: 'blur(20px)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <h3 style={{ fontWeight: 800, fontSize: 15 }}>💬 Conversation #{i + 1}</h3>
                    {chat.hasCallRequest && <span style={{ padding: '3px 8px', background: '#ef4444', color: '#fff', borderRadius: 8, fontSize: 11, fontWeight: 700 }}>📞 Call Request</span>}
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span style={{ padding: '3px 10px', background: 'rgba(59,130,246,0.1)', color: '#3b82f6', borderRadius: 8, fontSize: 12, fontWeight: 700 }}>{chat.messages.length} msgs</span>
                    <button onClick={() => setSelectedChat(selectedChat?.chatId === chat.chatId ? null : chat)}
                      style={{ padding: '7px 16px', background: 'linear-gradient(to right,#7c3aed,#6366f1)', color: '#fff', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>
                      {selectedChat?.chatId === chat.chatId ? 'Hide' : 'View'}
                    </button>
                  </div>
                </div>
                <p style={{ fontSize: 13, color: muted, marginBottom: 8 }}>Last: {chat.lastMsg?.text?.substring(0, 80)}{chat.lastMsg?.text?.length > 80 ? '...' : ''}</p>
                {selectedChat?.chatId === chat.chatId && (
                  <div style={{ marginTop: 12, maxHeight: 280, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8, padding: '12px', background: dk ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)', borderRadius: 14 }}>
                    {chat.messages.map((msg, j) => (
                      <div key={j} style={{ display: 'flex', justifyContent: msg.role === 'shop' ? 'flex-end' : 'flex-start' }}>
                        <div style={{ maxWidth: '75%', padding: '8px 12px', borderRadius: 12, background: msg.isCallRequest || msg.text?.includes('CALL ME NOW') ? '#16a34a' : msg.role === 'shop' ? 'linear-gradient(135deg,#3b82f6,#22c55e)' : (dk ? 'rgba(255,255,255,0.08)' : '#f0f0f0'), color: msg.role === 'shop' || msg.isCallRequest || msg.text?.includes('CALL ME NOW') ? '#fff' : text, fontSize: 13 }}>
                          <p style={{ fontSize: 10, opacity: 0.7, marginBottom: 2 }}>{msg.senderName}</p>
                          <p>{msg.text}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* AI INSIGHTS TAB */}
        {activeTab === 'ai' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 24, padding: '28px 32px', backdropFilter: 'blur(20px)' }}>
              <h2 style={{ fontSize: 20, fontWeight: 900, marginBottom: 6 }}>🤖 AI Platform Insights</h2>
              <p style={{ color: muted, fontSize: 14, marginBottom: 24 }}>Get AI-powered insights about your platform performance</p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 12, marginBottom: 24 }}>
                {[
                  { label: 'Total Shops', value: shops.length, icon: '🏪', color: '#3b82f6' },
                  { label: 'Total Drivers', value: drivers.length, icon: '🚗', color: '#22c55e' },
                  { label: 'Conversations', value: chats.length, icon: '💬', color: '#7c3aed' },
                  { label: 'Call Requests', value: chats.filter(c => c.hasCallRequest).length, icon: '📞', color: '#ef4444' },
                ].map((s, i) => (
                  <div key={i} style={{ background: dk ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)', borderRadius: 16, padding: '16px 20px', textAlign: 'center' }}>
                    <div style={{ fontSize: 28, marginBottom: 6 }}>{s.icon}</div>
                    <div style={{ fontSize: 24, fontWeight: 900, color: s.color }}>{s.value}</div>
                    <div style={{ fontSize: 12, color: muted }}>{s.label}</div>
                  </div>
                ))}
              </div>

              <button onClick={getAiInsight} disabled={aiLoading}
                style={{ width: '100%', padding: '14px 0', background: aiLoading ? '#9ca3af' : 'linear-gradient(to right,#7c3aed,#6366f1)', color: '#fff', border: 'none', borderRadius: 14, fontWeight: 700, fontSize: 15, cursor: aiLoading ? 'not-allowed' : 'pointer', transition: 'all 0.3s' }}>
                {aiLoading ? '⏳ AI is analyzing your platform...' : '🤖 Get AI Insights'}
              </button>
            </div>

            {aiInsight && (
              <div style={{ background: card, border: '1px solid rgba(124,58,237,0.2)', borderRadius: 24, padding: '24px 28px', backdropFilter: 'blur(20px)' }}>
                <h3 style={{ fontWeight: 800, fontSize: 16, color: '#7c3aed', marginBottom: 14 }}>🤖 AI Analysis:</h3>
                <p style={{ fontSize: 15, lineHeight: 1.8, color: text, whiteSpace: 'pre-line' }}>{aiInsight}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}