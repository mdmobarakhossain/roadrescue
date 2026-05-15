import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'

function useInView(threshold = 0.1) {
  const ref = useRef(null)
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setInView(true)
    }, { threshold })
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  return [ref, inView]
}

export default function Home() {
  const navigate = useNavigate()
  const [darkMode, setDarkMode] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrollY, setScrollY] = useState(0)
  const [featuresRef, featuresInView] = useInView()
  const [stepsRef, stepsInView] = useInView()
  const [loginRef, loginInView] = useInView()

  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY)
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const dk = darkMode

  // Dark mode: deep navy/slate, Light mode: #DFF1F1 mint
  const pageBg = dk ? '#0d1117' : '#DFF1F1'
  const cardBg = dk ? 'rgba(22,32,48,0.85)' : 'rgba(255,255,255,0.75)'
  const cardBorder = dk ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.9)'
  const textMuted = dk ? '#8b9ab0' : '#5a7a7a'

  return (
    <div style={{ background: pageBg }} className="min-h-screen font-sans transition-colors duration-500" style={{ backgroundColor: pageBg, color: dk ? '#e8f0fe' : '#1a2a2a' }}>

      {/* NAVBAR */}
      <nav style={{
        position: 'fixed', top: 16, left: '50%', transform: 'translateX(-50%)',
        width: '94%', maxWidth: 1000, zIndex: 50,
        background: dk ? 'rgba(15,23,36,0.85)' : 'rgba(255,255,255,0.82)',
        border: `1px solid ${dk ? 'rgba(255,255,255,0.07)' : 'rgba(180,230,220,0.6)'}`,
        backdropFilter: 'blur(20px)', borderRadius: 18,
        boxShadow: dk ? '0 8px 32px rgba(0,0,0,0.5)' : '0 8px 32px rgba(100,200,180,0.15)',
        padding: '14px 28px', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 34, height: 34, borderRadius: 10, background: 'linear-gradient(135deg,#22c55e,#3b82f6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>🚗</div>
          <span style={{ fontSize: 20, fontWeight: 900, background: 'linear-gradient(to right,#22c55e,#3b82f6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>RoadRescue</span>
        </div>
        <div className="hidden md:flex items-center gap-8">
          {['Features', 'How it Works', 'Login'].map(item => (
            <a key={item} href={`#${item.toLowerCase().replace(/ /g, '-')}`}
              style={{ fontSize: 15, fontWeight: 600, color: dk ? '#94a3b8' : '#4a6a6a', textDecoration: 'none', transition: 'color 0.2s' }}
              onMouseEnter={e => e.target.style.color = '#22c55e'}
              onMouseLeave={e => e.target.style.color = dk ? '#94a3b8' : '#4a6a6a'}>
              {item}
            </a>
          ))}
          <button onClick={() => setDarkMode(!dk)}
            style={{ width: 38, height: 38, borderRadius: 12, border: 'none', cursor: 'pointer', fontSize: 16, background: dk ? '#1e293b' : '#e8f8f3', transition: 'transform 0.2s' }}
            onMouseEnter={e => e.target.style.transform = 'scale(1.1)'}
            onMouseLeave={e => e.target.style.transform = 'scale(1)'}>
            {dk ? '☀️' : '🌙'}
          </button>
        </div>
        <button className="md:hidden text-xl" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? '✕' : '☰'}</button>
      </nav>

      {menuOpen && (
        <div style={{ position: 'fixed', top: 78, left: '50%', transform: 'translateX(-50%)', width: '94%', zIndex: 40, background: dk ? '#0f1724' : '#fff', border: `1px solid ${dk ? '#1e293b' : '#e2f8f0'}`, borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {['Features', 'How it Works', 'Login'].map(i => <a key={i} href="#" style={{ fontWeight: 600, color: dk ? '#94a3b8' : '#4a6a6a', textDecoration: 'none' }}>{i}</a>)}
          <button onClick={() => setDarkMode(!dk)} style={{ textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600, color: dk ? '#94a3b8' : '#4a6a6a' }}>{dk ? '☀️ Light' : '🌙 Dark'}</button>
        </div>
      )}

      {/* HERO */}
      <section style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center', padding: '120px 24px 60px', position: 'relative', overflow: 'hidden' }}>
        {/* Radiance */}
        <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: 700, height: 700, borderRadius: '50%', background: 'radial-gradient(circle, rgba(34,197,94,0.12) 0%, rgba(59,130,246,0.08) 40%, transparent 70%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', top: 0, right: 0, width: 350, height: 350, borderRadius: '50%', background: 'radial-gradient(circle, rgba(59,130,246,0.08), transparent)', filter: 'blur(40px)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: 0, left: 0, width: 350, height: 350, borderRadius: '50%', background: 'radial-gradient(circle, rgba(34,197,94,0.08), transparent)', filter: 'blur(40px)', pointerEvents: 'none' }} />

        <div style={{ maxWidth: 860, width: '100%', position: 'relative' }}>
          {/* Badge */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 20px', borderRadius: 100, fontSize: 12, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 36, border: '1px solid rgba(34,197,94,0.25)', background: dk ? 'rgba(34,197,94,0.08)' : 'rgba(34,197,94,0.07)', color: '#16a34a' }}>
            🚨 AI-Powered Emergency Road Assistance
          </div>

          {/* HERO GLASS CARD */}
          <div style={{ background: cardBg, border: `1px solid ${cardBorder}`, borderRadius: 28, padding: '52px 48px', marginBottom: 20, backdropFilter: 'blur(24px)', boxShadow: dk ? '0 0 60px rgba(34,197,94,0.04), 0 20px 60px rgba(0,0,0,0.5)' : '0 0 60px rgba(34,197,94,0.06), 0 20px 60px rgba(0,0,0,0.05)', position: 'relative' }}>
            <div style={{ position: 'absolute', inset: -2, borderRadius: 30, background: 'linear-gradient(135deg,rgba(34,197,94,0.15),rgba(59,130,246,0.15))', filter: 'blur(20px)', zIndex: -1, pointerEvents: 'none' }} />
            <h1 style={{ fontSize: 'clamp(42px,7vw,78px)', fontWeight: 900, lineHeight: 1.08, letterSpacing: '-2px', marginBottom: 24 }}>
              Stuck on the<br />
              <span style={{ background: 'linear-gradient(to right,#22c55e,#14b8a6,#3b82f6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Road? 🛣️</span>
            </h1>
            <p style={{ fontSize: 18, lineHeight: 1.7, color: textMuted, maxWidth: 520, margin: '0 auto 36px' }}>
              AI finds the nearest mechanic for your exact problem — live location, instant chat, real help. In minutes, not hours.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 14 }}>
              <button onClick={() => navigate('/driver/register')}
                style={{ padding: '14px 32px', background: 'linear-gradient(to right,#22c55e,#3b82f6)', color: '#fff', border: 'none', borderRadius: 16, fontWeight: 700, fontSize: 15, cursor: 'pointer', boxShadow: '0 8px 24px rgba(34,197,94,0.3)', transition: 'all 0.3s' }}
                onMouseEnter={e => { e.target.style.transform = 'translateY(-2px)'; e.target.style.boxShadow = '0 12px 32px rgba(34,197,94,0.4)' }}
                onMouseLeave={e => { e.target.style.transform = 'translateY(0)'; e.target.style.boxShadow = '0 8px 24px rgba(34,197,94,0.3)' }}>
                🚗 Get Help Now
              </button>
              <button onClick={() => navigate('/shop/register')}
                style={{ padding: '14px 32px', background: 'transparent', color: dk ? '#94a3b8' : '#2d6a6a', border: `2px solid ${dk ? 'rgba(255,255,255,0.1)' : 'rgba(34,197,94,0.3)'}`, borderRadius: 16, fontWeight: 700, fontSize: 15, cursor: 'pointer', transition: 'all 0.3s' }}
                onMouseEnter={e => { e.target.style.transform = 'translateY(-2px)'; e.target.style.borderColor = '#22c55e'; e.target.style.color = '#22c55e' }}
                onMouseLeave={e => { e.target.style.transform = 'translateY(0)'; e.target.style.borderColor = dk ? 'rgba(255,255,255,0.1)' : 'rgba(34,197,94,0.3)'; e.target.style.color = dk ? '#94a3b8' : '#2d6a6a' }}>
                🔧 Register Shop
              </button>
            </div>
          </div>

          {/* STATS GLASS */}
          <div style={{ background: cardBg, border: `1px solid ${cardBorder}`, borderRadius: 20, padding: '24px 40px', backdropFilter: 'blur(20px)', boxShadow: dk ? '0 8px 32px rgba(0,0,0,0.3)' : '0 8px 32px rgba(0,0,0,0.04)' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 48 }}>
              {[{ num: '500+', label: 'Shops Registered' }, { num: '2,000+', label: 'Drivers Helped' }, { num: '< 5 min', label: 'Avg Response Time' }].map((s, i) => (
                <div key={i} style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 28, fontWeight: 900, background: 'linear-gradient(to right,#22c55e,#3b82f6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{s.num}</div>
                  <div style={{ fontSize: 13, color: textMuted, marginTop: 4 }}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CHOOSE ROLE */}
      <section id="login" ref={loginRef} style={{ padding: '72px 24px', position: 'relative' }}>
        <div style={{ maxWidth: 960, margin: '0 auto' }}>
          <div style={{ marginBottom: 48, transition: 'all 0.7s', opacity: loginInView ? 1 : 0, transform: loginInView ? 'translateY(0)' : 'translateY(32px)' }}>
            <p style={{ color: '#22c55e', fontWeight: 700, fontSize: 12, letterSpacing: 3, textTransform: 'uppercase', marginBottom: 12 }}>Get Started</p>
            <h2 style={{ fontSize: 'clamp(32px,5vw,48px)', fontWeight: 900, lineHeight: 1.15, letterSpacing: '-1px' }}>Choose your role<br />and join us.</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 20 }}>
            {[
              { icon: '👨‍💼', title: 'Admin', desc: 'Full platform control & analytics', gFrom: '#a855f7', gTo: '#6366f1', loginPath: '/admin/login', loginLabel: '🔐 Admin Login', regPath: null },
              { icon: '🔧', title: 'Shop Owner', desc: 'Register shop & receive customers', gFrom: '#22c55e', gTo: '#3b82f6', loginPath: '/shop/login', loginLabel: '🔑 Shop Login', regPath: '/shop/register', regLabel: '✨ Register Shop', popular: true },
              { icon: '🚗', title: 'Driver', desc: 'Find help when you need it most', gFrom: '#22c55e', gTo: '#14b8a6', loginPath: '/driver/login', loginLabel: '🔑 Driver Login', regPath: '/driver/register', regLabel: '✨ Register Now' },
            ].map((card, i) => (
              <div key={i}
                style={{ background: cardBg, border: `1px solid ${cardBorder}`, borderRadius: 24, padding: 32, backdropFilter: 'blur(20px)', boxShadow: dk ? '0 8px 32px rgba(0,0,0,0.3)' : '0 8px 32px rgba(0,0,0,0.05)', transition: 'all 0.5s', transitionDelay: `${i * 120}ms`, opacity: loginInView ? 1 : 0, transform: loginInView ? 'translateY(0)' : 'translateY(32px)', position: 'relative', cursor: 'default' }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-6px)'; e.currentTarget.style.boxShadow = dk ? '0 20px 48px rgba(0,0,0,0.5)' : '0 20px 48px rgba(0,0,0,0.1)' }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = dk ? '0 8px 32px rgba(0,0,0,0.3)' : '0 8px 32px rgba(0,0,0,0.05)' }}>
                {card.popular && <div style={{ position: 'absolute', top: -12, left: 28, padding: '4px 14px', background: 'linear-gradient(to right,#22c55e,#3b82f6)', color: '#fff', fontSize: 11, fontWeight: 700, borderRadius: 100 }}>POPULAR</div>}
                <div style={{ width: 52, height: 52, borderRadius: 16, background: `linear-gradient(135deg,${card.gFrom},${card.gTo})`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, marginBottom: 20, boxShadow: `0 8px 20px ${card.gFrom}40` }}>{card.icon}</div>
                <div style={{ fontSize: 20, fontWeight: 900, marginBottom: 6 }}>{card.title}</div>
                <div style={{ fontSize: 14, color: textMuted, marginBottom: 24 }}>{card.desc}</div>
                <button onClick={() => navigate(card.loginPath)}
                  style={{ width: '100%', padding: '13px 0', background: `linear-gradient(to right,${card.gFrom},${card.gTo})`, color: '#fff', border: 'none', borderRadius: 14, fontWeight: 700, fontSize: 14, cursor: 'pointer', marginBottom: card.regPath ? 10 : 0, transition: 'opacity 0.2s' }}
                  onMouseEnter={e => e.target.style.opacity = '0.88'}
                  onMouseLeave={e => e.target.style.opacity = '1'}>
                  {card.loginLabel}
                </button>
                {card.regPath && (
                  <button onClick={() => navigate(card.regPath)}
                    style={{ width: '100%', padding: '13px 0', background: 'transparent', color: dk ? '#94a3b8' : '#2d7a5a', border: `2px solid ${dk ? 'rgba(255,255,255,0.08)' : 'rgba(34,197,94,0.25)'}`, borderRadius: 14, fontWeight: 700, fontSize: 14, cursor: 'pointer', transition: 'all 0.2s' }}
                    onMouseEnter={e => { e.target.style.borderColor = card.gFrom; e.target.style.color = card.gFrom }}
                    onMouseLeave={e => { e.target.style.borderColor = dk ? 'rgba(255,255,255,0.08)' : 'rgba(34,197,94,0.25)'; e.target.style.color = dk ? '#94a3b8' : '#2d7a5a' }}>
                    {card.regLabel}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" ref={featuresRef} style={{ padding: '72px 24px', background: dk ? '#0a0f1a' : '#fff' }}>
        <div style={{ maxWidth: 1080, margin: '0 auto' }}>
          <div style={{ marginBottom: 48, transition: 'all 0.7s', opacity: featuresInView ? 1 : 0, transform: featuresInView ? 'translateY(0)' : 'translateY(32px)' }}>
            <p style={{ color: '#22c55e', fontWeight: 700, fontSize: 12, letterSpacing: 3, textTransform: 'uppercase', marginBottom: 12 }}>Why RoadRescue</p>
            <h2 style={{ fontSize: 'clamp(30px,5vw,46px)', fontWeight: 900, lineHeight: 1.15, letterSpacing: '-1px' }}>Everything you need,<br />when you need it most.</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 18 }}>
            {[
              { icon: '🤖', title: 'AI Problem Analysis', desc: 'Type your problem in plain words. Our AI instantly understands and matches you with the right shop.' },
              { icon: '📍', title: 'Smart Radius Search', desc: 'Finds shops at 20km first, then expands to 50km and 100km automatically if needed.' },
              { icon: '💬', title: 'Real-time Chat', desc: 'Chat directly with mechanics. Your AI-generated problem description is sent automatically.' },
              { icon: '🔔', title: 'Instant Alerts', desc: 'Shop owners get notified the moment a driver nearby needs help.' },
              { icon: '🚘', title: 'All Vehicle Types', desc: 'Bike, Car, Truck, Bus, Auto — every vehicle type and problem category covered.' },
              { icon: '⚡', title: 'Groq-Powered Speed', desc: 'Ultra-fast AI responses via Groq. No waiting. Help starts the moment you ask.' },
            ].map((f, i) => (
              <div key={i}
                style={{ background: cardBg, border: `1px solid ${cardBorder}`, borderRadius: 20, padding: '28px 28px', backdropFilter: 'blur(16px)', boxShadow: dk ? '0 4px 24px rgba(0,0,0,0.3)' : '0 4px 24px rgba(0,0,0,0.04)', transition: `all 0.6s ${i * 80}ms`, opacity: featuresInView ? 1 : 0, transform: featuresInView ? 'translateY(0)' : 'translateY(24px)' }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = dk ? '0 12px 40px rgba(0,0,0,0.4)' : '0 12px 40px rgba(34,197,94,0.1)' }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = dk ? '0 4px 24px rgba(0,0,0,0.3)' : '0 4px 24px rgba(0,0,0,0.04)' }}>
                <div style={{ fontSize: 36, marginBottom: 16 }}>{f.icon}</div>
                <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>{f.title}</div>
                <div style={{ fontSize: 14, lineHeight: 1.65, color: textMuted }}>{f.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" ref={stepsRef} style={{ padding: '72px 24px', background: dk ? '#0d1117' : '#DFF1F1' }}>
        <div style={{ maxWidth: 960, margin: '0 auto' }}>
          <div style={{ marginBottom: 48, transition: 'all 0.7s', opacity: stepsInView ? 1 : 0, transform: stepsInView ? 'translateY(0)' : 'translateY(32px)' }}>
            <p style={{ color: '#3b82f6', fontWeight: 700, fontSize: 12, letterSpacing: 3, textTransform: 'uppercase', marginBottom: 12 }}>Simple Process</p>
            <h2 style={{ fontSize: 'clamp(30px,5vw,46px)', fontWeight: 900, lineHeight: 1.15, letterSpacing: '-1px' }}>Back on road<br />in 4 steps.</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 18 }}>
            {[
              { num: '01', icon: '📝', title: 'Sign Up', desc: 'Register as Driver or Shop Owner in under 2 minutes.' },
              { num: '02', icon: '📍', title: 'Share Location', desc: 'Auto-detect your live location with one tap.' },
              { num: '03', icon: '🤖', title: 'AI Matches', desc: 'AI analyzes your problem and finds the perfect nearby shop.' },
              { num: '04', icon: '✅', title: 'Get Fixed', desc: 'Chat, confirm, get help and back on the road!' },
            ].map((s, i) => (
              <div key={i}
                style={{ background: cardBg, border: `1px solid ${cardBorder}`, borderRadius: 20, padding: '24px 22px', backdropFilter: 'blur(16px)', boxShadow: dk ? '0 4px 24px rgba(0,0,0,0.3)' : '0 4px 20px rgba(0,0,0,0.04)', transition: `all 0.6s ${i * 100}ms`, opacity: stepsInView ? 1 : 0, transform: stepsInView ? 'translateY(0)' : 'translateY(24px)', position: 'relative' }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)' }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)' }}>
                <div style={{ fontSize: 42, fontWeight: 900, color: dk ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)', marginBottom: 12, lineHeight: 1 }}>{s.num}</div>
                <div style={{ fontSize: 30, marginBottom: 10 }}>{s.icon}</div>
                <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>{s.title}</div>
                <div style={{ fontSize: 13, lineHeight: 1.6, color: textMuted }}>{s.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{ padding: '48px 24px', background: dk ? '#080d14' : '#fff', borderTop: `1px solid ${dk ? 'rgba(255,255,255,0.05)' : 'rgba(34,197,94,0.1)'}` }}>
        <div style={{ maxWidth: 1080, margin: '0 auto' }}>
          <div style={{ background: cardBg, border: `1px solid ${cardBorder}`, borderRadius: 20, padding: '24px 36px', backdropFilter: 'blur(16px)', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 10, background: 'linear-gradient(135deg,#22c55e,#3b82f6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15 }}>🚗</div>
              <span style={{ fontWeight: 900, fontSize: 17, background: 'linear-gradient(to right,#22c55e,#3b82f6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>RoadRescue</span>
            </div>
            <p style={{ fontSize: 13, color: textMuted, textAlign: 'center' }}>© 2026 Md. Mobarak Hossain — Full Stack Developer & UI/UX Designer</p>
            <div style={{ display: 'flex', gap: 24 }}>
              {['Features', 'How it Works', 'Login'].map(l => (
                <a key={l} href="#" style={{ fontSize: 13, fontWeight: 600, color: textMuted, textDecoration: 'none', transition: 'color 0.2s' }}
                  onMouseEnter={e => e.target.style.color = '#22c55e'}
                  onMouseLeave={e => e.target.style.color = textMuted}>{l}</a>
              ))}
            </div>
          </div>
        </div>
      </footer>

    </div>
  )
}