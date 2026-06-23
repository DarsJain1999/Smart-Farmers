import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Calendar, DollarSign, Sprout, ArrowRightLeft, ShieldAlert, Check, X, Send, ArrowLeft } from 'lucide-react';
import { Card, Badge, Loader, Button, Input, Alert } from '../components/common/SharedComponents';
import { BidService } from '../services/apiServices';

// ==========================================
// 1. BID LIST COMPONENT
// ==========================================
export const BidList = () => {
  const navigate = useNavigate();
  const { user } = useSelector(state => state.auth);
  
  const [bids, setBids] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    const loadBids = async () => {
      setLoading(true);
      try {
        if (user.role === 'BUYER') {
          const res = await BidService.getBuyerBids();
          setBids(res.bids || []);
        } else if (user.role === 'SELLER') {
          const res = await BidService.getSellerBids();
          setBids(res.bids || []);
        }
      } catch (e) {
        console.error('Bid list fetch failure:', e.message);
      } finally {
        setLoading(false);
      }
    };
    loadBids();
  }, [user, navigate]);

  if (loading) return <Loader text="Harvesting your active negotiations..." />;

  return (
    <div className="container" style={{ padding: '32px var(--spacing-md)' }}>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 800 }}>Your Trading Negotiations Hub</h1>
        <p style={{ fontSize: '14.5px', color: 'var(--on-surface-variant)' }}>
          {user.role === 'BUYER'
            ? 'Track your buying offers, review farmer counter remarks, and finalize grain orders.'
            : 'Respond to buyer crop bids, submit counter valuations, or accept orders.'}
        </p>
      </div>

      {bids.length === 0 ? (
        <Card style={{ textAlign: 'center', padding: '48px var(--spacing-md)' }}>
          <p style={{ color: 'var(--on-surface-variant)', fontSize: '14px' }}>No negotiation history found.</p>
          <Button variant="primary" onClick={() => navigate('/products')} style={{ marginTop: '16px' }}>
            Go to Grains Exchange
          </Button>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {bids.map((bid) => (
            <Card
              key={bid.id}
              onClick={() => navigate(`/bids/${bid.id}`)}
              style={{
                cursor: 'pointer',
                borderLeft: `4px solid ${
                  bid.status === 'ACCEPTED' ? 'var(--primary)' :
                  bid.status === 'REJECTED' ? 'var(--error)' : 'var(--secondary)'
                }`
              }}
            >
              <div className="grid-cols-12" style={{ gap: '12px', alignItems: 'center' }}>
                <div style={{ gridColumn: 'span 4' }}>
                  <h3 style={{ fontSize: '15px', fontWeight: 800 }}>{bid.product_name}</h3>
                  <span style={{ fontSize: '11.5px', color: 'var(--on-surface-variant)' }}>
                    Grade: {bid.quality_grade} | Moisture: {bid.moisture_content}%
                  </span>
                </div>

                <div style={{ gridColumn: 'span 3', textAlign: 'center' }}>
                  <div style={{ fontSize: '11px', color: 'var(--on-surface-variant)', fontWeight: 600 }}>Active Price Offer</div>
                  <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--primary)' }}>
                    ${bid.bid_amount} <span style={{ fontSize: '11px', fontWeight: 500, color: 'var(--on-surface-variant)' }}>/ {bid.unit}</span>
                  </div>
                </div>

                <div style={{ gridColumn: 'span 3', textAlign: 'center' }}>
                  <div style={{ fontSize: '11px', color: 'var(--on-surface-variant)', fontWeight: 600 }}>Negotiated Volume</div>
                  <div style={{ fontSize: '14px', fontWeight: 700 }}>
                    {bid.quantity} {bid.unit}s
                  </div>
                </div>

                <div style={{ gridColumn: 'span 2', display: 'flex', justifyContent: 'flex-end', gap: '12px', alignItems: 'center' }}>
                  <Badge type={
                    bid.status === 'ACCEPTED' ? 'success' :
                    bid.status === 'REJECTED' ? 'danger' :
                    bid.status === 'EXPIRED' ? 'danger' : 'warning'
                  }>
                    {bid.status}
                  </Badge>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

// ==========================================
// 2. BID DETAILS & TIMELINE COMPONENT
// ==========================================
export const BidDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector(state => state.auth);

  const [bid, setBid] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [loading, setLoading] = useState(true);

  // Counter form states
  const [counterAmount, setCounterAmount] = useState('');
  const [counterQty, setCounterQty] = useState('');
  const [remarks, setRemarks] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadBidData = async () => {
    setLoading(true);
    try {
      const res = await BidService.getDetails(id);
      setBid(res.bid);
      setTimeline(res.timeline || []);
      setCounterAmount(res.bid.bid_amount);
      setCounterQty(res.bid.quantity);
    } catch (e) {
      console.error('Bid details load error:', e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    loadBidData();
  }, [id, user, navigate]);

  const handleStatusChange = async (action) => {
    if (window.confirm(`Are you sure you want to ${action} this trade deal offer?`)) {
      try {
        if (action === 'ACCEPT') {
          await BidService.acceptBid(id);
        } else {
          await BidService.rejectBid(id);
        }
        await loadBidData();
      } catch (err) {
        alert(err.message);
      }
    }
  };

  const handleCounterOffer = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitSuccess('');

    if (!counterAmount || counterAmount <= 0) {
      setSubmitError('Enter a valid counter valuation.');
      return;
    }
    if (!counterQty || counterQty <= 0) {
      setSubmitError('Enter a valid negotiated volume.');
      return;
    }

    setSubmitting(true);
    try {
      await BidService.createNegotiation({
        bidId: bid.id,
        counterAmount: parseFloat(counterAmount),
        counterQuantity: parseFloat(counterQty),
        remarks
      });
      setRemarks('');
      setSubmitSuccess('Counter offer submitted successfully!');
      await loadBidData();
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loader text="Constructing interactive negotiation timelines..." />;
  if (!bid) return <div className="container flex-center" style={{ minHeight: '50vh' }}><h3>Bid negotiations not found.</h3></div>;

  // Compute expired indicators (7 days = 7 * 24 * 60 * 60 * 1000)
  const isExpired = bid.status === 'EXPIRED';
  
  // Decide who has the ball: who sent the last item?
  const lastItem = timeline[timeline.length - 1];
  const isLastSenderMe = lastItem ? lastItem.sender_id === user.id : bid.buyer_id === user.id;
  const canRespond = !isExpired && bid.status !== 'ACCEPTED' && bid.status !== 'REJECTED' && !isLastSenderMe;

  return (
    <div className="container" style={{ padding: '32px var(--spacing-md)' }}>
      <Link to="/bids" style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--primary)', textDecoration: 'none', fontWeight: 600, marginBottom: '24px' }}>
        <ArrowLeft size={16} /> Back to Negotiations Hub
      </Link>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px' }}>
        {/* LEFT COLUMN: INTERACTIVE TIMELINE */}
        <div>
          <Card style={{ marginBottom: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--primary)' }}>CROP POSTING</span>
                <h1 style={{ fontSize: '20px', fontWeight: 800 }}>{bid.product_name}</h1>
                <p style={{ fontSize: '12.5px', color: 'var(--on-surface-variant)', marginTop: '2px' }}>
                  Grade: {bid.quality_grade} | Moisture: {bid.moisture_content}% | Base Asking: ${bid.base_asking_price}/{bid.unit}
                </p>
              </div>
              <Badge type={
                bid.status === 'ACCEPTED' ? 'success' :
                bid.status === 'REJECTED' ? 'danger' :
                bid.status === 'EXPIRED' ? 'danger' : 'warning'
              }>
                {bid.status}
              </Badge>
            </div>

            {isExpired && (
              <div
                className="flex-center"
                style={{
                  backgroundColor: 'rgba(186, 26, 26, 0.05)',
                  border: '1.5px solid var(--error)',
                  borderRadius: 'var(--rounded-md)',
                  padding: '12px',
                  gap: '10px',
                  marginTop: '16px',
                  color: 'var(--error)',
                  fontSize: '13px',
                  fontWeight: 600,
                  justifyContent: 'flex-start'
                }}
              >
                <ShieldAlert size={18} />
                <span>Trade Negotiation Expired: This offer passed the 7-day default limit and has closed automatically.</span>
              </div>
            )}
          </Card>

          {/* CHRONOLOGICAL TIMELINE */}
          <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '16px' }}>Negotiation Timeline Track</h3>
          
          <div style={{ position: 'relative', paddingLeft: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Thread timeline track line */}
            <div style={{ position: 'absolute', left: '6px', top: '10px', bottom: '10px', width: '2px', backgroundColor: 'var(--surface-container-highest)' }} />

            {/* BASE PLACED BID */}
            <div style={{ position: 'relative' }}>
              <div style={{ position: 'absolute', left: '-24px', top: '4px', width: '12px', height: '12px', borderRadius: '50%', backgroundColor: 'var(--primary)' }} />
              <Card padding="14px" style={{ backgroundColor: 'var(--surface-container-low)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: 'var(--on-surface-variant)', marginBottom: '6px' }}>
                  <span style={{ fontWeight: 700 }}>Buyer Opened Trade Offer</span>
                  <span>{new Date(bid.created_at).toLocaleString()}</span>
                </div>
                <p style={{ fontSize: '13.5px', color: 'var(--on-surface)', fontWeight: 500 }}>
                  Placed initial trade offer of <strong>${bid.initial_bid_amount}</strong> / {bid.unit} for <strong>{bid.initial_quantity}</strong> units.
                </p>
              </Card>
            </div>

            {/* INTERACTIVE CHRONOLOGY */}
            {timeline.map((neg, idx) => {
              const isSenderMe = neg.sender_id === user.id;
              
              return (
                <div key={neg.id} style={{ position: 'relative' }}>
                  <div style={{
                    position: 'absolute',
                    left: '-24px',
                    top: '4px',
                    width: '12px',
                    height: '12px',
                    borderRadius: '50%',
                    backgroundColor: isSenderMe ? 'var(--tertiary)' : 'var(--secondary)'
                  }} />
                  <Card padding="14px" style={{ border: isSenderMe ? '1px solid var(--outline-variant)' : undefined }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: 'var(--on-surface-variant)', marginBottom: '6px' }}>
                      <span style={{ fontWeight: 700 }}>
                        {isSenderMe ? 'You submitted Counter-Offer' : 'Peer submitted Counter-Offer'}
                      </span>
                      <span>{new Date(neg.created_at).toLocaleString()}</span>
                    </div>
                    <p style={{ fontSize: '13.5px', color: 'var(--on-surface)', fontWeight: 500, marginBottom: '6px' }}>
                      Counter Value: <strong>${neg.counter_amount}</strong> / {bid.unit} for <strong>{neg.counter_quantity}</strong> units.
                    </p>
                    {neg.remarks && (
                      <p style={{ fontSize: '12.5px', color: 'var(--on-surface-variant)', fontStyle: 'italic', backgroundColor: 'var(--surface-container-low)', padding: '8px', borderRadius: 'var(--rounded-sm)' }}>
                        "{neg.remarks}"
                      </p>
                    )}
                  </Card>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT COLUMN: NEGOTIATE DECK ACTIONS */}
        <div>
          {canRespond ? (
            <Card elevation={2} padding="24px">
              <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '16px' }}>Negotiation Actions</h3>
              
              {/* ACCEPT/REJECT (IF SELLER or if BUYER counter-offered back) */}
              <div style={{ display: 'flex', gap: '10px', marginBottom: '24px' }}>
                <Button variant="primary" icon={Check} onClick={() => handleStatusChange('ACCEPT')} fullWidth>
                  Accept Deal
                </Button>
                <Button variant="danger" icon={X} onClick={() => handleStatusChange('REJECT')} fullWidth>
                  Reject Deal
                </Button>
              </div>

              <div style={{ height: '1px', backgroundColor: 'var(--surface-container-high)', margin: '16px 0' }} />

              {/* CREATE COUNTER-OFFER */}
              <h4 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '12px' }}>Or Counter-Offer Back</h4>

              <Alert message={submitError} type="error" />
              <Alert message={submitSuccess} type="success" />

              <form onSubmit={handleCounterOffer} className="flex-center" style={{ flexDirection: 'column', gap: '12px', width: '100%' }}>
                <Input
                  label="Counter Price ($)"
                  name="counterAmount"
                  type="number"
                  step="0.01"
                  value={counterAmount}
                  onChange={(e) => setCounterAmount(e.target.value)}
                  required
                />
                <Input
                  label={`Counter Quantity (${bid.unit}s)`}
                  name="counterQty"
                  type="number"
                  value={counterQty}
                  onChange={(e) => setCounterQty(e.target.value)}
                  required
                />
                <div className="form-group" style={{ width: '100%' }}>
                  <label className="form-label">Negotiation Remarks</label>
                  <textarea
                    rows={3}
                    placeholder="Provide reasoning, transport scheduling details, or grading remarks..."
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    className="form-control"
                    style={{ resize: 'vertical' }}
                  />
                </div>

                <Button type="submit" variant="secondary" fullWidth loading={submitting}>
                  Submit Counter-Offer
                </Button>
              </form>
            </Card>
          ) : (
            <Card padding="20px" style={{ backgroundColor: 'var(--surface-container-low)', textAlign: 'center' }}>
              <p style={{ fontSize: '13px', color: 'var(--on-surface-variant)' }}>
                {isExpired
                  ? 'This negotiation track has expired and cannot be modified.'
                  : bid.status === 'ACCEPTED' || bid.status === 'REJECTED'
                  ? `This trade has already been ${bid.status.toLowerCase()}.`
                  : 'Waiting for peer response. You will receive an SMS/email notification once they make a counter-offer.'}
              </p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
