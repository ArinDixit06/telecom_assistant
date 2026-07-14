import React from 'react';

export default function DataCard({ type, data }) {
  if (!data) return null;

  const getStatusBadge = (status) => {
    if (!status) return null;
    const s = status.toLowerCase();
    let bg = 'var(--border)';
    let fg = 'var(--text-secondary)';
    
    if (s === 'paid' || s === 'active') {
      bg = 'var(--success-bg)';
      fg = 'var(--success-text)';
    } else if (s === 'pending' || s === 'overdue') {
      bg = 'var(--warning-bg)';
      fg = 'var(--warning-text)';
    } else if (s === 'failed' || s === 'suspended') {
      bg = 'var(--danger-bg)';
      fg = 'var(--danger-text)';
    }

    return (
      <span 
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          padding: '2px 8px',
          borderRadius: '100px',
          fontSize: '12px',
          fontWeight: 500,
          backgroundColor: bg,
          color: fg,
          textTransform: 'lowercase'
        }}
      >
        {s}
      </span>
    );
  };

  const getSeverityBadge = (severity) => {
    if (!severity) return null;
    const s = severity.toLowerCase();
    let bg = 'var(--border)';
    let fg = 'var(--text-secondary)';
    
    if (s === 'low') {
      bg = 'var(--success-bg)';
      fg = 'var(--success-text)';
    } else if (s === 'medium') {
      bg = 'var(--warning-bg)';
      fg = 'var(--warning-text)';
    } else if (s === 'high') {
      bg = 'var(--danger-bg)';
      fg = 'var(--danger-text)';
    }

    return (
      <span 
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          padding: '2px 8px',
          borderRadius: '100px',
          fontSize: '12px',
          fontWeight: 500,
          backgroundColor: bg,
          color: fg,
          textTransform: 'lowercase'
        }}
      >
        {s} severity
      </span>
    );
  };

  if (type === 'billing_history') {
    const bills = data.bills || [];
    return (
      <div 
        style={{
          background: 'var(--surface-card)',
          border: '0.5px solid var(--border)',
          borderRadius: '12px',
          padding: '12px 16px',
          width: '100%',
          marginTop: '8px',
          boxSizing: 'border-box'
        }}
      >
        <span style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '8px' }}>
          Billing history
        </span>
        {bills.length === 0 ? (
          <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>No billing history found</span>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ borderBottom: '0.5px solid var(--border)', textAlign: 'left' }}>
                <th style={{ padding: '6px 0', fontWeight: 500, color: 'var(--text-secondary)' }}>Date</th>
                <th style={{ padding: '6px 0', fontWeight: 500, color: 'var(--text-secondary)' }}>Amount</th>
                <th style={{ padding: '6px 0', fontWeight: 500, color: 'var(--text-secondary)', textAlign: 'right' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {bills.map((bill, index) => (
                <tr key={bill.id || index} style={{ borderBottom: index < bills.length - 1 ? '0.5px solid var(--surface-sunken)' : 'none' }}>
                  <td style={{ padding: '8px 0', color: 'var(--text-primary)' }}>{bill.billedOn || 'N/A'}</td>
                  <td style={{ padding: '8px 0', fontWeight: 500, color: 'var(--text-primary)' }}>${(bill.amount || 0).toFixed(2)}</td>
                  <td style={{ padding: '8px 0', textAlign: 'right' }}>{getStatusBadge(bill.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    );
  }

  if (type === 'account_status') {
    return (
      <div 
        style={{
          background: 'var(--surface-card)',
          border: '0.5px solid var(--border)',
          borderRadius: '12px',
          padding: '12px 16px',
          width: '100%',
          marginTop: '8px',
          boxSizing: 'border-box'
        }}
      >
        <span style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '8px' }}>
          Account status
        </span>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '13px' }}>
          <div>
            <span style={{ color: 'var(--text-secondary)', display: 'block', fontSize: '12px' }}>Plan</span>
            <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{data.plan || 'No active plan'}</span>
          </div>
          <div>
            <span style={{ color: 'var(--text-secondary)', display: 'block', fontSize: '12px' }}>Balance</span>
            <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>${(data.balance || 0).toFixed(2)}</span>
          </div>
          <div>
            <span style={{ color: 'var(--text-secondary)', display: 'block', fontSize: '12px', marginBottom: '2px' }}>Status</span>
            {getStatusBadge(data.status)}
          </div>
          <div>
            <span style={{ color: 'var(--text-secondary)', display: 'block', fontSize: '12px' }}>Renewal date</span>
            <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{data.planRenewalDate || 'N/A'}</span>
          </div>
        </div>
      </div>
    );
  }

  if (type === 'network_status') {
    const incidents = data.incidents || [];
    return (
      <div 
        style={{
          background: 'var(--surface-card)',
          border: '0.5px solid var(--border)',
          borderRadius: '12px',
          padding: '12px 16px',
          width: '100%',
          marginTop: '8px',
          boxSizing: 'border-box'
        }}
      >
        <span style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '8px' }}>
          Network incident details
        </span>
        {incidents.length === 0 ? (
          <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>No active incidents reported in pincode {data.pincode}</span>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {incidents.map((inc, index) => (
              <div key={inc.id || index} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)' }}>Area {data.pincode}</span>
                  {getSeverityBadge(inc.severity)}
                </div>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0 }}>{inc.description}</p>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Started: {inc.startedAt || 'N/A'}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return null;
}
