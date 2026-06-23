import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { ClipboardList, LifeBuoy, Check, AlertCircle } from 'lucide-react';
import { Card, Button, Input, Badge, Loader, Alert } from '../components/common/SharedComponents';
import { HelpdeskService } from '../services/apiServices';

export const SupportHelpdesk = () => {
  const navigate = useNavigate();
  const { user } = useSelector(state => state.auth);

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form states
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('LOW');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadTickets = async () => {
    setLoading(true);
    try {
      const res = await HelpdeskService.getMyTickets();
      setTickets(res.tickets || []);
    } catch (e) {
      console.error('Helpdesk tickets error:', e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    loadTickets();
  }, [user, navigate]);

  const handleSubmitTicket = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!subject.trim() || !description.trim()) {
      setErrorMsg('Subject and Description fields are required.');
      return;
    }

    setSubmitting(true);
    try {
      await HelpdeskService.createTicket({ subject, description, priority });
      setSubject('');
      setDescription('');
      setPriority('LOW');
      setSuccessMsg('Support ticket logged successfully. Staff will review shortly.');
      await loadTickets();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loader text="Harvesting helpdesk support logs..." />;

  return (
    <div className="container" style={{ padding: '32px var(--spacing-md)' }}>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 800 }}>Platform Helpdesk Support Hub</h1>
        <p style={{ fontSize: '14.5px', color: 'var(--on-surface-variant)' }}>
          Submit ticket issues relating to grain transit, bid timelines disputes, or account credentials.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px' }}>
        {/* LEFT COLUMN: TICKETS LIST */}
        <div>
          <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '16px' }}>Your Active Support Tickets</h3>
          {tickets.length === 0 ? (
            <Card style={{ padding: '32px', textAlign: 'center' }}>
              <p style={{ color: 'var(--on-surface-variant)', fontSize: '13.5px' }}>
                No support tickets logged. Let us know if you run into crop listing or bid transfer issues!
              </p>
            </Card>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {tickets.map((ticket) => (
                <Card key={ticket.id} padding="16px">
                  <div className="flex-center" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <h4 style={{ fontSize: '14.5px', fontWeight: 700 }}>{ticket.subject}</h4>
                        <Badge type={ticket.priority === 'HIGH' ? 'danger' : ticket.priority === 'MEDIUM' ? 'warning' : 'info'}>
                          {ticket.priority} Priority
                        </Badge>
                      </div>
                      <p style={{ fontSize: '13px', color: 'var(--on-surface-variant)', marginTop: '4px' }}>
                        {ticket.description}
                      </p>
                      <div style={{ fontSize: '11px', color: 'var(--on-surface-variant)', marginTop: '8px' }}>
                        Created: {new Date(ticket.created_at).toLocaleString()}
                      </div>
                    </div>
                    <Badge type={ticket.status === 'RESOLVED' ? 'success' : ticket.status === 'CLOSED' ? 'danger' : 'info'}>
                      {ticket.status}
                    </Badge>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: LOG TICKET */}
        <div>
          <Card padding="24px" elevation={2}>
            <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <LifeBuoy size={18} style={{ color: 'var(--primary)' }} /> Log Support Ticket
            </h3>

            <Alert message={errorMsg} type="error" />
            <Alert message={successMsg} type="success" />

            <form onSubmit={handleSubmitTicket} className="flex-center" style={{ flexDirection: 'column', gap: '12px', width: '100%' }}>
              <Input
                label="Ticket Subject"
                placeholder="Dispute regarding Wheat grade moisture report"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
              />

              <div className="form-group" style={{ width: '100%' }}>
                <label className="form-label">Issue Details</label>
                <textarea
                  rows={4}
                  placeholder="Provide precise details, peer usernames, product links, and dispute timelines..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="form-control"
                  style={{ resize: 'vertical' }}
                  required
                />
              </div>

              <div className="form-group" style={{ width: '100%' }}>
                <label className="form-label">Priority Level</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="form-control"
                >
                  <option value="LOW">LOW PRIORITY</option>
                  <option value="MEDIUM">MEDIUM PRIORITY</option>
                  <option value="HIGH">HIGH URGENT</option>
                </select>
              </div>

              <Button type="submit" variant="primary" fullWidth loading={submitting}>
                Submit Ticket
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// COMPLIANCE POLICIES & TERMS
// ==========================================
export const CompliancePolicies = () => {
  return (
    <div className="container" style={{ padding: '48px var(--spacing-md)', maxWidth: '800px' }}>
      <h1 style={{ fontSize: '28px', fontWeight: 800, marginBottom: '8px' }}>Security & Platform Compliance Terms</h1>
      <p style={{ fontSize: '14px', color: 'var(--on-surface-variant)', marginBottom: '32px' }}>
        Last updated: May 19, 2026
      </p>

      <Card padding="32px">
        <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '10px' }}>1. Agricultural Listing Guidelines</h3>
        <p style={{ fontSize: '14px', color: 'var(--on-surface-variant)', lineHeight: 1.6, marginBottom: '24px' }}>
          All listed crops must declare exact moisture index content, size specifications, and accurate harvesting locations. 
          Misleading Grade representations are subject to immediate audit action, crop catalog suspension, and possible user blocks.
        </p>

        <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '10px' }}>2. Bid Timelines & Counter-Offers Expirations</h3>
        <p style={{ fontSize: '14px', color: 'var(--on-surface-variant)', lineHeight: 1.6, marginBottom: '24px' }}>
          By default, all buyer crop bid offers are subject to an active <strong>7-day expiration scheduler</strong>. 
          If a farmer or a buyer fails to accept, reject, or submit a counter-offer within the 7-day threshold, the system scheduler will soft-deactivate the bid to ACTIVE status EXPIRED to release volume locks.
        </p>

        <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '10px' }}>3. Category soft-deactivate Rules</h3>
        <p style={{ fontSize: '14px', color: 'var(--on-surface-variant)', lineHeight: 1.6, marginBottom: '24px' }}>
          To preserve database audit trails and historical buyer invoices, the platform uses a <strong>Cascade Safeguard Rule</strong>. 
          When an administrator deactivates a general grain category catalog, the system WILL NOT delete any related products. Instead, all related crops are set as *Inactive* to prevent new bid submissions while protecting older logs.
        </p>

        <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '10px' }}>4. SMS and Push Messaging Notifications</h3>
        <p style={{ fontSize: '14px', color: 'var(--on-surface-variant)', lineHeight: 1.6, marginBottom: '24px' }}>
          We employ SMS authentication for multi-factor login validations. Users agree to receive transaction updates, counter-offer timelines remarks, and support resolution updates directly to their configured contact parameters.
        </p>
      </Card>
    </div>
  );
};
