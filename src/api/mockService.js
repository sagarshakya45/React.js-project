import { initialMockData } from '@/lib/mockData';
import { calculateMatchScore } from '@/lib/matching';
import {
  registerSchema,
  loginSchema,
  startupProfileSchema,
  investorProfileSchema,
} from '@/lib/validations/authSchema';

const STORAGE_KEY = '__pitchconnect_react_store__';
const AUTH_KEY = '__pitchconnect_react_auth_user__';
const REMEMBER_KEY = '__pitchconnect_remembered_credentials__';

/**
 * Normalizes legacy/corrupted store entries so existing localStorage sessions self-heal.
 */
function normalizeStore(store) {
  if (!store || typeof store !== 'object') {
    return JSON.parse(JSON.stringify(initialMockData));
  }

  store.users = Array.isArray(store.users) ? store.users : [...initialMockData.users];
  store.startups = Array.isArray(store.startups) ? store.startups : [...initialMockData.startups];
  store.investors = Array.isArray(store.investors) ? store.investors : [...initialMockData.investors];
  store.pitchDecks = Array.isArray(store.pitchDecks) ? store.pitchDecks : [...initialMockData.pitchDecks];
  store.reviews = Array.isArray(store.reviews) ? store.reviews : [...initialMockData.reviews];
  store.meetings = Array.isArray(store.meetings) ? store.meetings : [...initialMockData.meetings];
  store.conversations = Array.isArray(store.conversations) ? store.conversations : [...initialMockData.conversations];
  store.messages = Array.isArray(store.messages) ? store.messages : [...initialMockData.messages];
  store.notifications = Array.isArray(store.notifications) ? store.notifications : [...initialMockData.notifications];
  store.favorites = Array.isArray(store.favorites) ? store.favorites : [...initialMockData.favorites];
  store.verifications = Array.isArray(store.verifications) ? store.verifications : [...initialMockData.verifications];

  // Heal startups with mismatched field names (preserve real 0 values)
  store.startups = store.startups.map((s) => {
    const required = Number(s.fundingRequired ?? 0);
    let raised = Number(s.fundingRaised ?? 0);

    // Clear legacy auto-seeded "₹10 Lakh raised" placeholder on new accounts
    if (required === 5000000 && raised === 1000000 && !s.isVerified) {
      raised = 0;
    }

    return {
      ...s,
      startupName: s.startupName || s.name || 'Startup Venture',
      startupStage: s.startupStage || s.stage || 'Seed',
      currentValuation: Number(s.currentValuation ?? s.valuation ?? 0),
      fundingRequired: required,
      fundingRaised: raised,
    };
  });

  // Heal investors with mismatched field names
  store.investors = store.investors.map((inv) => ({
    ...inv,
    organization: inv.organization || inv.firmName || 'Venture Capital',
    biography: inv.biography || inv.bio || '',
    profileImage: inv.profileImage || inv.avatar || '',
    fullName: inv.fullName || 'Venture Partner',
    title: inv.title || 'Partner',
  }));

  // Heal conversations where lastMessage was stored as a string
  store.conversations = store.conversations.map((c) => {
    const lastMsgObj =
      typeof c.lastMessage === 'string'
        ? {
            text: c.lastMessage,
            senderId: c.participants?.[0] || '',
            createdAt: c.lastMessageAt || c.createdAt || new Date().toISOString(),
          }
        : c.lastMessage || null;

    return {
      ...c,
      participants: Array.isArray(c.participants) ? c.participants : [],
      lastMessage: lastMsgObj,
    };
  });

  // Heal messages missing createdAt
  store.messages = store.messages.map((m) => ({
    ...m,
    createdAt: m.createdAt || m.timestamp || new Date().toISOString(),
  }));

  // Heal meetings saved with meetingDate/meetingTime instead of date/startTime
  store.meetings = store.meetings.map((m) => ({
    ...m,
    date: m.date || m.meetingDate || new Date().toISOString().split('T')[0],
    startTime: m.startTime || m.meetingTime || '10:00',
    endTime: m.endTime || computeEndTime(m.startTime || m.meetingTime || '10:00', m.duration || m.durationMinutes || 30),
    duration: Number(m.duration || m.durationMinutes) || 30,
    dealStatus: m.dealStatus || 'Pending',
    dealAmount: Number(m.dealAmount) || 0,
    dealNotes: m.dealNotes || '',
  }));

  // Heal pitch decks with string fileSize
  store.pitchDecks = store.pitchDecks.map((d) => ({
    ...d,
    fileSize: typeof d.fileSize === 'number' ? d.fileSize : 3500000,
  }));

  return store;
}

function computeEndTime(startTime, durationMins = 30) {
  const [hStr, mStr] = (startTime || '10:00').split(':');
  const totalMins = (parseInt(hStr, 10) || 10) * 60 + (parseInt(mStr, 10) || 0) + Number(durationMins || 30);
  const endH = String(Math.floor(totalMins / 60) % 24).padStart(2, '0');
  const endM = String(totalMins % 60).padStart(2, '0');
  return `${endH}:${endM}`;
}

export function getClientStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = normalizeStore(JSON.parse(raw));
      return parsed;
    }
  } catch (e) {}
  const fresh = normalizeStore(JSON.parse(JSON.stringify(initialMockData)));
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
    if (raw) {
      const parsed = JSON.parse(raw);
      // Sync with latest user record in store if present
      const store = getClientStore();
      const freshUser = store.users.find(
        (u) => u._id === (parsed._id || parsed.id) || u.email?.toLowerCase() === parsed.email?.toLowerCase()
      );
      if (freshUser) {
        return { ...freshUser, id: freshUser._id };
      }
      return { ...parsed, id: parsed.id || parsed._id };
    }
  } catch (e) {}
  return null;
}

export function setCurrentUser(user) {
  try {
    if (user) {
      const normalized = { ...user, id: user._id || user.id, _id: user._id || user.id };
      localStorage.setItem(AUTH_KEY, JSON.stringify(normalized));
    } else {
      localStorage.removeItem(AUTH_KEY);
    }
  } catch (e) {}
}

export function getRememberedCredentials() {
  try {
    const raw = localStorage.getItem(REMEMBER_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return null;
}

export function setRememberedCredentials(creds) {
  try {
    if (creds && creds.email) {
      localStorage.setItem(
        REMEMBER_KEY,
        JSON.stringify({
          email: creds.email,
          password: creds.password || '',
          rememberMe: creds.rememberMe !== false,
          savedAt: new Date().toISOString(),
        })
      );
    } else {
      localStorage.removeItem(REMEMBER_KEY);
    }
  } catch (e) {}
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function formatUserResponse(user) {
  return {
    id: user._id,
    _id: user._id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone || '',
    role: user.role,
    avatar: user.avatar,
    isVerified: !!user.isVerified,
    status: user.status || 'active',
  };
}

/**
 * Setup client-side API mock interceptor so the React app functions
 * 100% out of the box in any browser environment with full localStorage persistence.
 */
export function setupMockApi() {
  if (typeof window === 'undefined') return;

  const originalFetch = window.fetch;

  window.fetch = async function (input, init = {}) {
    const urlStr = typeof input === 'string' ? input : input?.url || '';

    // Pass through non-API requests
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
      if (method === 'PATCH' || method === 'PUT') {
        const userRecord = store.users.find((u) => u._id === currentUser._id) || currentUser;
        if (body.fullName !== undefined) userRecord.fullName = body.fullName;
        if (body.phone !== undefined) userRecord.phone = body.phone;
        if (body.title !== undefined) userRecord.title = body.title;
        if (body.department !== undefined) userRecord.department = body.department;
        if (body.location !== undefined) userRecord.location = body.location;
        if (body.bio !== undefined) userRecord.bio = body.bio;
        if (body.governanceSettings !== undefined) {
          userRecord.governanceSettings = {
            ...(userRecord.governanceSettings || {}),
            ...body.governanceSettings,
          };
        }
        userRecord.updatedAt = new Date().toISOString();
        saveClientStore(store);
        setCurrentUser(userRecord);
        return jsonResponse({
          success: true,
          message: 'Profile updated successfully',
          user: {
            ...formatUserResponse(userRecord),
            title: userRecord.title || 'Platform Administrator',
            department: userRecord.department || 'Platform Governance & Compliance',
            location: userRecord.location || 'Bengaluru, India',
            bio: userRecord.bio || '',
            governanceSettings: userRecord.governanceSettings || {
              requireVerificationForPitches: true,
              notifyOnNewDossiers: true,
              auditLoggingEnabled: true,
            },
          },
        });
      }
      let profile = null;
      if (currentUser.role === 'startup') {
        profile = store.startups.find((s) => s.userId === currentUser._id) || null;
      } else if (currentUser.role === 'investor') {
        profile = store.investors.find((i) => i.userId === currentUser._id) || null;
      }
      return jsonResponse({
        success: true,
        user: {
          ...formatUserResponse(currentUser),
          title: currentUser.title || (currentUser.role === 'admin' ? 'Platform Administrator' : undefined),
          department: currentUser.department || (currentUser.role === 'admin' ? 'Platform Governance & Compliance' : undefined),
          location: currentUser.location || (currentUser.role === 'admin' ? 'Bengaluru, India' : undefined),
          bio: currentUser.bio || '',
          governanceSettings: currentUser.governanceSettings || {
            requireVerificationForPitches: true,
            notifyOnNewDossiers: true,
            auditLoggingEnabled: true,
          },
        },
        profile,
      });
    }

    // ================= /api/auth/login =================
    if (pathname === '/api/auth/login' && method === 'POST') {
      const validation = loginSchema.safeParse(body);
      if (!validation.success) {
        return jsonResponse(
          {
            success: false,
            message: 'Please provide a valid email and password.',
            errors: validation.error.flatten().fieldErrors,
          },
          400
        );
      }

      const normEmail = validation.data.email.toLowerCase().trim();
      const password = validation.data.password;
      const user = store.users.find((u) => u.email.toLowerCase() === normEmail);

      if (!user) {
        return jsonResponse({ success: false, message: 'No account found with that email address.' }, 401);
      }

      const isDemoPass =
        (password === 'admin123' && user.role === 'admin') ||
        (password === 'founder123' && user.role === 'startup') ||
        (password === 'investor123' && user.role === 'investor');

      // Check stored password (plain password for registered users or legacy user without stored password)
      const isUserPassMatch = user.password ? user.password === password : false;

      if (!isUserPassMatch && !isDemoPass) {
        return jsonResponse(
          {
            success: false,
            message: 'Invalid email or password. Please verify your credentials.',
          },
          401
        );
      }

      // Ensure starter profile exists for registered accounts if missing
      if (user.role === 'startup' && !store.startups.some((s) => s.userId === user._id)) {
        store.startups.push({
          _id: 'stp_' + Date.now(),
          userId: user._id,
          startupName: `${user.fullName}'s Venture`,
          founderName: user.fullName,
          logo: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=120&auto=format&fit=crop&q=80',
          industry: 'AI & Machine Learning',
          description: 'High-growth platform transforming institutional workflows.',
          website: '',
          location: 'Bengaluru, India',
          foundedYear: new Date().getFullYear(),
          teamSize: '5-10',
          startupStage: 'Seed',
          businessModel: 'B2B SaaS',
          targetAudience: 'Enterprise customers',
          fundingRequired: 5000000,
          fundingRaised: 0,
          currentValuation: 25000000,
          isVerified: false,
          isFeatured: false,
          createdAt: new Date().toISOString(),
        });
        saveClientStore(store);
      } else if (user.role === 'investor' && !store.investors.some((i) => i.userId === user._id)) {
        store.investors.push({
          _id: 'inv_' + Date.now(),
          userId: user._id,
          fullName: user.fullName,
          organization: `${user.fullName} Ventures`,
          title: 'Managing Partner',
          profileImage: user.avatar,
          biography: 'Partnering with ambitious founders from Pre-Seed to Series A.',
          location: 'Mumbai, India',
          preferredIndustries: ['AI & Machine Learning', 'FinTech', 'SaaS & Enterprise'],
          preferredStages: ['Pre-Seed', 'Seed', 'Series A'],
          checkSizeMin: 500000,
          checkSizeMax: 5000000,
          isVerified: false,
          isFeatured: false,
          createdAt: new Date().toISOString(),
        });
        saveClientStore(store);
      }

      if (body.rememberMe !== false) {
        setRememberedCredentials({ email: normEmail, password, rememberMe: true });
      } else {
        setRememberedCredentials(null);
      }

      setCurrentUser(user);
      return jsonResponse({
        success: true,
        message: 'Signed in successfully',
        user: formatUserResponse(user),
      });
    }

    // ================= /api/auth/register =================
    if (pathname === '/api/auth/register' && method === 'POST') {
      const validation = registerSchema.safeParse(body);
      if (!validation.success) {
        return jsonResponse(
          { success: false, errors: validation.error.flatten().fieldErrors },
          400
        );
      }

      const { fullName, email, phone, password, role } = validation.data;
      const normEmail = email.toLowerCase().trim();

      const existing = store.users.find((u) => u.email.toLowerCase() === normEmail);
      if (existing) {
        return jsonResponse(
          { success: false, message: 'An account with this email already exists. Please sign in.' },
          409
        );
      }

      const newUser = {
        _id: 'usr_' + Date.now(),
        fullName: fullName.trim(),
        email: normEmail,
        phone: phone || '',
        password, // Saved cleanly so subsequent logins match!
        role: role || 'startup',
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=7C3AED&color=ffffff`,
        isVerified: role === 'admin',
        status: 'active',
        createdAt: new Date().toISOString(),
      };
      store.users.push(newUser);

      if (newUser.role === 'startup') {
        store.startups.push({
          _id: 'stp_' + Date.now(),
          userId: newUser._id,
          startupName: body.companyName || `${newUser.fullName}'s Venture`,
          founderName: newUser.fullName,
          logo: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=120&auto=format&fit=crop&q=80',
          industry: 'AI & Machine Learning',
          description: 'High-growth technology platform building next-generation enterprise solutions.',
          website: '',
          location: 'Bengaluru, India',
          foundedYear: new Date().getFullYear(),
          teamSize: '5-10',
          startupStage: 'Seed',
          businessModel: 'B2B SaaS',
          targetAudience: 'Enterprise & Mid-market clients',
          fundingRequired: 5000000,
          fundingRaised: 0,
          currentValuation: 25000000,
          revenueInfo: {
            arr: 0,
            growthRate: '0% MoM',
            payingCustomers: 0,
          },
          pitchDeckUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
          isVerified: false,
          isFeatured: false,
          createdAt: new Date().toISOString(),
        });
      } else if (newUser.role === 'investor') {
        store.investors.push({
          _id: 'inv_' + Date.now(),
          userId: newUser._id,
          fullName: newUser.fullName,
          organization: body.firmName || `${newUser.fullName} Capital`,
          title: 'Managing Partner',
          profileImage: newUser.avatar,
          biography: 'Partnering with visionary founders from Pre-Seed to Series A.',
          location: 'Mumbai, India',
          preferredIndustries: ['AI & Machine Learning', 'FinTech', 'SaaS & Enterprise'],
          preferredStages: ['Pre-Seed', 'Seed', 'Series A'],
          checkSizeMin: 500000,
          checkSizeMax: 5000000,
          isVerified: false,
          isFeatured: false,
          createdAt: new Date().toISOString(),
        });
      }

      // Create an initial welcome notification for the new user
      store.notifications.unshift({
        _id: 'notif_' + Date.now(),
        userId: newUser._id,
        title: 'Welcome to PitchConnect',
        message: 'Your institutional workspace is active. Complete your profile to unlock weighted matches.',
        type: 'welcome',
        link: '/profile',
        isRead: false,
        createdAt: new Date().toISOString(),
      });

      saveClientStore(store);
      setRememberedCredentials({ email: normEmail, password, rememberMe: true });
      setCurrentUser(newUser);

      return jsonResponse({
        success: true,
        message: 'Registration successful! Welcome to PitchConnect.',
        user: formatUserResponse(newUser),
      });
    }

    // ================= /api/auth/logout =================
    if (pathname === '/api/auth/logout' && method === 'POST') {
      setCurrentUser(null);
      return jsonResponse({ success: true, message: 'Logged out successfully' });
    }

    // ================= /api/auth/forgot-password =================
    if (pathname === '/api/auth/forgot-password' && method === 'POST') {
      const { email, newPassword } = body;
      const normEmail = (email || '').toLowerCase().trim();
      const user = store.users.find((u) => u.email.toLowerCase() === normEmail);
      if (user && newPassword && newPassword.length >= 6) {
        user.password = newPassword;
        saveClientStore(store);
        setRememberedCredentials({ email: normEmail, password: newPassword, rememberMe: true });
        return jsonResponse({ success: true, message: 'Password has been updated successfully.' });
      }
      return jsonResponse({
        success: true,
        message: 'Recovery instructions sent to your email address.',
      });
    }

    // ================= /api/investors =================
    if (pathname === '/api/investors') {
      if (method === 'GET') {
        return jsonResponse({ success: true, count: store.investors.length, investors: store.investors });
      }
      if (method === 'POST') {
        if (!currentUser || (currentUser.role !== 'investor' && currentUser.role !== 'admin')) {
          return jsonResponse({ success: false, message: 'Unauthorized' }, 401);
        }
        const validation = investorProfileSchema.safeParse(body);
        if (!validation.success) {
          const flat = validation.error.flatten().fieldErrors;
          const firstMsg = Object.values(flat)[0]?.[0] || 'Please fill in all required investor fields';
          return jsonResponse({ success: false, message: firstMsg, errors: flat }, 400);
        }

        let existing = store.investors.find((i) => i.userId === currentUser._id);
        if (existing) {
          Object.assign(existing, body);
        } else {
          existing = {
            _id: 'inv_' + Date.now(),
            userId: currentUser._id,
            ...body,
            createdAt: new Date().toISOString(),
          };
          store.investors.push(existing);
        }
        // Sync user fullName
        const u = store.users.find((usr) => usr._id === currentUser._id);
        if (u && body.fullName) {
          u.fullName = body.fullName;
          setCurrentUser(u);
        }
        saveClientStore(store);
        return jsonResponse({
          success: true,
          message: 'Investor profile updated successfully',
          investor: existing,
        });
      }
    }

    // ================= /api/investors/match =================
    if (pathname === '/api/investors/match') {
      const requestedStartupId = url.searchParams.get('startupId');
      let startup = null;
      if (requestedStartupId) {
        startup = store.startups.find((s) => s._id === requestedStartupId) || null;
      } else if (currentUser) {
        startup = store.startups.find((s) => s.userId === currentUser._id) || store.startups[0];
      } else {
        startup = store.startups[0];
      }

      const matches = store.investors.map((inv) => {
        const matchData = calculateMatchScore(startup, inv);
        return {
          investor: inv,
          startup,
          matchPercentage: matchData.score,
          score: matchData.score,
          reasons: matchData.reasons,
          matchingPreferences: matchData.matchingPreferences,
          suggestedAction: matchData.suggestedAction,
        };
      });

      matches.sort((a, b) => b.matchPercentage - a.matchPercentage);
      return jsonResponse({
        success: true,
        startupUsed: startup
          ? {
              id: startup._id,
              name: startup.startupName,
              industry: startup.industry,
              stage: startup.startupStage,
              fundingRequired: startup.fundingRequired,
            }
          : null,
        matches,
      });
    }

    // ================= /api/investors/:id =================
    if (pathname.startsWith('/api/investors/')) {
      const id = pathname.replace('/api/investors/', '');
      const investor = store.investors.find((i) => i._id === id);
      return jsonResponse({ success: !!investor, investor });
    }

    // ================= /api/startups =================
    if (pathname === '/api/startups') {
      if (method === 'GET') {
        return jsonResponse({ success: true, count: store.startups.length, startups: store.startups });
      }
      if (method === 'POST') {
        if (!currentUser || (currentUser.role !== 'startup' && currentUser.role !== 'admin')) {
          return jsonResponse({ success: false, message: 'Unauthorized' }, 401);
        }
        const validation = startupProfileSchema.safeParse(body);
        if (!validation.success) {
          const flat = validation.error.flatten().fieldErrors;
          const firstMsg = Object.values(flat)[0]?.[0] || 'Please check all required startup fields';
          return jsonResponse({ success: false, message: firstMsg, errors: flat }, 400);
        }

        let existing = store.startups.find((s) => s.userId === currentUser._id);
        if (existing) {
          Object.assign(existing, validation.data);
        } else {
          existing = {
            _id: 'stp_' + Date.now(),
            userId: currentUser._id,
            ...validation.data,
            fundingRaised: 0,
            isVerified: false,
            isFeatured: false,
            createdAt: new Date().toISOString(),
          };
          store.startups.push(existing);
        }
        saveClientStore(store);
        return jsonResponse({
          success: true,
          message: 'Startup profile updated successfully',
          startup: existing,
        });
      }
    }

    // ================= /api/startups/:id =================
    if (pathname.startsWith('/api/startups/')) {
      const id = pathname.replace('/api/startups/', '');
      const startup = store.startups.find((s) => s._id === id);
      if (!startup) {
        return jsonResponse({ success: false, message: 'Startup not found' }, 404);
      }
      const pitchDecks = store.pitchDecks.filter((p) => p.startupId === startup._id);
      const reviews = store.reviews
        .filter((r) => r.startupId === startup._id)
        .map((r) => {
          const inv = store.investors.find((i) => i._id === r.investorId);
          return {
            ...r,
            investorName: r.investorName || inv?.fullName || 'Verified Partner',
            investorOrganization: r.investorOrganization || inv?.organization || '',
          };
        });
      return jsonResponse({ success: true, startup, pitchDecks, reviews });
    }

    // ================= /api/favorites =================
    if (pathname === '/api/favorites') {
      if (!currentUser) {
        return jsonResponse({ success: false, favorites: [] }, 401);
      }
      if (method === 'GET') {
        const favs = store.favorites.filter((f) => f.userId === currentUser._id);
        return jsonResponse({ success: true, favorites: favs });
      }
      if (method === 'POST') {
        const { targetId, targetType = 'investor' } = body;
        const existingIdx = store.favorites.findIndex(
          (f) => f.userId === currentUser._id && f.targetType === targetType && f.targetId === targetId
        );
        let action = 'added';
        if (existingIdx >= 0) {
          store.favorites.splice(existingIdx, 1);
          action = 'removed';
        } else {
          store.favorites.push({
            _id: 'fav_' + Date.now(),
            userId: currentUser._id,
            targetType,
            targetId,
            createdAt: new Date().toISOString(),
          });
        }
        saveClientStore(store);
        return jsonResponse({ success: true, action });
      }
    }

    // ================= /api/meetings =================
    if (pathname === '/api/meetings') {
      if (!currentUser) {
        return jsonResponse({ success: false, message: 'Unauthorized' }, 401);
      }
      if (method === 'GET') {
        let list = store.meetings;
        if (currentUser.role === 'startup') {
          list = list.filter((m) => m.founderUserId === currentUser._id);
        } else if (currentUser.role === 'investor') {
          list = list.filter((m) => m.investorUserId === currentUser._id);
        }
        return jsonResponse({ success: true, count: list.length, meetings: list });
      }
      if (method === 'POST') {
        if (currentUser.role !== 'startup') {
          return jsonResponse(
            { success: false, message: 'Only startup founders can request pitch meetings' },
            403
          );
        }

        const startup = store.startups.find((s) => s.userId === currentUser._id);
        if (!startup) {
          return jsonResponse(
            { success: false, message: 'Please complete your startup profile before booking meetings' },
            400
          );
        }

        const date = body.date || body.meetingDate;
        const startTime = body.startTime || body.meetingTime;
        const duration = Number(body.duration || body.durationMinutes) || 30;
        const agenda = body.agenda;
        const investorId = body.investorId;

        if (!investorId || !date || !startTime || !agenda) {
          return jsonResponse(
            { success: false, message: 'Missing required meeting details (investor, date, time, agenda)' },
            400
          );
        }

        const investor = store.investors.find((i) => i._id === investorId);
        if (!investor) {
          return jsonResponse({ success: false, message: 'Selected investor not found' }, 404);
        }

        // Prevent double booking
        const conflict = store.meetings.find(
          (m) =>
            m.investorId === investor._id &&
            m.date === date &&
            m.startTime === startTime &&
            (m.status === 'Accepted' || m.status === 'Pending')
        );
        if (conflict) {
          return jsonResponse(
            {
              success: false,
              message: 'This time slot has already been requested or booked. Please select another slot.',
            },
            400
          );
        }

        const endTime = body.endTime || computeEndTime(startTime, duration);
        const meetingRoomId = `pc-${Math.random().toString(36).substring(2, 9)}`;

        const newMeeting = {
          _id: 'mtg_' + Date.now(),
          startupId: startup._id,
          founderUserId: currentUser._id,
          investorId: investor._id,
          investorUserId: investor.userId,
          date,
          startTime,
          endTime,
          duration,
          agenda,
          description: body.description || '',
          status: 'Pending',
          meetingLink: `https://meet.google.com/${meetingRoomId}`,
          rejectionReason: '',
          dealStatus: 'Pending',
          dealAmount: 0,
          dealNotes: '',
          createdAt: new Date().toISOString(),
        };
        store.meetings.unshift(newMeeting);

        store.notifications.unshift({
          _id: 'notif_' + Date.now(),
          userId: investor.userId,
          title: 'New Pitch Request',
          message: `${startup.startupName} requested a pitch meeting on ${date} at ${startTime}.`,
          type: 'meeting_request',
          link: '/meetings',
          isRead: false,
          createdAt: new Date().toISOString(),
        });

        saveClientStore(store);
        return jsonResponse({
          success: true,
          message: 'Pitch meeting request submitted successfully',
          meeting: newMeeting,
        });
      }
    }

    if (pathname.startsWith('/api/meetings/') && method === 'PATCH') {
      if (!currentUser) {
        return jsonResponse({ success: false, message: 'Unauthorized' }, 401);
      }
      const id = pathname.replace('/api/meetings/', '');
      const meeting = store.meetings.find((m) => m._id === id);
      if (!meeting) {
        return jsonResponse({ success: false, message: 'Meeting not found' }, 404);
      }

      if (body.status) meeting.status = body.status;
      if (body.date) meeting.date = body.date;
      if (body.startTime) meeting.startTime = body.startTime;
      if (body.rejectionReason !== undefined) meeting.rejectionReason = body.rejectionReason;
      if (body.dealStatus !== undefined) {
        meeting.dealStatus = body.dealStatus;
        meeting.dealUpdatedAt = new Date().toISOString();
        if ((body.dealStatus === 'Confirmed' || body.dealStatus === 'Not Confirmed') && meeting.status === 'Accepted') {
          meeting.status = 'Completed';
        }
      }
      if (body.dealAmount !== undefined) meeting.dealAmount = Number(body.dealAmount) || 0;
      if (body.dealNotes !== undefined) meeting.dealNotes = body.dealNotes;
      meeting.updatedAt = new Date().toISOString();

      const isInvestor = meeting.investorUserId === currentUser._id;
      const notifyTargetUserId = isInvestor ? meeting.founderUserId : meeting.investorUserId;

      if (notifyTargetUserId && body.dealStatus && (body.dealStatus === 'Confirmed' || body.dealStatus === 'Not Confirmed')) {
        store.notifications.unshift({
          _id: 'notif_' + Date.now(),
          userId: notifyTargetUserId,
          title: body.dealStatus === 'Confirmed' ? 'Deal Confirmed!' : 'Post-Meet Deal Update',
          message:
            body.dealStatus === 'Confirmed'
              ? `Great news! Following your Google Meet on ${meeting.date}, the investor marked the deal as Confirmed.`
              : `Following your Google Meet on ${meeting.date}, the investor marked the deal as Not Confirmed.`,
          type: body.dealStatus === 'Confirmed' ? 'deal_confirmed' : 'deal_declined',
          link: '/meetings',
          isRead: false,
          createdAt: new Date().toISOString(),
        });
      } else if (notifyTargetUserId && body.status) {
        store.notifications.unshift({
          _id: 'notif_' + Date.now(),
          userId: notifyTargetUserId,
          title: `Meeting ${body.status}`,
          message: `Your pitch meeting on ${meeting.date} at ${meeting.startTime} has been marked as ${body.status}.`,
          type: body.status === 'Accepted' ? 'meeting_accepted' : 'meeting_rejected',
          link: '/meetings',
          isRead: false,
          createdAt: new Date().toISOString(),
        });
      }

      saveClientStore(store);
      return jsonResponse({ success: true, meeting });
    }

    // ================= /api/messages =================
    if (pathname === '/api/messages') {
      if (!currentUser) {
        return jsonResponse({ success: false, message: 'Unauthorized' }, 401);
      }

      if (method === 'GET') {
        const convId = url.searchParams.get('conversationId');
        if (convId) {
          const msgs = store.messages
            .filter((m) => m.conversationId === convId)
            .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

          // Reset unread count for current user on this conversation
          const conv = store.conversations.find((c) => c._id === convId);
          if (conv && conv.unreadCounts) {
            conv.unreadCounts[currentUser._id] = 0;
            saveClientStore(store);
          }

          return jsonResponse({ success: true, messages: msgs });
        }

        // Filter conversations for current user and hydrate counterpart
        const userConvs = store.conversations.filter(
          (c) =>
            currentUser.role === 'admin' ||
            c.participants.some((p) => p.toString() === currentUser._id.toString())
        );

        const hydrated = userConvs
          .map((c) => {
            const otherParticipantId = c.participants.find(
              (p) => p.toString() !== currentUser._id.toString()
            );
            const otherUser = otherParticipantId
              ? store.users.find((u) => u._id.toString() === otherParticipantId.toString())
              : null;

            return {
              ...c,
              counterpart: otherUser
                ? {
                    id: otherUser._id,
                    fullName: otherUser.fullName,
                    role: otherUser.role,
                    avatar: otherUser.avatar,
                  }
                : { fullName: 'Venture Partner', role: 'member' },
            };
          })
          .sort(
            (a, b) =>
              new Date(b.lastMessage?.createdAt || b.createdAt || 0) -
              new Date(a.lastMessage?.createdAt || a.createdAt || 0)
          );

        return jsonResponse({ success: true, conversations: hydrated });
      }

      if (method === 'POST') {
        const { conversationId, recipientId, content } = body;
        if (!content || !content.trim()) {
          return jsonResponse({ success: false, message: 'Message content cannot be empty' }, 400);
        }

        let targetConvId = conversationId;
        let conv = targetConvId ? store.conversations.find((c) => c._id === targetConvId) : null;

        if (!conv && recipientId) {
          conv = store.conversations.find(
            (c) =>
              c.participants.includes(currentUser._id) && c.participants.includes(recipientId)
          );

          if (conv) {
            targetConvId = conv._id;
          } else {
            const now = new Date().toISOString();
            conv = {
              _id: 'conv_' + Date.now(),
              participants: [currentUser._id, recipientId],
              lastMessage: {
                text: content.trim(),
                senderId: currentUser._id,
                createdAt: now,
              },
              unreadCounts: {
                [recipientId]: 1,
                [currentUser._id]: 0,
              },
              createdAt: now,
            };
            store.conversations.unshift(conv);
            targetConvId = conv._id;
          }
        }

        if (!conv) {
          return jsonResponse({ success: false, message: 'Conversation not found' }, 404);
        }

        const now = new Date().toISOString();
        const newMsg = {
          _id: 'msg_' + Date.now(),
          conversationId: targetConvId,
          senderId: currentUser._id,
          senderName: currentUser.fullName || 'Member',
          senderRole: currentUser.role,
          content: content.trim(),
          readBy: [currentUser._id],
          createdAt: now,
        };
        store.messages.push(newMsg);

        conv.lastMessage = {
          text: content.trim(),
          senderId: currentUser._id,
          createdAt: now,
        };

        const otherId =
          recipientId || conv.participants.find((p) => p.toString() !== currentUser._id.toString());
        if (otherId) {
          conv.unreadCounts = conv.unreadCounts || {};
          conv.unreadCounts[otherId] = (conv.unreadCounts[otherId] || 0) + 1;

          store.notifications.unshift({
            _id: 'notif_' + Date.now(),
            userId: otherId,
            title: 'New Message Received',
            message: `${currentUser.fullName} sent you a message: "${content.trim().substring(0, 50)}"`,
            type: 'message',
            link: `/messages?conversationId=${targetConvId}`,
            isRead: false,
            createdAt: now,
          });
        }

        saveClientStore(store);
        return jsonResponse({
          success: true,
          message: newMsg,
          conversationId: targetConvId,
        });
      }
    }

    // ================= /api/contacts (helper for starting new conversations) =================
    if (pathname === '/api/contacts' && method === 'GET') {
      if (!currentUser) {
        return jsonResponse({ success: false, contacts: [] }, 401);
      }
      const contacts = store.users
        .filter((u) => u._id !== currentUser._id && u.role !== 'admin')
        .map((u) => {
          const stp = u.role === 'startup' ? store.startups.find((s) => s.userId === u._id) : null;
          const inv = u.role === 'investor' ? store.investors.find((i) => i.userId === u._id) : null;
          return {
            id: u._id,
            fullName: u.fullName,
            role: u.role,
            avatar: u.avatar,
            subtitle: stp?.startupName || inv?.organization || u.role,
          };
        });
      return jsonResponse({ success: true, contacts });
    }

    // ================= /api/pitch-decks =================
    if (pathname === '/api/pitch-decks') {
      if (method === 'GET') {
        const startupId = url.searchParams.get('startupId');
        let decks = store.pitchDecks;

        if (startupId) {
          decks = decks.filter((d) => d.startupId === startupId);
        } else if (currentUser?.role === 'startup') {
          const startup = store.startups.find((s) => s.userId === currentUser._id);
          decks = startup ? decks.filter((d) => d.startupId === startup._id) : [];
        }
        // Enrich with startupName for investors/admins
        decks = decks.map((d) => {
          const stp = store.startups.find((s) => s._id === d.startupId);
          return { ...d, startupName: d.startupName || stp?.startupName || 'Startup' };
        });

        return jsonResponse({ success: true, decks });
      }

      if (method === 'POST') {
        if (!currentUser || currentUser.role !== 'startup') {
          return jsonResponse({ success: false, message: 'Only founders can upload pitch decks' }, 401);
        }
        const startup = store.startups.find((s) => s.userId === currentUser._id);
        if (!startup) {
          return jsonResponse(
            { success: false, message: 'Please create your startup profile before uploading a pitch deck' },
            400
          );
        }

        const { title, fileName, fileSize, fileUrl, notes } = body;
        if (!fileName || !fileUrl) {
          return jsonResponse({ success: false, message: 'Invalid file upload data' }, 400);
        }
        if (!fileName.toLowerCase().endsWith('.pdf')) {
          return jsonResponse({ success: false, message: 'Only PDF documents are permitted' }, 400);
        }

        const existingDecks = store.pitchDecks.filter((d) => d.startupId === startup._id);
        const version = existingDecks.length + 1;

        const newDeck = {
          _id: 'pdk_' + Date.now(),
          startupId: startup._id,
          startupName: startup.startupName,
          title: title || `${startup.startupName} - Pitch Deck (v${version})`,
          fileName,
          fileSize: Number(fileSize) || 3500000,
          fileUrl,
          version,
          notes: notes || '',
          downloadsCount: 0,
          viewsCount: 0,
          isActive: true,
          createdAt: new Date().toISOString(),
        };

        // Also update startup's pitchDeckUrl
        startup.pitchDeckUrl = fileUrl;

        store.pitchDecks.unshift(newDeck);
        saveClientStore(store);
        return jsonResponse({
          success: true,
          message: 'Pitch deck uploaded and verified successfully',
          deck: newDeck,
        });
      }
    }

    // Track deck view/download
    if (pathname.match(/^\/api\/pitch-decks\/[^/]+\/track$/) && method === 'POST') {
      const id = pathname.split('/')[3];
      const deck = store.pitchDecks.find((d) => d._id === id);
      if (deck) {
        if (body.action === 'download') {
          deck.downloadsCount = (deck.downloadsCount || 0) + 1;
        } else {
          deck.viewsCount = (deck.viewsCount || 0) + 1;
        }
        saveClientStore(store);
        return jsonResponse({ success: true, deck });
      }
      return jsonResponse({ success: false, message: 'Deck not found' }, 404);
    }

    // Submit pitch deck review
    if (pathname.includes('/review') && method === 'POST') {
      if (!currentUser || currentUser.role !== 'investor') {
        return jsonResponse(
          { success: false, message: 'Only registered investors can submit pitch reviews' },
          403
        );
      }

      const investor = store.investors.find((i) => i.userId === currentUser._id);
      const targetStartupId = body.startupId || store.startups[0]?._id;
      const startup = store.startups.find((s) => s._id === targetStartupId);

      if (!startup || !body.writtenFeedback) {
        return jsonResponse(
          { success: false, message: 'Target startup and written feedback are required' },
          400
        );
      }

      const newReview = {
        _id: 'rev_' + Date.now(),
        startupId: startup._id,
        investorId: investor?._id || currentUser._id,
        investorName: investor?.fullName || currentUser.fullName,
        investorOrganization: investor?.organization || 'Venture Capital',
        pitchDeckId: null,
        businessModelRating: Number(body.businessModelRating) || 4,
        marketOpportunityRating: Number(body.marketOpportunityRating) || 4,
        productInnovationRating: Number(body.productInnovationRating) || 4,
        financialProjectionsRating: Number(body.financialProjectionsRating) || 4,
        overallRating: Number(body.overallRating) || 4,
        writtenFeedback: body.writtenFeedback,
        interestLevel: body.interestLevel || 'Moderate',
        createdAt: new Date().toISOString(),
      };
      store.reviews.unshift(newReview);

      store.notifications.unshift({
        _id: 'notif_' + Date.now(),
        userId: startup.userId,
        title: 'New Pitch Deck Review',
        message: `${investor?.fullName || currentUser.fullName} left a ${newReview.overallRating}/5 review on your pitch deck.`,
        type: 'feedback',
        link: '/pitch-decks',
        isRead: false,
        createdAt: new Date().toISOString(),
      });

      saveClientStore(store);
      return jsonResponse({
        success: true,
        message: 'Review and rating submitted successfully',
        review: newReview,
      });
    }

    // ================= /api/reviews =================
    if (pathname === '/api/reviews' && method === 'GET') {
      const hydrated = store.reviews.map((r) => {
        const inv = store.investors.find((i) => i._id === r.investorId);
        const stp = store.startups.find((s) => s._id === r.startupId);
        return {
          ...r,
          investorName: r.investorName || inv?.fullName || 'Verified Partner',
          investorOrganization: r.investorOrganization || inv?.organization || '',
          startupName: stp?.startupName || 'Startup',
        };
      });
      return jsonResponse({ success: true, reviews: hydrated });
    }

    // ================= /api/notifications =================
    if (pathname === '/api/notifications') {
      if (!currentUser) {
        return jsonResponse({ success: false, unreadCount: 0, notifications: [] }, 401);
      }
      if (method === 'GET') {
        const notifications = store.notifications
          .filter((n) => n.userId === currentUser._id)
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        const unreadCount = notifications.filter((n) => !n.isRead).length;
        return jsonResponse({ success: true, unreadCount, notifications });
      }
      if (method === 'PATCH') {
        const { notificationId, markAll } = body;
        store.notifications.forEach((n) => {
          if (n.userId === currentUser._id) {
            if (markAll || n._id === notificationId) {
              n.isRead = true;
            }
          }
        });
        saveClientStore(store);
        return jsonResponse({ success: true, message: 'Notifications updated' });
      }
    }

    // ================= /api/admin/stats =================
    if (pathname === '/api/admin/stats') {
      if (!currentUser || currentUser.role !== 'admin') {
        return jsonResponse({ success: false, message: 'Admin access required' }, 403);
      }
      const startups = store.startups;
      const investors = store.investors;
      const meetings = store.meetings;
      const verifications = store.verifications;

      const totalFundingRequired = startups.reduce((acc, s) => acc + (Number(s.fundingRequired) || 0), 0);
      const totalFundingRaised = startups.reduce((acc, s) => acc + (Number(s.fundingRaised) || 0), 0);
      const pendingVerifications = verifications.filter((v) => v.status === 'Pending').length;
      const acceptedMeetings = meetings.filter((m) => m.status === 'Accepted').length;
      const confirmedDeals = meetings.filter((m) => m.dealStatus === 'Confirmed').length;

      return jsonResponse({
        success: true,
        stats: {
          totalUsers: store.users.length,
          totalStartups: startups.length,
          totalInvestors: investors.length,
          totalMeetings: meetings.length,
          acceptedMeetings,
          confirmedDeals,
          totalDecks: store.pitchDecks.length,
          pendingVerifications,
          totalFundingRequired,
          totalFundingRaised,
          fundingProgressPercent:
            totalFundingRequired > 0 ? Math.round((totalFundingRaised / totalFundingRequired) * 100) : 0,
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
      if (!currentUser || currentUser.role !== 'admin') {
        return jsonResponse({ success: false, message: 'Admin access required' }, 403);
      }
      if (method === 'GET') {
        return jsonResponse({ success: true, verifications: store.verifications });
      }
      if (method === 'POST') {
        const { verificationId, status, adminNotes } = body;
        const v = store.verifications.find((item) => item._id === verificationId);
        if (!v) {
          return jsonResponse({ success: false, message: 'Verification record not found' }, 404);
        }
        v.status = status;
        v.adminNotes = adminNotes;
        v.reviewedAt = new Date().toISOString();

        if (status === 'Approved') {
          if (v.targetType === 'startup') {
            const stp = store.startups.find((s) => s._id === v.targetId);
            if (stp) stp.isVerified = true;
          } else if (v.targetType === 'investor') {
            const inv = store.investors.find((i) => i._id === v.targetId);
            if (inv) inv.isVerified = true;
          }
          const targetUser = store.users.find((u) => u._id === v.userId);
          if (targetUser) targetUser.isVerified = true;
        }

        if (v.userId) {
          store.notifications.unshift({
            _id: 'notif_' + Date.now(),
            userId: v.userId,
            title: `Verification ${status}`,
            message: `Your accreditation dossier has been ${status.toLowerCase()} by platform compliance.`,
            type: 'verification',
            link: '/profile',
            isRead: false,
            createdAt: new Date().toISOString(),
          });
        }

        saveClientStore(store);
        return jsonResponse({ success: true, verification: v });
      }
    }

    // ================= /api/admin/users/:id =================
    if (pathname.startsWith('/api/admin/users/') && method === 'PATCH') {
      if (!currentUser || currentUser.role !== 'admin') {
        return jsonResponse({ success: false, message: 'Admin access required' }, 403);
      }
      const userId = pathname.replace('/api/admin/users/', '');
      const targetUser = store.users.find((u) => u._id === userId);
      if (!targetUser) {
        return jsonResponse({ success: false, message: 'User not found' }, 404);
      }
      if (body.isVerified !== undefined) {
        targetUser.isVerified = Boolean(body.isVerified);
        const stp = store.startups.find((s) => s.userId === targetUser._id);
        if (stp) stp.isVerified = Boolean(body.isVerified);
        const inv = store.investors.find((i) => i.userId === targetUser._id);
        if (inv) inv.isVerified = Boolean(body.isVerified);
      }
      if (body.status !== undefined && targetUser._id !== currentUser._id) {
        targetUser.status = body.status;
      }
      targetUser.updatedAt = new Date().toISOString();
      saveClientStore(store);
      return jsonResponse({ success: true, user: formatUserResponse(targetUser) });
    }

    // ================= /api/admin/startups/:id =================
    if (pathname.startsWith('/api/admin/startups/') && method === 'PATCH') {
      if (!currentUser || currentUser.role !== 'admin') {
        return jsonResponse({ success: false, message: 'Admin access required' }, 403);
      }
      const startupId = pathname.replace('/api/admin/startups/', '');
      const stp = store.startups.find((s) => s._id === startupId);
      if (!stp) {
        return jsonResponse({ success: false, message: 'Startup not found' }, 404);
      }
      if (body.isVerified !== undefined) {
        stp.isVerified = Boolean(body.isVerified);
        const owner = store.users.find((u) => u._id === stp.userId);
        if (owner) owner.isVerified = Boolean(body.isVerified);
      }
      if (body.isFeatured !== undefined) {
        stp.isFeatured = Boolean(body.isFeatured);
      }
      stp.updatedAt = new Date().toISOString();
      saveClientStore(store);
      return jsonResponse({ success: true, startup: stp });
    }

    // ================= DELETE /api/pitch-decks/:id =================
    if (pathname.match(/^\/api\/pitch-decks\/[^/]+$/) && method === 'DELETE') {
      if (!currentUser) {
        return jsonResponse({ success: false, message: 'Unauthorized' }, 401);
      }
      const id = pathname.split('/')[3];
      const idx = store.pitchDecks.findIndex((d) => d._id === id);
      if (idx === -1) {
        return jsonResponse({ success: false, message: 'Pitch deck not found' }, 404);
      }
      const deck = store.pitchDecks[idx];
      const startup = store.startups.find((s) => s._id === deck.startupId);
      if (currentUser.role !== 'admin' && startup?.userId !== currentUser._id) {
        return jsonResponse({ success: false, message: 'Forbidden' }, 403);
      }
      store.pitchDecks.splice(idx, 1);
      saveClientStore(store);
      return jsonResponse({ success: true, message: 'Pitch deck removed' });
    }

    // ================= /api/seed =================
    if (pathname === '/api/seed' && method === 'POST') {
      const fresh = normalizeStore(JSON.parse(JSON.stringify(initialMockData)));
      saveClientStore(fresh);
      return jsonResponse({
        success: true,
        message: 'Demo database seeded and reset successfully!',
      });
    }

    // Fallback to network fetch
    try {
      return await originalFetch(input, init);
    } catch (e) {
      return jsonResponse({ success: false, message: 'Endpoint not found' }, 404);
    }
  };
}
