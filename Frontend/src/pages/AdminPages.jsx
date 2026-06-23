import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Users, Layers, ClipboardList, ShieldAlert, Check, X,
  Trash2, Plus, AlertCircle, RefreshCw, UserCheck, UserMinus
} from 'lucide-react';
import { Card, Badge, Loader, Button, Input, Alert, Modal } from '../components/common/SharedComponents';
import { AuthService, ProductService, HelpdeskService, SystemService } from '../services/apiServices';

export const AdminPages = () => {
  const navigate = useNavigate();
  const { user } = useSelector(state => state.auth);
  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get('tab') || 'categories';

  // State caches
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [customRequests, setCustomRequests] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Category addition states
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [catError, setCatError] = useState('');
  const [catSuccess, setCatSuccess] = useState('');

  // Cascade safeguards states
  const [selectedCatToDelete, setSelectedCatToDelete] = useState(null);
  const [isCascadeModalOpen, setIsCascadeModalOpen] = useState(false);

  useEffect(() => {
    if (!user || user.role !== 'SUPER_ADMIN') {
      navigate('/dashboard');
      return;
    }
    loadTabData();
  }, [user, currentTab]);

  const loadTabData = async () => {
    setLoading(true);
    try {
      if (currentTab === 'users') {
        const uRes = await AuthService.listUsers();
        setUsers(uRes.users || []);
      } else if (currentTab === 'categories') {
        const catRes = await ProductService.getCategories();
        setCategories(catRes.categories || []);
        
        // Filter out custom custom category requests that are pending admin approval
        const allCats = catRes.categories || [];
        setCustomRequests(allCats.filter(c => c.is_custom && c.status === 'PENDING'));
      } else if (currentTab === 'tickets') {
        const tRes = await HelpdeskService.listAllTickets();
        setTickets(tRes.tickets || []);
      } else if (currentTab === 'audits') {
        const logRes = await SystemService.getActivityLogs();
        setAuditLogs(logRes.logs || []);
      }
    } catch (e) {
      console.error('Error fetching tab data:', e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleBlockUser = async (targetId, currentStatus) => {
    const nextStatus = currentStatus === 'BLOCKED' ? 'ACTIVE' : 'BLOCKED';
    if (window.confirm(`Change target user account status to ${nextStatus}?`)) {
      try {
        await AuthService.blockUser(targetId, nextStatus);
        const uRes = await AuthService.listUsers();
        setUsers(uRes.users || []);
      } catch (err) {
        alert(err.message);
      }
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    setCatError('');
    setCatSuccess('');
    if (!newCatName.trim()) return;

    try {
      await ProductService.addCategory({ name: newCatName, description: newCatDesc });
      setNewCatName('');
      setNewCatDesc('');
      setCatSuccess('Category created successfully.');
      const catRes = await ProductService.getCategories();
      setCategories(catRes.categories || []);
    } catch (err) {
      setCatError(err.message);
    }
  };

  const handleApproveCategory = async (catId) => {
    try {
      await ProductService.updateCategory(catId, { status: 'ACTIVE' });
      alert('Custom category request approved.');
      const catRes = await ProductService.getCategories();
      setCategories(catRes.categories || []);
      setCustomRequests(catRes.categories.filter(c => c.is_custom && c.status === 'PENDING'));
    } catch (err) {
      alert(err.message);
    }
  };

  const triggerSoftDeleteCategory = (cat) => {
    setSelectedCatToDelete(cat);
    setIsCascadeModalOpen(true);
  };

  const confirmSoftDeleteCategory = async () => {
    if (!selectedCatToDelete) return;
    try {
      await ProductService.deleteCategory(selectedCatToDelete.id);
      setIsCascadeModalOpen(false);
      setSelectedCatToDelete(null);
      const catRes = await ProductService.getCategories();
      setCategories(catRes.categories || []);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleTicketStatusChange = async (ticketId, nextStatus) => {
    try {
      await HelpdeskService.updateTicketStatus(ticketId, nextStatus);
      const tRes = await HelpdeskService.listAllTickets();
      setTickets(tRes.tickets || []);
    } catch (err) {
      alert(err.message);
    }
  };

  const switchTab = (tab) => {
    setSearchParams({ tab });
  };

  return (
    <div className="container" style={{ padding: '32px var(--spacing-md)' }}>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 800 }}>Super Admin Platform Command Panel</h1>
        <p style={{ fontSize: '14.5px', color: 'var(--on-surface-variant)' }}>
          Manage catalog metadata safely, resolve customer complaints, and ensure platform trading security.
        </p>
      </div>

      {/* TABS SELECTOR */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
        <Button variant={currentTab === 'categories' ? 'primary' : 'outlined'} onClick={() => switchTab('categories')} icon={Layers}>
          Categories & Cascades
        </Button>
        <Button variant={currentTab === 'users' ? 'primary' : 'outlined'} onClick={() => switchTab('users')} icon={Users}>
          Users & Suspensions
        </Button>
        <Button variant={currentTab === 'tickets' ? 'primary' : 'outlined'} onClick={() => switchTab('tickets')} icon={ClipboardList}>
          Helpdesk Tickets
        </Button>
        <Button variant={currentTab === 'audits' ? 'primary' : 'outlined'} onClick={() => switchTab('audits')} icon={ShieldAlert}>
          System Audit Logs
        </Button>
      </div>

      {/* LOADER */}
      {loading ? (
        <Loader text="Loading administrative datagrids..." />
      ) : (
        <div>
          {/* TAB 1: CATEGORIES & CASCADE RULES */}
          {currentTab === 'categories' && (
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '12px' }}>Categories List</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {categories.map(cat => (
                    <Card key={cat.id} padding="16px">
                      <div className="flex-center" style={{ justifyContent: 'space-between' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <h4 style={{ fontSize: '14.5px', fontWeight: 700 }}>{cat.name}</h4>
                            {cat.is_custom && <Badge type="warning">Custom Request</Badge>}
                            {cat.status === 'INACTIVE' && <Badge type="danger">INACTIVE</Badge>}
                          </div>
                          <p style={{ fontSize: '12.5px', color: 'var(--on-surface-variant)', marginTop: '2px' }}>
                            {cat.description || 'No description provided.'}
                          </p>
                        </div>
                        {cat.status === 'ACTIVE' && (
                          <Button variant="ghost" onClick={() => triggerSoftDeleteCategory(cat)} style={{ color: 'var(--error)' }}>
                            <Trash2 size={16} />
                          </Button>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>

                {/* APPROVED CUSTOM USER REQUESTS */}
                {customRequests.length > 0 && (
                  <div style={{ marginTop: '24px' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '12px', color: 'var(--secondary)' }}>
                      Pending Custom Category Additions
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {customRequests.map(req => (
                        <Card key={req.id} padding="16px" style={{ borderLeft: '4px solid var(--secondary)' }}>
                          <div className="flex-center" style={{ justifyContent: 'space-between' }}>
                            <div>
                              <h4 style={{ fontSize: '14px', fontWeight: 700 }}>{req.name}</h4>
                              <p style={{ fontSize: '12px', color: 'var(--on-surface-variant)' }}>Requested by Seller ID: {req.created_by}</p>
                            </div>
                            <Button variant="primary" size="small" onClick={() => handleApproveCategory(req.id)}>
                              Approve Custom Catalog
                            </Button>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <Card padding="20px">
                  <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '16px' }}>Add Crop Category</h3>
                  
                  <Alert message={catError} type="error" />
                  <Alert message={catSuccess} type="success" />

                  <form onSubmit={handleAddCategory} className="flex-center" style={{ flexDirection: 'column', gap: '12px', width: '100%' }}>
                    <Input
                      label="Category Catalog Name"
                      placeholder="e.g. Rice & Grains"
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      required
                    />
                    <div className="form-group" style={{ width: '100%' }}>
                      <label className="form-label">Description Details</label>
                      <textarea
                        rows={3}
                        placeholder="Define harvest grade indices, general crops sizes..."
                        value={newCatDesc}
                        onChange={(e) => setNewCatDesc(e.target.value)}
                        className="form-control"
                        style={{ resize: 'vertical' }}
                      />
                    </div>
                    <Button type="submit" variant="primary" fullWidth icon={Plus}>
                      Add Category
                    </Button>
                  </form>
                </Card>
              </div>
            </div>
          )}

          {/* TAB 2: USER ACCOUNT SUSPENSIONS */}
          {currentTab === 'users' && (
            <Card padding="0" style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13.5px' }}>
                <thead>
                  <tr style={{ backgroundColor: 'var(--surface-container-low)', borderBottom: '1.5px solid var(--outline-variant)' }}>
                    <th style={{ padding: '16px' }}>Name / Company</th>
                    <th style={{ padding: '16px' }}>Email Address</th>
                    <th style={{ padding: '16px' }}>Role Type</th>
                    <th style={{ padding: '16px' }}>Account Status</th>
                    <th style={{ padding: '16px', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id} style={{ borderBottom: '1px solid var(--surface-container-low)' }}>
                      <td style={{ padding: '16px', fontWeight: 700 }}>
                        {u.full_name}
                        <div style={{ fontSize: '11px', color: 'var(--on-surface-variant)', fontWeight: 500 }}>
                          {u.company_name} | {u.city}, {u.state}
                        </div>
                      </td>
                      <td style={{ padding: '16px' }}>{u.email}</td>
                      <td style={{ padding: '16px' }}>
                        <Badge type={u.role === 'SUPER_ADMIN' ? 'success' : 'info'}>{u.role}</Badge>
                      </td>
                      <td style={{ padding: '16px' }}>
                        <Badge type={u.status === 'ACTIVE' ? 'success' : 'danger'}>{u.status}</Badge>
                      </td>
                      <td style={{ padding: '16px', textAlign: 'right' }}>
                        {u.role !== 'SUPER_ADMIN' && (
                          <Button
                            variant="outlined"
                            size="small"
                            onClick={() => handleBlockUser(u.id, u.status)}
                            className="flex-center"
                          >
                            {u.status === 'BLOCKED' ? <UserCheck size={14} /> : <UserMinus size={14} />}
                            <span style={{ marginLeft: '4px' }}>{u.status === 'BLOCKED' ? 'Unblock' : 'Block'}</span>
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}

          {/* TAB 3: HELPDESK TICKETS Resolution */}
          {currentTab === 'tickets' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {tickets.length === 0 ? (
                <EmptyState title="No active helpdesk tickets" description="Farmers are completely running without complaints!" />
              ) : (
                tickets.map(ticket => (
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
                          Submitted by User ID: {ticket.user_id} | Created: {new Date(ticket.created_at).toLocaleString()}
                        </div>
                      </div>
                      <div className="flex-center" style={{ gap: '12px' }}>
                        <select
                          value={ticket.status}
                          onChange={(e) => handleTicketStatusChange(ticket.id, e.target.value)}
                          className="form-control"
                          style={{ height: '36px', fontSize: '12.5px', padding: '6px' }}
                        >
                          <option value="OPEN">OPEN</option>
                          <option value="RESOLVED">RESOLVED</option>
                          <option value="CLOSED">CLOSED</option>
                        </select>
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>
          )}

          {/* TAB 4: SYSTEM AUDIT LOG TRAILS */}
          {currentTab === 'audits' && (
            <Card padding="0" style={{ overflowY: 'auto', maxHeight: '60vh' }}>
              <div style={{ padding: '16px', fontWeight: 700, borderBottom: '1px solid var(--surface-container-high)', display: 'flex', justifyContent: 'space-between' }}>
                <span>Relational Audit Trails Logs</span>
                <Button variant="ghost" size="small" onClick={loadTabData} icon={RefreshCw}>Refresh Logs</Button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    style={{
                      padding: '12px 16px',
                      borderBottom: '1px solid var(--surface-container-low)',
                      fontSize: '12.8px',
                      display: 'flex',
                      justifyContent: 'space-between'
                    }}
                  >
                    <div>
                      <span style={{ fontWeight: 700, color: 'var(--primary)', marginRight: '8px' }}>[{log.action_type}]</span>
                      <span>{log.details}</span>
                    </div>
                    <span style={{ fontSize: '11px', color: 'var(--on-surface-variant)' }}>
                      {new Date(log.created_at).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* CASCADE SAFEGUARD WARNING DIALOG MODAL */}
      <Modal
        isOpen={isCascadeModalOpen}
        onClose={() => setIsCascadeModalOpen(false)}
        title="Cascade Protection Safeguard Warning!"
      >
        <div style={{ textAlign: 'center', padding: '10px 0' }}>
          <div className="flex-center" style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: 'rgba(186, 26, 26, 0.08)', color: 'var(--error)', margin: '0 auto 16px' }}>
            <AlertCircle size={28} />
          </div>
          <h4 style={{ fontSize: '15px', fontWeight: 800, marginBottom: '8px' }}>
            Deactivate Category: {selectedCatToDelete?.name}?
          </h4>
          <p style={{ fontSize: '13px', color: 'var(--on-surface-variant)', lineHeight: 1.5, marginBottom: '24px' }}>
            To safeguard structural integrity and secure historical trade logs, this platform employs a <strong>Cascade Safeguard Rule</strong>. 
            <br /><br />
            Deactivating a crop category will NOT delete any products. It will automatically switch the status of all related agricultural products to <strong>INACTIVE</strong>.
          </p>
          <div className="flex-center" style={{ gap: '12px' }}>
            <Button variant="outlined" onClick={() => setIsCascadeModalOpen(false)} fullWidth>
              Cancel Deactivation
            </Button>
            <Button variant="danger" onClick={confirmSoftDeleteCategory} fullWidth>
              Yes, Safely Deactivate
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
