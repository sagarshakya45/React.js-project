'use client';
import React from 'react';
import { MessageSquare, PlusCircle } from 'lucide-react';
import Button from '@/components/ui/Button';

export default function ConversationList({
  conversations = [],
  activeId,
  currentUserId,
  onSelect,
  onStartNew,
}) {
  if (conversations.length === 0) {
    return (
      <div className="p-8 text-center bg-white rounded-3xl border border-sage/60 space-y-3">
        <MessageSquare className="w-8 h-8 text-forest mx-auto opacity-40" />
        <p className="text-sm font-semibold text-charcoal">No active messages</p>
        <p className="text-xs text-charcoal-muted">
          When you connect or request meetings, direct conversation threads will appear here.
        </p>
        {onStartNew && (
          <Button size="sm" variant="outline" onClick={onStartNew}>
            <PlusCircle className="w-3.5 h-3.5 mr-1" />
            Message a Partner
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl border border-sage/60 overflow-hidden shadow-card">
      <div className="p-4 border-b border-sage/40 bg-ivory-light">
        <h3 className="text-sm font-bold text-charcoal">Active Conversations</h3>
        <p className="text-xs text-charcoal-muted">Encrypted Direct Venture Messaging</p>
      </div>

      <div className="divide-y divide-sage/40 max-h-[550px] overflow-y-auto">
        {conversations.map((conv) => {
          const isActive = conv._id === activeId;
          const counterpart = conv.counterpart || {};
          const lastText =
            typeof conv.lastMessage === 'string'
              ? conv.lastMessage
              : conv.lastMessage?.text || 'Started a conversation';
          const lastTime = conv.lastMessage?.createdAt || conv.createdAt;
          const unread = currentUserId ? conv.unreadCounts?.[currentUserId] || 0 : 0;

          return (
            <button
              key={conv._id}
              onClick={() => onSelect(conv._id)}
              className={`w-full text-left p-4 transition-colors flex items-start gap-3 ${
                isActive ? 'bg-sage-light' : 'hover:bg-ivory/60'
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-forest text-white flex items-center justify-center font-bold text-sm shrink-0 border border-emerald/30 shadow-xs overflow-hidden">
                {counterpart.avatar ? (
                  <img src={counterpart.avatar} alt={counterpart.fullName} className="w-full h-full object-cover" />
                ) : (
                  counterpart.fullName?.charAt(0) || 'U'
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-charcoal truncate">
                    {counterpart.fullName || 'Venture Partner'}
                  </h4>
                  <span className="text-[10px] text-charcoal-muted shrink-0">
                    {lastTime && !isNaN(new Date(lastTime).getTime())
                      ? new Date(lastTime).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : ''}
                  </span>
                </div>

                <div className="flex items-center justify-between mt-0.5">
                  <span className="text-[10px] font-semibold text-emerald uppercase tracking-wider block">
                    {counterpart.role === 'startup' ? 'Founder' : counterpart.role || 'Partner'}
                  </span>
                  {unread > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-emerald text-white text-[9px] font-bold">
                      {unread}
                    </span>
                  )}
                </div>

                <p className="text-xs text-charcoal-muted truncate mt-1">
                  {lastText}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
