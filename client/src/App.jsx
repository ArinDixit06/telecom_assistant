import React, { useState, useEffect } from 'react';
import CustomerSelector from './components/CustomerSelector';
import ChatWindow from './components/ChatWindow';
import ReasoningTrail from './components/ReasoningTrail';
import { startConversation, fetchAccountStatus } from './api/chat';

// Icon
const AntennaIcon = ({ size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 20h.01"></path>
    <path d="M8.5 16.5a5 5 0 0 1 7 0"></path>
    <path d="M5 13a10 10 0 0 1 14 0"></path>
    <path d="M1.5 9.5a15 15 0 0 1 21 0"></path>
  </svg>
);

export default function App() {
  const [currentCustomer, setCurrentCustomer] = useState(null);
  const [accountStatus, setAccountStatus] = useState(null);
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [steps, setSteps] = useState([]);
  const [isThinking, setIsThinking] = useState(false);
  
  // Mobile / responsive width detection
  const [isMobile, setIsMobile] = useState(window.innerWidth < 900);
  const [isTrailCollapsed, setIsTrailCollapsed] = useState(true);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 900);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleCustomerChange = async (customer) => {
    setCurrentCustomer(customer);
    setMessages([]);
    setSteps([]);
    setIsThinking(false);
    setAccountStatus(null);
    setIsTrailCollapsed(true);
    
    // 1. Load active account details (non-blocking)
    syncAccountStatus(customer.id);
    
    // 2. Start a conversation session on backend database
    try {
      const convo = await startConversation(customer.id);
      setConversationId(convo.id);
    } catch (err) {
      console.error('Failed to start conversation:', err);
    }
  };

  const syncAccountStatus = async (customerId) => {
    const id = customerId || currentCustomer?.id;
    if (!id) return;
    
    try {
      const acc = await fetchAccountStatus(id);
      setAccountStatus(acc);
    } catch (err) {
      console.error('Failed to sync customer account status:', err);
    }
  };

  return (
    <div 
      style={{ 
        display: 'flex', 
        flexDirection: 'column', 
        height: '100vh', 
        maxHeight: '100vh',
        backgroundColor: 'var(--surface-page)',
        color: 'var(--text-primary)',
        overflow: 'hidden'
      }}
    >
      {/* Header Bar */}
      <header 
        style={{
          padding: '12px 24px',
          borderBottom: '0.5px solid var(--border)',
          background: 'var(--surface-card)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          zIndex: 10,
          flexShrink: 0
        }}
      >
        {/* Left side: Icon + Product Name */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div 
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '8px',
              backgroundColor: 'var(--accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff'
            }}
          >
            <AntennaIcon size={16} color="#ffffff" />
          </div>
          <span 
            style={{ 
              fontSize: '16px', 
              fontWeight: 500, 
              color: 'var(--text-primary)',
              letterSpacing: '-0.01em' 
            }}
          >
            Telecom ops assistant
          </span>
        </div>
        
        {/* Right side: Mock customer selector as a small pill */}
        <CustomerSelector 
          onCustomerChange={handleCustomerChange}
          currentCustomer={currentCustomer}
        />
      </header>

      {/* Main Multi-Panel Workspace */}
      <main 
        style={{
          flex: 1,
          padding: '16px',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0
        }}
      >
        {isMobile ? (
          <div 
            style={{ 
              display: 'flex', 
              flexDirection: 'column', 
              gap: '16px', 
              overflowY: 'auto', 
              flex: 1 
            }}
          >
            <div style={{ height: '500px', flexShrink: 0 }}>
              <ChatWindow 
                conversationId={conversationId}
                customerId={currentCustomer?.id}
                messages={messages}
                setMessages={setMessages}
                setSteps={setSteps}
                isThinking={isThinking}
                setIsThinking={setIsThinking}
                onSyncAccountStatus={syncAccountStatus}
              />
            </div>
            
            <button
              onClick={() => setIsTrailCollapsed(!isTrailCollapsed)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 16px',
                background: 'var(--surface-card)',
                border: '0.5px solid var(--border)',
                borderRadius: '12px',
                cursor: 'pointer',
                width: '100%',
                color: 'var(--text-primary)',
                fontWeight: 500,
                borderStyle: 'solid'
              }}
              className="interactive"
            >
              <span style={{ fontSize: '13px' }}>
                {isTrailCollapsed ? 'Show reasoning trail' : 'Hide reasoning trail'}
              </span>
              <span 
                style={{
                  fontSize: '12px',
                  fontWeight: 500,
                  padding: '2px 8px',
                  borderRadius: '100px',
                  backgroundColor: 'var(--accent-bg)',
                  color: 'var(--accent-text)'
                }}
              >
                {steps.length} step{steps.length !== 1 ? 's' : ''}
              </span>
            </button>

            {!isTrailCollapsed && (
              <div style={{ height: '400px', marginBottom: '24px', flexShrink: 0 }}>
                <ReasoningTrail 
                  steps={steps}
                  accountStatus={accountStatus}
                />
              </div>
            )}
          </div>
        ) : (
          <div 
            style={{ 
              display: 'flex', 
              gap: '16px', 
              flex: 1, 
              minHeight: 0 
            }}
          >
            {/* Left Panel: Chat (58% width) */}
            <div style={{ flex: '0 0 58%', height: '100%', minHeight: 0 }}>
              <ChatWindow 
                conversationId={conversationId}
                customerId={currentCustomer?.id}
                messages={messages}
                setMessages={setMessages}
                setSteps={setSteps}
                isThinking={isThinking}
                setIsThinking={setIsThinking}
                onSyncAccountStatus={syncAccountStatus}
              />
            </div>

            {/* Right Panel: Reasoning Trail (42% width) */}
            <div style={{ flex: '0 0 42%', height: '100%', minHeight: 0 }}>
              <ReasoningTrail 
                steps={steps}
                accountStatus={accountStatus}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
