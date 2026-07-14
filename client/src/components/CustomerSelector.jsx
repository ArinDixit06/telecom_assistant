import React, { useEffect, useState, useRef } from 'react';
import { fetchCustomers } from '../api/chat';

export default function CustomerSelector({ onCustomerChange, currentCustomer }) {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    async function loadCustomers() {
      try {
        setLoading(true);
        const data = await fetchCustomers();
        setCustomers(data);
        if (data.length > 0 && !currentCustomer) {
          onCustomerChange(data[0]);
        }
      } catch (err) {
        console.error('Failed to load customers:', err);
      } finally {
        setLoading(false);
      }
    }
    loadCustomers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (customer) => {
    onCustomerChange(customer);
    setIsOpen(false);
  };

  const getInitials = (name) => {
    if (!name) return '';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .substring(0, 2);
  };

  if (loading || !currentCustomer) {
    return (
      <div 
        className="skeleton" 
        style={{ 
          width: '180px', 
          height: '36px', 
          borderRadius: '100px' 
        }} 
      />
    );
  }

  return (
    <div ref={dropdownRef} style={{ position: 'relative', display: 'inline-block' }}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          padding: '6px 12px',
          border: '0.5px solid var(--border)',
          borderRadius: '100px',
          background: 'var(--surface-card)',
          color: 'var(--text-primary)',
          cursor: 'pointer',
          boxShadow: 'none',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = 'var(--surface-sunken)';
        }}
        onMouseLeave={(e) => {
          if (!isOpen) {
            e.currentTarget.style.backgroundColor = 'var(--surface-card)';
          }
        }}
      >
        <span 
          style={{
            width: '24px',
            height: '24px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'var(--pro-bg)',
            color: 'var(--pro-text)',
            fontSize: '12px',
            fontWeight: 500,
          }}
        >
          {getInitials(currentCustomer.name)}
        </span>
        <span style={{ fontSize: '13px', fontWeight: 500 }}>
          {currentCustomer.name}
        </span>
        <svg 
          width="12" 
          height="12" 
          viewBox="0 0 24 24" 
          fill="none" 
          stroke="currentColor" 
          strokeWidth="2" 
          strokeLinecap="round" 
          strokeLinejoin="round"
          style={{ 
            transition: 'transform 0.2s',
            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)' 
          }}
        >
          <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
      </button>

      {isOpen && (
        <div
          role="listbox"
          style={{
            position: 'absolute',
            right: 0,
            top: 'calc(100% + 8px)',
            width: '240px',
            background: 'var(--surface-card)',
            border: '0.5px solid var(--border)',
            borderRadius: 'var(--radius-md)',
            zIndex: 100,
            overflow: 'hidden',
            padding: '4px 0',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
          }}
        >
          {customers.map((c) => {
            const isSelected = c.id === currentCustomer.id;
            return (
              <button
                key={c.id}
                role="option"
                aria-selected={isSelected}
                onClick={() => handleSelect(c)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  width: '100%',
                  padding: '8px 16px',
                  border: 'none',
                  background: isSelected ? 'var(--accent-bg)' : 'transparent',
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
                onMouseEnter={(e) => {
                  if (!isSelected) {
                    e.currentTarget.style.backgroundColor = 'var(--surface-sunken)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isSelected) {
                    e.currentTarget.style.backgroundColor = 'transparent';
                  }
                }}
              >
                <span 
                  style={{ 
                    fontSize: '13px', 
                    fontWeight: 500, 
                    color: isSelected ? 'var(--accent-text)' : 'var(--text-primary)' 
                  }}
                >
                  {c.name}
                </span>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  {c.plan} · {c.pincode}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
