import React, { useEffect, useState, useRef } from 'react';
import { useSelector } from 'react-redux';
import io from 'socket.io-client';
import { Send, MessageSquare, Bot, User, Sparkles, AlertCircle, MapPin, SunDim, DollarSign } from 'lucide-react';
import { Card, Badge, Loader, Button, Input } from '../components/common/SharedComponents';
import { MessageService, SystemService } from '../services/apiServices';

export const ChatPages = () => {
  const { user } = useSelector(state => state.auth);
  const [activeTab, setActiveTab] = useState('direct'); // direct, ai

  // Direct Chats states
  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [typedMessage, setTypedMessage] = useState('');
  const [loadingChats, setLoadingChats] = useState(true);
  const [peerTyping, setPeerTyping] = useState(false);

  // AI Assistant states
  const [aiHistory, setAiHistory] = useState([
    { sender: 'bot', text: 'Hi! I am your Agro-Modernist Advisor. Ask me anything about:\n1. Market crop index prices ("What is the wheat price?")\n2. Weather reports ("Weather forecast")\n3. Warehouse/Cold Storage facilities nearby ("Find grain storage")' }
  ]);
  const [aiInput, setAiInput] = useState('');
  const [aiLocation, setAiLocation] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const socketRef = useRef(null);
  const chatBottomRef = useRef(null);
  const aiBottomRef = useRef(null);

  // Initialize WebSockets
  useEffect(() => {
    if (!user) return;

    // Connect to Backend Socket Server
    socketRef.current = io('http://localhost:5000');

    // Register active user
    socketRef.current.emit('register_user', user.id);

    // Dynamic messaging dispatchers
    socketRef.current.on('receive_direct_message', (msg) => {
      // If we are currently chatting with the sender, append to logs
      if (selectedChat && (msg.sender_id === selectedChat.peer_id || msg.receiver_id === selectedChat.peer_id)) {
        setMessages(prev => [...prev, msg]);
      }
      loadChatsSummary(); // refresh threads aggregate
    });

    socketRef.current.on('peer_typing', ({ productId, typing }) => {
      setPeerTyping(typing);
    });

    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, [user, selectedChat]);

  const loadChatsSummary = async () => {
    setLoadingChats(true);
    try {
      const res = await MessageService.getChats();
      setChats(res.chats || []);
    } catch (e) {
      console.error('Chats summary loading error:', e.message);
    } finally {
      setLoadingChats(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadChatsSummary();
    }
  }, [user]);

  const selectThread = async (chat) => {
    setSelectedChat(chat);
    setMessages([]);
    try {
      const res = await MessageService.getMessages(chat.peer_id, chat.product_id);
      setMessages(res.messages || []);
    } catch (e) {
      console.error('Thread loading error:', e.message);
    }
  };

  const handleSendDirect = (e) => {
    e.preventDefault();
    if (!typedMessage.trim() || !selectedChat) return;

    const payload = {
      senderId: user.id,
      receiverId: selectedChat.peer_id,
      productId: selectedChat.product_id,
      bidId: selectedChat.bid_id || null,
      content: typedMessage
    };

    // Emit live over Socket.io
    if (socketRef.current) {
      socketRef.current.emit('send_direct_message', payload);
      // Append optimistically
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender_id: user.id,
        receiver_id: selectedChat.peer_id,
        content: typedMessage,
        created_at: new Date().toISOString()
      }]);
    }

    setTypedMessage('');
    // Stop typing indicators
    socketRef.current.emit('typing_stop', { receiverId: selectedChat.peer_id, productId: selectedChat.product_id });
  };

  const handleTyping = (e) => {
    setTypedMessage(e.target.value);
    if (!socketRef.current || !selectedChat) return;

    if (e.target.value.length > 0) {
      socketRef.current.emit('typing_start', { receiverId: selectedChat.peer_id, productId: selectedChat.product_id });
    } else {
      socketRef.current.emit('typing_stop', { receiverId: selectedChat.peer_id, productId: selectedChat.product_id });
    }
  };

  const handleSendAi = async (e) => {
    e.preventDefault();
    if (!aiInput.trim()) return;

    const query = aiInput;
    setAiHistory(prev => [...prev, { sender: 'user', text: query }]);
    setAiInput('');
    setAiLoading(true);

    try {
      const res = await SystemService.queryChatbot(query, aiLocation);
      setAiHistory(prev => [...prev, { sender: 'bot', text: res.reply }]);
    } catch (err) {
      setAiHistory(prev => [...prev, { sender: 'bot', text: 'Error connecting to agricultural intelligence model. Please retry.' }]);
    } finally {
      setAiLoading(false);
    }
  };

  // Scroll to bottom helper
  useEffect(() => {
    if (chatBottomRef.current) chatBottomRef.current.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (aiBottomRef.current) aiBottomRef.current.scrollIntoView({ behavior: 'smooth' });
  }, [aiHistory]);

  return (
    <div className="container" style={{ padding: '32px var(--spacing-md)' }}>
      {/* TABS TACTICAL DECK */}
      <div style={{ display: 'flex', gap: '12px', borderBottom: '2px solid var(--surface-container-high)', marginBottom: '24px' }}>
        <button
          onClick={() => setActiveTab('direct')}
          style={{
            background: 'transparent',
            border: 'none',
            padding: '12px 20px',
            fontSize: '15px',
            fontWeight: 700,
            cursor: 'pointer',
            color: activeTab === 'direct' ? 'var(--primary)' : 'var(--on-surface-variant)',
            borderBottom: activeTab === 'direct' ? '3px solid var(--primary)' : 'none'
          }}
          className="flex-center"
        >
          <MessageSquare size={18} style={{ marginRight: '6px' }} /> Direct Farmer Conversations
        </button>
        <button
          onClick={() => setActiveTab('ai')}
          style={{
            background: 'transparent',
            border: 'none',
            padding: '12px 20px',
            fontSize: '15px',
            fontWeight: 700,
            cursor: 'pointer',
            color: activeTab === 'ai' ? 'var(--primary)' : 'var(--on-surface-variant)',
            borderBottom: activeTab === 'ai' ? '3px solid var(--primary)' : 'none'
          }}
          className="flex-center"
        >
          <Bot size={18} style={{ marginRight: '6px' }} /> AI Agricultural Advisor
        </button>
      </div>

      {/* DIRECT MESSAGING MODULE */}
      {activeTab === 'direct' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '24px', height: '65vh' }}>
          {/* SIDER THREADS */}
          <Card padding="0" style={{ display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
            <div style={{ padding: '16px', borderBottom: '1px solid var(--surface-container-high)', fontWeight: 700 }}>
              Active Chats
            </div>
            {loadingChats && chats.length === 0 ? (
              <Loader text="Loading threads..." />
            ) : chats.length === 0 ? (
              <div style={{ padding: '32px', textAlign: 'center', color: 'var(--on-surface-variant)', fontSize: '13px' }}>
                No active conversations. Placed bids will automatically initiate private messaging channels.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {chats.map(chat => (
                  <div
                    key={chat.peer_id + chat.product_id}
                    onClick={() => selectThread(chat)}
                    style={{
                      padding: '14px 16px',
                      cursor: 'pointer',
                      borderBottom: '1px solid var(--surface-container-low)',
                      backgroundColor: selectedChat && selectedChat.peer_id === chat.peer_id && selectedChat.product_id === chat.product_id
                        ? 'var(--surface-container-low)'
                        : 'transparent',
                      transition: 'background-color 0.2s'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span style={{ fontSize: '13.5px', fontWeight: 700 }}>{chat.peer_name}</span>
                      <span style={{ fontSize: '10px', color: 'var(--on-surface-variant)' }}>
                        {new Date(chat.last_timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--primary)', fontWeight: 600 }}>{chat.product_name}</div>
                    <div style={{ fontSize: '12px', color: 'var(--on-surface-variant)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: '2px' }}>
                      {chat.last_message}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* MESSAGES CONSOLE */}
          <Card padding="0" style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
            {selectedChat ? (
              <>
                {/* Header */}
                <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--surface-container-high)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h3 style={{ fontSize: '14.5px', fontWeight: 800 }}>{selectedChat.peer_name}</h3>
                    <p style={{ fontSize: '11px', color: 'var(--on-surface-variant)' }}>Crop Topic: {selectedChat.product_name}</p>
                  </div>
                  {peerTyping && <span style={{ fontSize: '11px', color: 'var(--primary)', fontWeight: 600 }} className="animate-pulse">Typing...</span>}
                </div>

                {/* Body Logs */}
                <div style={{ flex: 1, padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {messages.map((msg) => {
                    const isMe = msg.sender_id === user.id;
                    return (
                      <div
                        key={msg.id}
                        style={{
                          alignSelf: isMe ? 'flex-end' : 'flex-start',
                          maxWidth: '70%',
                          backgroundColor: isMe ? 'var(--primary)' : 'var(--surface-container-high)',
                          color: isMe ? 'var(--on-primary)' : 'var(--on-surface)',
                          padding: '10px 14px',
                          borderRadius: isMe ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
                          fontSize: '13px',
                          boxShadow: 'var(--elevation-1)'
                        }}
                      >
                        <p style={{ margin: 0 }}>{msg.content}</p>
                        <span style={{ fontSize: '9px', display: 'block', textAlign: 'right', marginTop: '4px', opacity: 0.8 }}>
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    );
                  })}
                  <div ref={chatBottomRef} />
                </div>

                {/* Footer Send */}
                <form onSubmit={handleSendDirect} style={{ padding: '16px', borderTop: '1px solid var(--surface-container-high)', display: 'flex', gap: '10px' }}>
                  <input
                    type="text"
                    value={typedMessage}
                    onChange={handleTyping}
                    placeholder="Type trading message details here..."
                    className="form-control"
                    style={{ borderRadius: 'var(--rounded-md)' }}
                  />
                  <Button type="submit" variant="primary" style={{ padding: '12px' }} className="flex-center">
                    <Send size={18} />
                  </Button>
                </form>
              </>
            ) : (
              <div className="flex-center" style={{ flex: 1, flexDirection: 'column', gap: '12px', padding: '32px', color: 'var(--on-surface-variant)' }}>
                <MessageSquare size={48} style={{ color: 'var(--outline-variant)' }} />
                <h3>Select a chat thread to begin direct trading dialogue.</h3>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* AI ASSISTANT MODULE */}
      {activeTab === 'ai' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '24px', height: '65vh' }}>
          {/* SIDE CONTROLS & DYNAMIC WIDGETS */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <Card padding="20px">
              <h3 style={{ fontSize: '15px', fontWeight: 800, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <MapPin size={18} style={{ color: 'var(--primary)' }} /> Location Context
              </h3>
              <Input
                label="Region / State"
                placeholder="e.g. North Dakota"
                value={aiLocation}
                onChange={(e) => setAiLocation(e.target.value)}
              />
              <p style={{ fontSize: '11px', color: 'var(--on-surface-variant)', marginTop: '8px' }}>
                Setting a location allows the assistant to recommend specific silo warehouses, local temperature models, and co-op cold storage facilities.
              </p>
            </Card>

            <Card padding="16px" style={{ backgroundColor: 'rgba(13, 99, 27, 0.03)', borderLeft: '4px solid var(--primary)' }}>
              <h4 style={{ fontSize: '13.5px', fontWeight: 700, marginBottom: '6px' }}>Quick Query Templates</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <button
                  onClick={() => setAiInput('What is the current market index for Grade A Wheat?')}
                  style={{ background: 'var(--surface)', border: '1px solid var(--outline-variant)', borderRadius: 'var(--rounded-sm)', padding: '6px', fontSize: '11.5px', cursor: 'pointer', textAlign: 'left' }}
                >
                  "Grade A Wheat index prices?"
                </button>
                <button
                  onClick={() => setAiInput('Weather forecast for Grains Belt next week?')}
                  style={{ background: 'var(--surface)', border: '1px solid var(--outline-variant)', borderRadius: 'var(--rounded-sm)', padding: '6px', fontSize: '11.5px', cursor: 'pointer', textAlign: 'left' }}
                >
                  "Harvest weather forecast?"
                </button>
                <button
                  onClick={() => setAiInput('Find cold storage warehouses close to me')}
                  style={{ background: 'var(--surface)', border: '1px solid var(--outline-variant)', borderRadius: 'var(--rounded-sm)', padding: '6px', fontSize: '11.5px', cursor: 'pointer', textAlign: 'left' }}
                >
                  "Find storage near me"
                </button>
              </div>
            </Card>
          </div>

          {/* AI VIEWPORT */}
          <Card padding="0" style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
            {/* Header */}
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--surface-container-high)', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ padding: '8px', borderRadius: 'var(--rounded-full)', backgroundColor: 'rgba(13, 99, 27, 0.08)', color: 'var(--primary)' }}>
                <Sparkles size={20} />
              </div>
              <div>
                <h3 style={{ fontSize: '14.5px', fontWeight: 800 }}>AI Advisor Assistant</h3>
                <span style={{ fontSize: '11px', color: 'var(--primary)', fontWeight: 600 }}>Simulated agro engine online</span>
              </div>
            </div>

            {/* Chat Body */}
            <div style={{ flex: 1, padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {aiHistory.map((h, idx) => {
                const isBot = h.sender === 'bot';
                return (
                  <div key={idx} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', alignSelf: isBot ? 'flex-start' : 'flex-end', maxWidth: '80%' }}>
                    {isBot && (
                      <div className="flex-center" style={{ width: '28px', height: '28px', borderRadius: 'var(--rounded-full)', backgroundColor: 'var(--primary)', color: 'var(--on-primary)', flexShrink: 0 }}>
                        <Bot size={16} />
                      </div>
                    )}
                    <div
                      style={{
                        backgroundColor: isBot ? 'var(--surface-container-high)' : 'var(--primary)',
                        color: isBot ? 'var(--on-surface)' : 'var(--on-primary)',
                        padding: '12px 16px',
                        borderRadius: '12px',
                        fontSize: '13px',
                        whiteSpace: 'pre-line',
                        boxShadow: 'var(--elevation-1)'
                      }}
                    >
                      {h.text}
                    </div>
                  </div>
                );
              })}
              {aiLoading && (
                <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', alignSelf: 'flex-start' }}>
                  <div className="flex-center" style={{ width: '28px', height: '28px', borderRadius: 'var(--rounded-full)', backgroundColor: 'var(--primary)', color: 'var(--on-primary)', flexShrink: 0 }}>
                    <Bot size={16} className="animate-spin" />
                  </div>
                  <div style={{ backgroundColor: 'var(--surface-container-high)', padding: '12px 16px', borderRadius: '12px', fontSize: '13px' }}>
                    Consulting weather patterns and crop index indexes...
                  </div>
                </div>
              )}
              <div ref={aiBottomRef} />
            </div>

            {/* Input Form */}
            <form onSubmit={handleSendAi} style={{ padding: '16px', borderTop: '1px solid var(--surface-container-high)', display: 'flex', gap: '10px' }}>
              <input
                type="text"
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                placeholder="Ask about prices, weather belts, or cold storages..."
                className="form-control"
                style={{ borderRadius: 'var(--rounded-md)' }}
              />
              <Button type="submit" variant="primary" style={{ padding: '12px' }} className="flex-center">
                <Send size={18} />
              </Button>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};
