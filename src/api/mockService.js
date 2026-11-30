import { initialMockData } from '@/lib/mockData';
import { calculateMatchScore } from '@/lib/matching';

const STORAGE_KEY = '__pitchconnect_react_store__';
const AUTH_KEY = '__pitchconnect_react_auth_user__';

// Helper to get or init store
export function getClientStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {}
  const fresh = JSON.parse(JSON.stringify(initialMockData));
  saveClientStore(fresh);
  return fresh;
}

export function saveClientStore(store) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch (e) {
    console.error('Failed to save client store to localStorage:', e);
  }
}

export function getCurrentUser() {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return null;
}

export function setCurrentUser(user) {
  if (user) {
    localStorage.setItem(AUTH_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(AUTH_KEY);
  }
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/**
 * Setup client-side API mock interceptor so the React app functions
 * 100% out of the box in any browser environment without external setup.
 */
export function setupMockApi() {
  if (typeof window === 'undefined') return;

  const originalFetch = window.fetch;

  window.fetch = async function (input, init = {}) {
    const urlStr = typeof input === 'string' ? input : input?.url || '';

    // If not an /api/ route, let normal fetch handle it
    if (!urlStr.startsWith('/api/')) {
      return originalFetch(input, init);
    }

    const method = (init.method || 'GET').toUpperCase();
    const url = new URL(urlStr, window.location.origin);
    const pathname = url.pathname;
    let body = {};

    if (init.body && typeof init.body === 'string') {
      try {
        body = JSON.parse(init.body);
      } catch (e) {
        body = {};
      }
    }

    const store = getClientStore();
    const currentUser = getCurrentUser();

    // ================= /api/auth/me =================
    if (pathname === '/api/auth/me') {
      if (!currentUser) {
        return jsonResponse({ success: false, user: null }, 401);
      }
      let profile = null;
      if (currentUser.role === 'startup') {
        profile = store.startups.find((s) => s.userId === currentUser._id) || store.startups[0];
      } else if (currentUser.role === 'investor') {
        profile = store.investors.find((i) => i.userId === currentUser._id) || store.investors[0];
      }
      return jsonResponse({
        success: true,
        user: currentUser,
        profile,
      });
    }

    // ================= /api/auth/login =================
    if (pathname === '/api/auth/login' && method === 'POST') {
      const { email, password } = body;
      const normEmail = (email || '').toLowerCase().trim();
      const user = store.users.find((u) => u.email.toLowerCase() === normEmail);

      const isMatch =
        user &&
        (password === 'admin123' ||
          password === 'founder123' ||
          password === 'investor123' ||
          password === 'password123' ||
          (user && password === user.password));

      if (!user || !isMatch) {
        return jsonResponse({ success: false, message: 'Invalid credentials. Demo: admin@pitchconnect.com (admin123), sarah.chen@zenithai.com (founder123), david@emeraldventures.vc (investor123)' }, 401);
      }

      setCurrentUser(user);
      return jsonResponse({
        success: true,
        message: 'Signed in successfully',
        user: {
          id: user._id,
          fullName: user.fullName,
          email: user.email,
          role: user.role,
          avatar: user.avatar,
        },
      });
    }

    // ================= /api/auth/register =================
    if (pathname === '/api/auth/register' && method === 'POST') {
      const { fullName, email, password, role, companyName, firmName } = body;
      const newUser = {
        _id: 'usr_' + Date.now(),
        fullName,
        email: email.toLowerCase(),
        role: role || 'startup',
        avatar: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80`,
        isVerified: false,
        status: 'active',
        createdAt: new Date().toISOString(),
      };
      store.users.push(newUser);

      if (newUser.role === 'startup') {
        const newStartup = {
          _id: 'stp_' + Date.now(),
          userId: newUser._id,
          name: companyName || fullName + ' Ventures',
          startupName: companyName || fullName + ' Ventures',
          founderName: fullName,
          tagline: 'Innovative Tech Venture',
          description: 'High-growth platform transforming the venture ecosystem.',
          industry: 'AI & Machine Learning',
          stage: 'Seed',
          location: 'Bengaluru, India',
          fundingRequired: 50000000,
          fundingRaised: 10000000,
          valuation: 250000000,
          logo: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80',
          isVerified: false,
          isFeatured: false,
          teamSize: '5-10',
        };
        store.startups.push(newStartup);
      } else if (newUser.role === 'investor') {
        const newInvestor = {
          _id: 'inv_' + Date.now(),
          userId: newUser._id,
          fullName,
          firmName: firmName || fullName + ' Capital',
          organization: firmName || fullName + ' Capital',
          tagline: 'Early-stage Venture Capital Syndicate',
          bio: 'Partnering with visionary founders from pre-seed to Series A.',
          preferredIndustries: ['AI & Machine Learning', 'Fintech', 'SaaS'],
          preferredStages: ['Seed', 'Pre-Seed'],
          checkSizeMin: 25000000,
          checkSizeMax: 100000000,
          location: 'Mumbai, India',
          avatar: newUser.avatar,
          isVerified: false,
          isFeatured: false,
        };
        store.investors.push(newInvestor);
      }

      saveClientStore(store);
      setCurrentUser(newUser);

      return jsonResponse({
        success: true,
        message: 'Account created successfully',
        user: newUser,
      });
    }

    // ================= /api/auth/logout =================
    if (pathname === '/api/auth/logout' && method === 'POST') {
      setCurrentUser(null);
      return jsonResponse({ success: true, message: 'Logged out successfully' });
    }

    // ================= /api/investors =================
    if (pathname === '/api/investors') {
      if (method === 'GET') {
        return jsonResponse({ success: true, count: store.investors.length, investors: store.investors });
      }
      if (method === 'POST') {
        let existing = currentUser ? store.investors.find((i) => i.userId === currentUser._id) : null;
        if (existing) {
          Object.assign(existing, body);
        } else {
          existing = {
            _id: 'inv_' + Date.now(),
            userId: currentUser?._id || 'usr_guest',
            ...body,
          };
          store.investors.push(existing);
        }
        saveClientStore(store);
        return jsonResponse({ success: true, investor: existing });
      }
    }

    // ================= /api/investors/:id =================
    if (pathname.startsWith('/api/investors/')) {
      const id = pathname.replace('/api/investors/', '');
      if (id !== 'match') {
        const investor = store.investors.find((i) => i._id === id);
        return jsonResponse({ success: !!investor, investor });
      }
    }

    // ================= /api/investors/match =================
    if (pathname === '/api/investors/match') {
      const user = currentUser;
      let startup = null;
      if (user) {
        startup = store.startups.find((s) => s.userId === user._id) || store.startups[0];
      } else {
        startup = store.startups[0];
      }

      const matches = store.investors.map((inv) => {
        const matchData = calculateMatchScore(startup, inv);
        return {
          investor: inv,
          startup,
          ...matchData,
        };
      });

      matches.sort((a, b) => b.score - a.score);
      return jsonResponse({ success: true, matches });
    }

    // ================= /api/startups =================
    if (pathname === '/api/startups') {
      if (method === 'GET') {
        return jsonResponse({ success: true, count: store.startups.length, startups: store.startups });
      }
      if (method === 'POST') {
        let existing = currentUser ? store.startups.find((s) => s.userId === currentUser._id) : null;
        if (existing) {
          Object.assign(existing, body);
        } else {
          existing = {
            _id: 'stp_' + Date.now(),
            userId: currentUser?._id || 'usr_guest',
            ...body,
          };
          store.startups.push(existing);
        }
        saveClientStore(store);
        return jsonResponse({ success: true, startup: existing });
      }
    }

    if (pathname.startsWith('/api/startups/')) {
      const id = pathname.replace('/api/startups/', '');
      const startup = store.startups.find((s) => s._id === id);
      return jsonResponse({ success: !!startup, startup });
    }

    // ================= /api/favorites =================
    if (pathname === '/api/favorites') {
      if (method === 'GET') {
        const favs = store.favorites.filter((f) => f.userId === currentUser?._id);
        return jsonResponse({ success: true, favorites: favs });
      }
      if (method === 'POST') {
        const { targetId, targetType } = body;
        const existingIdx = store.favorites.findIndex(
          (f) => f.userId === currentUser?._id && f.targetId === targetId
        );
        let action = 'added';
        if (existingIdx >= 0) {
          store.favorites.splice(existingIdx, 1);
          action = 'removed';
        } else {
          store.favorites.push({
            _id: 'fav_' + Date.now(),
            userId: currentUser?._id || 'usr_guest',
            targetId,
            targetType: targetType || 'investor',
            createdAt: new Date().toISOString(),
          });
        }
        saveClientStore(store);
        return jsonResponse({ success: true, action });
      }
    }

    // ================= /api/meetings =================
    if (pathname === '/api/meetings') {
      if (method === 'GET') {
        let list = store.meetings;
        if (currentUser?.role === 'startup') {
          list = list.filter((m) => m.founderUserId === currentUser._id || m.startupName);
        } else if (currentUser?.role === 'investor') {
          list = list.filter((m) => m.investorUserId === currentUser._id || m.investorName);
        }
        return jsonResponse({ success: true, meetings: list });
      }
      if (method === 'POST') {
        const startup = store.startups.find((s) => s.userId === currentUser?._id) || store.startups[0];
        const newMeeting = {
          _id: 'meet_' + Date.now(),
          founderUserId: currentUser?._id,
          startupId: startup?._id,
          startupName: startup?.name || 'Startup',
          startupLogo: startup?.logo,
          investorId: body.investorId,
          investorName: body.investorName || 'Venture Partner',
          investorFirm: body.investorFirm || 'Syndicate',
          investorAvatar: body.investorAvatar,
          meetingDate: body.meetingDate,
          meetingTime: body.meetingTime,
          durationMinutes: body.durationMinutes || 30,
          status: 'Pending',
          meetingType: body.meetingType || 'Virtual (Google Meet)',
          meetingLink: 'https://meet.google.com/ptc-vncs-' + Math.floor(100 + Math.random() * 900),
          agenda: body.agenda || 'Initial Pitch & Thesis Review',
          notes: body.notes || '',
          createdAt: new Date().toISOString(),
        };
        store.meetings.unshift(newMeeting);

        // Add notification
        store.notifications.unshift({
          _id: 'notif_' + Date.now(),
          userId: body.investorUserId || 'usr_investor_1',
          title: 'New Pitch Meeting Requested',
          message: `${startup?.name || 'Founder'} requested a 30m slot on ${body.meetingDate} at ${body.meetingTime}`,
          type: 'meeting',
          isRead: false,
          createdAt: new Date().toISOString(),
        });

        saveClientStore(store);
        return jsonResponse({ success: true, meeting: newMeeting });
      }
    }

    if (pathname.startsWith('/api/meetings/') && method === 'PATCH') {
      const id = pathname.replace('/api/meetings/', '');
      const meeting = store.meetings.find((m) => m._id === id);
      if (meeting) {
        if (body.status) meeting.status = body.status;
        if (body.meetingDate) meeting.meetingDate = body.meetingDate;
        if (body.meetingTime) meeting.meetingTime = body.meetingTime;
        saveClientStore(store);
        return jsonResponse({ success: true, meeting });
      }
      return jsonResponse({ success: false, message: 'Meeting not found' }, 404);
    }

    // ================= /api/messages =================
    if (pathname === '/api/messages') {
      if (method === 'GET') {
        const convId = url.searchParams.get('conversationId');
        if (convId) {
          const msgs = store.messages.filter((m) => m.conversationId === convId);
          return jsonResponse({ success: true, messages: msgs });
        }
        return jsonResponse({ success: true, conversations: store.conversations });
      }
      if (method === 'POST') {
        const newMsg = {
          _id: 'msg_' + Date.now(),
          conversationId: body.conversationId,
          senderId: currentUser?._id || 'usr_founder_1',
          senderName: currentUser?.fullName || 'Sarah Chen',
          senderRole: currentUser?.role || 'startup',
          content: body.content,
          timestamp: new Date().toISOString(),
          isRead: false,
        };
        store.messages.push(newMsg);

        const conv = store.conversations.find((c) => c._id === body.conversationId);
        if (conv) {
          conv.lastMessage = body.content;
          conv.lastMessageAt = newMsg.timestamp;
        }

        saveClientStore(store);
        return jsonResponse({ success: true, message: newMsg });
      }
    }

    // ================= /api/pitch-decks =================
    if (pathname === '/api/pitch-decks') {
      if (method === 'GET') {
        const startupId = url.searchParams.get('startupId');
        let decks = store.pitchDecks;
        if (startupId) {
          decks = decks.filter((d) => d.startupId === startupId);
        }
        return jsonResponse({ success: true, decks });
      }
      if (method === 'POST') {
        const startup = store.startups.find((s) => s.userId === currentUser?._id) || store.startups[0];
        const newDeck = {
          _id: 'deck_' + Date.now(),
          startupId: startup?._id,
          startupName: startup?.name,
          title: body.title || 'Institutional Deck 2026',
          fileName: body.fileName || 'PitchDeck.pdf',
          fileSize: body.fileSize || '3.4 MB',
          fileUrl: body.fileUrl || 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
          version: '1.' + (store.pitchDecks.length + 1),
          notes: body.notes || 'Audited financial model and metrics',
          downloadsCount: 0,
          viewsCount: 1,
          rating: 4.8,
          createdAt: new Date().toISOString(),
        };
        store.pitchDecks.unshift(newDeck);
        saveClientStore(store);
        return jsonResponse({ success: true, deck: newDeck });
      }
    }

    if (pathname.includes('/review') && method === 'POST') {
      const newReview = {
        _id: 'rev_' + Date.now(),
        startupId: body.startupId || 'stp_zenith',
        investorId: currentUser?._id || 'usr_investor_1',
        investorName: currentUser?.fullName || 'David Sterling',
        investorFirm: 'Emerald Ventures',
        overallRating: body.overallRating || 5,
        writtenFeedback: body.writtenFeedback || 'Strong thesis and exceptional traction.',
        interestLevel: body.interestLevel || 'High',
        createdAt: new Date().toISOString(),
      };
      if (!store.reviews) store.reviews = [];
      store.reviews.unshift(newReview);
      saveClientStore(store);
      return jsonResponse({ success: true, review: newReview });
    }

    // ================= /api/notifications =================
    if (pathname === '/api/notifications') {
      if (method === 'GET') {
        return jsonResponse({ success: true, notifications: store.notifications });
      }
      if (method === 'PATCH') {
        store.notifications.forEach((n) => (n.isRead = true));
        saveClientStore(store);
        return jsonResponse({ success: true, message: 'All marked as read' });
      }
    }

    // ================= /api/admin/stats =================
    if (pathname === '/api/admin/stats') {
      const startups = store.startups;
      const investors = store.investors;
      const meetings = store.meetings;
      const verifications = store.verifications;

      const totalFundingRequired = startups.reduce((acc, s) => acc + (Number(s.fundingRequired) || 0), 0);
      const totalFundingRaised = startups.reduce((acc, s) => acc + (Number(s.fundingRaised) || 0), 0);
      const pendingVerifications = verifications.filter((v) => v.status === 'Pending').length;
      const acceptedMeetings = meetings.filter((m) => m.status === 'Accepted').length;

      return jsonResponse({
        success: true,
        stats: {
          totalUsers: store.users.length,
          totalStartups: startups.length,
          totalInvestors: investors.length,
          totalMeetings: meetings.length,
          acceptedMeetings,
          pendingVerifications,
          totalFundingRequired,
          totalFundingRaised,
          fundingProgressPercent: totalFundingRequired > 0 ? Math.round((totalFundingRaised / totalFundingRequired) * 100) : 0,
        },
        usersList: store.users.map((u) => ({
          id: u._id,
          fullName: u.fullName,
          email: u.email,
          role: u.role,
          isVerified: u.isVerified,
          status: u.status,
          createdAt: u.createdAt,
        })),
      });
    }

    // ================= /api/admin/verify =================
    if (pathname === '/api/admin/verify') {
      if (method === 'GET') {
        return jsonResponse({ success: true, verifications: store.verifications });
      }
      if (method === 'POST') {
        const { verificationId, status, adminNotes } = body;
        const v = store.verifications.find((item) => item._id === verificationId);
        if (v) {
          v.status = status;
          v.adminNotes = adminNotes;
          v.reviewedAt = new Date().toISOString();
          saveClientStore(store);
          return jsonResponse({ success: true, verification: v });
        }
        return jsonResponse({ success: false, message: 'Verification record not found' }, 404);
      }
    }

    // Fallback: try original fetch in case backend server is running
    try {
      return await originalFetch(input, init);
    } catch (e) {
      return jsonResponse({ success: false, message: 'Endpoint not found' }, 404);
    }
  };
}
