import { useState, useEffect, useRef } from 'react'
import { doc, getDoc, collection, getDocs } from 'firebase/firestore'
import { ref, push, onValue } from 'firebase/database'
import { auth, db, realtimeDb } from '../../firebase'
import { signOut } from 'firebase/auth'
import { useNavigate } from 'react-router-dom'
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

const shopIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34],
})

function getDistance(lat1, lng1, lat2, lng2) {
  const R = 6371
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLng = (lng2 - lng1) * Math.PI / 180
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export default function DriverDashboard() {
  const navigate = useNavigate()
  const [driver, setDriver] = useState(null)
  const [allShops, setAllShops] = useState([])
  const [nearbyShops, setNearbyShops] = useState([])
  const [location, setLocation] = useState(null)
  const [locationSearch, setLocationSearch] = useState('')
  const [locationSuggestions, setLocationSuggestions] = useState([])
  const [radius, setRadius] = useState(20)
  const [problem, setProblem] = useState('')
  const [problemType, setProblemType] = useState('')
  const [aiAnalysis, setAiAnalysis] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('home')
  const [selectedShop, setSelectedShop] = useState(null)
  const [messages, setMessages] = useState([])
  const [newMsg, setNewMsg] = useState('')
  const [showCallRequest, setShowCallRequest] = useState(false)
  const [callPhone, setCallPhone] = useState('')
  const [loading, setLoading] = useState(true)
  const [darkMode, setDarkMode] = useState(false)
  const [filterVehicle, setFilterVehicle] = useState('all')
  const messagesEndRef = useRef(null)

  const dk = darkMode
  const bg = dk ? '#0d1117' : '#DFF1F1'
  const card = dk ? 'rgba(22,32,48,0.95)' : 'rgba(255,255,255,0.95)'
  const border = dk ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.9)'
  const muted = dk ? '#8b9ab0' : '#6b8a8a'
  const text = dk ? '#e8f0fe' : '#1a2a2a'

  useEffect(() => {
    const fetchData = async () => {
      const user = auth.currentUser
      if (!user) return navigate('/driver/login')
      const driverDoc = await getDoc(doc(db, 'drivers', user.uid))
      if (driverDoc.exists()) setDriver(driverDoc.data())
      const shopsSnap = await getDocs(collection(db, 'shops'))
      const shopList = shopsSnap.docs.map(d => ({ id: d.id, ...d.data() }))
      setAllShops(shopList)
      setLoading(false)
    }
    fetchData()
  }, [])

  useEffect(() => {
    if (!selectedShop || !auth.currentUser) return
    const chatId = `${selectedShop.id}_${auth.currentUser.uid}`
    const msgRef = ref(realtimeDb, `chats/${chatId}`)
    const unsub = onValue(msgRef, snap => {
      const data = snap.val()
      if (data) setMessages(Object.values(data).sort((a, b) => a.timestamp - b.timestamp))
      else setMessages([])
    })
    return () => unsub()
  }, [selectedShop])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (location) findNearbyShops(location, radius, filterVehicle)
  }, [location, radius, filterVehicle, allShops])

  const findNearbyShops = (loc, r, vehicle) => {
    let filtered = allShops
    if (vehicle !== 'all') {
      filtered = allShops.filter(s => s.services && s.services[vehicle] && s.services[vehicle].length > 0)
    }
    const nearby = filtered
      .map(s => {
        if (!s.lat || !s.lng) return { ...s, distance: 999 }
        const dist = getDistance(loc.lat, loc.lng, s.lat, s.lng)
        return { ...s, distance: dist }
      })
      .filter(s => s.distance <= r)
      .sort((a, b) => a.distance - b.distance)

    if (nearby.length === 0 && r < 100) {
      const newR = r === 20 ? 50 : 100
      setRadius(newR)
    } else {
      setNearbyShops(nearby)
    }
  }

  const getMyLocation = () => {
    navigator.geolocation.getCurrentPosition(
      async pos => {
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        setLocation(loc)
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${loc.lat}&lon=${loc.lng}&format=json`)
        const data = await res.json()
        setLocationSearch(data.display_name || 'Current Location')
      },
      () => alert('Location access denied!')
    )
  }

  const searchLocation = async (query) => {
    setLocationSearch(query)
    if (query.length < 3) return setLocationSuggestions([])
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=5`)
      const data = await res.json()
      setLocationSuggestions(data)
    } catch { setLocationSuggestions([]) }
  }

  const selectLocation = (place) => {
    setLocation({ lat: parseFloat(place.lat), lng: parseFloat(place.lon) })
    setLocationSearch(place.display_name)
    setLocationSuggestions([])
  }

  const analyzeWithAI = async () => {
    if (!problem) return alert('Please describe your problem first!')
    setAiLoading(true)
    setAiAnalysis('')
    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_GROQ_API_KEY}`
        },
        body: JSON.stringify({
          model: 'llama3-8b-8192',
          messages: [{
            role: 'user',
            content: `I have a vehicle problem: "${problem}". Vehicle type: ${problemType || 'unknown'}. 
            Please analyze this problem briefly (2-3 sentences) and suggest what type of mechanic or service I need. Be concise and practical.`
          }],
          max_tokens: 200
        })
      })
      const data = await res.json()
      setAiAnalysis(data.choices?.[0]?.message?.content || 'Could not analyze. Please try again.')
    } catch { setAiAnalysis('AI analysis failed. Please try again.') }
    setAiLoading(false)
  }

  const sendMessage = async (text) => {
    if (!text.trim() || !selectedShop) return
    const chatId = `${selectedShop.id}_${auth.currentUser.uid}`
    await push(ref(realtimeDb, `chats/${chatId}`), {
      text, sender: auth.currentUser.uid,
      senderName: driver?.name || 'Driver',
      role: 'driver', timestamp: Date.now()
    })
    setNewMsg('')
  }

  const sendCallRequest = async () => {
    if (!callPhone.trim()) return alert('Please enter your phone number!')
    await sendMessage(`📞 CALL ME NOW! My number: ${callPhone}`)
    setShowCallRequest(false)
    setCallPhone('')
  }

  const handleLogout = async () => {
    await signOut(auth)
    navigate('/')
  }

  if (loading) return (
    <div style={{ minHeight: '100vh', background: '#DFF1F1', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
      <div style={{ fontSize: 60 }}>🚗</div>
      <p style={{ fontSize: 18, fontWeight: 700, color: '#2d5a5a' }}>Loading your dashboard...</p>
    </div>
  )

  const tabs = [
    { id: 'home', icon: '🏠', label: 'Home' },
    { id: 'map', icon: '🗺️', label: 'Map' },
    { id: 'shops', icon: '🏪', label: 'Shops' },
    { id: 'chat', icon: '💬', label: 'Chat' },
    { id: 'ai', icon: '🤖', label: 'AI Help' },
  ]

  return (
    <div style={{ minHeight: '100vh', background: bg, color: text, transition: 'all 0.3s', fontFamily: 'sans-serif' }}>

      {/* NAVBAR */}
      <nav style={{ position: 'sticky', top: 0, zIndex: 40, background: dk ? 'rgba(13,17,23,0.95)' : 'rgba(255,255,255,0.95)', backdropFilter: 'blur(20px)', borderBottom: `1px solid ${border}`, padding: '14px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 2px 20px rgba(0,0,0,0.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg,#22c55e,#3b82f6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>🚗</div>
          <span style={{ fontWeight: 900, fontSize: 18, background: 'linear-gradient(to right,#22c55e,#3b82f6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>RoadRescue</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {driver?.photoURL && <img src={driver.photoURL} alt="avatar" style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover' }} />}
          <span style={{ fontSize: 14, fontWeight: 600, color: muted }}>{driver?.name}</span>
          <button onClick={() => setDarkMode(!dk)} style={{ width: 34, height: 34, borderRadius: 10, border: `1px solid ${border}`, background: 'transparent', cursor: 'pointer', fontSize: 16 }}>{dk ? '☀️' : '🌙'}</button>
          <button onClick={() => navigate('/settings/driver')}
  style={{ padding: '8px 16px', background: dk ? 'rgba(255,255,255,0.08)' : '#f0f0f0', color: text, border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
  ⚙️ Settings
</button>
          <button onClick={handleLogout} style={{ padding: '8px 16px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>Logout</button>
        </div>
      </nav>

      {/* TAB BAR */}
      <div style={{ background: dk ? 'rgba(13,17,23,0.9)' : 'rgba(255,255,255,0.9)', backdropFilter: 'blur(20px)', borderBottom: `1px solid ${border}`, display: 'flex', justifyContent: 'center', gap: 4, padding: '8px 16px', position: 'sticky', top: 64, zIndex: 39 }}>
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            style={{ padding: '8px 18px', borderRadius: 12, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: 13, transition: 'all 0.2s', background: activeTab === tab.id ? 'linear-gradient(to right,#22c55e,#3b82f6)' : 'transparent', color: activeTab === tab.id ? '#fff' : muted }}>
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 16px' }}>

        {/* HOME TAB */}
        {activeTab === 'home' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Welcome */}
            <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 24, padding: '28px 32px', backdropFilter: 'blur(20px)', boxShadow: '0 4px 24px rgba(0,0,0,0.06)' }}>
              <h1 style={{ fontSize: 26, fontWeight: 900, marginBottom: 6 }}>Welcome back, {driver?.name}! 👋</h1>
              <p style={{ color: muted, fontSize: 14 }}>🚙 Vehicles: {driver?.vehicleTypes?.join(', ') || 'Not set'} &nbsp;•&nbsp; 📱 {driver?.phone}</p>
            </div>

            {/* Location */}
            <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 24, padding: '24px 28px', backdropFilter: 'blur(20px)', boxShadow: '0 4px 24px rgba(0,0,0,0.06)' }}>
              <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 16 }}>📍 Your Location</h2>
              <div style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
                <div style={{ flex: 1, position: 'relative' }}>
                  <input
                    style={{ width: '100%', padding: '12px 16px', borderRadius: 13, border: `1.5px solid ${dk ? 'rgba(255,255,255,0.1)' : '#e2eded'}`, background: dk ? 'rgba(255,255,255,0.05)' : '#f8fffe', color: text, fontSize: 14, outline: 'none', boxSizing: 'border-box' }}
                    placeholder="🔍 Search your location..."
                    value={locationSearch}
                    onChange={e => searchLocation(e.target.value)} />
                  {locationSuggestions.length > 0 && (
                    <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: dk ? '#1a2a3a' : '#fff', border: `1px solid ${border}`, borderRadius: 12, zIndex: 50, boxShadow: '0 8px 32px rgba(0,0,0,0.15)', maxHeight: 200, overflowY: 'auto' }}>
                      {locationSuggestions.map((s, i) => (
                        <div key={i} onClick={() => selectLocation(s)}
                          style={{ padding: '10px 14px', cursor: 'pointer', fontSize: 13, borderBottom: `1px solid ${border}`, color: text }}
                          onMouseEnter={e => e.currentTarget.style.background = dk ? 'rgba(255,255,255,0.05)' : '#f0fdf4'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                          📍 {s.display_name}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <button onClick={getMyLocation}
                  style={{ padding: '12px 20px', background: 'linear-gradient(to right,#22c55e,#3b82f6)', color: '#fff', border: 'none', borderRadius: 13, fontWeight: 700, fontSize: 13, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                  📍 My Location
                </button>
              </div>
              {location && (
                <div style={{ background: dk ? 'rgba(34,197,94,0.1)' : 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.3)', borderRadius: 12, padding: '10px 14px', fontSize: 13, color: '#16a34a' }}>
                  ✅ Location set! Lat: {location.lat.toFixed(4)}, Lng: {location.lng.toFixed(4)} — Found {nearbyShops.length} shops within {radius}km
                </div>
              )}
            </div>

            {/* Problem + AI */}
            <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 24, padding: '24px 28px', backdropFilter: 'blur(20px)', boxShadow: '0 4px 24px rgba(0,0,0,0.06)' }}>
              <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 16 }}>🤖 Describe Your Problem</h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
                {['bike', 'car', 'lorry', 'bus', 'auto', 'others'].map(v => (
                  <button key={v} onClick={() => setProblemType(v)}
                    style={{ padding: '10px 0', borderRadius: 12, border: `1.5px solid ${problemType === v ? '#22c55e' : (dk ? 'rgba(255,255,255,0.1)' : '#e2eded')}`, background: problemType === v ? 'rgba(34,197,94,0.1)' : 'transparent', color: problemType === v ? '#16a34a' : muted, fontWeight: 700, fontSize: 13, cursor: 'pointer', textTransform: 'capitalize', transition: 'all 0.2s' }}>
                    {v === 'bike' ? '🏍️' : v === 'car' ? '🚗' : v === 'lorry' ? '🚛' : v === 'bus' ? '🚌' : v === 'auto' ? '🛺' : '🔧'} {v}
                  </button>
                ))}
              </div>
              <textarea
                style={{ width: '100%', padding: '13px 16px', borderRadius: 13, border: `1.5px solid ${dk ? 'rgba(255,255,255,0.1)' : '#e2eded'}`, background: dk ? 'rgba(255,255,255,0.05)' : '#f8fffe', color: text, fontSize: 14, outline: 'none', resize: 'none', height: 90, boxSizing: 'border-box', marginBottom: 12 }}
                placeholder="Describe your problem... (e.g. my bike won't start, tyre puncture, engine overheating)"
                value={problem} onChange={e => setProblem(e.target.value)} />
              <button onClick={analyzeWithAI} disabled={aiLoading}
                style={{ width: '100%', padding: '13px 0', background: 'linear-gradient(to right,#7c3aed,#3b82f6)', color: '#fff', border: 'none', borderRadius: 13, fontWeight: 700, fontSize: 14, cursor: 'pointer', transition: 'all 0.3s' }}>
                {aiLoading ? '⏳ AI Analyzing...' : '🤖 Analyze with AI'}
              </button>
              {aiAnalysis && (
                <div style={{ marginTop: 14, background: dk ? 'rgba(124,58,237,0.1)' : 'rgba(124,58,237,0.06)', border: '1px solid rgba(124,58,237,0.2)', borderRadius: 14, padding: '14px 16px' }}>
                  <p style={{ fontWeight: 700, fontSize: 13, color: '#7c3aed', marginBottom: 6 }}>🤖 AI Analysis:</p>
                  <p style={{ fontSize: 14, lineHeight: 1.6, color: text }}>{aiAnalysis}</p>
                </div>
              )}
            </div>

            {/* Quick stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14 }}>
              {[
                { icon: '🏪', num: nearbyShops.length, label: 'Nearby Shops', color: '#22c55e' },
                { icon: '📍', num: radius + 'km', label: 'Search Radius', color: '#3b82f6' },
                { icon: '🤖', num: aiAnalysis ? '✓' : '—', label: 'AI Status', color: '#7c3aed' },
              ].map((s, i) => (
                <div key={i} style={{ background: card, border: `1px solid ${border}`, borderRadius: 20, padding: '20px', textAlign: 'center', backdropFilter: 'blur(20px)' }}>
                  <div style={{ fontSize: 28, marginBottom: 6 }}>{s.icon}</div>
                  <div style={{ fontSize: 22, fontWeight: 900, color: s.color }}>{s.num}</div>
                  <div style={{ fontSize: 12, color: muted }}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MAP TAB */}
        {activeTab === 'map' && (
          <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 24, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)' }}>
            <div style={{ padding: '20px 24px', borderBottom: `1px solid ${border}` }}>
              <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>🗺️ Live Map</h2>
              <p style={{ fontSize: 13, color: muted }}>Your location and nearby shops</p>
            </div>
            {location ? (
              <MapContainer center={[location.lat, location.lng]} zoom={12} style={{ height: 500 }}>
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="© OpenStreetMap" />
                <Marker position={[location.lat, location.lng]}>
                  <Popup>📍 Your Location</Popup>
                </Marker>
                <Circle center={[location.lat, location.lng]} radius={radius * 1000} color="#22c55e" fillOpacity={0.05} />
                {nearbyShops.map(shop => shop.lat && shop.lng && (
                  <Marker key={shop.id} position={[shop.lat, shop.lng]} icon={shopIcon}>
                    <Popup>
                      <strong>🏪 {shop.shopName}</strong><br />
                      📍 {shop.address}<br />
                      📏 {shop.distance?.toFixed(1)}km away
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            ) : (
              <div style={{ height: 400, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
                <div style={{ fontSize: 60 }}>🗺️</div>
                <p style={{ color: muted, fontSize: 16 }}>Set your location first to see the map</p>
                <button onClick={() => setActiveTab('home')} style={{ padding: '12px 24px', background: 'linear-gradient(to right,#22c55e,#3b82f6)', color: '#fff', border: 'none', borderRadius: 12, fontWeight: 700, cursor: 'pointer' }}>
                  Go to Home → Set Location
                </button>
              </div>
            )}
          </div>
        )}

        {/* SHOPS TAB */}
        {activeTab === 'shops' && (
          <div>
            {/* Filter */}
            <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 20, padding: '16px 20px', marginBottom: 16, display: 'flex', gap: 8, flexWrap: 'wrap', backdropFilter: 'blur(20px)' }}>
              {['all', 'bike', 'car', 'lorry', 'bus'].map(v => (
                <button key={v} onClick={() => setFilterVehicle(v)}
                  style={{ padding: '8px 16px', borderRadius: 10, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: 13, background: filterVehicle === v ? 'linear-gradient(to right,#22c55e,#3b82f6)' : (dk ? 'rgba(255,255,255,0.05)' : '#f0f0f0'), color: filterVehicle === v ? '#fff' : muted, transition: 'all 0.2s', textTransform: 'capitalize' }}>
                  {v === 'all' ? '🔧 All' : v === 'bike' ? '🏍️ Bike' : v === 'car' ? '🚗 Car' : v === 'lorry' ? '🚛 Lorry' : '🚌 Bus'}
                </button>
              ))}
              <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 13, color: muted }}>Radius:</span>
                {[20, 50, 100].map(r => (
                  <button key={r} onClick={() => setRadius(r)}
                    style={{ padding: '6px 12px', borderRadius: 8, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: 12, background: radius === r ? '#22c55e' : (dk ? 'rgba(255,255,255,0.05)' : '#f0f0f0'), color: radius === r ? '#fff' : muted }}>
                    {r}km
                  </button>
                ))}
              </div>
            </div>

            {!location && (
              <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 20, padding: 32, textAlign: 'center', backdropFilter: 'blur(20px)' }}>
                <div style={{ fontSize: 48, marginBottom: 12 }}>📍</div>
                <p style={{ color: muted, fontSize: 16, marginBottom: 16 }}>Set your location first to find nearby shops!</p>
                <button onClick={() => setActiveTab('home')} style={{ padding: '12px 24px', background: 'linear-gradient(to right,#22c55e,#3b82f6)', color: '#fff', border: 'none', borderRadius: 12, fontWeight: 700, cursor: 'pointer' }}>
                  Set Location
                </button>
              </div>
            )}

            {location && nearbyShops.length === 0 && (
              <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 20, padding: 32, textAlign: 'center', backdropFilter: 'blur(20px)' }}>
                <div style={{ fontSize: 48, marginBottom: 12 }}>😔</div>
                <p style={{ color: muted, fontSize: 16 }}>No shops found within {radius}km. Try increasing radius.</p>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 16 }}>
              {nearbyShops.map(shop => (
                <div key={shop.id} style={{ background: card, border: `1px solid ${border}`, borderRadius: 20, padding: '20px', backdropFilter: 'blur(20px)', boxShadow: '0 4px 20px rgba(0,0,0,0.06)', transition: 'all 0.3s' }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 12px 32px rgba(0,0,0,0.1)' }}
                  onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.06)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                    <div>
                      <h3 style={{ fontWeight: 800, fontSize: 16, marginBottom: 4 }}>{shop.shopName}</h3>
                      <p style={{ color: muted, fontSize: 13 }}>👤 {shop.ownerName}</p>
                      <p style={{ color: muted, fontSize: 13 }}>📍 {shop.address}</p>
                      <p style={{ color: muted, fontSize: 13 }}>📱 {shop.phone}</p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ padding: '4px 10px', background: 'rgba(34,197,94,0.1)', color: '#16a34a', borderRadius: 8, fontSize: 12, fontWeight: 700 }}>✅ Active</span>
                      {shop.distance < 999 && <p style={{ color: '#3b82f6', fontWeight: 700, fontSize: 13, marginTop: 4 }}>📏 {shop.distance.toFixed(1)}km</p>}
                    </div>
                  </div>
                  <div style={{ marginBottom: 14 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                      {Object.entries(shop.services || {}).flatMap(([cat, servs]) => servs.map(s => (
                        <span key={s} style={{ padding: '3px 8px', background: dk ? 'rgba(34,197,94,0.1)' : 'rgba(34,197,94,0.08)', color: '#16a34a', borderRadius: 6, fontSize: 11, fontWeight: 600 }}>{s}</span>
                      )))}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={() => { setSelectedShop(shop); setActiveTab('chat') }}
                      style={{ flex: 1, padding: '10px 0', background: 'linear-gradient(to right,#22c55e,#3b82f6)', color: '#fff', border: 'none', borderRadius: 11, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
                      💬 Message
                    </button>
                    <button onClick={() => window.open(`tel:${shop.phone}`)}
                      style={{ flex: 1, padding: '10px 0', background: 'linear-gradient(to right,#16a34a,#15803d)', color: '#fff', border: 'none', borderRadius: 11, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
                      📞 Call
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CHAT TAB */}
        {activeTab === 'chat' && (
          <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 24, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', height: 560, display: 'flex', flexDirection: 'column' }}>
            <div style={{ padding: '16px 20px', borderBottom: `1px solid ${border}`, display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 12, background: 'linear-gradient(135deg,#22c55e,#3b82f6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>🔧</div>
              <div>
                <h3 style={{ fontWeight: 800, fontSize: 15 }}>{selectedShop?.shopName || 'Select a shop first'}</h3>
                <p style={{ fontSize: 12, color: muted }}>{selectedShop ? '💬 Live Chat' : 'Go to Shops tab to select a shop'}</p>
              </div>
            </div>

            {!selectedShop ? (
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 14 }}>
                <div style={{ fontSize: 48 }}>💬</div>
                <p style={{ color: muted }}>Select a shop to start chatting</p>
                <button onClick={() => setActiveTab('shops')} style={{ padding: '10px 20px', background: 'linear-gradient(to right,#22c55e,#3b82f6)', color: '#fff', border: 'none', borderRadius: 12, fontWeight: 700, cursor: 'pointer' }}>
                  Browse Shops
                </button>
              </div>
            ) : (
              <>
                <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {messages.length === 0 && (
                    <div style={{ textAlign: 'center', color: muted, padding: 32 }}>
                      <div style={{ fontSize: 40, marginBottom: 8 }}>👋</div>
                      <p>Start the conversation with {selectedShop.shopName}</p>
                      {aiAnalysis && (
                        <button onClick={() => sendMessage(`🤖 AI Analysis: ${aiAnalysis}\n\nMy Problem: ${problem}`)}
                          style={{ marginTop: 14, padding: '10px 20px', background: 'linear-gradient(to right,#7c3aed,#3b82f6)', color: '#fff', border: 'none', borderRadius: 12, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
                          📤 Send AI Analysis to Shop
                        </button>
                      )}
                    </div>
                  )}
                  {messages.map((msg, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: msg.role === 'driver' ? 'flex-end' : 'flex-start' }}>
                      <div style={{ maxWidth: '75%', padding: '10px 14px', borderRadius: msg.role === 'driver' ? '18px 18px 4px 18px' : '18px 18px 18px 4px', background: msg.isCallRequest ? '#16a34a' : msg.role === 'driver' ? 'linear-gradient(135deg,#22c55e,#3b82f6)' : (dk ? 'rgba(255,255,255,0.08)' : '#f0f0f0'), color: msg.role === 'driver' || msg.isCallRequest ? '#fff' : text, fontSize: 14, lineHeight: 1.5 }}>
                        <p style={{ fontSize: 10, opacity: 0.7, marginBottom: 3 }}>{msg.senderName}</p>
                        <p>{msg.text}</p>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>

                {showCallRequest && (
                  <div style={{ padding: '12px 16px', background: dk ? 'rgba(34,197,94,0.1)' : 'rgba(34,197,94,0.06)', borderTop: `1px solid ${border}`, display: 'flex', gap: 8 }}>
                    <input style={{ flex: 1, padding: '10px 14px', borderRadius: 12, border: `1px solid rgba(34,197,94,0.3)`, background: 'transparent', color: text, fontSize: 13, outline: 'none' }}
                      placeholder="Your phone number..." value={callPhone} onChange={e => setCallPhone(e.target.value)} />
                    <button onClick={sendCallRequest} style={{ padding: '10px 16px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: 12, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>Send</button>
                    <button onClick={() => setShowCallRequest(false)} style={{ padding: '10px 16px', background: 'transparent', border: `1px solid ${border}`, borderRadius: 12, color: muted, cursor: 'pointer' }}>✕</button>
                  </div>
                )}

                <div style={{ padding: '12px 16px', borderTop: `1px solid ${border}`, display: 'flex', gap: 8 }}>
                  <button onClick={() => setShowCallRequest(true)}
                    style={{ padding: '10px 14px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: 12, fontWeight: 700, fontSize: 13, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                    📞 Call Me
                  </button>
                  <input style={{ flex: 1, padding: '10px 14px', borderRadius: 12, border: `1.5px solid ${dk ? 'rgba(255,255,255,0.1)' : '#e2eded'}`, background: dk ? 'rgba(255,255,255,0.05)' : '#f8fffe', color: text, fontSize: 14, outline: 'none' }}
                    placeholder="Type a message..." value={newMsg}
                    onChange={e => setNewMsg(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && sendMessage(newMsg)} />
                  <button onClick={() => sendMessage(newMsg)}
                    style={{ padding: '10px 18px', background: 'linear-gradient(to right,#22c55e,#3b82f6)', color: '#fff', border: 'none', borderRadius: 12, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
                    Send
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* AI TAB */}
        {activeTab === 'ai' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 24, padding: '24px 28px', backdropFilter: 'blur(20px)' }}>
              <h2 style={{ fontSize: 20, fontWeight: 900, marginBottom: 6 }}>🤖 AI Problem Analyzer</h2>
              <p style={{ color: muted, fontSize: 14, marginBottom: 20 }}>Powered by Groq AI (LLaMA 3) — Instant vehicle problem analysis</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8, marginBottom: 14 }}>
                {['bike', 'car', 'lorry', 'bus', 'auto', 'others'].map(v => (
                  <button key={v} onClick={() => setProblemType(v)}
                    style={{ padding: '10px 0', borderRadius: 12, border: `1.5px solid ${problemType === v ? '#7c3aed' : (dk ? 'rgba(255,255,255,0.1)' : '#e2eded')}`, background: problemType === v ? 'rgba(124,58,237,0.1)' : 'transparent', color: problemType === v ? '#7c3aed' : muted, fontWeight: 700, fontSize: 13, cursor: 'pointer', textTransform: 'capitalize', transition: 'all 0.2s' }}>
                    {v === 'bike' ? '🏍️' : v === 'car' ? '🚗' : v === 'lorry' ? '🚛' : v === 'bus' ? '🚌' : v === 'auto' ? '🛺' : '🔧'} {v}
                  </button>
                ))}
              </div>
              <textarea
                style={{ width: '100%', padding: '13px 16px', borderRadius: 13, border: `1.5px solid ${dk ? 'rgba(255,255,255,0.1)' : '#e2eded'}`, background: dk ? 'rgba(255,255,255,0.05)' : '#f8fffe', color: text, fontSize: 14, outline: 'none', resize: 'none', height: 100, boxSizing: 'border-box', marginBottom: 12 }}
                placeholder="Describe your problem in detail... (e.g. my bike won't start, making strange noise, tyre puncture, engine overheating)"
                value={problem} onChange={e => setProblem(e.target.value)} />
              <button onClick={analyzeWithAI} disabled={aiLoading}
                style={{ width: '100%', padding: '14px 0', background: aiLoading ? '#9ca3af' : 'linear-gradient(to right,#7c3aed,#3b82f6)', color: '#fff', border: 'none', borderRadius: 13, fontWeight: 700, fontSize: 15, cursor: aiLoading ? 'not-allowed' : 'pointer', transition: 'all 0.3s' }}>
                {aiLoading ? '⏳ AI is analyzing...' : '🤖 Analyze My Problem'}
              </button>
            </div>

            {aiAnalysis && (
              <div style={{ background: card, border: '1px solid rgba(124,58,237,0.2)', borderRadius: 24, padding: '24px 28px', backdropFilter: 'blur(20px)' }}>
                <h3 style={{ fontWeight: 800, fontSize: 16, color: '#7c3aed', marginBottom: 12 }}>🤖 AI Analysis Result:</h3>
                <p style={{ fontSize: 15, lineHeight: 1.7, color: text, marginBottom: 16 }}>{aiAnalysis}</p>
                {selectedShop && (
                  <button onClick={() => { sendMessage(`🤖 AI Analysis: ${aiAnalysis}\n\nMy Problem: ${problem}`); setActiveTab('chat') }}
                    style={{ padding: '11px 20px', background: 'linear-gradient(to right,#22c55e,#3b82f6)', color: '#fff', border: 'none', borderRadius: 12, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
                    📤 Send to {selectedShop.shopName}
                  </button>
                )}
                {!selectedShop && (
                  <button onClick={() => setActiveTab('shops')}
                    style={{ padding: '11px 20px', background: 'linear-gradient(to right,#22c55e,#3b82f6)', color: '#fff', border: 'none', borderRadius: 12, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
                    🏪 Find Nearby Shops
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}