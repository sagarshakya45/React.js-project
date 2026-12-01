'use client';
import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import DashboardLayout from '@/layouts/DashboardLayout';
import ConversationList from '@/components/messaging/ConversationList';
import ChatWindow from '@/components/messaging/ChatWindow';
import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import { MessageSquare, Shield, PlusCircle, Send } from 'lucide-react';
import Badge from '@/components/ui/Badge';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

export default function MessagesPage() {
  const searchParams = useSearchParams();
  const requestedConvId = searchParams.get('conversationId');

  const [user, setUser] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(requestedConvId || null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  // New conversation modal
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [selectedRecipient, setSelectedRecipient] = useState('');
  const [initialMessage, setInitialMessage] = useState('');
  const [startingChat, setStartingChat] = useState(false);

  const loadConversations = async (preferredId = null) => {
    try {
      const [meRes, convRes] = await Promise.all([
        fetch('/api/auth/me'),
        fetch('/api/messages'),
      ]);

      const me = meRes.ok ? await meRes.json() : {};
      const convData = convRes.ok ? await convRes.json() : { conversations: [] };

      setUser(me.user || null);
      const list = convData.conversations || [];
      setConversations(list);

      const targetId = preferredId || requestedConvId || activeConvId;
      if (targetId && list.some((c) => c._id === targetId)) {
        setActiveConvId(targetId);
      } else if (list.length > 0 && !activeConvId) {
        setActiveConvId(list[0]._id);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConversations(requestedConvId);
  }, [requestedConvId]);

  const fetchMessages = async (convId) => {
    if (!convId) return;
    try {
      const res = await fetch(`/api/messages?conversationId=${convId}`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Load messages whenever active conversation changes
  useEffect(() => {
    if (!activeConvId) {
      setMessages([]);
      return;
    }
    fetchMessages(activeConvId);
  }, [activeConvId]);

  const handleSendMessage = async (text) => {
    if (!activeConvId) return;

    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: activeConvId,
          content: text,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setMessages((prev) => [...prev, data.message]);
        loadConversations(activeConvId);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleOpenNewChat = async () => {
    setNewChatOpen(true);
    try {
      const res = await fetch('/api/contacts');
      if (res.ok) {
        const data = await res.json();
        const list = data.contacts || [];
        setContacts(list);
        if (list.length > 0 && !selectedRecipient) {
          setSelectedRecipient(list[0].id);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateConversation = async (e) => {
    e.preventDefault();
    if (!selectedRecipient || !initialMessage.trim()) return;
    setStartingChat(true);

    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientId: selectedRecipient,
          content: initialMessage.trim(),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setInitialMessage('');
        setNewChatOpen(false);
        await loadConversations(data.conversationId);
        if (data.conversationId) {
          fetchMessages(data.conversationId);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setStartingChat(false);
    }
  };

  const activeConv = conversations.find((c) => c._id === activeConvId);
  const currentUserId = user?.id || user?._id;

  if (loading) return <DashboardLayout><LoadingSpinner fullScreen label="Loading communications..." /></DashboardLayout>;
  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-sage/60">
          <div>
            <h1 className="text-2xl font-extrabold text-charcoal tracking-tight flex items-center gap-2">
              <span>Direct In-App Venture Messaging</span>
            </h1>
            <p className="text-xs text-charcoal-muted mt-1">
              End-to-end coordinated communications between verified startup founders and accredited partners.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <Badge variant="gold">
              <Shield className="w-3.5 h-3.5 text-gold-dark" />
              Confidential Venture Channel
            </Badge>
            <Button size="sm" variant="primary" onClick={handleOpenNewChat}>
              <PlusCircle className="w-4 h-4 mr-1" />
              New Message
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <ConversationList
              conversations={conversations}
              activeId={activeConvId}
              currentUserId={currentUserId}
              onSelect={(id) => setActiveConvId(id)}
              onStartNew={handleOpenNewChat}
            />
          </div>

          <div className="lg:col-span-2">
            {activeConv ? (
              <ChatWindow
                conversation={activeConv}
                messages={messages}
                currentUserId={currentUserId}
                onSendMessage={handleSendMessage}
              />
            ) : (
              <div className="h-[600px] bg-white rounded-3xl border border-sage/60 flex flex-col items-center justify-center p-8 text-center space-y-3">
                <MessageSquare className="w-12 h-12 text-forest opacity-40" />
                <h4 className="text-base font-bold text-charcoal">Select a conversation thread</h4>
                <p className="text-xs text-charcoal-muted max-w-sm">
                  Choose a founder or investor contact from the left list or start a new conversation to collaborate on diligence.
                </p>
                <Button size="sm" variant="primary" onClick={handleOpenNewChat}>
                  <PlusCircle className="w-4 h-4 mr-1" />
                  Start New Conversation
                </Button>
              </div>
            )}
          </div>
        </div>

        <Modal
          isOpen={newChatOpen}
          onClose={() => setNewChatOpen(false)}
          title="Start New Venture Conversation"
          subtitle="Connect directly with a verified founder or institutional investor"
        >
          <form onSubmit={handleCreateConversation} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-charcoal uppercase tracking-wider mb-1.5">
                Select Recipient
              </label>
              <select
                value={selectedRecipient}
                onChange={(e) => setSelectedRecipient(e.target.value)}
                className="w-full bg-white border border-sage-dark/60 rounded-xl py-2.5 px-3.5 text-sm text-charcoal focus:outline-none focus:border-forest focus:ring-2 focus:ring-forest/20"
                required
              >
                {contacts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName} ({c.role === 'startup' ? 'Founder' : 'Investor'} • {c.subtitle})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal uppercase tracking-wider mb-1.5">
                Message
              </label>
              <textarea
                rows={4}
                value={initialMessage}
                onChange={(e) => setInitialMessage(e.target.value)}
                placeholder="Introduce your venture, share thesis alignment, or request diligence docs..."
                className="w-full bg-white border border-sage-dark/60 rounded-xl p-3 text-sm text-charcoal focus:outline-none focus:border-forest focus:ring-2 focus:ring-forest/20"
                required
              />
            </div>

            <div className="pt-3 border-t border-sage/40 flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setNewChatOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" isLoading={startingChat}>
                <Send className="w-3.5 h-3.5 mr-1" />
                Send Message
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </DashboardLayout>
  );
}
