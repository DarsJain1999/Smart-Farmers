import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, Navigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Wheat, LayoutDashboard, MessageSquare, HandCoins, User, LogOut,
  Bell, HelpCircle, Shield, Sparkles, Star
} from 'lucide-react';
import { authActions } from './redux/slices';

// PAGES IMPORTS
import { Login, Register } from './pages/AuthPages';
import { DashboardPage } from './pages/DashboardPage';
import { ProductList, ProductDetails, ProductForm } from './pages/ProductPages';
import { BidList, BidDetails } from './pages/BidPages';
import { ChatPages } from './pages/ChatPages';
import { SubscriptionPages } from './pages/SubscriptionPages';
import { SupportHelpdesk, CompliancePolicies } from './pages/StaticPages';
import { AdminPages } from './pages/AdminPages';

// ==========================================
// AUTH GUARD HOOK
// ==========================================
const PrivateRoute = ({ children, allowedRoles = [] }) => {
  const { isAuthenticated, user } = useSelector(state => state.auth);
  
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

// ==========================================
// MASTER APP LAYOUT
// ==========================================
const AppLayout = ({ children }) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user, isAuthenticated } = useSelector(state => state.auth);
  const { items: notifs } = useSelector(state => state.notifications);

  const handleLogout = () => {
    dispatch(authActions.logoutUser());
    navigate('/login');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', backgroundColor: 'var(--background)' }}>
      {/* AGRO NAVIGATION HEADER */}
      <header style={{
        backgroundColor: 'var(--surface)',
        borderBottom: '1.5px solid var(--surface-container-high)',
        boxShadow: 'var(--elevation-1)',
        position: 'sticky',
        top: 0,
        zIndex: 900
      }}>
        <div className="container" style={{ height: '72px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {/* Platform Brand */}
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '8px', textDecoration: 'none', color: 'var(--primary)' }}>
            <div className="flex-center" style={{
              width: '40px',
              height: '40px',
              borderRadius: 'var(--rounded-full)',
              backgroundColor: 'rgba(13, 99, 27, 0.08)'
            }}>
              <Wheat size={24} />
            </div>
            <div>
              <span style={{ fontSize: '18px', fontWeight: 800, color: 'var(--on-surface)', display: 'block', lineHeight: 1.1 }}>
                Smart Farmers
              </span>
              <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Exchange Platform
              </span>
            </div>
          </Link>

          {/* Navigation Links */}
          {isAuthenticated && user && (
            <nav className="flex-center" style={{ gap: '6px' }}>
              <Link to="/dashboard" className="btn-agro btn-agro-ghost" style={{ fontSize: '13.5px', gap: '6px' }}>
                <LayoutDashboard size={16} /> Dashboard
              </Link>
              <Link to="/products" className="btn-agro btn-agro-ghost" style={{ fontSize: '13.5px', gap: '6px' }}>
                <Wheat size={16} /> Marketplace
              </Link>
              <Link to="/bids" className="btn-agro btn-agro-ghost" style={{ fontSize: '13.5px', gap: '6px' }}>
                <HandCoins size={16} /> Negotiations
              </Link>
              <Link to="/messages" className="btn-agro btn-agro-ghost" style={{ fontSize: '13.5px', gap: '6px' }}>
                <MessageSquare size={16} /> Chat & AI Advisor
              </Link>
              {user.role === 'SUPER_ADMIN' && (
                <Link to="/admin" className="btn-agro btn-agro-ghost" style={{ fontSize: '13.5px', gap: '6px', color: 'var(--error)' }}>
                  <Shield size={16} /> Admin Console
                </Link>
              )}
            </nav>
          )}

          {/* User Metrics & Quick Settings */}
          <div className="flex-center" style={{ gap: '16px' }}>
            {isAuthenticated && user ? (
              <div className="flex-center" style={{ gap: '12px' }}>
                {/* Notifications Bell */}
                <div style={{ position: 'relative', cursor: 'pointer' }} className="flex-center" onClick={() => navigate('/dashboard')}>
                  <Bell size={20} style={{ color: 'var(--on-surface-variant)' }} />
                  {notifs && notifs.filter(n => !n.is_read).length > 0 && (
                    <span style={{
                      position: 'absolute',
                      top: '-6px',
                      right: '-6px',
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      backgroundColor: 'var(--error)',
                      color: 'var(--on-error)',
                      fontSize: '10px',
                      fontWeight: 700
                    }} className="flex-center">
                      {notifs.filter(n => !n.is_read).length}
                    </span>
                  )}
                </div>

                {/* Subscriptions badge */}
                {user.role === 'SELLER' && (
                  <Link to="/subscriptions" style={{ textDecoration: 'none' }}>
                    <Badge type="info" style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                      <Star size={12} fill="currentColor" /> Premium
                    </Badge>
                  </Link>
                )}

                {/* User Dropdown Profile trigger */}
                <div style={{ height: '32px', width: '1px', backgroundColor: 'var(--surface-container-highest)' }} />
                
                <div className="flex-center" style={{ gap: '8px' }}>
                  <div className="flex-center" style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    backgroundColor: 'var(--surface-container-high)',
                    color: 'var(--primary)',
                    fontWeight: 700
                  }}>
                    {user.fullName.charAt(0)}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--on-surface)' }}>{user.fullName}</span>
                    <span style={{ fontSize: '10.5px', color: 'var(--on-surface-variant)', fontWeight: 600 }}>{user.role}</span>
                  </div>
                </div>

                {/* Logout */}
                <button
                  onClick={handleLogout}
                  style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--error)' }}
                  className="flex-center hover-grow"
                  title="Sign Out"
                >
                  <LogOut size={20} />
                </button>
              </div>
            ) : (
              <div className="flex-center" style={{ gap: '8px' }}>
                <Link to="/login" className="btn-agro btn-agro-outlined">Sign In</Link>
                <Link to="/register" className="btn-agro btn-agro-primary">Register Account</Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* PRIMARY MASTER BODY SCAPE */}
      <main style={{ flex: 1, paddingBottom: '48px' }}>
        {children}
      </main>

      {/* PLATFORM COMPLIANCE FOOTER */}
      <footer style={{
        backgroundColor: 'var(--surface)',
        borderTop: '1.5px solid var(--surface-container-high)',
        padding: '32px 0',
        marginTop: 'auto'
      }}>
        <div className="container flex-center" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '20px' }}>
          <div>
            <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--on-surface)' }}>
              Smart Farmers Marketplace Platform
            </span>
            <p style={{ fontSize: '12px', color: 'var(--on-surface-variant)', marginTop: '4px' }}>
              &copy; 2026 Agro-Modernist trading exchange. Secure bid networks logs.
            </p>
          </div>
          <div className="flex-center" style={{ gap: '16px', fontSize: '13px' }}>
            <Link to="/privacy-policy" style={{ color: 'var(--on-surface-variant)', textDecoration: 'none' }}>
              Terms & Compliance Policies
            </Link>
            <span style={{ color: 'var(--outline-variant)' }}>|</span>
            <Link to="/helpdesk" style={{ color: 'var(--on-surface-variant)', textDecoration: 'none' }}>
              Disputes Support Helpdesk
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

// ==========================================
// CORE APP ROUTER DEFINITIONS
// ==========================================
const App = () => {
  return (
    <Router>
      <AppLayout>
        <Routes>
          {/* Public authentication portals */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          
          {/* Safeguarded private cockpits */}
          <Route path="/dashboard" element={
            <PrivateRoute>
              <DashboardPage />
            </PrivateRoute>
          } />
          
          {/* Crops marketplace routes */}
          <Route path="/products" element={
            <PrivateRoute>
              <ProductList />
            </PrivateRoute>
          } />
          <Route path="/products/new" element={
            <PrivateRoute allowedRoles={['SELLER', 'SUPER_ADMIN']}>
              <ProductForm />
            </PrivateRoute>
          } />
          <Route path="/products/:id" element={
            <PrivateRoute>
              <ProductDetails />
            </PrivateRoute>
          } />
          <Route path="/products/:id/edit" element={
            <PrivateRoute allowedRoles={['SELLER', 'SUPER_ADMIN']}>
              <ProductForm />
            </PrivateRoute>
          } />

          {/* Bids negotiations routes */}
          <Route path="/bids" element={
            <PrivateRoute>
              <BidList />
            </PrivateRoute>
          } />
          <Route path="/bids/:id" element={
            <PrivateRoute>
              <BidDetails />
            </PrivateRoute>
          } />

          {/* Chat and AI modules */}
          <Route path="/messages" element={
            <PrivateRoute>
              <ChatPages />
            </PrivateRoute>
          } />

          {/* Subscription package pages */}
          <Route path="/subscriptions" element={
            <PrivateRoute>
              <SubscriptionPages />
            </PrivateRoute>
          } />

          {/* Support and compliance routes */}
          <Route path="/helpdesk" element={
            <PrivateRoute>
              <SupportHelpdesk />
            </PrivateRoute>
          } />
          <Route path="/privacy-policy" element={<CompliancePolicies />} />

          {/* Super admin routes */}
          <Route path="/admin" element={
            <PrivateRoute allowedRoles={['SUPER_ADMIN']}>
              <AdminPages />
            </PrivateRoute>
          } />

          {/* Catch all fallback redirects */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AppLayout>
    </Router>
  );
};

export default App;
