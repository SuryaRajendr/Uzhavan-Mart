import { useMemo, useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { DashboardPage } from './pages/DashboardPage'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { AdminDashboardPage } from './pages/AdminDashboardPage'
import { DeliveryDashboardPage } from './pages/DeliveryDashboardPage'
import { HomePage } from './pages/HomePage'
import { CategoryPage } from './pages/CategoryPage'
import { ProductDetailPage } from './pages/ProductDetailPage'
import { CartPage } from './pages/CartPage'
import { MyOrdersPage } from './pages/MyOrdersPage'
import { OrderDetailsPage } from './pages/OrderDetailsPage'
import { parseJwt } from './utils/jwt'

function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('uzhavan_mart_token'))

  const handleLogin = (accessToken: string) => {
    localStorage.setItem('uzhavan_mart_token', accessToken)
    setToken(accessToken)
  }

  const handleLogout = () => {
    localStorage.removeItem('uzhavan_mart_token')
    setToken(null)
  }

  const isAuthenticated = useMemo(() => Boolean(token), [token])
  const role = useMemo(() => {
    if (!token) return null
    const decoded = parseJwt(token)
    return decoded?.role || null
  }, [token])

  const getHomeRoute = () => {
    if (!isAuthenticated) return '/home'
    if (role === 'admin') return '/admin/dashboard'
    if (role === 'delivery') return '/delivery/dashboard'
    return '/customer/dashboard'
  }

  return (
    <Routes>
      <Route path="/" element={<Navigate to={getHomeRoute()} replace />} />
      <Route path="/home" element={<HomePage />} />
      <Route path="/category/:categoryId" element={<CategoryPage />} />
      <Route path="/product/:productId" element={<ProductDetailPage />} />
      <Route path="/cart" element={<CartPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/login" element={<LoginPage onLogin={handleLogin} />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route
        path="/customer/dashboard"
        element={isAuthenticated && role === 'customer' ? <DashboardPage token={token} onLogout={handleLogout} /> : <Navigate to="/login" replace />}
      />
      <Route path="/my-orders" element={isAuthenticated && role === 'customer' ? <MyOrdersPage token={token!} /> : <Navigate to="/login" replace />} />
      <Route path="/my-orders/:orderId" element={isAuthenticated && role === 'customer' ? <OrderDetailsPage token={token!} /> : <Navigate to="/login" replace />} />
      <Route
        path="/admin/dashboard"
        element={isAuthenticated && role === 'admin' ? <AdminDashboardPage token={token!} onLogout={handleLogout} /> : <Navigate to="/login" replace />}
      />
      <Route
        path="/delivery/dashboard"
        element={isAuthenticated && role === 'delivery' ? <DeliveryDashboardPage token={token!} onLogout={handleLogout} /> : <Navigate to="/login" replace />}
      />
      <Route path="*" element={<Navigate to="/home" replace />} />
    </Routes>
  )
}

export default App
