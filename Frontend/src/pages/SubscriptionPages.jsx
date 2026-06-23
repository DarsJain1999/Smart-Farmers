import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Check, Star, Zap, ShieldCheck } from 'lucide-react';
import { Card, Button, Badge, Loader, Alert } from '../components/common/SharedComponents';
import { SubscriptionService } from '../services/apiServices';

export const SubscriptionPages = () => {
  const navigate = useNavigate();
  const { user } = useSelector(state => state.auth);
  
  const [activeSub, setActiveSub] = useState(null);
  const [loading, setLoading] = useState(true);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submittingPlan, setSubmittingPlan] = useState('');

  const loadSub = async () => {
    setLoading(true);
    try {
      const res = await SubscriptionService.getMySubscription();
      setActiveSub(res.subscription);
    } catch (e) {
      console.error('Subscription error:', e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    loadSub();
  }, [user, navigate]);

  const handleUpgrade = async (planType) => {
    setErrorMsg('');
    setSuccessMsg('');
    setSubmittingPlan(planType);

    try {
      await SubscriptionService.upgradeSubscription(planType);
      setSuccessMsg(`Congratulations! Upgraded to ${planType} subscription package.`);
      await loadSub();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmittingPlan('');
    }
  };

  if (loading) return <Loader text="Querying your active subscription states..." />;

  const activePlan = activeSub ? activeSub.plan_type : 'FREE';

  const plans = [
    {
      name: 'FREE',
      icon: Zap,
      price: '$0',
      period: 'Forever',
      features: [
        'List up to 3 active agricultural crops',
        'Place up to 5 concurrent buyer bids',
        '7-day bid expiry protection logs',
        'Access to basic AI FAQ Assistant replies',
        'Standard Email support resolution queues'
      ],
      badge: 'Starter'
    },
    {
      name: 'PREMIUM',
      icon: Star,
      price: '$49',
      period: 'per month',
      features: [
        'List up to 20 active agricultural crops',
        'Place up to 50 concurrent buyer bids',
        'Priority SMS & push notifications updates',
        'Deep cold storage warehouse recommendation index',
        'AI chatbot personalized location forecasts',
        'Dedicated helpdesk ticket channels'
      ],
      badge: 'Popular',
      color: 'var(--primary)'
    },
    {
      name: 'ENTERPRISE',
      icon: ShieldCheck,
      price: '$199',
      period: 'per month',
      features: [
        'UNLIMITED agricultural crop listings',
        'UNLIMITED concurrent buyer bids',
        'Custom category request expedited approvals',
        'Direct automated trading API sync access',
        'Instant multi-broker crop bulk distribution tools',
        '24/7 Priority support hotline resolutions'
      ],
      badge: 'Enterprise',
      color: 'var(--secondary)'
    }
  ];

  return (
    <div className="container" style={{ padding: '32px var(--spacing-md)' }}>
      <div style={{ marginBottom: '32px', textAlign: 'center' }}>
        <h1 style={{ fontSize: '26px', fontWeight: 800 }}>Premium Trading Packages Subscription Plan</h1>
        <p style={{ fontSize: '15px', color: 'var(--on-surface-variant)', maxWidth: '600px', margin: '8px auto 0' }}>
          Select the correct volume scope matching your farm harvest levels or bulk crop brokerage.
        </p>
      </div>

      <Alert message={errorMsg} type="error" />
      <Alert message={successMsg} type="success" />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
        {plans.map((p) => {
          const PlanIcon = p.icon;
          const isActive = activePlan === p.name;
          
          return (
            <Card
              key={p.name}
              elevation={isActive ? 3 : 1}
              style={{
                border: isActive ? `2.5px solid ${p.color || 'var(--primary)'}` : undefined,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                position: 'relative'
              }}
            >
              {isActive && (
                <div style={{
                  position: 'absolute',
                  top: '-14px',
                  left: '50%',
                  transform: 'translateX(-50%)'
                }}>
                  <Badge type="success" style={{ padding: '6px 12px', fontSize: '11px', boxShadow: 'var(--elevation-1)' }}>
                    ACTIVE PLAN
                  </Badge>
                </div>
              )}

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <div className="flex-center" style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: 'var(--rounded-md)',
                    backgroundColor: 'rgba(13, 99, 27, 0.08)',
                    color: p.color || 'var(--outline)'
                  }}>
                    <PlanIcon size={22} />
                  </div>
                  <Badge type="info">{p.badge}</Badge>
                </div>

                <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '8px' }}>{p.name} PLAN</h3>
                
                <div style={{ display: 'flex', alignItems: 'baseline', marginBottom: '24px' }}>
                  <span style={{ fontSize: '32px', fontWeight: 800 }}>{p.price}</span>
                  <span style={{ fontSize: '13.5px', color: 'var(--on-surface-variant)', marginLeft: '4px' }}>/ {p.period}</span>
                </div>

                <div style={{ height: '1px', backgroundColor: 'var(--surface-container-high)', margin: '16px 0' }} />

                <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {p.features.map((f, idx) => (
                    <li key={idx} style={{ display: 'flex', gap: '10px', fontSize: '13px', color: 'var(--on-surface-variant)', alignItems: 'flex-start' }}>
                      <Check size={16} style={{ color: 'var(--primary)', flexShrink: 0, marginTop: '2px' }} />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div style={{ marginTop: '32px' }}>
                <Button
                  variant={isActive ? 'outlined' : p.name === 'PREMIUM' ? 'primary' : 'secondary'}
                  disabled={isActive || submittingPlan !== ''}
                  onClick={() => handleUpgrade(p.name)}
                  fullWidth
                  loading={submittingPlan === p.name}
                >
                  {isActive ? 'Current Plan' : `Upgrade to ${p.name}`}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
