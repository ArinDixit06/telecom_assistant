import React, { useState, useRef, useEffect } from 'react';
import DataCard from './DataCard';
import { BASE_URL } from '../api/chat';

// Icons
const AntennaIcon = ({ size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 20h.01"></path>
    <path d="M8.5 16.5a5 5 0 0 1 7 0"></path>
    <path d="M5 13a10 10 0 0 1 14 0"></path>
    <path d="M1.5 9.5a15 15 0 0 1 21 0"></path>
  </svg>
);

const DEMO_STARTERS = [
  {
    label: '💳 Billing dispute',
    prompt: 'Hi, I notice a double charge on my billing history. Can you check and help me refund it?',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
        <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1-2-1Z"></path>
        <path d="M16 8H8"></path>
        <path d="M16 12H8"></path>
        <path d="M13 16H8"></path>
      </svg>
    )
  },
  {
    label: '🌐 Outage report',
    prompt: 'Is there a network outage in my area? My internet connection has been down for an hour.',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
        <path d="M12 20h.01"></path>
        <path d="M8.5 16.5a5 5 0 0 1 7 0"></path>
        <path d="M5 13a10 10 0 0 1 14 0"></path>
        <path d="M1.5 9.5a15 15 0 0 1 21 0"></path>
      </svg>
    )
  },
  {
    label: '⚡ Plan upgrade',
    prompt: 'I want to upgrade my telecom plan to get faster speeds. What options do I have?',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
        <path d="m5 12 7-7 7 7"></path>
        <path d="M12 5v14"></path>
      </svg>
    )
  }
];

export default function ChatWindow({ 
  conversationId, 
  customerId, 
  messages, 
  setMessages, 
  setSteps, 
  setIsThinking, 
  isThinking,
  onSyncAccountStatus 
}) {
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef(null);
  const lastUserMessageRef = useRef('');

  // Auto-scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking]);

  const handleSend = async (textToSend) => {
    const text = textToSend || inputValue;
    if (!text || !text.trim()) return;

    // Track last user message for retry
    lastUserMessageRef.current = text.trim();

    // Clear input
    setInputValue('');

    // 1. Add User Message
    const userMsg = { role: 'user', content: text.trim() };
    
    // Filter out previous errors from conversation state if retrying
    setMessages(prev => {
      const filtered = prev.filter(m => m.role !== 'error');
      return [...filtered, userMsg];
    });
    
    setIsThinking(true);
    setSteps([]); // Clear prior reasoning trail

    try {
      // 2. Open POST request with SSE streaming support
      const response = await fetch(`${BASE_URL}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          conversationId,
          customerId,
          message: text.trim()
        })
      });

      if (!response.ok) {
        throw new Error(`Server returned error status: ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop(); // Keep partial line for next chunk

        for (const line of lines) {
          const cleanLine = line.trim();
          if (cleanLine.startsWith('data: ')) {
            try {
              const packet = JSON.parse(cleanLine.substring(6));
              
              if (packet.type === 'step') {
                // Dynamically update or append step in reasoning trail
                setSteps(prev => {
                  const last = prev[prev.length - 1];
                  if (last && last.tool === packet.step.tool && last.status === 'pending') {
                    return [...prev.slice(0, -1), packet.step];
                  } else {
                    return [...prev, packet.step];
                  }
                });
              } else if (packet.type === 'result') {
                // Check if a ticket was raised to show confirmation chip
                const ticketStep = packet.steps.find(s => s.tool === 'raiseTicket' && s.output && s.output.ticketId);
                const ticketId = ticketStep ? ticketStep.output.ticketId : null;

                // Append final assistant response to message list
                setMessages(prev => [...prev, { 
                  role: 'assistant', 
                  content: packet.reply,
                  ticketId,
                  dataCards: packet.dataCards || []
                }]);
                
                // Ensure steps match final backend record
                setSteps(packet.steps.map(s => {
                  const isErr = s.output && s.output.error;
                  return { ...s, status: isErr ? 'failed' : 'resolved' };
                }));
                
                // Trigger profile refresh
                if (onSyncAccountStatus) {
                  onSyncAccountStatus();
                }
              } else if (packet.type === 'error') {
                setMessages(prev => [...prev, { 
                  role: 'error', 
                  content: 'Could not reach the assistant.' 
                }]);
              }
            } catch (e) {
              console.error("Error parsing streaming package:", cleanLine, e);
            }
          }
        }
      }
    } catch (error) {
      console.error("Send message error:", error);
      setMessages(prev => [...prev, { 
        role: 'error', 
        content: 'Could not reach the assistant.' 
      }]);
    } finally {
      setIsThinking(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const formatText = (text) => {
    if (!text) return '';
    
    // Safety net: strip any code blocks or raw JSON from prose text
    let formatted = text.replace(/```json[\s\S]*?```/gi, '');
    formatted = formatted.replace(/```[\s\S]*?```/gi, '');
    formatted = formatted.replace(/\{[\s\S]*?\}/g, '');
    
    // Strip markdown emphasis (asterisks) as a safety net
    formatted = formatted.replace(/\*\*?(.*?)\*\*?/g, '$1');
    formatted = formatted.trim();
    
    const lines = formatted.split('\n');
    return lines.map((line, index) => {
      if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
        return (
          <li key={index} style={{ marginLeft: '16px', marginBottom: '4px', fontSize: '15px' }}>
            <span dangerouslySetInnerHTML={{ __html: line.trim().substring(2) }} />
          </li>
        );
      }
      return (
        <div key={index} style={{ minHeight: '1.2em', marginBottom: '4px', fontSize: '15px' }}>
          <span dangerouslySetInnerHTML={{ __html: line }} />
        </div>
      );
    });
  };

  return (
    <div 
      style={{ 
        display: 'flex', 
        flexDirection: 'column', 
        height: '100%', 
        background: 'var(--surface-card)', 
        border: '0.5px solid var(--border)', 
        borderRadius: '12px',
        padding: '20px',
        boxShadow: 'none'
      }}
    >
      {/* Title bar */}
      <div style={{ marginBottom: '16px' }}>
        <h2 style={{ fontSize: '16px', fontWeight: 500, color: 'var(--text-primary)', margin: 0 }}>
          Support operations agent chat
        </h2>
      </div>

      {/* Message History Area */}
      <div 
        style={{ 
          flex: 1, 
          overflowY: 'auto', 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '16px', 
          paddingRight: '6px',
          marginBottom: '20px'
        }}
      >
        {messages.length === 0 ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '20px' }}>
            <h3 style={{ color: 'var(--text-primary)', fontSize: '16px', fontWeight: 500, marginBottom: '4px' }}>
              Telecom operations support
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', maxWidth: '340px', marginBottom: '24px' }}>
              Choose a demo scenario below or ask a question to start the operations assistant.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%', maxWidth: '320px' }}>
              {DEMO_STARTERS.map((s, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSend(s.prompt)}
                  disabled={!conversationId || isThinking}
                  style={{
                    padding: '12px 16px',
                    textAlign: 'left',
                    color: 'var(--text-primary)',
                    border: '0.5px solid var(--border)',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '13px',
                    cursor: conversationId && !isThinking ? 'pointer' : 'not-allowed',
                    backgroundColor: 'var(--surface-card)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    if (conversationId && !isThinking) {
                      e.currentTarget.style.backgroundColor = 'var(--surface-sunken)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'var(--surface-card)';
                  }}
                >
                  <span style={{ color: 'var(--accent)', display: 'inline-flex', alignItems: 'center' }}>
                    {s.icon}
                  </span>
                  <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{s.label}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            const isError = msg.role === 'error';

            if (isError) {
              return (
                <div key={idx} style={{ display: 'flex', justifyContent: 'flex-start' }}>
                  <div 
                    style={{
                      backgroundColor: 'var(--danger-bg)',
                      color: 'var(--danger-text)',
                      padding: '12px 16px',
                      borderRadius: '2px 12px 12px 12px',
                      fontSize: '15px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      maxWidth: '85%'
                    }}
                  >
                    <span>{msg.content}</span>
                    <button 
                      onClick={() => handleSend(lastUserMessageRef.current)}
                      className="interactive"
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--danger-text)',
                        fontWeight: 500,
                        textDecoration: 'underline',
                        padding: 0,
                        cursor: 'pointer',
                        fontSize: '15px'
                      }}
                    >
                      Retry
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <div 
                key={idx} 
                style={{ 
                  display: 'flex', 
                  justifyContent: isUser ? 'flex-end' : 'flex-start',
                  gap: '8px',
                  alignItems: 'flex-start'
                }}
              >
                {!isUser && (
                  <div style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    backgroundColor: 'var(--accent)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#ffffff',
                    flexShrink: 0,
                    marginTop: '2px'
                  }}>
                    <AntennaIcon size={12} color="#ffffff" />
                  </div>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: isUser ? 'flex-end' : 'flex-start', maxWidth: '85%' }}>
                  <div 
                    style={{
                      padding: '12px 16px',
                      borderRadius: isUser ? '12px 12px 2px 12px' : '2px 12px 12px 12px',
                      backgroundColor: isUser ? 'var(--accent-bg)' : 'var(--surface-sunken)',
                      border: '0.5px solid var(--border)',
                      fontSize: '15px',
                      lineHeight: '1.5',
                      color: 'var(--text-primary)'
                    }}
                  >
                    <div>{formatText(msg.content)}</div>
                  </div>
                  {!isUser && msg.dataCards && msg.dataCards.map((card, cidx) => (
                    <DataCard key={cidx} type={card.type} data={card.data} />
                  ))}
                  {!isUser && msg.ticketId && (
                    <div 
                      style={{ 
                        marginTop: '8px', 
                        display: 'inline-flex', 
                        alignItems: 'center', 
                        gap: '6px', 
                        padding: '4px 10px', 
                        borderRadius: '100px', 
                        backgroundColor: 'var(--success-bg)', 
                        color: 'var(--success-text)', 
                        fontSize: '12px', 
                        fontWeight: 500 
                      }}
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12.5 22H18a2 2 0 0 0 2-2V7.5L14.5 2H6a2 2 0 0 0-2 2v10"></path>
                        <path d="M14 2v6h6"></path>
                        <path d="m3 17 2 2 4-4"></path>
                      </svg>
                      Ticket #{msg.ticketId} raised
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        {isThinking && (
          <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', justifyContent: 'flex-start' }}>
            <div style={{
              width: '24px',
              height: '24px',
              borderRadius: '50%',
              backgroundColor: 'var(--accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              flexShrink: 0,
              marginTop: '2px'
            }}>
              <AntennaIcon size={12} color="#ffffff" />
            </div>
            <div 
              style={{
                backgroundColor: 'var(--surface-sunken)',
                padding: '12px 16px',
                borderRadius: '2px 12px 12px 12px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                minWidth: '50px',
                height: '36px'
              }}
            >
              <div className="typing-dot"></div>
              <div className="typing-dot"></div>
              <div className="typing-dot"></div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Box Area */}
      <div style={{ display: 'flex', gap: '8px' }}>
        <textarea
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyPress}
          placeholder="Ask about your bill, ticket, or network"
          disabled={!conversationId || isThinking}
          style={{
            flex: 1,
            height: '50px',
            padding: '12px',
            backgroundColor: 'var(--surface-card)',
            border: '0.5px solid var(--border)',
            borderRadius: 'var(--radius-sm)',
            color: 'var(--text-primary)',
            fontFamily: 'inherit',
            fontSize: '15px',
            resize: 'none',
            outline: 'none',
            transition: 'border-color 0.2s'
          }}
          onFocus={(e) => e.target.style.borderColor = 'var(--accent)'}
          onBlur={(e) => e.target.style.borderColor = 'var(--border)'}
        />
        <button
          onClick={() => handleSend()}
          disabled={!conversationId || isThinking || !inputValue.trim()}
          className="interactive"
          style={{
            padding: '0 24px',
            borderRadius: 'var(--radius-sm)',
            fontSize: '15px',
            fontWeight: 500,
            height: '50px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: isThinking || !inputValue.trim() || !conversationId ? 'var(--surface-sunken)' : 'var(--accent)',
            color: isThinking || !inputValue.trim() || !conversationId ? 'var(--text-muted)' : '#ffffff',
            border: 'none',
            cursor: isThinking || !inputValue.trim() || !conversationId ? 'not-allowed' : 'pointer'
          }}
        >
          Send
        </button>
      </div>
    </div>
  );
}
