import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Home from './pages/Home/Home'
import AdminLogin from './pages/Auth/AdminLogin'
import ShopLogin from './pages/Auth/ShopLogin'
import DriverLogin from './pages/Auth/DriverLogin'
import AdminDashboard from './pages/Admin/AdminDashboard'
import ShopDashboard from './pages/Shop/ShopDashboard'
import DriverDashboard from './pages/Driver/DriverDashboard'
import Settings from './pages/Settings/Settings'

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/shop/login" element={<ShopLogin />} />
        <Route path="/shop/register" element={<ShopLogin />} />
        <Route path="/driver/login" element={<DriverLogin />} />
        <Route path="/driver/register" element={<DriverLogin />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/shop/dashboard" element={<ShopDashboard />} />
        <Route path="/driver/dashboard" element={<DriverDashboard />} />
        <Route path="/settings/:role" element={<Settings />} />
      </Routes>
    </Router>
  )
}

export default App