import React, { useEffect, useState, useRef } from 'react';

function SnapshotBadge({ text, bg, fg }) {
  const [shouldAnimate, setShouldAnimate] = useState(false);
  const prevTextRef = useRef(text);

  useEffect(() => {
    if (text && text !== prevTextRef.current) {
      setShouldAnimate(true);
      const timer = setTimeout(() => setShouldAnimate(false), 600);
      prevTextRef.current = text;
      return () => clearTimeout(timer);
    }
  }, [text]);

  return (
    <span 
      className={shouldAnimate ? 'animate-flash' : ''}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '4px 10px',
        borderRadius: '100px',
        fontSize: '12px',
        fontWeight: 500,
        backgroundColor: bg,
        color: fg,
        transition: 'all 0.3s ease'
      }}
    >
      {text}
    </span>
  );
}

export default function ReasoningTrail({ steps, accountStatus }) {
  
  const getStepLabel = (step, isPending) => {
    switch (step.tool) {
      case 'getAccountStatus':
        return isPending ? 'Checking account status' : 'Checked account status';
      case 'getBillingHistory':
        return isPending ? 'Fetching billing history' : 'Fetched billing history';
      case 'checkNetworkStatus':
        return isPending ? 'Checking network status' : 'Checked network status';
      case 'raiseTicket':
        return isPending ? 'Raising support ticket' : 'Raised support ticket';
      case 'searchKnowledgeBase':
        return isPending ? 'Searching knowledge base' : 'Searched knowledge base';
      default:
        return isPending ? `Calling ${step.tool}` : `Called ${step.tool}`;
    }
  };

  const getStepOutcome = (step) => {
    if (!step || !step.output) return '';
    if (step.output.error) return `Error: ${step.output.error}`;

    switch (step.tool) {
      case 'getAccountStatus': {
        const { status, plan, balance } = step.output;
        if (status) {
          return `Account is ${status.toLowerCase()} (${plan || 'no plan'}) with outstanding balance $${(balance || 0).toFixed(2)}`;
        }
        return step.output.message || 'Checked customer account status';
      }
      case 'getBillingHistory': {
        const bills = step.output.bills || [];
        const failedCount = bills.filter(b => b.status === 'failed').length;
        const pendingCount = bills.filter(b => b.status === 'pending').length;
        const paidCount = bills.filter(b => b.status === 'paid').length;
        if (failedCount > 0) {
          return `Found ${failedCount} failed payment${failedCount > 1 ? 's' : ''}`;
        } else if (pendingCount > 0) {
          return `Found ${pendingCount} pending charge${pendingCount > 1 ? 's' : ''}`;
        } else {
          return `Retrieved ${paidCount} bill${paidCount !== 1 ? 's' : ''}, all paid`;
        }
      }
      case 'checkNetworkStatus': {
        const { pincode, hasActiveIncident, incidents } = step.output;
        if (hasActiveIncident && incidents && incidents.length > 0) {
          return `Active outage reported in area ${pincode} (${incidents[0].description})`;
        }
        return `No active network incidents reported in pincode ${pincode}`;
      }
      case 'raiseTicket': {
        const { ticketId, status } = step.output;
        return `Raised ticket #${ticketId || ''} with status ${status || 'open'}`;
      }
      case 'searchKnowledgeBase': {
        const results = step.output.results || [];
        if (results.length > 0) {
          return `Found ${results.length} article${results.length > 1 ? 's' : ''}, best match: "${results[0].title}"`;
        }
        return 'No matching articles found in knowledge base';
      }
      default:
        return 'Completed tool execution';
    }
  };

  // Client-side computation of Account Snapshot strip
  const getAccountSnapshot = () => {
    let statusBadge = null;
    let billingBadge = null;

    // First initialize from active customer account status if loaded
    if (accountStatus) {
      const status = accountStatus.status;
      if (status) {
        const isAct = status.toLowerCase() === 'active';
        statusBadge = {
          text: `Account ${status.toLowerCase()}`,
          bg: isAct ? 'var(--success-bg)' : 'var(--danger-bg)',
          fg: isAct ? 'var(--success-text)' : 'var(--danger-text)'
        };
      }
      const bal = accountStatus.balance;
      if (typeof bal === 'number') {
        billingBadge = {
          text: bal > 0 ? 'Outstanding balance' : 'Balance paid',
          bg: bal > 0 ? 'var(--warning-bg)' : 'var(--success-bg)',
          fg: bal > 0 ? 'var(--warning-text)' : 'var(--success-text)'
        };
      }
    }

    // Overlay values from trail steps if available (prioritizing direct operations)
    for (let i = steps.length - 1; i >= 0; i--) {
      const step = steps[i];
      if (step.tool === 'getAccountStatus' && step.output && !step.output.error) {
        const status = step.output.status;
        if (status) {
          const isAct = status.toLowerCase() === 'active';
          statusBadge = {
            text: `Account ${status.toLowerCase()}`,
            bg: isAct ? 'var(--success-bg)' : 'var(--danger-bg)',
            fg: isAct ? 'var(--success-text)' : 'var(--danger-text)'
          };
        }
      }
      if (step.tool === 'getBillingHistory' && step.output && !step.output.error) {
        const bills = step.output.bills || [];
        const failedCount = bills.filter(b => b.status === 'failed').length;
        const pendingCount = bills.filter(b => b.status === 'pending').length;
        if (failedCount > 0) {
          billingBadge = {
            text: `${failedCount} failed payment${failedCount > 1 ? 's' : ''}`,
            bg: 'var(--danger-bg)',
            fg: 'var(--danger-text)'
          };
        } else if (pendingCount > 0) {
          billingBadge = {
            text: `${pendingCount} pending charge${pendingCount > 1 ? 's' : ''}`,
            bg: 'var(--warning-bg)',
            fg: 'var(--warning-text)'
          };
        } else {
          billingBadge = {
            text: 'Bills paid',
            bg: 'var(--success-bg)',
            fg: 'var(--success-text)'
          };
        }
      }
    }

    return { statusBadge, billingBadge };
  };

  const { statusBadge, billingBadge } = getAccountSnapshot();

  return (
    <div 
      style={{ 
        display: 'flex', 
        flexDirection: 'column', 
        height: '100%', 
        background: 'var(--surface-card)', 
        border: '0.5px solid var(--border)', 
        borderRadius: '12px',
        boxShadow: 'none'
      }}
    >
      {/* Title bar */}
      <div 
        style={{ 
          padding: '16px', 
          borderBottom: '0.5px solid var(--border)' 
        }}
      >
        <h2 style={{ fontSize: '16px', fontWeight: 500, color: 'var(--text-primary)', margin: 0 }}>
          Agent reasoning trail
        </h2>
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>
          Connected flow of analysis and tool invocation
        </p>
      </div>

      {/* Steps List */}
      <div 
        style={{ 
          flex: 1, 
          overflowY: 'auto', 
          padding: '20px', 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '4px' 
        }}
      >
        {steps.length === 0 ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', color: 'var(--text-muted)' }}>
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>No actions taken yet</span>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>Inference trail steps will appear here live</span>
          </div>
        ) : (
          steps.map((step, idx) => {
            const isPending = step.status === 'pending';
            const isFailed = step.status === 'failed' || (step.output && step.output.error);
            const isNotLast = idx < steps.length - 1;

            return (
              <div 
                key={idx} 
                style={{ 
                  display: 'flex', 
                  gap: '12px', 
                  position: 'relative', 
                  paddingBottom: '20px' 
                }}
              >
                {/* Timeline vertical line & node */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                  <div 
                    style={{
                      width: '16px',
                      height: '16px',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: isPending ? 'var(--accent-bg)' : isFailed ? 'var(--danger-bg)' : 'var(--success-bg)',
                      zIndex: 2,
                    }}
                  >
                    {isPending ? (
                      <div className="spinner-ring" />
                    ) : isFailed ? (
                      <span style={{ color: 'var(--danger-text)', fontSize: '10px', fontWeight: 500, lineHeight: 1 }}>✕</span>
                    ) : (
                      <span style={{ color: 'var(--success-text)', fontSize: '10px', fontWeight: 500, lineHeight: 1 }}>✓</span>
                    )}
                  </div>
                  {isNotLast && (
                    <div 
                      style={{
                        width: '1px',
                        backgroundColor: 'var(--border-strong)',
                        position: 'absolute',
                        top: '16px',
                        bottom: 0,
                        left: '8px',
                        zIndex: 1,
                      }} 
                    />
                  )}
                </div>

                {/* Step content */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', flex: 1, minWidth: 0 }}>
                  <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)' }}>
                    {getStepLabel(step, isPending)}
                  </span>
                  {!isPending && (
                    <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      {getStepOutcome(step)}
                    </span>
                  )}

                  {!isPending && (
                    <details style={{ marginTop: '4px' }}>
                      <summary 
                        className="interactive" 
                        style={{ 
                          fontSize: '12px', 
                          color: 'var(--accent)', 
                          cursor: 'pointer',
                          userSelect: 'none',
                          outline: 'none',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '2px'
                        }}
                      >
                        View details
                      </summary>
                      <div style={{ marginTop: '6px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {step.tool === 'raiseTicket' && (
                          <div style={{
                            padding: '8px',
                            backgroundColor: '#0f172a',
                            borderLeft: '3px solid var(--success-text)',
                            borderRadius: '4px',
                            fontSize: '11px',
                            fontFamily: 'monospace',
                            color: '#cbd5e1',
                            overflowX: 'auto'
                          }}>
                            <span style={{ color: 'var(--success-text)' }}>-- Postgres Transaction Log:</span>
                            <pre style={{ margin: '4px 0 0 0', color: '#94a3b8' }}>
{`INSERT INTO tickets (customer_id, issue, status, created_at)
VALUES (${step.input.customerId}, '${step.input.issue}', 'open', NOW())
RETURNING id, customer_id, issue, status, created_at;

-- Result:
1 row inserted [Ticket ID: ${step.output.ticketId || '?'}, Status: 'open']`}
                            </pre>
                          </div>
                        )}
                        <pre 
                          style={{
                            margin: 0,
                            padding: '8px',
                            backgroundColor: 'var(--surface-sunken)',
                            border: '0.5px solid var(--border)',
                            borderRadius: 'var(--radius-sm)',
                            fontSize: '12px',
                            fontFamily: 'monospace',
                            overflowX: 'auto',
                            color: 'var(--text-primary)',
                          }}
                        >
                          {JSON.stringify({ input: step.input, output: step.output }, null, 2)}
                        </pre>
                      </div>
                    </details>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Account Snapshot strip */}
      <div 
        style={{ 
          padding: '16px', 
          borderTop: '0.5px solid var(--border)',
          backgroundColor: 'var(--surface-sunken)',
          borderBottomLeftRadius: '12px',
          borderBottomRightRadius: '12px'
        }}
      >
        <span 
          style={{ 
            display: 'block', 
            fontSize: '12px', 
            fontWeight: 500, 
            color: 'var(--text-secondary)',
            marginBottom: '8px'
          }}
        >
          Account snapshot
        </span>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <SnapshotBadge 
            text={statusBadge ? statusBadge.text : 'no status loaded'} 
            bg={statusBadge ? statusBadge.bg : 'var(--border)'} 
            fg={statusBadge ? statusBadge.fg : 'var(--text-muted)'} 
          />

          <SnapshotBadge 
            text={billingBadge ? billingBadge.text : 'no billing loaded'} 
            bg={billingBadge ? billingBadge.bg : 'var(--border)'} 
            fg={billingBadge ? billingBadge.fg : 'var(--text-muted)'} 
          />
        </div>
      </div>
    </div>
  );
}
