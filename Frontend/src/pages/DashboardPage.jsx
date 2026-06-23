import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import {
  Wheat, Sprout, TrendingUp, HandCoins, MessageSquare, Bell, Heart,
  Shield, Users, ClipboardList, HelpCircle, Layers, PlusCircle, UserX, Star
} from 'lucide-react';
import { Card, Badge, Loader, Button } from '../components/common/SharedComponents';
import { ProductService, BidService, SubscriptionService, SystemService } from '../services/apiServices';

export const DashboardPage = () => {
  const navigate = useNavigate();
  const { user } = useSelector(state => state.auth);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  // Sub-metrics arrays
  const [buyerBids, setBuyerBids] = useState([]);
  const [sellerBids, setSellerBids] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [sellerProducts, setSellerProducts] = useState([]);
  const [activeSub, setActiveSub] = useState(null);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    const loadDashboardData = async () => {
      setLoading(true);
      try {
        if (user.role === 'BUYER') {
          const bidsRes = await BidService.getBuyerBids();
          const wishRes = await ProductService.getWishlist();
          setBuyerBids(bidsRes.bids || []);
          setWishlist(wishRes.products || []);
        } else if (user.role === 'SELLER') {
          const pRes = await ProductService.getSellerProducts();
          const bidsRes = await BidService.getSellerBids();
          const subRes = await SubscriptionService.getMySubscription();
          setSellerProducts(pRes.products || []);
          setSellerBids(bidsRes.bids || []);
          setActiveSub(subRes.subscription);
        } else if (user.role === 'SUPER_ADMIN') {
          const sysRes = await SystemService.getDashboardMetrics();
          setMetrics(sysRes.metrics);
        }
      } catch (err) {
        console.error('Error fetching dashboard states:', err.message);
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, [user, navigate]);

  if (loading) {
    return <Loader text="Loading your agro dashboard aggregates..." fullScreen={false} />;
  }

  // ==========================================
  // BUYER DASHBOARD LAYOUT
  // ==========================================
  const renderBuyerDashboard = () => {
    const activeBids = buyerBids.filter(b => b.status === 'PENDING' || b.status === 'COUNTERED');
    
    return (
      <div>
        <div style={{ marginBottom: '24px' }}>
          <h2 style={{ fontSize: '22px', fontWeight: 800 }}>Welcome Back, {user.fullName}!</h2>
          <p style={{ fontSize: '14px', color: 'var(--on-surface-variant)' }}>
            Track your high-grade crop bid negotiations, check saved items, and review platform prices.
          </p>
        </div>

        {/* METRICS WIDGETS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px', marginBottom: '24px' }}>
          <Card elevation={1} padding="20px" className="hover-grow" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: 'var(--rounded-md)', backgroundColor: 'rgba(13, 99, 27, 0.08)', color: 'var(--primary)' }} className="flex-center">
              <HandCoins size={22} />
            </div>
            <div>
              <div style={{ fontSize: '20px', fontWeight: 800 }}>{buyerBids.length}</div>
              <div style={{ fontSize: '13px', color: 'var(--on-surface-variant)', fontWeight: 600 }}>Total Bids Placed</div>
            </div>
          </Card>

          <Card elevation={1} padding="20px" className="hover-grow" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: 'var(--rounded-md)', backgroundColor: 'rgba(255, 152, 0, 0.08)', color: '#c95100' }} className="flex-center">
              <Sprout size={22} />
            </div>
            <div>
              <div style={{ fontSize: '20px', fontWeight: 800 }}>{activeBids.length}</div>
              <div style={{ fontSize: '13px', color: 'var(--on-surface-variant)', fontWeight: 600 }}>Active Negotiations</div>
            </div>
          </Card>

          <Card elevation={1} padding="20px" className="hover-grow" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: 'var(--rounded-md)', backgroundColor: 'rgba(186, 26, 26, 0.08)', color: 'var(--error)' }} className="flex-center">
              <Heart size={22} />
            </div>
            <div>
              <div style={{ fontSize: '20px', fontWeight: 800 }}>{wishlist.length}</div>
              <div style={{ fontSize: '13px', color: 'var(--on-surface-variant)', fontWeight: 600 }}>Wishlist Grains</div>
            </div>
          </Card>
        </div>

        {/* TWO COLUMN CONTENT */}
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
          <div>
            <div className="flex-center" style={{ justifyContent: 'space-between', marginBottom: '12px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 700 }}>Your Active Grains Bids</h3>
              <Link to="/bids" style={{ color: 'var(--primary)', fontWeight: 600, fontSize: '13px', textDecoration: 'none' }}>
                View All Bids
              </Link>
            </div>

            {buyerBids.length === 0 ? (
              <Card style={{ textAlign: 'center', padding: '36px' }}>
                <p style={{ color: 'var(--on-surface-variant)', fontSize: '13.5px' }}>
                  No bid offers placed yet. Head over to our Marketplace!
                </p>
                <Button variant="primary" onClick={() => navigate('/products')} style={{ marginTop: '12px' }}>
                  Browse Grains Marketplace
                </Button>
              </Card>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {buyerBids.slice(0, 4).map((bid) => (
                  <Card key={bid.id} padding="16px" style={{ borderLeft: '4px solid var(--primary)' }}>
                    <div className="flex-center" style={{ justifyContent: 'space-between' }}>
                      <div>
                        <h4 style={{ fontSize: '14.5px', fontWeight: 700 }}>{bid.product_name}</h4>
                        <p style={{ fontSize: '12px', color: 'var(--on-surface-variant)' }}>
                          Placed Bid: <strong>${bid.bid_amount}</strong> for {bid.quantity} units (Grade: {bid.quality_grade})
                        </p>
                      </div>
                      <div className="flex-center" style={{ gap: '10px' }}>
                        <Badge type={
                          bid.status === 'ACCEPTED' ? 'success' :
                          bid.status === 'COUNTERED' ? 'warning' :
                          bid.status === 'REJECTED' ? 'danger' : 'info'
                        }>
                          {bid.status}
                        </Badge>
                        <Button variant="outlined" size="small" onClick={() => navigate(`/bids/${bid.id}`)}>
                          Negotiate
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>

          <div>
            <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '12px' }}>Saved Grains wishlist</h3>
            {wishlist.length === 0 ? (
              <Card style={{ padding: '20px', textAlign: 'center' }}>
                <p style={{ fontSize: '12.5px', color: 'var(--on-surface-variant)' }}>
                  Wishlist empty. Click heart icons on grain details to save.
                </p>
              </Card>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {wishlist.slice(0, 4).map(prod => (
                  <Card key={prod.id} padding="12px" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <span style={{ fontSize: '13px', fontWeight: 700 }}>{prod.name}</span>
                      <div style={{ fontSize: '11px', color: 'var(--on-surface-variant)' }}>
                        Grade: {prod.quality_grade} | ${prod.price}/{prod.unit}
                      </div>
                    </div>
                    <Button variant="ghost" onClick={() => navigate(`/products/${prod.id}`)} style={{ padding: '4px 8px', fontSize: '11px' }}>
                      View
                    </Button>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  // ==========================================
  // SELLER DASHBOARD LAYOUT
  // ==========================================
  const renderSellerDashboard = () => {
    const activeNegotiations = sellerBids.filter(b => b.status === 'PENDING' || b.status === 'COUNTERED');
    const subLimits = activeSub ? (
      activeSub.plan_type === 'FREE' ? { maxProd: 3, maxBids: 5 } :
      activeSub.plan_type === 'PREMIUM' ? { maxProd: 20, maxBids: 50 } : { maxProd: Infinity, maxBids: Infinity }
    ) : { maxProd: 3, maxBids: 5 };

    const prodProgress = (sellerProducts.length / subLimits.maxProd) * 100;

    return (
      <div>
        <div style={{ marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 style={{ fontSize: '22px', fontWeight: 800 }}>Welcome Back, {user.fullName}!</h2>
            <p style={{ fontSize: '14px', color: 'var(--on-surface-variant)' }}>
              Manage your harvest crop inventory, review active buyer bid negotiations, and track subscription limits.
            </p>
          </div>
          <Button variant="primary" icon={PlusCircle} onClick={() => navigate('/products/new')}>
            Add New Crop Listing
          </Button>
        </div>

        {/* METRICS WIDGETS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '24px' }}>
          <Card elevation={1} padding="20px" className="hover-grow" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: 'var(--rounded-md)', backgroundColor: 'rgba(13, 99, 27, 0.08)', color: 'var(--primary)' }} className="flex-center">
              <Wheat size={22} />
            </div>
            <div>
              <div style={{ fontSize: '20px', fontWeight: 800 }}>{sellerProducts.length}</div>
              <div style={{ fontSize: '13px', color: 'var(--on-surface-variant)', fontWeight: 600 }}>Crops Listed</div>
            </div>
          </Card>

          <Card elevation={1} padding="20px" className="hover-grow" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: 'var(--rounded-md)', backgroundColor: 'rgba(255, 152, 0, 0.08)', color: '#c95100' }} className="flex-center">
              <HandCoins size={22} />
            </div>
            <div>
              <div style={{ fontSize: '20px', fontWeight: 800 }}>{sellerBids.length}</div>
              <div style={{ fontSize: '13px', color: 'var(--on-surface-variant)', fontWeight: 600 }}>Active Offers Received</div>
            </div>
          </Card>

          <Card elevation={1} padding="20px" className="hover-grow" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: 'var(--rounded-md)', backgroundColor: 'rgba(0, 84, 167, 0.08)', color: 'var(--tertiary)' }} className="flex-center">
              <Star size={22} />
            </div>
            <div>
              <div style={{ fontSize: '16px', fontWeight: 800 }}>{activeSub ? activeSub.plan_type : 'FREE'}</div>
              <div style={{ fontSize: '13px', color: 'var(--on-surface-variant)', fontWeight: 600 }}>Subscription Plan</div>
            </div>
          </Card>
        </div>

        {/* TWO COLUMN CONTENT */}
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
          <div>
            <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '12px' }}>Incoming Buyer Bid Negotiations</h3>
            {sellerBids.length === 0 ? (
              <Card style={{ padding: '36px', textAlign: 'center' }}>
                <p style={{ color: 'var(--on-surface-variant)', fontSize: '13.5px' }}>
                  No bids received from buyers yet. Make sure your crop grade information is completely filled out!
                </p>
              </Card>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {sellerBids.slice(0, 4).map((bid) => (
                  <Card key={bid.id} padding="16px" style={{ borderLeft: '4px solid var(--secondary)' }}>
                    <div className="flex-center" style={{ justifyContent: 'space-between' }}>
                      <div>
                        <h4 style={{ fontSize: '14.5px', fontWeight: 700 }}>{bid.product_name}</h4>
                        <p style={{ fontSize: '12.3px', color: 'var(--on-surface-variant)' }}>
                          Buyer offer: <strong>${bid.bid_amount}</strong> for {bid.quantity} units (Grade: {bid.quality_grade})
                        </p>
                      </div>
                      <div className="flex-center" style={{ gap: '10px' }}>
                        <Badge type={
                          bid.status === 'ACCEPTED' ? 'success' :
                          bid.status === 'COUNTERED' ? 'warning' : 'info'
                        }>
                          {bid.status}
                        </Badge>
                        <Button variant="outlined" size="small" onClick={() => navigate(`/bids/${bid.id}`)}>
                          Respond / Counter
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>

          <div>
            <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '12px' }}>Subscription Limits Progress</h3>
            <Card padding="20px" style={{ borderLeft: '4px solid var(--primary)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: 600 }}>
                <span>Active Listings Limit</span>
                <span>{sellerProducts.length} / {subLimits.maxProd === Infinity ? 'Unlimited' : subLimits.maxProd}</span>
              </div>
              <div style={{ height: '8px', backgroundColor: 'var(--surface-container-high)', borderRadius: '99px', margin: '8px 0 16px', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${Math.min(prodProgress, 100)}%`, backgroundColor: 'var(--primary)', borderRadius: '99px' }} />
              </div>
              <p style={{ fontSize: '12px', color: 'var(--on-surface-variant)', marginBottom: '16px' }}>
                Increase active listings and unlock deep storage warehouses by upgrading.
              </p>
              <Button variant="secondary" onClick={() => navigate('/subscriptions')} fullWidth>
                Upgrade to Premium
              </Button>
            </Card>
          </div>
        </div>
      </div>
    );
  };

  // ==========================================
  // SUPER ADMIN DASHBOARD LAYOUT
  // ==========================================
  const renderAdminDashboard = () => {
    return (
      <div>
        <div style={{ marginBottom: '24px' }}>
          <h2 style={{ fontSize: '22px', fontWeight: 800 }}>Welcome Back, System Operator!</h2>
          <p style={{ fontSize: '14px', color: 'var(--on-surface-variant)' }}>
            Monitor system operations, manage user profiles, approve customized categories, and inspect platform logs.
          </p>
        </div>

        {/* METRICS WIDGETS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '32px' }}>
          <Card elevation={1} padding="20px" className="hover-grow" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: 'var(--rounded-md)', backgroundColor: 'rgba(13, 99, 27, 0.08)', color: 'var(--primary)' }} className="flex-center">
              <Users size={22} />
            </div>
            <div>
              <div style={{ fontSize: '20px', fontWeight: 800 }}>{metrics?.users || 0}</div>
              <div style={{ fontSize: '13px', color: 'var(--on-surface-variant)', fontWeight: 600 }}>Registered Users</div>
            </div>
          </Card>

          <Card elevation={1} padding="20px" className="hover-grow" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: 'var(--rounded-md)', backgroundColor: 'rgba(255, 152, 0, 0.08)', color: '#c95100' }} className="flex-center">
              <Sprout size={22} />
            </div>
            <div>
              <div style={{ fontSize: '20px', fontWeight: 800 }}>{metrics?.products || 0}</div>
              <div style={{ fontSize: '13px', color: 'var(--on-surface-variant)', fontWeight: 600 }}>Active Crop Listings</div>
            </div>
          </Card>

          <Card elevation={1} padding="20px" className="hover-grow" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: 'var(--rounded-md)', backgroundColor: 'rgba(0, 84, 167, 0.08)', color: 'var(--tertiary)' }} className="flex-center">
              <Star size={22} />
            </div>
            <div>
              <div style={{ fontSize: '20px', fontWeight: 800 }}>{metrics?.activeSubscriptions || 0}</div>
              <div style={{ fontSize: '13px', color: 'var(--on-surface-variant)', fontWeight: 600 }}>Paid Subscriptions</div>
            </div>
          </Card>

          <Card elevation={1} padding="20px" className="hover-grow" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: 'var(--rounded-md)', backgroundColor: 'rgba(186, 26, 26, 0.08)', color: 'var(--error)' }} className="flex-center">
              <Shield size={22} />
            </div>
            <div>
              <div style={{ fontSize: '16px', fontWeight: 800 }}>SYSTEM OK</div>
              <div style={{ fontSize: '13px', color: 'var(--on-surface-variant)', fontWeight: 600 }}>Audits Log Integrity</div>
            </div>
          </Card>
        </div>

        {/* ADMINISTRATIVE UTILITIES CONTROL TILES */}
        <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '16px' }}>Admin Utility Operations</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
          <Card padding="20px" onClick={() => navigate('/admin?tab=categories')} style={{ cursor: 'pointer' }}>
            <div className="flex-center" style={{ width: '40px', height: '40px', borderRadius: 'var(--rounded-md)', backgroundColor: 'rgba(13, 99, 27, 0.08)', color: 'var(--primary)', marginBottom: '12px' }}>
              <Layers size={20} />
            </div>
            <h4 style={{ fontSize: '14.5px', fontWeight: 700, marginBottom: '6px' }}>Crop Categories Manager</h4>
            <p style={{ fontSize: '12.5px', color: 'var(--on-surface-variant)' }}>
              Add, update, or delete grain catalogs. Employs cascading warnings safeguarding product statuses.
            </p>
          </Card>

          <Card padding="20px" onClick={() => navigate('/admin?tab=users')} style={{ cursor: 'pointer' }}>
            <div className="flex-center" style={{ width: '40px', height: '40px', borderRadius: 'var(--rounded-md)', backgroundColor: 'rgba(186, 26, 26, 0.08)', color: 'var(--error)', marginBottom: '12px' }}>
              <UserX size={20} />
            </div>
            <h4 style={{ fontSize: '14.5px', fontWeight: 700, marginBottom: '6px' }}>User Account Suspensions</h4>
            <p style={{ fontSize: '12.5px', color: 'var(--on-surface-variant)' }}>
              Toggle user block/suspend states to maintain the platform's trading integrity.
            </p>
          </Card>

          <Card padding="20px" onClick={() => navigate('/admin?tab=tickets')} style={{ cursor: 'pointer' }}>
            <div className="flex-center" style={{ width: '40px', height: '40px', borderRadius: 'var(--rounded-md)', backgroundColor: 'rgba(0, 84, 167, 0.08)', color: 'var(--tertiary)', marginBottom: '12px' }}>
              <ClipboardList size={20} />
            </div>
            <h4 style={{ fontSize: '14.5px', fontWeight: 700, marginBottom: '6px' }}>Helpdesk Ticket Queues</h4>
            <p style={{ fontSize: '12.5px', color: 'var(--on-surface-variant)' }}>
              Review support complaints, resolve farming queries, and alter ticket status indexes.
            </p>
          </Card>
        </div>
      </div>
    );
  };

  return (
    <div className="container" style={{ padding: '32px var(--spacing-md)' }}>
      {user.role === 'BUYER' && renderBuyerDashboard()}
      {user.role === 'SELLER' && renderSellerDashboard()}
      {user.role === 'SUPER_ADMIN' && renderAdminDashboard()}
    </div>
  );
};
