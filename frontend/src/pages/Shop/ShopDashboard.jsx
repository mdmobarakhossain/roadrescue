import { useState, useEffect, useRef } from 'react'
import { doc, getDoc, updateDoc } from 'firebase/firestore'
import { ref, onValue, push } from 'firebase/database'
import { auth, db, realtimeDb } from '../../firebase'
import { signOut, deleteUser } from 'firebase/auth'
import { deleteDoc } from 'firebase/firestore'
import { useNavigate } from 'react-router-dom'

const bikeServices = ['Puncture Repair', 'Engine Oil Change', 'Chain Repair', 'Battery Replacement', 'Brake Repair', 'Tyre Change']
const carServices = ['Engine Repair', 'AC Repair', 'Tyre Change', 'Battery Replacement', 'Oil Change', 'Brake Repair', 'Clutch Repair']
const lorryServices = ['Engine Overhaul', 'Tyre Change', 'Brake Repair', 'Fuel System Repair', 'Electrical Repair']
const busServices = ['Engine Repair', 'Tyre Change', 'Brake Repair', 'AC Repair', 'Body Repair']

export default function ShopDashboard() {
  const navigate = useNavigate()
  const [shop, setShop] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')
  const [chats, setChats] = useState([])
  const [selectedChat, setSelectedChat] = useState(null)
  const [messages, setMessages] = useState([])
  const [newMsg, setNewMsg] = useState('')
  const [darkMode, setDarkMode] = useState(false)
  const [editServices, setEditServices] = useState({ bike: [], car: [], lorry: [], bus: [] })
  const [editForm, setEditForm] = useState({ address: '', phone: '', otherServices: '' })
  const [updateMsg, setUpdateMsg] = useState('')
  const [notifications, setNotifications] = useState([])
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const messagesEndRef = useRef(null)

  const dk = darkMode
  const bg = dk ? '#0d1117' : '#DFF1F1'
  const card = dk ? 'rgba(22,32,48,0.95)' : 'rgba(255,255,255,0.95)'
  const border = dk ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.9)'
  const muted = dk ? '#8b9ab0' : '#6b8a8a'
  const text = dk ? '#e8f0fe' : '#1a2a2a'

  useEffect(() => {
    const fetchShop = async () => {
      const user = auth.currentUser
      if (!user) return navigate('/shop/login')
      const shopDoc = await getDoc(doc(db, 'shops', user.uid))
      if (shopDoc.exists()) {
        const data = shopDoc.data()
        setShop(data)
        setEditServices(data.services || { bike: [], car: [], lorry: [], bus: [] })
        setEditForm({ address: data.address || '', phone: data.phone || '', otherServices: data.otherServices || '' })
      }
      setLoading(false)
    }
    fetchShop()
  }, [])

  useEffect(() => {
    if (!auth.currentUser) return
    const chatsRef = ref(realtimeDb, 'chats')
    onValue(chatsRef, snap => {
      const data = snap.val()
      if (data) {
        const shopChats = Object.entries(data)
          .filter(([key]) => key.startsWith(auth.currentUser.uid))
          .map(([key, msgs]) => {
            const msgList = Object.values(msgs).sort((a, b) => a.timestamp - b.timestamp)
            const lastMsg = msgList[msgList.length - 1]
            const unread = msgList.filter(m => m.role === 'driver').length
            return { chatId: key, messages: msgList, lastMsg, driverName: msgList[0]?.senderName || 'Driver', unread }
          })
        setChats(shopChats)
        // Notifications for call requests
        const callRequests = shopChats.flatMap(c => c.messages.filter(m => m.isCallRequest || m.text?.includes('CALL ME NOW')))
        setNotifications(callRequests.slice(-5))
      }
    })
  }, [])

  useEffect(() => {
    if (!selectedChat) return
    const msgRef = ref(realtimeDb, `chats/${selectedChat.chatId}`)
    onValue(msgRef, snap => {
      const data = snap.val()
      if (data) setMessages(Object.values(data).sort((a, b) => a.timestamp - b.timestamp))
      else setMessages([])
    })
  }, [selectedChat])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = async () => {
    if (!newMsg.trim() || !selectedChat) return
    await push(ref(realtimeDb, `chats/${selectedChat.chatId}`), {
      text: newMsg, sender: auth.currentUser.uid,
      senderName: shop?.shopName, role: 'shop', timestamp: Date.now()
    })
    setNewMsg('')
  }

  const toggleService = (cat, s) => setEditServices(p => ({
    ...p, [cat]: p[cat].includes(s) ? p[cat].filter(x => x !== s) : [...p[cat], s]
  }))

  const handleUpdate = async () => {
    const user = auth.currentUser
    if (!user) return
    await updateDoc(doc(db, 'shops', user.uid), {
      services: editServices, address: editForm.address,
      phone: editForm.phone, otherServices: editForm.otherServices
    })
    setShop(p => ({ ...p, services: editServices, ...editForm }))
    setUpdateMsg('✅ Profile updated successfully!')
    setTimeout(() => setUpdateMsg(''), 3000)
  }

  const handleDeleteAccount = async () => {
    const user = auth.currentUser
    if (!user) return
    try {
      await deleteDoc(doc(db, 'shops', user.uid))
      await deleteUser(user)
      navigate('/')
    } catch { alert('Please re-login and try again.') }
  }

  const handleLogout = async () => {
    await signOut(auth)
    navigate('/')
  }

  if (loading) return (
    <div style={{ minHeight: '100vh', background: '#DFF1F1', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
      <div style={{ fontSize: 60 }}>🔧</div>
      <p style={{ fontSize: 18, fontWeight: 700, color: '#2d5a5a' }}>Loading your dashboard...</p>
    </div>
  )

  const tabs = [
    { id: 'overview', icon: '📊', label: 'Overview' },
    { id: 'messages', icon: '💬', label: `Messages ${chats.length > 0 ? `(${chats.length})` : ''}` },
    { id: 'notifications', icon: '🔔', label: `Alerts ${notifications.length > 0 ? `(${notifications.length})` : ''}` },
    { id: 'settings', icon: '⚙️', label: 'Settings' },
  ]

  const ServiceSection = ({ title, emoji, cat, list }) => (
    <div style={{ marginBottom: 16 }}>
      <p style={{ fontWeight: 700, fontSize: 13, color: muted, marginBottom: 8 }}>{emoji} {title}:</p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
        {list.map(s => (
          <label key={s} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 13px', borderRadius: 11, border: `1.5px solid ${editServices[cat]?.includes(s) ? '#22c55e' : (dk ? 'rgba(255,255,255,0.1)' : '#e2eded')}`, background: editServices[cat]?.includes(s) ? 'rgba(34,197,94,0.08)' : 'transparent', cursor: 'pointer', fontSize: 13, fontWeight: 600, transition: 'all 0.2s', color: text }}>
            <input type="checkbox" checked={editServices[cat]?.includes(s)} onChange={() => toggleService(cat, s)} style={{ accentColor: '#22c55e' }} />
            {s}
          </label>
        ))}
      </div>
    </div>
  )

  return (
    <div style={{ minHeight: '100vh', background: bg, color: text, transition: 'all 0.3s', fontFamily: 'sans-serif' }}>

      {/* DELETE CONFIRM MODAL */}
      {showDeleteConfirm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <div style={{ background: '#fff', borderRadius: 24, padding: '40px 36px', maxWidth: 400, width: '100%', textAlign: 'center' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>⚠️</div>
            <h2 style={{ fontSize: 22, fontWeight: 900, color: '#1a2a2a', marginBottom: 10 }}>Delete Account?</h2>
            <p style={{ color: '#6b8a8a', fontSize: 14, marginBottom: 24 }}>This will permanently delete your shop and all data. This cannot be undone!</p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setShowDeleteConfirm(false)} style={{ flex: 1, padding: '13px 0', background: 'transparent', border: '1.5px solid #e2eded', borderRadius: 13, fontWeight: 700, cursor: 'pointer', color: '#6b8a8a' }}>Cancel</button>
              <button onClick={handleDeleteAccount} style={{ flex: 1, padding: '13px 0', background: '#ef4444', color: '#fff', border: 'none', borderRadius: 13, fontWeight: 700, cursor: 'pointer' }}>Yes, Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* NAVBAR */}
      <nav style={{ position: 'sticky', top: 0, zIndex: 40, background: dk ? 'rgba(13,17,23,0.95)' : 'rgba(255,255,255,0.95)', backdropFilter: 'blur(20px)', borderBottom: `1px solid ${border}`, padding: '14px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg,#3b82f6,#22c55e)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>🔧</div>
          <span style={{ fontWeight: 900, fontSize: 18, background: 'linear-gradient(to right,#3b82f6,#22c55e)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>RoadRescue</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {notifications.length > 0 && (
            <div style={{ position: 'relative', cursor: 'pointer' }} onClick={() => setActiveTab('notifications')}>
              <span style={{ fontSize: 20 }}>🔔</span>
              <span style={{ position: 'absolute', top: -6, right: -6, width: 16, height: 16, background: '#ef4444', borderRadius: '50%', fontSize: 10, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>{notifications.length}</span>
            </div>
          )}
          <span style={{ fontSize: 14, fontWeight: 600, color: muted }}>🏪 {shop?.shopName}</span>
          <button onClick={() => setDarkMode(!dk)} style={{ width: 34, height: 34, borderRadius: 10, border: `1px solid ${border}`, background: 'transparent', cursor: 'pointer', fontSize: 16 }}>{dk ? '☀️' : '🌙'}</button>
         <button onClick={() => navigate('/settings/shop')}
  style={{ padding: '8px 16px', background: dk ? 'rgba(255,255,255,0.08)' : '#f0f0f0', color: text, border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
  ⚙️ Settings
</button>
          <button onClick={handleLogout} style={{ padding: '8px 16px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>Logout</button>
        </div>
      </nav>

      {/* TAB BAR */}
      <div style={{ background: dk ? 'rgba(13,17,23,0.9)' : 'rgba(255,255,255,0.9)', backdropFilter: 'blur(20px)', borderBottom: `1px solid ${border}`, display: 'flex', justifyContent: 'center', gap: 4, padding: '8px 16px', position: 'sticky', top: 64, zIndex: 39, flexWrap: 'wrap' }}>
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            style={{ padding: '8px 18px', borderRadius: 12, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: 13, transition: 'all 0.2s', background: activeTab === tab.id ? 'linear-gradient(to right,#3b82f6,#22c55e)' : 'transparent', color: activeTab === tab.id ? '#fff' : muted }}>
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 16px' }}>

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Shop Info */}
            <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 24, padding: '28px 32px', backdropFilter: 'blur(20px)', boxShadow: '0 4px 24px rgba(0,0,0,0.06)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
                <div>
                  <h1 style={{ fontSize: 26, fontWeight: 900, marginBottom: 6 }}>🏪 {shop?.shopName}</h1>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <p style={{ color: muted, fontSize: 14 }}>👤 {shop?.ownerName}</p>
                    <p style={{ color: muted, fontSize: 14 }}>📧 {shop?.email}</p>
                    <p style={{ color: muted, fontSize: 14 }}>📱 {shop?.phone}</p>
                    <p style={{ color: muted, fontSize: 14 }}>📍 {shop?.address}</p>
                  </div>
                </div>
                <span style={{ padding: '8px 16px', background: 'rgba(34,197,94,0.1)', color: '#16a34a', borderRadius: 12, fontSize: 13, fontWeight: 700 }}>✅ Active</span>
              </div>
            </div>

            {/* Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14 }}>
              {[
                { icon: '💬', num: chats.length, label: 'Active Chats', color: '#3b82f6' },
                { icon: '🔔', num: notifications.length, label: 'Call Requests', color: '#ef4444' },
                { icon: '🔧', num: Object.values(shop?.services || {}).flat().length, label: 'Services', color: '#22c55e' },
              ].map((s, i) => (
                <div key={i} style={{ background: card, border: `1px solid ${border}`, borderRadius: 20, padding: '20px', textAlign: 'center', backdropFilter: 'blur(20px)' }}>
                  <div style={{ fontSize: 28, marginBottom: 6 }}>{s.icon}</div>
                  <div style={{ fontSize: 24, fontWeight: 900, color: s.color }}>{s.num}</div>
                  <div style={{ fontSize: 12, color: muted }}>{s.label}</div>
                </div>
              ))}
            </div>

            {/* Services */}
            <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 24, padding: '24px 28px', backdropFilter: 'blur(20px)' }}>
              <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 16 }}>🔧 Your Services</h2>
              {Object.entries(shop?.services || {}).map(([cat, servs]) => servs.length > 0 && (
                <div key={cat} style={{ marginBottom: 12 }}>
                  <p style={{ fontWeight: 700, color: muted, fontSize: 13, marginBottom: 6, textTransform: 'capitalize' }}>
                    {cat === 'bike' ? '🏍️' : cat === 'car' ? '🚗' : cat === 'lorry' ? '🚛' : '🚌'} {cat}:
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {servs.map(s => <span key={s} style={{ padding: '4px 10px', background: 'rgba(34,197,94,0.08)', color: '#16a34a', borderRadius: 8, fontSize: 12, fontWeight: 600 }}>{s}</span>)}
                  </div>
                </div>
              ))}
              {shop?.otherServices && <p style={{ color: muted, fontSize: 13, marginTop: 8 }}>➕ Other: {shop.otherServices}</p>}
            </div>
          </div>
        )}

        {/* MESSAGES TAB */}
        {activeTab === 'messages' && (
          <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 24, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', height: 580, display: 'flex' }}>
            {/* Chat List */}
            <div style={{ width: 280, borderRight: `1px solid ${border}`, display: 'flex', flexDirection: 'column' }}>
              <div style={{ padding: '16px 20px', borderBottom: `1px solid ${border}` }}>
                <h3 style={{ fontWeight: 800, fontSize: 15 }}>💬 Conversations</h3>
              </div>
              <div style={{ flex: 1, overflowY: 'auto' }}>
                {chats.length === 0 ? (
                  <div style={{ padding: 24, textAlign: 'center', color: muted }}>
                    <div style={{ fontSize: 36, marginBottom: 8 }}>📭</div>
                    <p style={{ fontSize: 13 }}>No messages yet</p>
                  </div>
                ) : chats.map((chat, i) => (
                  <div key={i} onClick={() => setSelectedChat(chat)}
                    style={{ padding: '14px 16px', borderBottom: `1px solid ${border}`, cursor: 'pointer', background: selectedChat?.chatId === chat.chatId ? (dk ? 'rgba(59,130,246,0.1)' : 'rgba(59,130,246,0.06)') : 'transparent', transition: 'all 0.2s' }}
                    onMouseEnter={e => { if (selectedChat?.chatId !== chat.chatId) e.currentTarget.style.background = dk ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)' }}
                    onMouseLeave={e => { if (selectedChat?.chatId !== chat.chatId) e.currentTarget.style.background = 'transparent' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                      <p style={{ fontWeight: 700, fontSize: 14, color: text }}>🚗 {chat.driverName}</p>
                      {chat.messages.some(m => m.isCallRequest || m.text?.includes('CALL ME NOW')) && (
                        <span style={{ padding: '2px 6px', background: '#ef4444', color: '#fff', borderRadius: 6, fontSize: 10, fontWeight: 700 }}>📞</span>
                      )}
                    </div>
                    <p style={{ fontSize: 12, color: muted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{chat.lastMsg?.text}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Chat Window */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              {!selectedChat ? (
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12, color: muted }}>
                  <div style={{ fontSize: 48 }}>💬</div>
                  <p>Select a conversation</p>
                </div>
              ) : (
                <>
                  <div style={{ padding: '16px 20px', borderBottom: `1px solid ${border}`, display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg,#22c55e,#3b82f6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>🚗</div>
                    <div>
                      <p style={{ fontWeight: 800, fontSize: 14 }}>{selectedChat.driverName}</p>
                      <p style={{ fontSize: 11, color: muted }}>Driver</p>
                    </div>
                  </div>
                  <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {messages.map((msg, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: msg.role === 'shop' ? 'flex-end' : 'flex-start' }}>
                        <div style={{ maxWidth: '75%', padding: '10px 14px', borderRadius: msg.role === 'shop' ? '18px 18px 4px 18px' : '18px 18px 18px 4px', background: msg.isCallRequest || msg.text?.includes('CALL ME NOW') ? '#16a34a' : msg.role === 'shop' ? 'linear-gradient(135deg,#3b82f6,#22c55e)' : (dk ? 'rgba(255,255,255,0.08)' : '#f0f0f0'), color: msg.role === 'shop' || msg.isCallRequest || msg.text?.includes('CALL ME NOW') ? '#fff' : text, fontSize: 14 }}>
                          <p style={{ fontSize: 10, opacity: 0.7, marginBottom: 3 }}>{msg.senderName}</p>
                          <p style={{ lineHeight: 1.5 }}>{msg.text}</p>
                        </div>
                      </div>
                    ))}
                    <div ref={messagesEndRef} />
                  </div>
                  <div style={{ padding: '12px 16px', borderTop: `1px solid ${border}`, display: 'flex', gap: 8 }}>
                    <input style={{ flex: 1, padding: '10px 14px', borderRadius: 12, border: `1.5px solid ${dk ? 'rgba(255,255,255,0.1)' : '#e2eded'}`, background: dk ? 'rgba(255,255,255,0.05)' : '#f8fffe', color: text, fontSize: 14, outline: 'none' }}
                      placeholder="Type a reply..." value={newMsg}
                      onChange={e => setNewMsg(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && sendMessage()} />
                    <button onClick={sendMessage} style={{ padding: '10px 18px', background: 'linear-gradient(to right,#3b82f6,#22c55e)', color: '#fff', border: 'none', borderRadius: 12, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>Send</button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* NOTIFICATIONS TAB */}
        {activeTab === 'notifications' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 20, padding: '20px 24px', backdropFilter: 'blur(20px)' }}>
              <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>🔔 Call Requests & Alerts</h2>
              <p style={{ color: muted, fontSize: 13 }}>Drivers who requested a callback</p>
            </div>
            {notifications.length === 0 ? (
              <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 20, padding: 40, textAlign: 'center', backdropFilter: 'blur(20px)' }}>
                <div style={{ fontSize: 48, marginBottom: 12 }}>🔔</div>
                <p style={{ color: muted }}>No call requests yet</p>
              </div>
            ) : notifications.map((notif, i) => (
              <div key={i} style={{ background: card, border: '1px solid rgba(239,68,68,0.2)', borderRadius: 20, padding: '20px 24px', backdropFilter: 'blur(20px)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <p style={{ fontWeight: 700, fontSize: 15, color: '#ef4444', marginBottom: 4 }}>📞 Call Request</p>
                  <p style={{ fontSize: 14, color: text }}>{notif.text}</p>
                  <p style={{ fontSize: 12, color: muted, marginTop: 4 }}>From: {notif.senderName}</p>
                </div>
                <button onClick={() => { const phone = notif.text.match(/[\d+\s-]+/)?.[0]; if (phone) window.open(`tel:${phone.trim()}`) }}
                  style={{ padding: '10px 20px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: 12, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
                  📞 Call Back
                </button>
              </div>
            ))}
          </div>
        )}

        {/* SETTINGS TAB */}
        {activeTab === 'settings' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Edit Profile */}
            <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 24, padding: '24px 28px', backdropFilter: 'blur(20px)' }}>
              <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 20 }}>✏️ Edit Profile</h2>
              {updateMsg && <div style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.3)', color: '#16a34a', padding: '10px 14px', borderRadius: 12, fontSize: 13, marginBottom: 16 }}>{updateMsg}</div>}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
                <div>
                  <p style={{ fontWeight: 700, fontSize: 13, color: muted, marginBottom: 6 }}>📍 Address:</p>
                  <input style={{ width: '100%', padding: '12px 16px', borderRadius: 13, border: `1.5px solid ${dk ? 'rgba(255,255,255,0.1)' : '#e2eded'}`, background: dk ? 'rgba(255,255,255,0.05)' : '#f8fffe', color: text, fontSize: 14, outline: 'none', boxSizing: 'border-box' }}
                    value={editForm.address} onChange={e => setEditForm({ ...editForm, address: e.target.value })} />
                </div>
                <div>
                  <p style={{ fontWeight: 700, fontSize: 13, color: muted, marginBottom: 6 }}>📱 Phone:</p>
                  <input style={{ width: '100%', padding: '12px 16px', borderRadius: 13, border: `1.5px solid ${dk ? 'rgba(255,255,255,0.1)' : '#e2eded'}`, background: dk ? 'rgba(255,255,255,0.05)' : '#f8fffe', color: text, fontSize: 14, outline: 'none', boxSizing: 'border-box' }}
                    value={editForm.phone} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} />
                </div>
              </div>
              <ServiceSection title="Bike Services" emoji="🏍️" cat="bike" list={bikeServices} />
              <ServiceSection title="Car Services" emoji="🚗" cat="car" list={carServices} />
              <ServiceSection title="Lorry Services" emoji="🚛" cat="lorry" list={lorryServices} />
              <ServiceSection title="Bus Services" emoji="🚌" cat="bus" list={busServices} />
              <div style={{ marginBottom: 16 }}>
                <p style={{ fontWeight: 700, fontSize: 13, color: muted, marginBottom: 6 }}>➕ Other Services:</p>
                <textarea style={{ width: '100%', padding: '12px 16px', borderRadius: 13, border: `1.5px solid ${dk ? 'rgba(255,255,255,0.1)' : '#e2eded'}`, background: dk ? 'rgba(255,255,255,0.05)' : '#f8fffe', color: text, fontSize: 14, outline: 'none', resize: 'none', height: 70, boxSizing: 'border-box' }}
                  value={editForm.otherServices} onChange={e => setEditForm({ ...editForm, otherServices: e.target.value })} />
              </div>
              <button onClick={handleUpdate}
                style={{ width: '100%', padding: '14px 0', background: 'linear-gradient(to right,#3b82f6,#22c55e)', color: '#fff', border: 'none', borderRadius: 13, fontWeight: 700, fontSize: 15, cursor: 'pointer', transition: 'all 0.3s' }}
                onMouseEnter={e => { e.target.style.transform = 'translateY(-2px)'; e.target.style.boxShadow = '0 8px 24px rgba(59,130,246,0.3)' }}
                onMouseLeave={e => { e.target.style.transform = 'translateY(0)'; e.target.style.boxShadow = 'none' }}>
                💾 Save Changes
              </button>
            </div>

            {/* Danger Zone */}
            <div style={{ background: card, border: '1px solid rgba(239,68,68,0.2)', borderRadius: 24, padding: '24px 28px', backdropFilter: 'blur(20px)' }}>
              <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 6, color: '#ef4444' }}>⚠️ Danger Zone</h2>
              <p style={{ color: muted, fontSize: 13, marginBottom: 16 }}>These actions cannot be undone.</p>
              <button onClick={() => setShowDeleteConfirm(true)}
                style={{ padding: '12px 24px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: 12, fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
                🗑️ Delete My Account
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}