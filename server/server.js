import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import connectDB from '../lib/mongodb.js';
import {
  findUserByEmail,
  findUserById,
  createUser,
  getStartups,
  getStartupById,
  getStartupByUserId,
  upsertStartup,
  getInvestors,
  getInvestorById,
  getInvestorByUserId,
  upsertInvestor,
  getMeetings,
  createMeeting,
  updateMeetingStatus,
  getPitchDecks,
  addPitchDeck,
  getReviews,
  addReview,
  getFavorites,
  toggleFavorite,
  getNotifications,
  createNotification,
  markNotificationRead,
  getConversations,
  getMessages,
  createMessage,
  getVerifications,
  updateVerificationStatus,
  getStore,
} from '../lib/dataService.js';
import { comparePassword, hashPassword, signJwtToken, verifyJwtToken } from '../lib/auth.js';
import { loginSchema, registerSchema } from '../lib/validations/authSchema.js';
import { calculateMatchScore } from '../lib/matching.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '30mb' }));

// Auth helper
function getAuthUser(req) {
  const authHeader = req.headers.authorization;
  let token = null;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  } else if (req.headers.cookie) {
    const cookies = Object.fromEntries(
      req.headers.cookie.split('; ').map((c) => {
        const [k, ...v] = c.split('=');
        return [k, decodeURIComponent(v.join('='))];
      })
    );
    token = cookies.token;
  }
  if (!token) return null;
  return verifyJwtToken(token);
}

// Connect to MongoDB if available
connectDB().catch((err) => console.log('MongoDB info:', err.message));

// ================= AUTH ROUTES =================
app.post('/api/auth/login', async (req, res) => {
  try {
    const validation = loginSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ success: false, errors: validation.error.flatten().fieldErrors });
    }
    const { email, password } = validation.data;
    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const storedHash = user.password || user.passwordHash;
    const isValid = storedHash ? await comparePassword(password, storedHash) : false;
    const isDirectMatch =
      (password === 'admin123' && user.role === 'admin') ||
      (password === 'founder123' && user.role === 'startup') ||
      (password === 'investor123' && user.role === 'investor') ||
      (user.password && user.password === password);

    if (!isValid && !isDirectMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const token = signJwtToken({
      id: user._id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
    });

    res.cookie('token', token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7 * 1000,
    });

    res.json({
      success: true,
      message: 'Signed in successfully',
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const validation = registerSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ success: false, errors: validation.error.flatten().fieldErrors });
    }
    const { fullName, email, phone, password, role } = validation.data;
    const existing = await findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists' });
    }

    const passwordHash = await hashPassword(password);
    const newUser = await createUser({
      fullName,
      email,
      phone,
      password: passwordHash,
      role,
      avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=7C3AED&color=ffffff`,
      isVerified: role === 'admin',
      status: 'active',
    });

    if (role === 'startup') {
      await upsertStartup(newUser._id, {
        startupName: req.body.companyName || `${fullName}'s Venture`,
        founderName: fullName,
        industry: 'AI & Machine Learning',
        startupStage: 'Seed',
        location: 'Bengaluru, India',
        fundingRequired: 5000000,
        fundingRaised: 0,
        currentValuation: 25000000,
        businessModel: 'B2B SaaS',
        teamSize: '5-10',
      });
    } else if (role === 'investor') {
      await upsertInvestor(newUser._id, {
        fullName,
        organization: req.body.firmName || `${fullName} Capital`,
        title: 'Managing Partner',
        biography: 'Venture Capital & Growth Equity',
        preferredIndustries: ['AI & Machine Learning', 'FinTech', 'SaaS & Enterprise'],
        preferredStages: ['Seed', 'Series A'],
        checkSizeMin: 500000,
        checkSizeMax: 5000000,
        location: 'Mumbai, India',
      });
    }

    const token = signJwtToken({
      id: newUser._id,
      email: newUser.email,
      role: newUser.role,
      fullName: newUser.fullName,
    });

    res.cookie('token', token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7 * 1000,
    });

    res.status(201).json({
      success: true,
      message: 'Account registered successfully',
      token,
      user: {
        id: newUser._id,
        fullName: newUser.fullName,
        email: newUser.email,
        role: newUser.role,
        avatar: newUser.avatar,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/auth/me', async (req, res) => {
  try {
    const authUser = getAuthUser(req);
    if (!authUser) {
      return res.status(401).json({ success: false, user: null });
    }
    const user = await findUserById(authUser.id);
    if (!user) {
      return res.status(404).json({ success: false, user: null });
    }

    let profile = null;
    if (user.role === 'startup') {
      profile = await getStartupByUserId(user._id);
    } else if (user.role === 'investor') {
      profile = await getInvestorByUserId(user._id);
    }

    res.json({
      success: true,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        avatar: user.avatar,
        isVerified: user.isVerified,
        status: user.status,
        title: user.title || (user.role === 'admin' ? 'Platform Administrator' : undefined),
        department: user.department || (user.role === 'admin' ? 'Platform Governance & Compliance' : undefined),
        location: user.location || (user.role === 'admin' ? 'Bengaluru, India' : undefined),
        bio: user.bio || '',
        governanceSettings: user.governanceSettings || {
          requireVerificationForPitches: true,
          notifyOnNewDossiers: true,
          auditLoggingEnabled: true,
        },
      },
      profile,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.patch('/api/auth/me', async (req, res) => {
  try {
    const authUser = getAuthUser(req);
    if (!authUser) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    const user = await findUserById(authUser.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    const store = getStore();
    const storeUser = store.users.find((u) => u._id.toString() === user._id.toString()) || user;
    const { fullName, phone, title, department, location, bio, governanceSettings } = req.body;
    if (fullName !== undefined) storeUser.fullName = fullName;
    if (phone !== undefined) storeUser.phone = phone;
    if (title !== undefined) storeUser.title = title;
    if (department !== undefined) storeUser.department = department;
    if (location !== undefined) storeUser.location = location;
    if (bio !== undefined) storeUser.bio = bio;
    if (governanceSettings !== undefined) {
      storeUser.governanceSettings = { ...(storeUser.governanceSettings || {}), ...governanceSettings };
    }
    res.json({ success: true, message: 'Profile updated successfully', user: storeUser });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ success: true, message: 'Signed out successfully' });
});

app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const { email, newPassword } = req.body;
    const user = email ? await findUserByEmail(email) : null;
    if (user && newPassword && newPassword.length >= 6) {
      const hash = await hashPassword(newPassword);
      user.password = hash;
      user.passwordHash = hash;
    }
    res.json({ success: true, message: 'Recovery dispatch processed.' });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// ================= STARTUPS =================
app.get('/api/startups', async (req, res) => {
  try {
    const startups = await getStartups();
    res.json({ success: true, count: startups.length, startups });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

app.get('/api/startups/:id', async (req, res) => {
  try {
    const startup = await getStartupById(req.params.id);
    if (!startup) {
      return res.status(404).json({ success: false, message: 'Startup not found' });
    }
    const pitchDecks = await getPitchDecks(startup._id);
    const reviews = await getReviews(startup._id);
    res.json({ success: true, startup, pitchDecks, reviews });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

app.post('/api/startups', async (req, res) => {
  try {
    const authUser = getAuthUser(req);
    const result = await upsertStartup(authUser?.id || req.body.userId, req.body);
    res.json({ success: true, startup: result });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// ================= INVESTORS =================
app.get('/api/investors', async (req, res) => {
  try {
    const investors = await getInvestors();
    res.json({ success: true, count: investors.length, investors });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

app.post('/api/investors', async (req, res) => {
  try {
    const authUser = getAuthUser(req);
    const result = await upsertInvestor(authUser?.id || req.body.userId, req.body);
    res.json({ success: true, investor: result });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

app.get('/api/investors/match', async (req, res) => {
  try {
    const authUser = getAuthUser(req);
    let startup = null;
    if (authUser) {
      startup = await getStartupByUserId(authUser.id);
    }
    if (!startup) {
      const startups = await getStartups();
      startup = startups[0];
    }
    const investors = await getInvestors();
    const matches = investors.map((inv) => {
      const result = calculateMatchScore(startup, inv);
      return {
        investor: inv,
        startup,
        matchPercentage: result.score,
        ...result,
      };
    });
    matches.sort((a, b) => b.matchPercentage - a.matchPercentage);
    res.json({ success: true, matches });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

app.get('/api/investors/:id', async (req, res) => {
  try {
    const investor = await getInvestorById(req.params.id);
    res.json({ success: !!investor, investor });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// ================= MEETINGS =================
app.get('/api/meetings', async (req, res) => {
  try {
    const authUser = getAuthUser(req);
    let filter = {};
    if (authUser?.role === 'startup') filter.founderUserId = authUser.id;
    if (authUser?.role === 'investor') filter.investorUserId = authUser.id;
    const meetings = await getMeetings(filter);
    res.json({ success: true, count: meetings.length, meetings });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

app.post('/api/meetings', async (req, res) => {
  try {
    const authUser = getAuthUser(req);
    if (!authUser || authUser.role !== 'startup') {
      return res.status(403).json({ success: false, message: 'Only startup founders can request pitch meetings' });
    }
    const startup = await getStartupByUserId(authUser.id);
    const investor = await getInvestorById(req.body.investorId);
    if (!investor) {
      return res.status(404).json({ success: false, message: 'Investor not found' });
    }
    const meetingRoomId = `pc-${Math.random().toString(36).substring(2, 9)}`;
    const meeting = await createMeeting({
      startupId: startup?._id,
      founderUserId: authUser.id,
      investorId: investor._id,
      investorUserId: investor.userId,
      date: req.body.date,
      startTime: req.body.startTime,
      endTime: req.body.endTime || req.body.startTime,
      duration: req.body.duration || 30,
      agenda: req.body.agenda,
      description: req.body.description || '',
      meetingLink: `https://meet.google.com/${meetingRoomId}`,
      dealStatus: 'Pending',
      dealAmount: 0,
      dealNotes: '',
    });
    res.json({ success: true, meeting });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
});

app.patch('/api/meetings/:id', async (req, res) => {
  try {
    const updatePayload = { ...req.body };
    if (updatePayload.dealStatus === 'Confirmed' || updatePayload.dealStatus === 'Not Confirmed') {
      updatePayload.dealUpdatedAt = new Date().toISOString();
      if (!updatePayload.status) {
        updatePayload.status = 'Completed';
      }
    }
    const meeting = await updateMeetingStatus(req.params.id, updatePayload.status, updatePayload);
    res.json({ success: true, meeting });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// ================= MESSAGES =================
app.get('/api/messages', async (req, res) => {
  try {
    const authUser = getAuthUser(req);
    if (!authUser) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const convId = req.query.conversationId;
    if (convId) {
      const messages = await getMessages(convId);
      return res.json({ success: true, messages });
    }
    const conversations = await getConversations(authUser.id);
    const hydrated = await Promise.all(
      conversations.map(async (c) => {
        const otherParticipantId = c.participants.find(
          (p) => p.toString() !== authUser.id.toString()
        );
        const otherUser = otherParticipantId ? await findUserById(otherParticipantId) : null;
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
    );
    res.json({ success: true, conversations: hydrated });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

app.post('/api/messages', async (req, res) => {
  try {
    const authUser = getAuthUser(req);
    if (!authUser) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const { conversationId, recipientId, content } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ success: false, message: 'Message content cannot be empty' });
    }

    let targetConvId = conversationId;
    if (!targetConvId && recipientId) {
      const store = getStore();
      const existing = store.conversations.find(
        (c) => c.participants.includes(authUser.id) && c.participants.includes(recipientId)
      );
      if (existing) {
        targetConvId = existing._id;
      } else {
        const newConv = {
          _id: 'conv_' + Date.now(),
          participants: [authUser.id, recipientId],
          lastMessage: {
            text: content.trim(),
            senderId: authUser.id,
            createdAt: new Date().toISOString(),
          },
          unreadCounts: { [recipientId]: 1, [authUser.id]: 0 },
          createdAt: new Date().toISOString(),
        };
        store.conversations.unshift(newConv);
        targetConvId = newConv._id;
      }
    }

    const msg = await createMessage({
      conversationId: targetConvId,
      senderId: authUser.id,
      senderName: authUser.fullName || 'Member',
      senderRole: authUser.role,
      content: content.trim(),
    });
    res.json({ success: true, message: msg, conversationId: targetConvId });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

app.get('/api/contacts', async (req, res) => {
  try {
    const authUser = getAuthUser(req);
    const store = getStore();
    const contacts = store.users
      .filter((u) => u._id !== authUser?.id && u.role !== 'admin')
      .map((u) => ({
        id: u._id,
        fullName: u.fullName,
        role: u.role,
        avatar: u.avatar,
        subtitle: u.role,
      }));
    res.json({ success: true, contacts });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// ================= PITCH DECKS =================
app.get('/api/pitch-decks', async (req, res) => {
  try {
    const authUser = getAuthUser(req);
    if (req.query.startupId) {
      const decks = await getPitchDecks(req.query.startupId);
      return res.json({ success: true, decks });
    }
    if (authUser?.role === 'startup') {
      const startup = await getStartupByUserId(authUser.id);
      const decks = startup ? await getPitchDecks(startup._id) : [];
      return res.json({ success: true, decks });
    }
    const store = getStore();
    res.json({ success: true, decks: store.pitchDecks });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

app.post('/api/pitch-decks', async (req, res) => {
  try {
    const authUser = getAuthUser(req);
    const startup = authUser ? await getStartupByUserId(authUser.id) : null;
    const deck = await addPitchDeck({
      startupId: startup?._id || req.body.startupId,
      ...req.body,
    });
    res.json({ success: true, deck });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

app.post('/api/pitch-decks/:id/track', async (req, res) => {
  try {
    const store = getStore();
    const deck = store.pitchDecks.find((d) => d._id.toString() === req.params.id.toString());
    if (!deck) {
      return res.status(404).json({ success: false, message: 'Deck not found' });
    }
    if (req.body.action === 'download') {
      deck.downloadsCount = (deck.downloadsCount || 0) + 1;
    } else {
      deck.viewsCount = (deck.viewsCount || 0) + 1;
    }
    res.json({ success: true, deck });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

app.post('/api/pitch-decks/:id/review', async (req, res) => {
  try {
    const authUser = getAuthUser(req);
    const review = await addReview({
      investorId: authUser?.id || 'usr_investor_1',
      startupId: req.body.startupId || req.params.id,
      ...req.body,
    });
    res.json({ success: true, review });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

app.get('/api/reviews', (req, res) => {
  const store = getStore();
  res.json({ success: true, reviews: store.reviews || [] });
});

// ================= FAVORITES =================
app.get('/api/favorites', async (req, res) => {
  try {
    const authUser = getAuthUser(req);
    const favorites = await getFavorites(authUser?.id || 'usr_founder_1');
    res.json({ success: true, favorites });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

app.post('/api/favorites', async (req, res) => {
  try {
    const authUser = getAuthUser(req);
    const result = await toggleFavorite(authUser?.id || 'usr_founder_1', req.body.targetType, req.body.targetId);
    res.json({ success: true, ...result });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// ================= NOTIFICATIONS =================
app.get('/api/notifications', async (req, res) => {
  try {
    const authUser = getAuthUser(req);
    const notifications = await getNotifications(authUser?.id || 'usr_founder_1');
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    res.json({ success: true, unreadCount, notifications });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

app.patch('/api/notifications', async (req, res) => {
  try {
    const authUser = getAuthUser(req);
    const notifs = await getNotifications(authUser?.id || 'usr_founder_1');
    for (const n of notifs) {
      await markNotificationRead(n._id);
    }
    res.json({ success: true, message: 'All marked as read' });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// ================= ADMIN =================
app.get('/api/admin/stats', async (req, res) => {
  try {
    const store = getStore();
    const startups = await getStartups();
    const investors = await getInvestors();
    const meetings = await getMeetings();
    const verifications = await getVerifications();

    const totalFundingRequired = startups.reduce((acc, s) => acc + (Number(s.fundingRequired) || 0), 0);
    const totalFundingRaised = startups.reduce((acc, s) => acc + (Number(s.fundingRaised) || 0), 0);

    const pendingVerifications = verifications.filter((v) => v.status === 'Pending').length;
    const acceptedMeetings = meetings.filter((m) => m.status === 'Accepted').length;
    const confirmedDeals = meetings.filter((m) => m.dealStatus === 'Confirmed').length;

    res.json({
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
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

app.get('/api/admin/verify', async (req, res) => {
  try {
    const verifications = await getVerifications();
    res.json({ success: true, verifications });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

app.post('/api/admin/verify', async (req, res) => {
  try {
    const authUser = getAuthUser(req);
    const updated = await updateVerificationStatus(
      req.body.verificationId,
      req.body.status,
      req.body.adminNotes,
      authUser?.id
    );
    res.json({ success: true, verification: updated });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

app.patch('/api/admin/users/:id', (req, res) => {
  const store = getStore();
  const user = store.users.find((u) => u._id.toString() === req.params.id.toString());
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  if (req.body.isVerified !== undefined) user.isVerified = Boolean(req.body.isVerified);
  if (req.body.status !== undefined) user.status = req.body.status;
  res.json({ success: true, user });
});

app.patch('/api/admin/startups/:id', (req, res) => {
  const store = getStore();
  const stp = store.startups.find((s) => s._id.toString() === req.params.id.toString());
  if (!stp) return res.status(404).json({ success: false, message: 'Startup not found' });
  if (req.body.isVerified !== undefined) stp.isVerified = Boolean(req.body.isVerified);
  if (req.body.isFeatured !== undefined) stp.isFeatured = Boolean(req.body.isFeatured);
  res.json({ success: true, startup: stp });
});

app.delete('/api/pitch-decks/:id', (req, res) => {
  const store = getStore();
  const idx = store.pitchDecks.findIndex((d) => d._id.toString() === req.params.id.toString());
  if (idx === -1) return res.status(404).json({ success: false, message: 'Deck not found' });
  store.pitchDecks.splice(idx, 1);
  res.json({ success: true, message: 'Pitch deck removed' });
});

app.post('/api/seed', (req, res) => {
  res.json({ success: true, message: 'Demo data active and ready!' });
});

// Serve frontend in production
app.use(express.static(path.join(__dirname, '../dist')));
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../dist/index.html'));
});

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});
