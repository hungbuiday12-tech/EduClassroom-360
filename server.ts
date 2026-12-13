import express, { type Request, type Response } from 'express';
import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { execFile } from 'child_process';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

// Enable CORS for Web, GitHub Pages, Android APK (Capacitor/Cordova/WebView), and Desktop EXE (Electron/Tauri)
app.use((req: Request, res: Response, next: any) => {
  const origin = req.headers.origin;
  res.setHeader('Access-Control-Allow-Origin', origin && origin !== 'null' ? origin : '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, X-Requested-With, Cache-Control, Accept'
  );
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  res.setHeader('Access-Control-Max-Age', '86400');
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  next();
});

// Enable body parsing for JSON and base64 payloads (up to 20MB for images)
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Initialize Google GenAI with recommended telemetry
const getGenAI = () => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY chưa được cấu hình trong môi trường máy chủ.');
  }
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
};

// =====================================================================
// PERSISTENT ONLINE ARENA & WEEKLY LEADERBOARD STORE + REAL-TIME SSE
// =====================================================================
type ArenaSubjectServer = 'math' | 'physics' | 'chemistry' | 'biology' | 'cs';

interface ArenaAttemptRecord {
  id: string;
  userId: string;
  username: string;
  displayName: string;
  weekId: string;
  dateKey: string;
  division?: string;
  subject: ArenaSubjectServer;
  mode: 'mcq' | 'essay';
  score: number;
  correctCount?: number;
  totalQuestions?: number;
  durationSec: number;
  summary: string;
  createdAt: string;
}

interface WeeklyLeaderboardRecord {
  id: string;
  userId: string;
  username: string;
  displayName: string;
  weekId: string;
  mathBest: number | null;
  mathAvg: number | null;
  mathAttempts: number;
  physicsBest: number | null;
  physicsAvg: number | null;
  physicsAttempts: number;
  chemistryBest: number | null;
  chemistryAvg: number | null;
  chemistryAttempts: number;
  biologyBest: number | null;
  biologyAvg: number | null;
  biologyAttempts: number;
  csBest: number | null;
  csAvg: number | null;
  csAttempts: number;
  overallAvg: number;
  totalAttempts: number;
  totalTimeSec: number;
  updatedAt: string;
}

interface ArenaSprintRecordServer {
  id: string;
  userId: string;
  username: string;
  displayName: string;
  division: string;
  subject: ArenaSubjectServer;
  score: number;
  correctCount: number;
  totalQuestions: number;
  maxCombo: number;
  durationSec: number;
  createdAt: string;
}

interface ArenaDatabase {
  attempts: ArenaAttemptRecord[];
  sprints?: ArenaSprintRecordServer[];
}

const ARENA_DB_PATH = path.resolve(process.cwd(), '.arena_db.json');

function loadArenaDb(): ArenaDatabase {
  try {
    if (fs.existsSync(ARENA_DB_PATH)) {
      const raw = fs.readFileSync(ARENA_DB_PATH, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.attempts)) {
        return {
          attempts: parsed.attempts,
          sprints: Array.isArray(parsed.sprints) ? parsed.sprints : []
        };
      }
    }
  } catch (err) {
    console.warn('Could not read .arena_db.json, initializing clean store:', err);
  }
  return { attempts: [], sprints: [] };
}

function saveArenaDb(data: ArenaDatabase) {
  try {
    fs.writeFileSync(ARENA_DB_PATH, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to persist .arena_db.json:', err);
  }
}

let arenaDb: ArenaDatabase = loadArenaDb();
const sseClients = new Set<Response>();

function computeWeeklyLeaderboard(weekId: string): WeeklyLeaderboardRecord[] {
  const weekAttempts = arenaDb.attempts.filter((a) => a.weekId === weekId);
  const byUser = new Map<string, ArenaAttemptRecord[]>();

  for (const att of weekAttempts) {
    const list = byUser.get(att.userId) || [];
    list.push(att);
    byUser.set(att.userId, list);
  }

  const rows: WeeklyLeaderboardRecord[] = [];

  for (const [userId, list] of byUser.entries()) {
    const latest = list[list.length - 1];
    const calcSubject = (subj: ArenaSubjectServer) => {
      const subList = list.filter((a) => a.subject === subj);
      if (subList.length === 0) return { best: null, avg: null, count: 0 };
      const sum = subList.reduce((s, a) => s + a.score, 0);
      const best = Math.max(...subList.map((a) => a.score));
      const avg = Math.round((sum / subList.length) * 10) / 10;
      return { best, avg, count: subList.length };
    };

    const math = calcSubject('math');
    const physics = calcSubject('physics');
    const chemistry = calcSubject('chemistry');
    const biology = calcSubject('biology');
    const cs = calcSubject('cs');

    const subjectAvgs = [math.avg, physics.avg, chemistry.avg, biology.avg, cs.avg].filter(
      (v): v is number => v !== null
    );
    const overallAvg =
      subjectAvgs.length > 0
        ? Math.round((subjectAvgs.reduce((a, b) => a + b, 0) / subjectAvgs.length) * 10) / 10
        : 0;

    const totalTimeSec = list.reduce((s, a) => s + (a.durationSec || 0), 0);

    rows.push({
      id: `${weekId}_${userId}`,
      userId,
      username: latest.username,
      displayName: latest.displayName,
      weekId,
      mathBest: math.best,
      mathAvg: math.avg,
      mathAttempts: math.count,
      physicsBest: physics.best,
      physicsAvg: physics.avg,
      physicsAttempts: physics.count,
      chemistryBest: chemistry.best,
      chemistryAvg: chemistry.avg,
      chemistryAttempts: chemistry.count,
      biologyBest: biology.best,
      biologyAvg: biology.avg,
      biologyAttempts: biology.count,
      csBest: cs.best,
      csAvg: cs.avg,
      csAttempts: cs.count,
      overallAvg,
      totalAttempts: list.length,
      totalTimeSec,
      updatedAt: latest.createdAt
    });
  }

  rows.sort((a, b) => {
    if (b.overallAvg !== a.overallAvg) return b.overallAvg - a.overallAvg;
    if (b.totalAttempts !== a.totalAttempts) return b.totalAttempts - a.totalAttempts;
    return a.totalTimeSec - b.totalTimeSec;
  });

  return rows;
}

function broadcastArenaUpdate(weekId: string) {
  const payload = JSON.stringify({
    type: 'arena:update',
    weekId,
    leaderboard: computeWeeklyLeaderboard(weekId),
    timestamp: Date.now()
  });
  for (const res of sseClients) {
    try {
      res.write(`data: ${payload}\n\n`);
    } catch {
      sseClients.delete(res);
    }
  }
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    timestamp: Date.now()
  });
});

// =====================================================================
// PERSISTENT SYNAPSE PREMIUM REQUESTS & APPROVALS (.premium_db.json)
// =====================================================================
interface ServerPremiumRequest {
  email: string;
  displayName: string;
  uid: string;
  plan: string;
  requestedAt: string;
  status: 'pending' | 'approved' | 'rejected';
  isRenewal?: boolean;
}

interface ServerPremiumSubscription {
  activatedAt: string;
  expiresAt: string;
  plan: string;
}

interface ServerPremiumState {
  approvedEmails: string[];
  requests: ServerPremiumRequest[];
  subscriptions: Record<string, ServerPremiumSubscription>;
}

const PREMIUM_DB_PATH = path.resolve(process.cwd(), '.premium_db.json');

function addMonthsIso(baseIso: string, months = 3): string {
  const base = new Date(baseIso);
  const valid = Number.isNaN(base.getTime()) ? new Date() : base;
  const next = new Date(valid.getTime());
  next.setMonth(next.getMonth() + months);
  return next.toISOString();
}

function readPremiumDb(): ServerPremiumState {
  try {
    if (fs.existsSync(PREMIUM_DB_PATH)) {
      const raw = fs.readFileSync(PREMIUM_DB_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<ServerPremiumState>;
      const approvedEmails = Array.isArray(parsed.approvedEmails) ? parsed.approvedEmails : [];
      const requests = Array.isArray(parsed.requests) ? parsed.requests : [];
      const subscriptions: Record<string, ServerPremiumSubscription> =
        parsed.subscriptions && typeof parsed.subscriptions === 'object' ? { ...parsed.subscriptions } : {};

      // Backfill deterministic dates for any previously approved accounts missing subscription timestamps
      for (const email of approvedEmails) {
        const clean = String(email).trim().toLowerCase();
        if (clean && !subscriptions[clean]) {
          const matchReq = requests.find((r) => r.email.toLowerCase() === clean);
          const activatedAt = matchReq?.requestedAt || new Date().toISOString();
          subscriptions[clean] = {
            activatedAt,
            expiresAt: addMonthsIso(activatedAt, 3),
            plan: matchReq?.plan || '120.000đ / 3 tháng',
          };
        }
      }

      return {
        approvedEmails,
        requests,
        subscriptions,
      };
    }
  } catch {
    // ignore read errors
  }
  return { approvedEmails: [], requests: [], subscriptions: {} };
}

function writePremiumDb(next: ServerPremiumState) {
  try {
    fs.writeFileSync(PREMIUM_DB_PATH, JSON.stringify(next, null, 2), 'utf-8');
  } catch {
    // ignore write errors
  }
}

let premiumStore: ServerPremiumState = readPremiumDb();
const premiumSseClients = new Set<Response>();
const premiumWsClients = new Set<WebSocket>();

type PremiumRealtimeEventType =
  | 'premium:state'
  | 'premium:request'
  | 'premium:approved'
  | 'premium:revoked';

function broadcastPremiumState(
  eventType: PremiumRealtimeEventType,
  meta?: { targetEmail?: string; displayName?: string; isRenewal?: boolean }
) {
  const payloadObj = {
    type: eventType,
    state: premiumStore,
    meta: meta || {},
    timestamp: Date.now(),
  };
  const json = JSON.stringify(payloadObj);

  for (const res of premiumSseClients) {
    try {
      res.write(`data: ${json}\n\n`);
    } catch {
      premiumSseClients.delete(res);
    }
  }

  for (const ws of premiumWsClients) {
    try {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(json);
      }
    } catch {
      premiumWsClients.delete(ws);
    }
  }
}

app.get('/api/premium/state', (_req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.json(premiumStore);
});

app.get('/api/premium/stream', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  premiumSseClients.add(res);
  try {
    res.write(
      `data: ${JSON.stringify({
        type: 'premium:state',
        state: premiumStore,
        timestamp: Date.now(),
      })}\n\n`
    );
  } catch {
    premiumSseClients.delete(res);
    return;
  }

  const keepAlive = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(keepAlive);
      premiumSseClients.delete(res);
    }
  }, 20000);

  req.on('close', () => {
    clearInterval(keepAlive);
    premiumSseClients.delete(res);
  });
});

app.post('/api/premium/request', (req: Request, res: Response) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const displayName = String(req.body?.displayName || email).trim();
  const uid = String(req.body?.uid || '').trim();
  const isRenewal = Boolean(req.body?.isRenewal);
  const plan = String(
    req.body?.plan || (isRenewal ? 'Gia hạn +3 tháng (120.000đ)' : '120.000đ / 3 tháng')
  ).trim();
  if (!email) {
    res.status(400).json({ ok: false, error: 'Missing email' });
    return;
  }
  const alreadyApproved = premiumStore.approvedEmails.includes(email);
  const nextReq: ServerPremiumRequest = {
    email,
    displayName,
    uid,
    plan,
    requestedAt: new Date().toISOString(),
    status: isRenewal ? 'pending' : alreadyApproved ? 'approved' : 'pending',
    isRenewal,
  };
  const exists = premiumStore.requests.some((r) => r.email.toLowerCase() === email);
  premiumStore = {
    ...premiumStore,
    requests: exists
      ? premiumStore.requests.map((r) => (r.email.toLowerCase() === email ? nextReq : r))
      : [nextReq, ...premiumStore.requests],
  };
  writePremiumDb(premiumStore);
  broadcastPremiumState('premium:request', {
    targetEmail: email,
    displayName,
    isRenewal,
  });
  res.json({ ok: true, state: premiumStore });
});

app.post('/api/premium/approve', (req: Request, res: Response) => {
  const clean = String(req.body?.email || '').trim().toLowerCase();
  const isRenewal = Boolean(req.body?.isRenewal);
  if (!clean) {
    res.status(400).json({ ok: false, error: 'Missing email' });
    return;
  }
  const nowIso = new Date().toISOString();
  const already = premiumStore.approvedEmails.includes(clean);
  const existingSub = premiumStore.subscriptions[clean];
  const pendingReq = premiumStore.requests.find(
    (r) => r.email.toLowerCase() === clean || r.displayName.toLowerCase() === clean
  );
  const extending = Boolean(existingSub && (isRenewal || pendingReq?.isRenewal || already));
  const nextActivatedAt = existingSub?.activatedAt || nowIso;
  const baseExpiry =
    extending && existingSub && new Date(existingSub.expiresAt).getTime() > Date.now()
      ? existingSub.expiresAt
      : extending
      ? nowIso
      : nextActivatedAt;

  const nextSubscriptions: Record<string, ServerPremiumSubscription> = {
    ...premiumStore.subscriptions,
    [clean]: {
      activatedAt: nextActivatedAt,
      expiresAt: addMonthsIso(baseExpiry, 3),
      plan: '120.000đ / 3 tháng',
    },
  };

  premiumStore = {
    approvedEmails: already ? premiumStore.approvedEmails : [...premiumStore.approvedEmails, clean],
    requests: premiumStore.requests.map((r) =>
      r.email.toLowerCase() === clean || r.displayName.toLowerCase() === clean
        ? { ...r, status: 'approved', isRenewal: false }
        : r
    ),
    subscriptions: nextSubscriptions,
  };
  writePremiumDb(premiumStore);
  broadcastPremiumState('premium:approved', {
    targetEmail: clean,
    displayName: pendingReq?.displayName || clean,
    isRenewal: extending,
  });
  res.json({ ok: true, state: premiumStore });
});

app.post('/api/premium/revoke', (req: Request, res: Response) => {
  const clean = String(req.body?.email || '').trim().toLowerCase();
  if (!clean) {
    res.status(400).json({ ok: false, error: 'Missing email' });
    return;
  }
  const nextSubs = { ...premiumStore.subscriptions };
  delete nextSubs[clean];
  premiumStore = {
    approvedEmails: premiumStore.approvedEmails.filter((e) => e !== clean),
    requests: premiumStore.requests.map((r) =>
      r.email.toLowerCase() === clean || r.displayName.toLowerCase() === clean
        ? { ...r, status: 'rejected' }
        : r
    ),
    subscriptions: nextSubs,
  };
  writePremiumDb(premiumStore);
  broadcastPremiumState('premium:revoked', {
    targetEmail: clean,
  });
  res.json({ ok: true, state: premiumStore });
});

// =====================================================================
// PERSISTENT COMMUNITY REVIEWS & RATINGS STORE (.reviews_db.json)
// =====================================================================
type ReviewCategory = 'simulations' | 'lectures_ai' | 'coding_exams' | 'interface' | 'general';

interface PlatformReviewRecord {
  id: string;
  userId: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  rating: number;
  favoriteCategory: ReviewCategory;
  comment: string;
  helpfulUserIds: string[];
  helpfulCount: number;
  createdAt: string;
  updatedAt?: string;
}

interface ReviewsDatabase {
  reviews: PlatformReviewRecord[];
}

const REVIEWS_DB_PATH = path.resolve(process.cwd(), '.reviews_db.json');

function loadReviewsDb(): ReviewsDatabase {
  try {
    if (fs.existsSync(REVIEWS_DB_PATH)) {
      const raw = fs.readFileSync(REVIEWS_DB_PATH, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.reviews)) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Could not read .reviews_db.json, initializing clean store:', err);
  }
  return { reviews: [] };
}

function saveReviewsDb(data: ReviewsDatabase) {
  try {
    fs.writeFileSync(REVIEWS_DB_PATH, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to persist .reviews_db.json:', err);
  }
}

let reviewsDb: ReviewsDatabase = loadReviewsDb();

app.get('/api/reviews', (_req: Request, res: Response) => {
  const sorted = [...reviewsDb.reviews].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  return res.json({ reviews: sorted });
});

app.post('/api/reviews', (req: Request, res: Response) => {
  const { id, userId, username, displayName, avatarUrl, rating, favoriteCategory, comment } = req.body || {};

  if (!userId || !displayName || typeof rating !== 'number' || !comment) {
    return res.status(400).json({ error: 'Thiếu thông tin đánh giá bắt buộc.' });
  }

  const cleanComment = String(comment).trim();
  if (cleanComment.length < 3 || cleanComment.length > 800) {
    return res.status(400).json({ error: 'Nội dung bình luận cần từ 3 đến 800 ký tự.' });
  }

  const clampedRating = Math.max(1, Math.min(5, Math.round(rating)));
  const validCategories: ReviewCategory[] = ['simulations', 'lectures_ai', 'coding_exams', 'interface', 'general'];
  const cleanCat: ReviewCategory = validCategories.includes(favoriteCategory) ? favoriteCategory : 'general';
  const cleanUserId = String(userId).slice(0, 128);
  const nowIso = new Date().toISOString();

  const record: PlatformReviewRecord = {
    id: id ? String(id).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) : `rev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    userId: cleanUserId,
    username: String(username || 'hocvien').slice(0, 40),
    displayName: String(displayName).slice(0, 100),
    avatarUrl: avatarUrl ? String(avatarUrl).slice(0, 512) : undefined,
    rating: clampedRating,
    favoriteCategory: cleanCat,
    comment: cleanComment,
    helpfulUserIds: [],
    helpfulCount: 0,
    createdAt: nowIso,
    updatedAt: nowIso
  };

  reviewsDb.reviews.unshift(record);
  saveReviewsDb(reviewsDb);

  return res.status(201).json({ success: true, review: record });
});

app.post('/api/reviews/:id/vote', (req: Request, res: Response) => {
  const reviewId = String(req.params.id || '').trim();
  const userId = String(req.body?.userId || '').trim().slice(0, 128);

  if (!reviewId || !userId) {
    return res.status(400).json({ error: 'Cần đăng nhập để bình chọn hữu ích.' });
  }

  const target = reviewsDb.reviews.find((r) => r.id === reviewId);
  if (!target) {
    return res.status(404).json({ error: 'Không tìm thấy đánh giá.' });
  }

  const idx = target.helpfulUserIds.indexOf(userId);
  if (idx >= 0) {
    target.helpfulUserIds.splice(idx, 1);
  } else {
    target.helpfulUserIds.push(userId);
  }
  target.helpfulCount = target.helpfulUserIds.length;
  target.updatedAt = new Date().toISOString();
  saveReviewsDb(reviewsDb);

  return res.json({ success: true, review: target });
});

app.delete('/api/reviews/:id', (req: Request, res: Response) => {
  const reviewId = String(req.params.id || '').trim();
  const userId = String(req.query.userId || req.body?.userId || '').trim();

  const idx = reviewsDb.reviews.findIndex((r) => r.id === reviewId);
  if (idx < 0) {
    return res.status(404).json({ error: 'Không tìm thấy đánh giá.' });
  }
  if (!userId || reviewsDb.reviews[idx].userId !== userId) {
    return res.status(403).json({ error: 'Bạn chỉ có thể xóa đánh giá của chính mình.' });
  }

  reviewsDb.reviews.splice(idx, 1);
  saveReviewsDb(reviewsDb);
  return res.json({ success: true, id: reviewId });
});

// =====================================================================
// PERSISTENT STUDY FORUM STORE (.forum_db.json) + REAL-TIME SSE
// =====================================================================
type ForumSubjectServer = 'announcements' | 'general' | 'math' | 'physics' | 'chemistry' | 'biology' | 'cs' | 'exams';

interface ForumPollOptionRecord {
  id: string;
  text: string;
  votes: string[];
}

interface ForumPollRecord {
  question: string;
  options: ForumPollOptionRecord[];
}

interface ForumMessageReplyRefRecord {
  id: string;
  senderName: string;
  excerpt: string;
}

interface ForumLessonAttachmentRecord {
  subject: 'math' | 'physics' | 'chemistry' | 'biology' | 'cs';
  lessonId: string;
  title: string;
  subtitle?: string;
  openSim?: boolean;
}

interface ForumGroupMemberRecord {
  uid: string;
  username?: string;
  displayName: string;
  email?: string;
  role: 'student' | 'teacher' | 'admin';
  isDefaultAdmin?: boolean;
  joinedAt?: string;
}

interface ForumGroupRecord {
  id: string;
  name: string;
  description: string;
  subject: ForumSubjectServer;
  isMandatoryAdminGroup: boolean;
  defaultAdminIncluded?: boolean;
  adminIds?: string[];
  memberIds?: string[];
  members?: ForumGroupMemberRecord[];
  creatorId: string;
  creatorName: string;
  creatorUsername?: string;
  messageCount: number;
  lastMessagePreview?: string;
  lastMessageAt?: string;
  pinnedMessageId?: string;
  topicTags?: string[];
  gradeFocus?: string;
  createdAt: string;
}

interface ForumMessageRecord {
  id: string;
  groupId: string;
  isAdminGroup: boolean;
  senderId: string;
  senderName: string;
  senderUsername?: string;
  senderAvatar?: string;
  senderRole: 'student' | 'teacher' | 'admin';
  content: string;
  messageType?: 'discussion' | 'question';
  tags?: string[];
  gradeTag?: string;
  isSolved?: boolean;
  solutionMessageId?: string;
  isAcceptedSolution?: boolean;
  upvotes?: string[];
  attachment?: ForumLessonAttachmentRecord;
  editedAt?: string;
  replyTo?: ForumMessageReplyRefRecord;
  reactions?: Record<string, string[]>;
  poll?: ForumPollRecord;
  isAiReply?: boolean;
  createdAt: string;
}

export type ForumPostTypeServer = 'experiment' | 'lecture' | 'discussion' | 'update';

export interface ForumExperienceAttachmentServer {
  kind: 'lecture' | 'sim2d' | 'sim3d' | 'sandbox' | 'pre_lab';
  subject: 'math' | 'physics' | 'chemistry' | 'biology' | 'cs' | 'pre';
  targetId: string;
  domainId?: string;
  title: string;
  subtitle?: string;
  formula?: string;
  gradeLabel?: string;
  openSim?: boolean;
}

export interface ForumPostCommentServer {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorUsername?: string;
  authorAvatar?: string;
  authorRole: 'student' | 'teacher' | 'admin';
  content: string;
  createdAt: string;
}

export type ForumPostApprovalStatusServer = 'pending' | 'approved' | 'rejected';

export interface ForumFeedPostServer {
  id: string;
  authorId: string;
  authorName: string;
  authorUsername?: string;
  authorAvatar?: string;
  authorRole: 'student' | 'teacher' | 'admin';
  postType: ForumPostTypeServer;
  subject: ForumSubjectServer;
  title?: string;
  content: string;
  attachment?: ForumExperienceAttachmentServer;
  tags?: string[];
  gradeTag?: string;
  reactions: Record<string, string[]>;
  commentsCount: number;
  comments: ForumPostCommentServer[];
  tryCount: number;
  isPinned?: boolean;
  approvalStatus?: ForumPostApprovalStatusServer;
  reviewedBy?: string;
  reviewedAt?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt?: string;
}

interface ForumDatabase {
  groups: ForumGroupRecord[];
  messages: ForumMessageRecord[];
  posts: ForumFeedPostServer[];
}

const FORUM_DB_PATH = path.resolve(process.cwd(), '.forum_db.json');
const MANDATORY_ADMIN_GROUP_ID = 'official-announcements';
const FORUM_ADMIN_EMAIL = 'synapse.admin@educlassroom360.vn';
const FORUM_ADMIN_AVATAR = '/assets/aistudio/image_0883e005.png';

function isForumAdminIdentity(email?: unknown, _username?: unknown): boolean {
  return String(email || '').trim().toLowerCase() === FORUM_ADMIN_EMAIL;
}

function buildDefaultForumSeed(): ForumDatabase {
  const now = new Date('2026-11-15T00:00:00.000Z');
  const t1 = new Date(now.getTime()).toISOString();
  const t2 = new Date(now.getTime() + 60_000).toISOString();
  const t3 = new Date(now.getTime() + 120_000).toISOString();
  const t4 = new Date(now.getTime() + 180_000).toISOString();
  const t5 = new Date(now.getTime() + 240_000).toISOString();

  return {
    groups: [
      {
        id: MANDATORY_ADMIN_GROUP_ID,
        name: 'Thông báo Chính thức · Admin Synapse',
        description:
          'Nhóm bắt buộc của toàn hệ thống Synapse. Chỉ tài khoản Admin Synapse mới có quyền đăng thông báo cập nhật hoạt động của web.',
        subject: 'announcements',
        isMandatoryAdminGroup: true,
        creatorId: 'admin_synapse',
        creatorName: 'Synapse',
        creatorUsername: 'Synapse',
        messageCount: 1,
        lastMessagePreview:
          'Chào mừng các bạn đến với Diễn đàn Học tập Synapse 360°! Mọi thông báo bảo trì, sự kiện thi đấu & nâng cấp tính năng sẽ được Admin Synapse cập nhật tại đây.',
        lastMessageAt: t1,
        createdAt: t1
      },
      {
        id: 'math-olympiad-club',
        name: 'CLB Toán Hình Học & Giải Tích 9–12',
        description:
          'Trao đổi phương pháp giải hệ thức lượng đường tròn, đạo hàm, tích phân và hình học không gian Oxyz.',
        subject: 'math',
        isMandatoryAdminGroup: false,
        creatorId: 'demo_user_2',
        creatorName: 'Nguyễn Văn An',
        creatorUsername: 'chuyentoan2026',
        messageCount: 1,
        lastMessagePreview:
          'Chào mọi người! Ai cần thảo luận phần tiếp tuyến đường tròn hay tọa độ $Oxyz$ có thể nhắn ở đây nhé.',
        lastMessageAt: t2,
        createdAt: t2
      },
      {
        id: 'physics-mechanics-waves',
        name: 'CLB Vật Lí 2D/3D · Cơ Học & Sóng Điện Từ',
        description:
          'Thảo luận mô phỏng 2D/3D, bài tập Cơ học, Dao động điều hòa, Sóng cơ, Điện xoay chiều và Quang học.',
        subject: 'physics',
        isMandatoryAdminGroup: false,
        creatorId: 'demo_user_3',
        creatorName: 'Trần Minh Khoa',
        creatorUsername: 'chuyenli2026',
        messageCount: 1,
        lastMessagePreview:
          'Chào các bạn! Nếu gặp vướng mắc phần con lắc lò xo, ném xiên hay mạch $RLC$ nối tiếp ($Z = \\sqrt{R^2 + (Z_L - Z_C)^2}$), hãy nhắn vào đây nhé.',
        lastMessageAt: t4,
        createdAt: t4
      },
      {
        id: 'cs-vnoi-algorithms',
        name: 'Nhóm Thuật Toán C++ & Luyện Thi VNOI',
        description:
          'Cùng chia sẻ lời giải Quy hoạch động, Đồ thị, Segment Tree và debug test biên trên Sublime Studio.',
        subject: 'cs',
        isMandatoryAdminGroup: false,
        creatorId: 'demo_user_1',
        creatorName: 'Học sinh Chuyên',
        creatorUsername: 'hocsinh',
        messageCount: 1,
        lastMessagePreview:
          'Mọi người nhớ kiểm tra tràn số `long long` với các bài có $N \\le 10^5$ và trọng số $10^9$ nha!',
        lastMessageAt: t3,
        createdAt: t3
      },
      {
        id: 'chemistry-lab-club',
        name: 'CLB Hóa Học 2D/3D · Cân Bằng, Chuẩn Độ & Hữu Cơ',
        description:
          'Trao đổi phương trình ion-electron, chuẩn độ acid-base pH, liên kết VSEPR, điện hóa và cơ chế hữu cơ.',
        subject: 'chemistry',
        isMandatoryAdminGroup: false,
        creatorId: 'demo_user_5',
        creatorName: 'Phạm Hoàng Minh',
        creatorUsername: 'chuyenhoa2026',
        messageCount: 1,
        lastMessagePreview:
          'Chào mọi người! Cần phân tích bài toán điện phân, chuẩn độ hay đồng phân hữu cơ thì gửi vào đây nha.',
        lastMessageAt: t4,
        createdAt: t4
      },
      {
        id: 'biology-genetics-club',
        name: 'CLB Sinh Học · Di Truyền Phân Tử & Sinh Lý',
        description:
          'Thảo luận cơ chế nhân đôi DNA, phiên mã-dịch mã, quy luật Mendel, Hardy-Weinberg và mô phỏng tế bào 3D.',
        subject: 'biology',
        isMandatoryAdminGroup: false,
        creatorId: 'demo_user_6',
        creatorName: 'Nguyễn Ngọc Linh',
        creatorUsername: 'chuyensinh2026',
        messageCount: 1,
        lastMessagePreview:
          'Chào các bạn! Mọi câu hỏi về cơ chế di truyền, enzyme, điện thế hoạt động hay hệ sinh thái đều có thể trao đổi ở đây.',
        lastMessageAt: t5,
        createdAt: t5
      },
      {
        id: 'general-study-lounge',
        name: 'Góc Thảo Luận Chung & Chia Sẻ Kinh Nghiệm',
        description:
          'Nơi trao đổi phương pháp tự học hiệu quả, hỏi đáp sử dụng Synapse, tìm bạn đồng hành và chia sẻ tài liệu ôn thi.',
        subject: 'general',
        isMandatoryAdminGroup: false,
        creatorId: 'demo_user_4',
        creatorName: 'Lê Thảo Vy',
        creatorUsername: 'synapse_study',
        messageCount: 1,
        lastMessagePreview:
          'Xin chào cả lớp! Mọi người có thể chia sẻ mẹo học tập, lịch ôn thi hoặc đặt câu hỏi chung tại đây nhé.',
        lastMessageAt: t5,
        createdAt: t5
      }
    ],
    messages: [
      {
        id: 'msg_seed_admin_1',
        groupId: MANDATORY_ADMIN_GROUP_ID,
        isAdminGroup: true,
        senderId: 'admin_synapse',
        senderName: 'Synapse',
        senderUsername: 'Synapse',
        senderAvatar: FORUM_ADMIN_AVATAR,
        senderRole: 'admin',
        content:
          'Chào mừng các bạn đến với Diễn đàn Học tập Synapse 360°!\n\nĐây là kênh thông báo chính thức do tài khoản Admin **Synapse** quản lí để cập nhật lịch thi đấu hàng tuần, các mô phỏng 2D/3D mới và hoạt động của website.\n\n• Các bạn có thể tạo nhóm học tập riêng để cùng nhau trao đổi bài tập Toán, Vật lí, Tin học và hỗ trợ công thức KaTeX dạng `$a^2 + b^2 = c^2$`.',
        createdAt: t1
      },
      {
        id: 'msg_seed_math_1',
        groupId: 'math-olympiad-club',
        isAdminGroup: false,
        senderId: 'demo_user_2',
        senderName: 'Nguyễn Văn An',
        senderUsername: 'chuyentoan2026',
        senderRole: 'student',
        content:
          'Chào mọi người! Ai cần thảo luận phần tiếp tuyến đường tròn hay tọa độ $Oxyz$ có thể nhắn ở đây nhé.',
        createdAt: t2
      },
      {
        id: 'msg_seed_physics_1',
        groupId: 'physics-mechanics-waves',
        isAdminGroup: false,
        senderId: 'demo_user_3',
        senderName: 'Trần Minh Khoa',
        senderUsername: 'chuyenli2026',
        senderRole: 'student',
        content:
          'Chào các bạn! Nếu gặp vướng mắc phần con lắc lò xo, chuyển động ném xiên hay mạch $RLC$ nối tiếp ($Z = \\sqrt{R^2 + (Z_L - Z_C)^2}$), hãy nhắn vào đây để cùng phân tích nhé.',
        createdAt: t4
      },
      {
        id: 'msg_seed_cs_1',
        groupId: 'cs-vnoi-algorithms',
        isAdminGroup: false,
        senderId: 'demo_user_1',
        senderName: 'Học sinh Chuyên',
        senderUsername: 'hocsinh',
        senderRole: 'student',
        content:
          'Mọi người nhớ kiểm tra tràn số `long long` với các bài có $N \\le 10^5$ và trọng số $10^9$ nha!',
        createdAt: t3
      },
      {
        id: 'msg_seed_chemistry_1',
        groupId: 'chemistry-lab-club',
        isAdminGroup: false,
        senderId: 'demo_user_5',
        senderName: 'Phạm Hoàng Minh',
        senderUsername: 'chuyenhoa2026',
        senderRole: 'student',
        content:
          'Chào mọi người! Ai cần thảo luận chuẩn độ pH, bảo toàn electron ($\\text{Fe} \\to \\text{Fe}^{3+} + 3e$) hay hình học phân tử VSEPR có thể nhắn ở đây nhé.',
        createdAt: t4
      },
      {
        id: 'msg_seed_biology_1',
        groupId: 'biology-genetics-club',
        isAdminGroup: false,
        senderId: 'demo_user_6',
        senderName: 'Nguyễn Ngọc Linh',
        senderUsername: 'chuyensinh2026',
        senderRole: 'student',
        content:
          'Chào các bạn! Cùng thảo luận bài tập nhân đôi DNA, di truyền quần thể Hardy-Weinberg ($p^2 + 2pq + q^2 = 1$) và sinh lý cơ thể tại đây nha.',
        createdAt: t5
      },
      {
        id: 'msg_seed_general_1',
        groupId: 'general-study-lounge',
        isAdminGroup: false,
        senderId: 'demo_user_4',
        senderName: 'Lê Thảo Vy',
        senderUsername: 'synapse_study',
        senderRole: 'student',
        content:
          'Xin chào cả lớp! Mọi người có thể chia sẻ mẹo học tập, lịch ôn thi hoặc đặt câu hỏi chung ngoài khuôn khổ từng môn ở đây nhé.',
        createdAt: t5
      }
    ],
    posts: [
      {
        id: 'post_seed_synapse_update_1',
        authorId: 'admin_synapse',
        authorName: 'Synapse',
        authorUsername: 'Synapse',
        authorAvatar: FORUM_ADMIN_AVATAR,
        authorRole: 'admin',
        postType: 'update',
        subject: 'announcements',
        title: 'Cập nhật Bảng Tin Cộng Đồng & Nâng cấp Mô phỏng 2D/3D Lí – Hóa – Sinh',
        content:
          'Chào mừng các bạn đến với không gian **Bảng Tin & Trải Nghiệm** mới trên Diễn đàn Synapse 360°!\n\nTừ hôm nay các bạn có thể:\n• Đăng bài chia sẻ góc nhìn học tập, chèn công thức KaTeX ($E = mc^2$), code C++/Python và gắn trực tiếp **Thí nghiệm 2D/3D, Sandbox KHTN/KHKT hoặc Bài giảng** để bạn bè bấm vào trải nghiệm ngay.\n• Toàn bộ mô phỏng 2D/3D Vật lí, Hóa học, Sinh học đã nâng cấp ánh sáng sắc nét và hỗ trợ kéo thả trực tiếp bằng chuột.\n• Theo dõi mục **Thông báo Cập nhật Web** bên phải để nắm các bản vá và tính năng mới nhất từ Admin Synapse.',
        attachment: {
          kind: 'pre_lab',
          subject: 'pre',
          targetId: 'what_if_physics_3d',
          title: 'Vũ Trụ "Nếu Định Luật Vật Lí Thay Đổi" 3D (Synapse Pre)',
          subtitle: 'Bẻ cong hằng số G, tốc độ ánh sáng c & Planck h trong không gian 3D',
          formula: 'F = G\\frac{m_1 m_2}{r^n},\\quad c = 3\\times 10^8\\text{ m/s}',
          gradeLabel: 'Synapse Pre · Sandbox KHTN',
          openSim: true
        },
        tags: ['Cập nhật Web', 'Synapse Pre', 'Mô phỏng 3D'],
        gradeTag: 'Toàn hệ thống',
        reactions: { '👍': ['demo_user_2', 'demo_user_3'], '🔥': ['demo_user_1', 'demo_user_5'] },
        commentsCount: 1,
        comments: [
          {
            id: 'cmt_seed_1',
            postId: 'post_seed_synapse_update_1',
            authorId: 'demo_user_3',
            authorName: 'Trần Minh Khoa',
            authorUsername: 'chuyenli2026',
            authorRole: 'student',
            content: 'Tuyệt quá Admin ơi! Bấm nút "Trải nghiệm ngay" là bay thẳng vào mô phỏng luôn rất tiện ạ.',
            createdAt: t5
          }
        ],
        tryCount: 42,
        isPinned: true,
        createdAt: t5
      },
      {
        id: 'post_seed_chem_titration',
        authorId: 'demo_user_5',
        authorName: 'Phạm Hoàng Minh',
        authorUsername: 'chuyenhoa2026',
        authorRole: 'student',
        postType: 'experiment',
        subject: 'chemistry',
        title: 'Thí nghiệm Chuẩn độ Buret NaOH – Bình Tam Giác 3D & Điểm tương đương pH',
        content:
          'Mình vừa thử bàn chuẩn độ 3D ở Hóa học lớp 11, lúc nhỏ từng giọt kiềm xuống thấy dung dịch đổi màu hồng cánh sen bền vững cực trực quan! Mọi người nhớ công thức điểm tương đương $C_a V_a = C_b V_b$ và thử chỉnh tốc độ nhỏ giọt nhé.',
        attachment: {
          kind: 'sim3d',
          subject: 'chemistry',
          domainId: 'equilibrium_acidbase',
          targetId: 'titration_bench_3d',
          title: 'Bàn Thí Nghiệm Chuẩn Độ Buret – Bình Tam Giác 3D',
          subtitle: 'Hóa học 3D · Cân bằng & Dung dịch Acid–Base',
          formula: 'C_a V_a = C_b V_b \\quad|\\quad \\text{pH} = -\\log[\\text{H}^+]',
          gradeLabel: 'Lớp 9 · Lớp 11',
          openSim: true
        },
        tags: ['Hóa 3D', 'Chuẩn độ pH'],
        gradeTag: 'Lớp 11',
        reactions: { '👍': ['demo_user_6'], '💡': ['demo_user_2'] },
        commentsCount: 0,
        comments: [],
        tryCount: 18,
        createdAt: t4
      },
      {
        id: 'post_seed_bio_mendel',
        authorId: 'demo_user_6',
        authorName: 'Nguyễn Ngọc Linh',
        authorUsername: 'chuyensinh2026',
        authorRole: 'student',
        postType: 'experiment',
        subject: 'biology',
        title: 'Thí nghiệm Đậu Hà Lan Mendel 3D — Tại sao F₂ luôn ra tỉ lệ 9:3:3:1?',
        content:
          'Các bạn ôn thi Sinh 9 & Sinh 12 thử bấm vào mô phỏng Đậu Hà Lan Mendel 3D này xem! Tách hạt Vàng-Trơn / Xanh-Nhăn trực quan kèm bảng tổ hợp giao tử giúp nhớ ngay quy luật phân li độc lập $F_1 (AaBb \\times AaBb)$.',
        attachment: {
          kind: 'sim3d',
          subject: 'biology',
          domainId: 'genetics_molecular',
          targetId: 'mendel_peas_3d',
          title: 'Thí Nghiệm Đậu Hà Lan Mendel & Bảng Phân Li F₂ 3D',
          subtitle: 'Sinh học 3D · Di truyền Phân tử & Biến dị',
          formula: 'F_1(AaBb \\times AaBb) \\implies 9\\text{A\\_B\\_} : 3\\text{A\\_bb} : 3\\text{aaB\\_} : 1\\text{aabb}',
          gradeLabel: 'Lớp 9 · Lớp 12',
          openSim: true
        },
        tags: ['Sinh 3D', 'Mendel'],
        gradeTag: 'Lớp 12',
        reactions: { '❤️': ['demo_user_4', 'demo_user_5'], '🔥': ['demo_user_1'] },
        commentsCount: 0,
        comments: [],
        tryCount: 24,
        createdAt: t3
      },
      {
        id: 'post_seed_physics_proj',
        authorId: 'demo_user_3',
        authorName: 'Trần Minh Khoa',
        authorUsername: 'chuyenli2026',
        authorRole: 'student',
        postType: 'experiment',
        subject: 'physics',
        title: 'Kiểm chứng hai góc ném bù nhau (20° và 70°) cho cùng tầm xa L trên sàn 2D',
        content:
          'Vì $\\sin(2\\alpha) = \\sin(180^\\circ - 2\\alpha)$ nên khi giữ nguyên vận tốc đầu $v_0 = 28\\text{ m/s}$, góc bắn $20^\\circ$ và $70^\\circ$ chạm đất tại cùng một tầm xa $L = \\frac{v_0^2 \\sin 2\\alpha}{g}$! Bấm trải nghiệm rồi kéo thả thanh đo để tự kiểm chứng nha.',
        attachment: {
          kind: 'sim2d',
          subject: 'physics',
          domainId: 'mechanics',
          targetId: 'projectile_motion',
          title: 'Quỹ đạo Ném Xiên Parabol 2D',
          subtitle: 'Vật lí 2D · Cơ học & Chuyển động',
          formula: 'L = \\frac{v_0^2 \\sin 2\\alpha}{g},\\quad H = \\frac{(v_0 \\sin\\alpha)^2}{2g}',
          gradeLabel: 'Lớp 10',
          openSim: true
        },
        tags: ['Vật lí 2D', 'Ném xiên'],
        gradeTag: 'Lớp 10',
        reactions: { '👍': ['demo_user_1'], '💡': ['demo_user_2', 'demo_user_4'] },
        commentsCount: 0,
        comments: [],
        tryCount: 15,
        createdAt: t2
      },
      {
        id: 'post_seed_cs_hull',
        authorId: 'demo_user_1',
        authorName: 'Học sinh Chuyên',
        authorUsername: 'hocsinh',
        authorRole: 'student',
        postType: 'lecture',
        subject: 'cs',
        title: 'Mẹo cài đặt Bao Lồi Convex Hull (Monotone Chain) O(N log N) không bị lỗi thẳng hàng',
        content:
          'Khi làm các bài Hình học tính toán VNOI, chỉ cần chú ý điều kiện `cross(L[k-2], L[k-1], p) <= 0` để loại bỏ điểm rẽ phải hoặc thẳng hàng.\n```cpp\nlong long cross(Point O, Point A, Point B) {\n    return (A.x - O.x) * (B.y - O.y) - (A.y - O.y) * (B.x - O.x);\n}\n```\nCác bạn có thể bấm vào trình trực quan hóa 2D bên dưới để xem từng bước dựng bao dưới và bao trên!',
        attachment: {
          kind: 'sim2d',
          subject: 'cs',
          targetId: 'coord_hull',
          title: 'Tọa độ Oxy: Bao lồi (Convex Hull) 2D',
          subtitle: 'Tin học 2D · Thuật toán Monotone Chain O(N log N)',
          formula: '\\vec{OA} \\times \\vec{OB} = x_A y_B - y_A x_B',
          gradeLabel: 'Chuyên Tin · VNOI',
          openSim: true
        },
        tags: ['C++', 'Hình học Oxy', 'VNOI'],
        gradeTag: 'Chuyên / HSG',
        reactions: { '🔥': ['demo_user_2', 'demo_user_3'] },
        commentsCount: 0,
        comments: [],
        tryCount: 19,
        createdAt: t1
      }
    ]
  };
}

function ensureMandatoryAdminGroup(data: ForumDatabase): ForumDatabase {
  const seed = buildDefaultForumSeed();
  const hasMandatory = data.groups.some((g) => g.id === MANDATORY_ADMIN_GROUP_ID);
  if (!hasMandatory) {
    data.groups.unshift(seed.groups[0]);
    const hasAdminMsg = data.messages.some((m) => m.groupId === MANDATORY_ADMIN_GROUP_ID);
    if (!hasAdminMsg) {
      data.messages.unshift(seed.messages[0]);
    }
  } else {
    data.groups = data.groups.map((g) =>
      g.id === MANDATORY_ADMIN_GROUP_ID
        ? {
            ...g,
            name: seed.groups[0].name,
            description: seed.groups[0].description,
            isMandatoryAdminGroup: true,
            subject: 'announcements',
            creatorId: 'admin_synapse',
            creatorName: 'Synapse',
            creatorUsername: 'Synapse',
            lastMessagePreview:
              g.lastMessagePreview && g.lastMessagePreview.includes('Admin **TanHung**')
                ? seed.groups[0].lastMessagePreview
                : g.lastMessagePreview
          }
        : g
    );
  }

  // Ensure default Physics, Chemistry, Biology & General Discussion groups exist
  const defaultExtraSpecs = [
    { groupId: 'physics-mechanics-waves', subject: 'physics', msgId: 'msg_seed_physics_1' },
    { groupId: 'chemistry-lab-club', subject: 'chemistry', msgId: 'msg_seed_chemistry_1' },
    { groupId: 'biology-genetics-club', subject: 'biology', msgId: 'msg_seed_biology_1' },
    { groupId: 'general-study-lounge', subject: 'general', msgId: 'msg_seed_general_1' }
  ] as const;

  for (const spec of defaultExtraSpecs) {
    const hasSubjectGroup = data.groups.some((g) => g.subject === spec.subject);
    if (!hasSubjectGroup) {
      const seedGroup = seed.groups.find((g) => g.id === spec.groupId);
      const seedMsg = seed.messages.find((m) => m.id === spec.msgId);
      if (seedGroup) {
        data.groups.push(seedGroup);
      }
      if (seedMsg && !data.messages.some((m) => m.id === seedMsg.id)) {
        data.messages.push(seedMsg);
      }
    }
  }

  const defaultAdminMember: ForumGroupMemberRecord = {
    uid: 'admin_synapse',
    username: 'Synapse',
    displayName: 'Synapse',
    email: FORUM_ADMIN_EMAIL,
    role: 'admin',
    isDefaultAdmin: true
  };

  data.groups = data.groups.map((g) => {
    const baseAdminIds = Array.isArray(g.adminIds) ? g.adminIds : [];
    const baseMemberIds = Array.isArray(g.memberIds) ? g.memberIds : [];
    const baseMembers = Array.isArray(g.members) ? [...g.members] : [];
    const adminIds = Array.from(new Set(['admin_synapse', ...baseAdminIds]));
    const memberIds = Array.from(new Set(['admin_synapse', g.creatorId, ...baseMemberIds].filter(Boolean)));
    if (!baseMembers.some((m) => m.uid === 'admin_synapse' || m.email === FORUM_ADMIN_EMAIL)) {
      baseMembers.unshift({ ...defaultAdminMember, joinedAt: g.createdAt });
    }
    if (g.creatorId && g.creatorId !== 'admin_synapse' && !baseMembers.some((m) => m.uid === g.creatorId)) {
      baseMembers.push({
        uid: g.creatorId,
        username: g.creatorUsername,
        displayName: g.creatorName,
        role: 'student',
        joinedAt: g.createdAt
      });
    }
    return {
      ...g,
      defaultAdminIncluded: true,
      adminIds,
      memberIds,
      members: baseMembers
    };
  });

  data.messages = data.messages.map((m) => {
    if (m.id === 'msg_seed_admin_1') {
      return seed.messages[0];
    }
    if (m.groupId === MANDATORY_ADMIN_GROUP_ID && m.senderRole === 'admin') {
      return {
        ...m,
        senderId: 'admin_synapse',
        senderName: 'Synapse',
        senderUsername: 'Synapse',
        senderAvatar: FORUM_ADMIN_AVATAR
      };
    }
    return m;
  });

  if (!Array.isArray(data.posts) || data.posts.length === 0) {
    data.posts = seed.posts.map((p) => ({
      ...p,
      approvalStatus: 'approved',
      reviewedBy: 'Synapse',
      reviewedAt: p.createdAt
    }));
  } else {
    data.posts = data.posts.map((p) => ({
      ...p,
      reactions: p.reactions && typeof p.reactions === 'object' ? p.reactions : {},
      comments: Array.isArray(p.comments) ? p.comments : [],
      commentsCount: Array.isArray(p.comments) ? p.comments.length : Number(p.commentsCount || 0),
      tryCount: Number(p.tryCount || 0),
      approvalStatus:
        p.approvalStatus === 'pending' || p.approvalStatus === 'rejected' || p.approvalStatus === 'approved'
          ? p.approvalStatus
          : 'approved'
    }));
  }

  return data;
}

function loadForumDb(): ForumDatabase {
  try {
    if (fs.existsSync(FORUM_DB_PATH)) {
      const raw = fs.readFileSync(FORUM_DB_PATH, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.groups) && Array.isArray(parsed.messages)) {
        const normalized = ensureMandatoryAdminGroup(parsed);
        saveForumDb(normalized);
        return normalized;
      }
    }
  } catch (err) {
    console.warn('Could not read .forum_db.json, initializing default store:', err);
  }
  const initial = buildDefaultForumSeed();
  saveForumDb(initial);
  return initial;
}

function saveForumDb(data: ForumDatabase) {
  try {
    fs.writeFileSync(FORUM_DB_PATH, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to persist .forum_db.json:', err);
  }
}

let forumDb: ForumDatabase = loadForumDb();
const forumSseClients = new Set<Response>();

function broadcastForumEvent(payload: Record<string, any>) {
  const dataStr = JSON.stringify({ ...payload, timestamp: Date.now() });
  for (const client of forumSseClients) {
    try {
      client.write(`data: ${dataStr}\n\n`);
    } catch {
      forumSseClients.delete(client);
    }
  }
}

function getSortedGroupsForClient(isAuthenticated: boolean): ForumGroupRecord[] {
  const sorted = [...forumDb.groups].sort((a, b) => {
    if (a.isMandatoryAdminGroup !== b.isMandatoryAdminGroup) {
      return a.isMandatoryAdminGroup ? -1 : 1;
    }
    const ta = new Date(a.lastMessageAt || a.createdAt).getTime();
    const tb = new Date(b.lastMessageAt || b.createdAt).getTime();
    return tb - ta;
  });

  if (isAuthenticated) return sorted;

  return sorted.map((g) =>
    g.isMandatoryAdminGroup
      ? {
          ...g,
          lastMessagePreview: 'Đăng nhập để vào nhóm thông báo do Admin Synapse quản lí.'
        }
      : g
  );
}

app.get('/api/forum/stream', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  forumSseClients.add(res);
  res.write(`data: ${JSON.stringify({ type: 'forum:connected', timestamp: Date.now() })}\n\n`);

  const keepAlive = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(keepAlive);
      forumSseClients.delete(res);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
    forumSseClients.delete(res);
  });
});

app.get('/api/forum/groups', (req: Request, res: Response) => {
  const userId = String(req.query.userId || '').trim();
  const isAuthenticated = userId.length > 0;
  return res.json({ groups: getSortedGroupsForClient(isAuthenticated) });
});

app.post('/api/forum/groups', (req: Request, res: Response) => {
  const { id, name, description, subject, creatorId, creatorName, creatorUsername, topicTags, gradeFocus } = req.body || {};

  if (!creatorId || !creatorName) {
    return res.status(401).json({ error: 'Chỉ tài khoản đã đăng nhập mới có thể tạo nhóm học tập.' });
  }

  const cleanName = String(name || '').trim();
  const cleanDesc = String(description || '').trim();
  if (cleanName.length < 3 || cleanName.length > 80) {
    return res.status(400).json({ error: 'Tên nhóm phải từ 3 đến 80 ký tự.' });
  }
  if (cleanDesc.length < 3 || cleanDesc.length > 300) {
    return res.status(400).json({ error: 'Mô tả nhóm phải từ 3 đến 300 ký tự.' });
  }

  const allowedSubjects: ForumSubjectServer[] = ['general', 'math', 'physics', 'chemistry', 'biology', 'cs', 'exams'];
  const cleanSubject: ForumSubjectServer = allowedSubjects.includes(subject) ? subject : 'general';
  const cleanId = id
    ? String(id).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128)
    : `grp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  if (!cleanId || cleanId === MANDATORY_ADMIN_GROUP_ID) {
    return res.status(403).json({ error: 'ID nhóm không hợp lệ hoặc trùng với nhóm Admin.' });
  }

  const existingGroup = forumDb.groups.find((g) => g.id === cleanId);
  if (existingGroup) {
    return res.status(200).json({ success: true, group: existingGroup });
  }

  const sanitizedTags = Array.isArray(topicTags)
    ? topicTags
        .map((t: unknown) => String(t || '').trim().slice(0, 28))
        .filter(Boolean)
        .slice(0, 4)
    : undefined;
  const cleanGradeFocus = gradeFocus ? String(gradeFocus).trim().slice(0, 24) : undefined;

  const nowIso = new Date().toISOString();
  const cleanCreatorId = String(creatorId).slice(0, 128);
  const cleanCreatorName = String(creatorName).slice(0, 100);
  const cleanCreatorUsername = creatorUsername ? String(creatorUsername).slice(0, 40) : undefined;
  const record: ForumGroupRecord = {
    id: cleanId,
    name: cleanName,
    description: cleanDesc,
    subject: cleanSubject,
    isMandatoryAdminGroup: false,
    defaultAdminIncluded: true,
    adminIds: ['admin_synapse'],
    memberIds: Array.from(new Set([cleanCreatorId, 'admin_synapse'])),
    members: [
      {
        uid: 'admin_synapse',
        username: 'Synapse',
        displayName: 'Synapse',
        email: FORUM_ADMIN_EMAIL,
        role: 'admin',
        isDefaultAdmin: true,
        joinedAt: nowIso
      },
      ...(cleanCreatorId !== 'admin_synapse'
        ? [
            {
              uid: cleanCreatorId,
              username: cleanCreatorUsername,
              displayName: cleanCreatorName,
              role: 'student' as const,
              joinedAt: nowIso
            }
          ]
        : [])
    ],
    creatorId: cleanCreatorId,
    creatorName: cleanCreatorName,
    creatorUsername: cleanCreatorUsername,
    messageCount: 0,
    lastMessagePreview: 'Nhóm đã sẵn sàng · Admin Synapse mặc định quản lí nội dung cùng bạn!',
    lastMessageAt: nowIso,
    ...(sanitizedTags && sanitizedTags.length > 0 ? { topicTags: sanitizedTags } : {}),
    ...(cleanGradeFocus ? { gradeFocus: cleanGradeFocus } : {}),
    createdAt: nowIso
  };

  forumDb.groups.push(record);
  saveForumDb(forumDb);
  broadcastForumEvent({ type: 'forum:group_created', group: record });

  return res.status(201).json({ success: true, group: record });
});

app.get('/api/forum/groups/:groupId/messages', (req: Request, res: Response) => {
  const groupId = String(req.params.groupId || '').trim();
  const userId = String(req.query.userId || '').trim();

  const group = forumDb.groups.find((g) => g.id === groupId);
  if (!group) {
    return res.status(404).json({ error: 'Không tìm thấy nhóm thảo luận.' });
  }

  if (group.isMandatoryAdminGroup && !userId) {
    return res.status(401).json({
      error: 'Chỉ tài khoản đã đăng nhập mới có thể vào nhóm do Admin Synapse quản lí.'
    });
  }

  const messages = forumDb.messages
    .filter((m) => m.groupId === groupId)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  return res.json({ group, messages });
});

app.post('/api/forum/groups/:groupId/messages', (req: Request, res: Response) => {
  const groupId = String(req.params.groupId || '').trim();
  const {
    id,
    senderId,
    senderName,
    senderUsername,
    senderEmail,
    senderAvatar,
    senderRole,
    content,
    messageType,
    tags,
    gradeTag,
    attachment,
    replyTo,
    poll,
    isAiReply
  } = req.body || {};

  if (!senderId || !senderName) {
    return res.status(401).json({ error: 'Chỉ tài khoản đã đăng nhập mới có thể gửi tin nhắn.' });
  }

  const group = forumDb.groups.find((g) => g.id === groupId);
  if (!group) {
    return res.status(404).json({ error: 'Không tìm thấy nhóm thảo luận.' });
  }

  const isAdminSender = isForumAdminIdentity(senderEmail, senderUsername);
  if (group.isMandatoryAdminGroup && !isAdminSender) {
    return res.status(403).json({
      error:
        'Chỉ tài khoản Admin Synapse mới được phép gửi tin nhắn thông báo trong nhóm bắt buộc này.'
    });
  }

  let sanitizedPoll: ForumPollRecord | undefined;
  if (poll && typeof poll === 'object' && poll.question && Array.isArray(poll.options)) {
    const qText = String(poll.question).trim().slice(0, 240);
    const validOpts = poll.options
      .map((opt: any, idx: number) => ({
        id: String(opt?.id || `opt_${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || `opt_${idx + 1}`,
        text: String(opt?.text || '').trim().slice(0, 140),
        votes: [] as string[]
      }))
      .filter((o: ForumPollOptionRecord) => o.text.length > 0)
      .slice(0, 6);
    if (qText.length >= 3 && validOpts.length >= 2) {
      sanitizedPoll = { question: qText, options: validOpts };
    }
  }

  let sanitizedAttachment: ForumLessonAttachmentRecord | undefined;
  if (attachment && typeof attachment === 'object' && attachment.lessonId && attachment.title) {
    const attSubj =
      attachment.subject === 'physics' ||
      attachment.subject === 'chemistry' ||
      attachment.subject === 'biology' ||
      attachment.subject === 'cs'
        ? attachment.subject
        : 'math';
    sanitizedAttachment = {
      subject: attSubj,
      lessonId: String(attachment.lessonId).trim().slice(0, 80),
      title: String(attachment.title).trim().slice(0, 140),
      ...(attachment.subtitle ? { subtitle: String(attachment.subtitle).trim().slice(0, 160) } : {}),
      openSim: Boolean(attachment.openSim)
    };
  }

  const cleanTags = Array.isArray(tags)
    ? tags
        .map((t: unknown) => String(t || '').trim().slice(0, 28))
        .filter(Boolean)
        .slice(0, 4)
    : undefined;
  const cleanGradeTag = gradeTag ? String(gradeTag).trim().slice(0, 20) : undefined;
  const cleanMessageType: 'discussion' | 'question' | undefined =
    messageType === 'question' ? 'question' : undefined;

  const rawContent = String(content || '').trim();
  const cleanContent =
    rawContent ||
    (sanitizedPoll
      ? `📊 Bình chọn: ${sanitizedPoll.question}`
      : sanitizedAttachment
      ? `📎 Đính kèm bài học: ${sanitizedAttachment.title}`
      : '');
  if (cleanContent.length < 1 || cleanContent.length > 4000) {
    return res.status(400).json({ error: 'Nội dung tin nhắn cần từ 1 đến 4000 ký tự.' });
  }

  let sanitizedReplyTo: ForumMessageReplyRefRecord | undefined;
  if (replyTo && typeof replyTo === 'object' && replyTo.id && replyTo.senderName) {
    sanitizedReplyTo = {
      id: String(replyTo.id).slice(0, 128),
      senderName: String(replyTo.senderName).trim().slice(0, 80),
      excerpt: String(replyTo.excerpt || '').trim().slice(0, 160)
    };
  }

  const nowIso = new Date().toISOString();
  const messageId = id
    ? String(id).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128)
    : `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const aiMode = Boolean(isAiReply);
  const resolvedRole: 'student' | 'teacher' | 'admin' = aiMode
    ? 'admin'
    : isAdminSender
    ? 'admin'
    : senderRole === 'teacher'
    ? 'teacher'
    : 'student';

  const record: ForumMessageRecord = {
    id: messageId,
    groupId,
    isAdminGroup: group.isMandatoryAdminGroup,
    senderId: String(senderId).slice(0, 128),
    senderName: aiMode
      ? 'Synapse AI'
      : String(isAdminSender ? 'Synapse' : senderName).slice(0, 100),
    senderUsername: aiMode
      ? 'synapse_ai'
      : isAdminSender
      ? 'Synapse'
      : senderUsername
      ? String(senderUsername).slice(0, 40)
      : undefined,
    senderAvatar: aiMode || isAdminSender
      ? FORUM_ADMIN_AVATAR
      : senderAvatar
      ? String(senderAvatar).slice(0, 512)
      : undefined,
    senderRole: resolvedRole,
    content: cleanContent,
    ...(cleanMessageType ? { messageType: cleanMessageType, isSolved: false } : {}),
    ...(cleanTags && cleanTags.length > 0 ? { tags: cleanTags } : {}),
    ...(cleanGradeTag ? { gradeTag: cleanGradeTag } : {}),
    ...(sanitizedAttachment ? { attachment: sanitizedAttachment } : {}),
    ...(sanitizedReplyTo ? { replyTo: sanitizedReplyTo } : {}),
    ...(sanitizedPoll ? { poll: sanitizedPoll } : {}),
    ...(aiMode ? { isAiReply: true } : {}),
    upvotes: [],
    reactions: {},
    createdAt: nowIso
  };

  forumDb.messages.push(record);
  group.messageCount = forumDb.messages.filter((m) => m.groupId === groupId).length;
  group.lastMessagePreview = cleanContent.replace(/\s+/g, ' ').slice(0, 160);
  group.lastMessageAt = nowIso;
  saveForumDb(forumDb);

  broadcastForumEvent({
    type: 'forum:message_created',
    groupId,
    message: record,
    group
  });

  return res.status(201).json({ success: true, message: record, group });
});

app.post('/api/forum/groups/:groupId/messages/:messageId/react', (req: Request, res: Response) => {
  const groupId = String(req.params.groupId || '').trim();
  const messageId = String(req.params.messageId || '').trim();
  const { userId, emoji } = req.body || {};

  const cleanUserId = String(userId || '').trim().slice(0, 128);
  const cleanEmoji = String(emoji || '').trim().slice(0, 12);
  if (!cleanUserId) {
    return res.status(401).json({ error: 'Cần đăng nhập để thả cảm xúc.' });
  }
  if (!cleanEmoji) {
    return res.status(400).json({ error: 'Thiếu biểu tượng cảm xúc.' });
  }

  const targetMsg = forumDb.messages.find((m) => m.id === messageId && m.groupId === groupId);
  if (!targetMsg) {
    return res.status(404).json({ error: 'Không tìm thấy tin nhắn.' });
  }

  const nextReactions: Record<string, string[]> = { ...(targetMsg.reactions || {}) };
  const currentList = Array.isArray(nextReactions[cleanEmoji]) ? [...nextReactions[cleanEmoji]] : [];
  const existsIdx = currentList.indexOf(cleanUserId);
  if (existsIdx >= 0) {
    currentList.splice(existsIdx, 1);
  } else {
    currentList.push(cleanUserId);
  }
  if (currentList.length === 0) {
    delete nextReactions[cleanEmoji];
  } else {
    nextReactions[cleanEmoji] = currentList;
  }

  targetMsg.reactions = nextReactions;
  saveForumDb(forumDb);
  broadcastForumEvent({ type: 'forum:message_updated', groupId, message: targetMsg });

  return res.json({ success: true, message: targetMsg });
});

app.post('/api/forum/groups/:groupId/messages/:messageId/vote', (req: Request, res: Response) => {
  const groupId = String(req.params.groupId || '').trim();
  const messageId = String(req.params.messageId || '').trim();
  const { userId, optionId } = req.body || {};

  const cleanUserId = String(userId || '').trim().slice(0, 128);
  const cleanOptionId = String(optionId || '').trim();
  if (!cleanUserId) {
    return res.status(401).json({ error: 'Cần đăng nhập để bình chọn.' });
  }

  const targetMsg = forumDb.messages.find((m) => m.id === messageId && m.groupId === groupId);
  if (!targetMsg || !targetMsg.poll) {
    return res.status(404).json({ error: 'Không tìm thấy cuộc bình chọn.' });
  }

  const alreadyVotedTarget = targetMsg.poll.options.some(
    (opt) => opt.id === cleanOptionId && opt.votes.includes(cleanUserId)
  );

  targetMsg.poll = {
    ...targetMsg.poll,
    options: targetMsg.poll.options.map((opt) => {
      const filteredVotes = opt.votes.filter((uid) => uid !== cleanUserId);
      if (opt.id === cleanOptionId && !alreadyVotedTarget) {
        filteredVotes.push(cleanUserId);
      }
      return { ...opt, votes: filteredVotes };
    })
  };

  saveForumDb(forumDb);
  broadcastForumEvent({ type: 'forum:message_updated', groupId, message: targetMsg });

  return res.json({ success: true, message: targetMsg });
});

app.post('/api/forum/groups/:groupId/pin', (req: Request, res: Response) => {
  const groupId = String(req.params.groupId || '').trim();
  const { userId, userEmail, messageId } = req.body || {};

  const cleanUserId = String(userId || '').trim();
  if (!cleanUserId) {
    return res.status(401).json({ error: 'Cần đăng nhập để ghim tin nhắn.' });
  }

  const group = forumDb.groups.find((g) => g.id === groupId);
  if (!group) {
    return res.status(404).json({ error: 'Không tìm thấy nhóm thảo luận.' });
  }

  const isAdmin = isForumAdminIdentity(userEmail);
  if (group.isMandatoryAdminGroup && !isAdmin) {
    return res.status(403).json({ error: 'Chỉ Admin Synapse có quyền ghim thông báo trong nhóm bắt buộc.' });
  }
  if (!group.isMandatoryAdminGroup && group.creatorId !== cleanUserId && !isAdmin) {
    return res.status(403).json({ error: 'Chỉ trưởng nhóm hoặc Admin có quyền ghim tin nhắn.' });
  }

  const cleanMsgId = String(messageId || '').trim();
  if (!cleanMsgId || group.pinnedMessageId === cleanMsgId) {
    group.pinnedMessageId = undefined;
  } else {
    const exists = forumDb.messages.some((m) => m.id === cleanMsgId && m.groupId === groupId);
    if (!exists) {
      return res.status(404).json({ error: 'Tin nhắn không tồn tại trong nhóm này.' });
    }
    group.pinnedMessageId = cleanMsgId;
  }

  saveForumDb(forumDb);
  broadcastForumEvent({
    type: 'forum:group_pinned',
    groupId,
    pinnedMessageId: group.pinnedMessageId || null,
    group
  });

  return res.json({ success: true, group });
});

app.patch('/api/forum/groups/:groupId/messages/:messageId', (req: Request, res: Response) => {
  const groupId = String(req.params.groupId || '').trim();
  const messageId = String(req.params.messageId || '').trim();
  const { userId, userEmail, content } = req.body || {};

  const cleanUserId = String(userId || '').trim();
  if (!cleanUserId) {
    return res.status(401).json({ error: 'Cần đăng nhập để chỉnh sửa tin nhắn.' });
  }

  const targetMsg = forumDb.messages.find((m) => m.id === messageId && m.groupId === groupId);
  if (!targetMsg) {
    return res.status(404).json({ error: 'Không tìm thấy tin nhắn.' });
  }

  const isAdmin = isForumAdminIdentity(userEmail);
  if (targetMsg.senderId !== cleanUserId && !isAdmin) {
    return res.status(403).json({ error: 'Bạn chỉ có thể chỉnh sửa tin nhắn của chính mình.' });
  }

  const cleanContent = String(content || '').trim();
  if (cleanContent.length < 1 || cleanContent.length > 4000) {
    return res.status(400).json({ error: 'Nội dung tin nhắn cần từ 1 đến 4000 ký tự.' });
  }

  targetMsg.content = cleanContent;
  targetMsg.editedAt = new Date().toISOString();

  const group = forumDb.groups.find((g) => g.id === groupId);
  if (group) {
    const latest = forumDb.messages
      .filter((m) => m.groupId === groupId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
    if (latest && latest.id === targetMsg.id) {
      group.lastMessagePreview = cleanContent.replace(/\s+/g, ' ').slice(0, 160);
    }
  }

  saveForumDb(forumDb);
  broadcastForumEvent({ type: 'forum:message_updated', groupId, message: targetMsg, group });
  return res.json({ success: true, message: targetMsg, group });
});

app.post('/api/forum/groups/:groupId/messages/:messageId/upvote', (req: Request, res: Response) => {
  const groupId = String(req.params.groupId || '').trim();
  const messageId = String(req.params.messageId || '').trim();
  const { userId } = req.body || {};

  const cleanUserId = String(userId || '').trim().slice(0, 128);
  if (!cleanUserId) {
    return res.status(401).json({ error: 'Cần đăng nhập để bình chọn hữu ích.' });
  }

  const targetMsg = forumDb.messages.find((m) => m.id === messageId && m.groupId === groupId);
  if (!targetMsg) {
    return res.status(404).json({ error: 'Không tìm thấy tin nhắn.' });
  }

  const currentUpvotes = Array.isArray(targetMsg.upvotes) ? [...targetMsg.upvotes] : [];
  const idx = currentUpvotes.indexOf(cleanUserId);
  if (idx >= 0) currentUpvotes.splice(idx, 1);
  else currentUpvotes.push(cleanUserId);

  targetMsg.upvotes = currentUpvotes;
  saveForumDb(forumDb);
  broadcastForumEvent({ type: 'forum:message_updated', groupId, message: targetMsg });
  return res.json({ success: true, message: targetMsg });
});

app.post('/api/forum/groups/:groupId/messages/:messageId/accept', (req: Request, res: Response) => {
  const groupId = String(req.params.groupId || '').trim();
  const messageId = String(req.params.messageId || '').trim();
  const { userId, userEmail } = req.body || {};

  const cleanUserId = String(userId || '').trim();
  if (!cleanUserId) {
    return res.status(401).json({ error: 'Cần đăng nhập để đánh dấu lời giải chuẩn.' });
  }

  const group = forumDb.groups.find((g) => g.id === groupId);
  const targetMsg = forumDb.messages.find((m) => m.id === messageId && m.groupId === groupId);
  if (!group || !targetMsg) {
    return res.status(404).json({ error: 'Không tìm thấy tin nhắn hoặc nhóm.' });
  }

  const parentMsg = targetMsg.replyTo
    ? forumDb.messages.find((m) => m.id === targetMsg.replyTo!.id && m.groupId === groupId)
    : undefined;
  const isAdmin = isForumAdminIdentity(userEmail);
  const canMark =
    isAdmin ||
    group.creatorId === cleanUserId ||
    (parentMsg && parentMsg.senderId === cleanUserId) ||
    targetMsg.messageType === 'question';

  if (!canMark) {
    return res.status(403).json({
      error: 'Chỉ người đặt câu hỏi, trưởng nhóm hoặc Admin mới có thể đánh dấu Lời giải chuẩn.'
    });
  }

  const nextAccepted = !targetMsg.isAcceptedSolution;
  targetMsg.isAcceptedSolution = nextAccepted;
  if (targetMsg.messageType === 'question') {
    targetMsg.isSolved = nextAccepted;
  }

  const updatedMessages: ForumMessageRecord[] = [targetMsg];
  if (parentMsg) {
    parentMsg.isSolved = nextAccepted;
    parentMsg.solutionMessageId = nextAccepted ? targetMsg.id : undefined;
    updatedMessages.push(parentMsg);
  }

  saveForumDb(forumDb);
  for (const m of updatedMessages) {
    broadcastForumEvent({ type: 'forum:message_updated', groupId, message: m });
  }

  return res.json({ success: true, message: targetMsg, parentMessage: parentMsg });
});

app.post('/api/forum/groups/:groupId/typing', (req: Request, res: Response) => {
  const groupId = String(req.params.groupId || '').trim();
  const { userId, userName } = req.body || {};
  if (!userId || !userName) return res.status(204).end();
  broadcastForumEvent({
    type: 'forum:typing',
    groupId,
    userId: String(userId).slice(0, 128),
    userName: String(userName).slice(0, 60)
  });
  return res.json({ ok: true });
});

app.delete('/api/forum/groups/:groupId', (req: Request, res: Response) => {
  const groupId = String(req.params.groupId || '').trim();
  const userId = String(req.query.userId || req.body?.userId || '').trim();
  const userEmail = String(req.query.userEmail || req.body?.userEmail || '').trim();

  if (!userId) {
    return res.status(401).json({ error: 'Cần đăng nhập để thao tác.' });
  }

  const idx = forumDb.groups.findIndex((g) => g.id === groupId);
  if (idx < 0) {
    return res.status(404).json({ error: 'Không tìm thấy nhóm.' });
  }

  const target = forumDb.groups[idx];
  if (target.isMandatoryAdminGroup || target.id === MANDATORY_ADMIN_GROUP_ID) {
    return res.status(403).json({ error: 'Không thể xóa nhóm thông báo bắt buộc của hệ thống.' });
  }

  const isAdmin = isForumAdminIdentity(userEmail);
  if (target.creatorId !== userId && !isAdmin) {
    return res.status(403).json({ error: 'Chỉ người tạo nhóm hoặc Admin mới có quyền xóa nhóm này.' });
  }

  forumDb.groups.splice(idx, 1);
  forumDb.messages = forumDb.messages.filter((m) => m.groupId !== groupId);
  saveForumDb(forumDb);
  broadcastForumEvent({ type: 'forum:group_deleted', groupId });

  return res.json({ success: true, groupId });
});

app.delete('/api/forum/groups/:groupId/messages/:messageId', (req: Request, res: Response) => {
  const groupId = String(req.params.groupId || '').trim();
  const messageId = String(req.params.messageId || '').trim();
  const userId = String(req.query.userId || req.body?.userId || '').trim();
  const userEmail = String(req.query.userEmail || req.body?.userEmail || '').trim();

  if (!userId) {
    return res.status(401).json({ error: 'Cần đăng nhập để xóa tin nhắn.' });
  }

  const msgIdx = forumDb.messages.findIndex((m) => m.id === messageId && m.groupId === groupId);
  if (msgIdx < 0) {
    return res.status(404).json({ error: 'Không tìm thấy tin nhắn.' });
  }

  const targetMsg = forumDb.messages[msgIdx];
  const isAdmin = isForumAdminIdentity(userEmail);
  if (targetMsg.isAdminGroup && !isAdmin) {
    return res.status(403).json({ error: 'Chỉ Admin Synapse có thể quản lý tin nhắn trong nhóm bắt buộc.' });
  }
  if (targetMsg.senderId !== userId && !isAdmin) {
    return res.status(403).json({ error: 'Bạn chỉ có thể xóa tin nhắn của chính mình.' });
  }

  forumDb.messages.splice(msgIdx, 1);
  const group = forumDb.groups.find((g) => g.id === groupId);
  if (group) {
    if (group.pinnedMessageId === messageId) {
      group.pinnedMessageId = undefined;
    }
    const remaining = forumDb.messages
      .filter((m) => m.groupId === groupId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    group.messageCount = remaining.length;
    group.lastMessagePreview = remaining[0]?.content.replace(/\s+/g, ' ').slice(0, 160) || '';
    group.lastMessageAt = remaining[0]?.createdAt || group.createdAt;
  }
  saveForumDb(forumDb);

  broadcastForumEvent({ type: 'forum:message_deleted', groupId, messageId, group });
  return res.json({ success: true, messageId, group });
});

// =====================================================================
// FORUM SOCIAL FEED POSTS (Facebook-style stream + Web Updates)
// =====================================================================
function sortFeedPostsForClient(posts: ForumFeedPostServer[]): ForumFeedPostServer[] {
  return [...posts].sort((a, b) => {
    if (Boolean(a.isPinned) !== Boolean(b.isPinned)) {
      return a.isPinned ? -1 : 1;
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

function sanitizeFeedAttachment(raw: any): ForumExperienceAttachmentServer | undefined {
  if (!raw || typeof raw !== 'object' || !raw.targetId || !raw.title) return undefined;
  const allowedKinds = ['lecture', 'sim2d', 'sim3d', 'sandbox', 'pre_lab'] as const;
  const allowedSubjects = ['math', 'physics', 'chemistry', 'biology', 'cs', 'pre'] as const;
  const kind = allowedKinds.includes(raw.kind) ? raw.kind : 'lecture';
  const subject = allowedSubjects.includes(raw.subject) ? raw.subject : 'math';
  return {
    kind,
    subject,
    targetId: String(raw.targetId).trim().slice(0, 128),
    ...(raw.domainId ? { domainId: String(raw.domainId).trim().slice(0, 80) } : {}),
    title: String(raw.title).trim().slice(0, 180),
    ...(raw.subtitle ? { subtitle: String(raw.subtitle).trim().slice(0, 240) } : {}),
    ...(raw.formula ? { formula: String(raw.formula).trim().slice(0, 240) } : {}),
    ...(raw.gradeLabel ? { gradeLabel: String(raw.gradeLabel).trim().slice(0, 40) } : {}),
    openSim: Boolean(raw.openSim)
  };
}

app.get('/api/forum/posts', (req: Request, res: Response) => {
  const cleanUserId = String(req.query.userId || '').trim();
  const cleanUserEmail = String(req.query.userEmail || '').trim();
  const isAdmin = isForumAdminIdentity(cleanUserEmail);
  const allPosts = sortFeedPostsForClient(Array.isArray(forumDb.posts) ? forumDb.posts : []);
  const pendingCount = allPosts.filter((p) => p.approvalStatus === 'pending').length;

  const visiblePosts = allPosts.filter((p) => {
    const status = p.approvalStatus || 'approved';
    if (status === 'approved') return true;
    if (isAdmin) return true;
    return Boolean(cleanUserId && p.authorId === cleanUserId);
  });

  const officialNotices = forumDb.messages
    .filter((m) => m.groupId === MANDATORY_ADMIN_GROUP_ID)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 10);

  return res.json({
    posts: visiblePosts,
    officialNotices,
    pendingCount: isAdmin ? pendingCount : 0
  });
});

app.post('/api/forum/posts', (req: Request, res: Response) => {
  const {
    id,
    authorId,
    authorName,
    authorUsername,
    authorEmail,
    authorAvatar,
    authorRole,
    postType,
    subject,
    title,
    content,
    attachment,
    tags,
    gradeTag,
    isPinned
  } = req.body || {};

  if (!authorId || !authorName) {
    return res.status(401).json({ error: 'Vui lòng đăng nhập để đăng bài lên diễn đàn.' });
  }

  const isAdminSender = isForumAdminIdentity(authorEmail, authorUsername);
  const allowedPostTypes: ForumPostTypeServer[] = ['experiment', 'lecture', 'discussion', 'update'];
  const cleanPostType: ForumPostTypeServer = allowedPostTypes.includes(postType) ? postType : 'discussion';

  if (cleanPostType === 'update' && !isAdminSender) {
    return res.status(403).json({ error: 'Chỉ tài khoản Admin Synapse mới có thể đăng Thông báo cập nhật web.' });
  }

  const allowedSubjects: ForumSubjectServer[] = [
    'announcements',
    'general',
    'math',
    'physics',
    'chemistry',
    'biology',
    'cs',
    'exams'
  ];
  const cleanSubject: ForumSubjectServer = allowedSubjects.includes(subject)
    ? subject === 'announcements' && !isAdminSender
      ? 'general'
      : subject
    : 'general';

  const cleanContent = String(content || '').trim();
  const sanitizedAttachment = sanitizeFeedAttachment(attachment);
  const finalContent =
    cleanContent ||
    (sanitizedAttachment ? `Chia sẻ trải nghiệm: **${sanitizedAttachment.title}**` : '');

  if (finalContent.length < 1 || finalContent.length > 4000) {
    return res.status(400).json({ error: 'Nội dung bài viết cần từ 1 đến 4000 ký tự.' });
  }

  const cleanTitle = title ? String(title).trim().slice(0, 160) : undefined;
  const cleanTags = Array.isArray(tags)
    ? tags.map((t: unknown) => String(t || '').trim().slice(0, 32)).filter(Boolean).slice(0, 5)
    : undefined;
  const cleanGradeTag = gradeTag ? String(gradeTag).trim().slice(0, 32) : undefined;

  const postId = id
    ? String(id).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128)
    : `post_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const nowIso = new Date().toISOString();
  const approvalStatus: ForumPostApprovalStatusServer = isAdminSender ? 'approved' : 'pending';
  const record: ForumFeedPostServer = {
    id: postId,
    authorId: String(authorId).slice(0, 128),
    authorName: isAdminSender ? 'Synapse' : String(authorName).slice(0, 100),
    authorUsername: isAdminSender
      ? 'Synapse'
      : authorUsername
      ? String(authorUsername).slice(0, 40)
      : undefined,
    authorAvatar: isAdminSender
      ? FORUM_ADMIN_AVATAR
      : authorAvatar
      ? String(authorAvatar).slice(0, 512)
      : undefined,
    authorRole: isAdminSender ? 'admin' : authorRole === 'teacher' ? 'teacher' : 'student',
    postType: cleanPostType,
    subject: cleanSubject,
    ...(cleanTitle ? { title: cleanTitle } : {}),
    content: finalContent,
    ...(sanitizedAttachment ? { attachment: sanitizedAttachment } : {}),
    ...(cleanTags && cleanTags.length > 0 ? { tags: cleanTags } : {}),
    ...(cleanGradeTag ? { gradeTag: cleanGradeTag } : {}),
    reactions: {},
    commentsCount: 0,
    comments: [],
    tryCount: 0,
    isPinned: isAdminSender && Boolean(isPinned),
    approvalStatus,
    ...(isAdminSender ? { reviewedBy: 'Synapse', reviewedAt: nowIso } : {}),
    createdAt: nowIso
  };

  if (!Array.isArray(forumDb.posts)) forumDb.posts = [];
  forumDb.posts.unshift(record);
  saveForumDb(forumDb);
  broadcastForumEvent({ type: 'forum:post_created', post: record });

  return res.status(201).json({
    success: true,
    post: record,
    requiresApproval: approvalStatus === 'pending'
  });
});

app.post('/api/forum/posts/:postId/review', (req: Request, res: Response) => {
  const postId = String(req.params.postId || '').trim();
  const { userId, userEmail, decision, reason } = req.body || {};
  if (!userId || !isForumAdminIdentity(userEmail)) {
    return res.status(403).json({
      error: 'Chỉ tài khoản Admin Synapse mới có quyền phê duyệt bài đăng lên Bảng tin.'
    });
  }

  const target = (forumDb.posts || []).find((p) => p.id === postId);
  if (!target) {
    return res.status(404).json({ error: 'Không tìm thấy bài viết.' });
  }

  const nextStatus: ForumPostApprovalStatusServer = decision === 'reject' ? 'rejected' : 'approved';
  const nowIso = new Date().toISOString();
  target.approvalStatus = nextStatus;
  target.reviewedBy = 'Synapse';
  target.reviewedAt = nowIso;
  target.rejectionReason =
    nextStatus === 'rejected'
      ? String(reason || 'Nội dung chưa phù hợp với quy định bảng tin học tập.').trim().slice(0, 300)
      : undefined;
  target.updatedAt = nowIso;

  saveForumDb(forumDb);
  broadcastForumEvent({ type: 'forum:post_updated', post: target });
  return res.json({ success: true, post: target });
});

app.patch('/api/forum/posts/:postId', (req: Request, res: Response) => {
  const postId = String(req.params.postId || '').trim();
  const { userId, userEmail, title, content, postType, subject, attachment, tags, gradeTag } = req.body || {};
  const cleanUserId = String(userId || '').trim();
  if (!cleanUserId) {
    return res.status(401).json({ error: 'Vui lòng đăng nhập để chỉnh sửa bài viết.' });
  }

  const target = (forumDb.posts || []).find((p) => p.id === postId);
  if (!target) {
    return res.status(404).json({ error: 'Không tìm thấy bài viết.' });
  }

  const isAdmin = isForumAdminIdentity(userEmail);
  if (target.authorId !== cleanUserId && !isAdmin) {
    return res.status(403).json({ error: 'Bạn chỉ có thể chỉnh sửa bài viết của chính mình.' });
  }

  if (typeof content === 'string') {
    const cleanContent = content.trim();
    if (cleanContent.length < 1 || cleanContent.length > 4000) {
      return res.status(400).json({ error: 'Nội dung bài viết cần từ 1 đến 4000 ký tự.' });
    }
    target.content = cleanContent;
  }

  if (typeof title === 'string') {
    const cleanTitle = title.trim().slice(0, 160);
    target.title = cleanTitle || undefined;
  }

  if (postType && ['experiment', 'lecture', 'discussion', 'update'].includes(postType)) {
    if (postType !== 'update' || isAdmin) {
      target.postType = postType;
    }
  }

  if (subject && ['announcements', 'general', 'math', 'physics', 'chemistry', 'biology', 'cs', 'exams'].includes(subject)) {
    if (subject !== 'announcements' || isAdmin) {
      target.subject = subject;
    }
  }

  if (attachment !== undefined) {
    target.attachment = attachment === null ? undefined : sanitizeFeedAttachment(attachment);
  }

  if (Array.isArray(tags)) {
    target.tags = tags.map((t: unknown) => String(t || '').trim().slice(0, 32)).filter(Boolean).slice(0, 5);
  }

  if (typeof gradeTag === 'string') {
    target.gradeTag = gradeTag.trim().slice(0, 32) || undefined;
  }

  if (!isAdmin && target.approvalStatus === 'rejected') {
    target.approvalStatus = 'pending';
    target.rejectionReason = undefined;
  }

  target.updatedAt = new Date().toISOString();
  saveForumDb(forumDb);
  broadcastForumEvent({ type: 'forum:post_updated', post: target });
  return res.json({ success: true, post: target });
});

app.delete('/api/forum/posts/:postId', (req: Request, res: Response) => {
  const postId = String(req.params.postId || '').trim();
  const userId = String(req.query.userId || req.body?.userId || '').trim();
  const userEmail = String(req.query.userEmail || req.body?.userEmail || '').trim();

  if (!userId) {
    return res.status(401).json({ error: 'Vui lòng đăng nhập để xóa bài viết.' });
  }

  const idx = (forumDb.posts || []).findIndex((p) => p.id === postId);
  if (idx < 0) {
    return res.status(404).json({ error: 'Không tìm thấy bài viết.' });
  }

  const isAdmin = isForumAdminIdentity(userEmail);
  if (forumDb.posts[idx].authorId !== userId && !isAdmin) {
    return res.status(403).json({ error: 'Bạn chỉ có thể xóa bài viết của chính mình.' });
  }

  forumDb.posts.splice(idx, 1);
  saveForumDb(forumDb);
  broadcastForumEvent({ type: 'forum:post_deleted', postId });
  return res.json({ success: true, postId });
});

app.post('/api/forum/posts/:postId/react', (req: Request, res: Response) => {
  const postId = String(req.params.postId || '').trim();
  const { userId, emoji } = req.body || {};
  const cleanUserId = String(userId || '').trim().slice(0, 128);
  const cleanEmoji = String(emoji || '').trim();

  if (!cleanUserId) {
    return res.status(401).json({ error: 'Vui lòng đăng nhập để thả cảm xúc.' });
  }
  if (!['👍', '❤️', '🔥', '💡'].includes(cleanEmoji)) {
    return res.status(400).json({ error: 'Biểu tượng cảm xúc không hợp lệ.' });
  }

  const target = (forumDb.posts || []).find((p) => p.id === postId);
  if (!target) {
    return res.status(404).json({ error: 'Không tìm thấy bài viết.' });
  }
  if (target.approvalStatus && target.approvalStatus !== 'approved') {
    return res.status(403).json({ error: 'Bài viết đang chờ Admin Synapse phê duyệt.' });
  }

  const nextReactions: Record<string, string[]> = { ...(target.reactions || {}) };
  const current = Array.isArray(nextReactions[cleanEmoji]) ? [...nextReactions[cleanEmoji]] : [];
  const idx = current.indexOf(cleanUserId);
  if (idx >= 0) current.splice(idx, 1);
  else current.push(cleanUserId);

  if (current.length === 0) delete nextReactions[cleanEmoji];
  else nextReactions[cleanEmoji] = current;

  target.reactions = nextReactions;
  saveForumDb(forumDb);
  broadcastForumEvent({ type: 'forum:post_updated', post: target });
  return res.json({ success: true, post: target });
});

app.post('/api/forum/posts/:postId/pin', (req: Request, res: Response) => {
  const postId = String(req.params.postId || '').trim();
  const { userId, userEmail } = req.body || {};
  if (!userId || !isForumAdminIdentity(userEmail)) {
    return res.status(403).json({ error: 'Chỉ Admin Synapse mới có quyền ghim bài trên Bảng tin.' });
  }

  const target = (forumDb.posts || []).find((p) => p.id === postId);
  if (!target) {
    return res.status(404).json({ error: 'Không tìm thấy bài viết.' });
  }
  if (target.approvalStatus && target.approvalStatus !== 'approved') {
    return res.status(403).json({ error: 'Cần phê duyệt bài viết trước khi ghim lên đầu Bảng tin.' });
  }

  target.isPinned = !target.isPinned;
  target.updatedAt = new Date().toISOString();
  saveForumDb(forumDb);
  broadcastForumEvent({ type: 'forum:post_updated', post: target });
  return res.json({ success: true, post: target });
});

app.post('/api/forum/posts/:postId/try', (req: Request, res: Response) => {
  const postId = String(req.params.postId || '').trim();
  const target = (forumDb.posts || []).find((p) => p.id === postId);
  if (!target) {
    return res.status(404).json({ error: 'Không tìm thấy bài viết.' });
  }
  if (target.approvalStatus && target.approvalStatus !== 'approved') {
    return res.json({ success: true, post: target });
  }
  target.tryCount = Number(target.tryCount || 0) + 1;
  saveForumDb(forumDb);
  broadcastForumEvent({ type: 'forum:post_updated', post: target });
  return res.json({ success: true, post: target });
});

app.post('/api/forum/posts/:postId/comments', (req: Request, res: Response) => {
  const postId = String(req.params.postId || '').trim();
  const { id, authorId, authorName, authorUsername, authorEmail, authorAvatar, authorRole, content } = req.body || {};

  if (!authorId || !authorName) {
    return res.status(401).json({ error: 'Vui lòng đăng nhập để bình luận.' });
  }

  const target = (forumDb.posts || []).find((p) => p.id === postId);
  if (!target) {
    return res.status(404).json({ error: 'Không tìm thấy bài viết.' });
  }
  if (target.approvalStatus && target.approvalStatus !== 'approved') {
    return res.status(403).json({ error: 'Bài viết đang chờ Admin Synapse phê duyệt trước khi bình luận.' });
  }

  const cleanContent = String(content || '').trim();
  if (cleanContent.length < 1 || cleanContent.length > 2000) {
    return res.status(400).json({ error: 'Nội dung bình luận cần từ 1 đến 2000 ký tự.' });
  }

  const isAdmin = isForumAdminIdentity(authorEmail, authorUsername);
  const commentId = id
    ? String(id).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128)
    : `cmt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const comment: ForumPostCommentServer = {
    id: commentId,
    postId,
    authorId: String(authorId).slice(0, 128),
    authorName: isAdmin ? 'Synapse' : String(authorName).slice(0, 100),
    authorUsername: isAdmin
      ? 'Synapse'
      : authorUsername
      ? String(authorUsername).slice(0, 40)
      : undefined,
    authorAvatar: isAdmin
      ? FORUM_ADMIN_AVATAR
      : authorAvatar
      ? String(authorAvatar).slice(0, 512)
      : undefined,
    authorRole: isAdmin ? 'admin' : authorRole === 'teacher' ? 'teacher' : 'student',
    content: cleanContent,
    createdAt: new Date().toISOString()
  };

  if (!Array.isArray(target.comments)) target.comments = [];
  target.comments.push(comment);
  target.commentsCount = target.comments.length;
  saveForumDb(forumDb);
  broadcastForumEvent({ type: 'forum:post_updated', post: target });
  return res.status(201).json({ success: true, comment, post: target });
});

app.delete('/api/forum/posts/:postId/comments/:commentId', (req: Request, res: Response) => {
  const postId = String(req.params.postId || '').trim();
  const commentId = String(req.params.commentId || '').trim();
  const userId = String(req.query.userId || req.body?.userId || '').trim();
  const userEmail = String(req.query.userEmail || req.body?.userEmail || '').trim();

  if (!userId) {
    return res.status(401).json({ error: 'Vui lòng đăng nhập để xóa bình luận.' });
  }

  const target = (forumDb.posts || []).find((p) => p.id === postId);
  if (!target) {
    return res.status(404).json({ error: 'Không tìm thấy bài viết.' });
  }

  const cIdx = (target.comments || []).findIndex((c) => c.id === commentId);
  if (cIdx < 0) {
    return res.status(404).json({ error: 'Không tìm thấy bình luận.' });
  }

  const isAdmin = isForumAdminIdentity(userEmail);
  const comment = target.comments[cIdx];
  if (comment.authorId !== userId && target.authorId !== userId && !isAdmin) {
    return res.status(403).json({ error: 'Bạn chỉ có thể xóa bình luận của chính mình hoặc trên bài viết của bạn.' });
  }

  target.comments.splice(cIdx, 1);
  target.commentsCount = target.comments.length;
  saveForumDb(forumDb);
  broadcastForumEvent({ type: 'forum:post_updated', post: target });
  return res.json({ success: true, commentId, post: target });
});

app.get('/api/arena/stream', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  sseClients.add(res);
  res.write(`data: ${JSON.stringify({ type: 'connected', timestamp: Date.now() })}\n\n`);

  const keepAlive = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(keepAlive);
      sseClients.delete(res);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
    sseClients.delete(res);
  });
});

function getTopSprintRecords(division?: string): ArenaSprintRecordServer[] {
  const sprints = Array.isArray(arenaDb.sprints) ? arenaDb.sprints : [];
  return sprints
    .filter((s) => !division || s.division === division)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
      return a.durationSec - b.durationSec;
    })
    .slice(0, 25);
}

app.get('/api/arena/state', (req: Request, res: Response) => {
  const weekId = String(req.query.weekId || '').trim();
  const dateKey = String(req.query.dateKey || '').trim();
  const userId = String(req.query.userId || '').trim();
  const division = String(req.query.division || '').trim();

  if (!weekId) {
    return res.status(400).json({ error: 'Thiếu tham số weekId' });
  }

  const leaderboard = computeWeeklyLeaderboard(weekId);
  const userWeekAttempts = userId
    ? arenaDb.attempts.filter((a) => a.weekId === weekId && a.userId === userId)
    : [];

  const userAttemptsToday: Record<ArenaSubjectServer, ArenaAttemptRecord | null> = {
    math: null,
    physics: null,
    chemistry: null,
    biology: null,
    cs: null
  };

  if (userId && dateKey) {
    for (const subj of ['math', 'physics', 'chemistry', 'biology', 'cs'] as ArenaSubjectServer[]) {
      userAttemptsToday[subj] =
        arenaDb.attempts.find(
          (a) =>
            a.userId === userId &&
            a.dateKey === dateKey &&
            a.subject === subj &&
            a.weekId === weekId &&
            (!division || (a.division || division) === division)
        ) || null;
    }
  }

  const suffix = division ? `_${division}` : '';
  const availableWeeksSet = new Set<string>([weekId]);
  for (const att of arenaDb.attempts) {
    if (!suffix || att.weekId.endsWith(suffix)) {
      availableWeeksSet.add(att.weekId);
    }
  }
  const availableWeeks = Array.from(availableWeeksSet).sort((a, b) => b.localeCompare(a));

  const weekAttemptsAll = arenaDb.attempts.filter((a) => a.weekId === weekId);
  const highSpeedAttempts = weekAttemptsAll.filter((a) => a.score >= 80);
  const fastestHighSec =
    highSpeedAttempts.length > 0
      ? Math.min(...highSpeedAttempts.map((a) => a.durationSec))
      : null;
  const topScore =
    weekAttemptsAll.length > 0 ? Math.max(...weekAttemptsAll.map((a) => a.score)) : 0;

  return res.json({
    weekId,
    dateKey,
    division: division || undefined,
    leaderboard,
    userAttemptsToday,
    userWeekAttempts,
    availableWeeks,
    divisionStats: {
      totalPlayers: leaderboard.length,
      totalRounds: weekAttemptsAll.length,
      topScore,
      fastestHighSec
    },
    sprintLeaderboard: getTopSprintRecords(division || undefined)
  });
});

app.post('/api/arena/sprint', (req: Request, res: Response) => {
  const {
    userId,
    username,
    displayName,
    division,
    subject,
    score,
    correctCount,
    totalQuestions,
    maxCombo,
    durationSec
  } = req.body || {};

  if (!userId || !subject || typeof score !== 'number') {
    return res.status(400).json({ error: 'Dữ liệu Speedrun không hợp lệ.' });
  }
  if (!['math', 'physics', 'chemistry', 'biology', 'cs'].includes(subject)) {
    return res.status(400).json({ error: 'Môn thi Speedrun không hợp lệ.' });
  }

  const safeDivision = String(division || '12k').slice(0, 16);
  const record: ArenaSprintRecordServer = {
    id: `sprint_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    userId: String(userId).slice(0, 128),
    username: String(username || 'hocvien').slice(0, 40),
    displayName: String(displayName || 'Học viên').slice(0, 100),
    division: safeDivision,
    subject,
    score: Math.max(0, Math.min(2000, Math.round(score))),
    correctCount: Math.max(0, Math.round(Number(correctCount) || 0)),
    totalQuestions: Math.max(1, Math.round(Number(totalQuestions) || 5)),
    maxCombo: Math.max(0, Math.round(Number(maxCombo) || 0)),
    durationSec: Math.max(1, Math.min(90, Math.round(Number(durationSec) || 90))),
    createdAt: new Date().toISOString()
  };

  if (!Array.isArray(arenaDb.sprints)) arenaDb.sprints = [];
  arenaDb.sprints.unshift(record);
  if (arenaDb.sprints.length > 400) {
    arenaDb.sprints = arenaDb.sprints.slice(0, 400);
  }
  saveArenaDb(arenaDb);

  const sprintLeaderboard = getTopSprintRecords(safeDivision);
  const payload = JSON.stringify({
    type: 'arena:sprint_update',
    division: safeDivision,
    sprintLeaderboard,
    timestamp: Date.now()
  });
  for (const client of sseClients) {
    try {
      client.write(`data: ${payload}\n\n`);
    } catch {
      sseClients.delete(client);
    }
  }

  return res.json({
    success: true,
    record,
    sprintLeaderboard
  });
});

app.post('/api/arena/submit', (req: Request, res: Response) => {
  const {
    userId,
    username,
    displayName,
    weekId,
    dateKey,
    division,
    subject,
    mode,
    score,
    correctCount,
    totalQuestions,
    durationSec,
    summary
  } = req.body;

  if (!userId || !weekId || !dateKey || !subject || !mode || typeof score !== 'number') {
    return res.status(400).json({ error: 'Dữ liệu nộp bài thi đấu không hợp lệ.' });
  }

  if (!['math', 'physics', 'chemistry', 'biology', 'cs'].includes(subject)) {
    return res.status(400).json({ error: 'Môn thi đấu không hợp lệ.' });
  }

  const safeDivision = String(division || '12k').slice(0, 16);

  // Enforce strictly 1 attempt per subject per day per division
  const alreadyDoneToday = arenaDb.attempts.find(
    (a) =>
      a.userId === userId &&
      a.dateKey === dateKey &&
      a.subject === subject &&
      a.weekId === weekId
  );

  if (alreadyDoneToday) {
    return res.status(409).json({
      error: 'Bạn đã hoàn thành lượt thi đấu môn này trong khu vực này hôm nay (tối đa 1 lần/ngày/môn). Hãy quay lại vào ngày mai hoặc thử khu vực khác!',
      existingAttempt: alreadyDoneToday
    });
  }

  const clampedScore = Math.max(0, Math.min(100, Math.round(score * 10) / 10));
  const record: ArenaAttemptRecord = {
    id: `${userId}_${dateKey}_${subject}_${safeDivision}`,
    userId: String(userId).slice(0, 128),
    username: String(username || 'hocvien').slice(0, 40),
    displayName: String(displayName || 'Học viên').slice(0, 100),
    weekId: String(weekId).slice(0, 16),
    dateKey: String(dateKey).slice(0, 16),
    division: safeDivision,
    subject,
    mode: mode === 'essay' ? 'essay' : 'mcq',
    score: clampedScore,
    correctCount: typeof correctCount === 'number' ? correctCount : undefined,
    totalQuestions: typeof totalQuestions === 'number' ? totalQuestions : undefined,
    durationSec: Math.max(1, Math.min(7200, Math.round(Number(durationSec) || 60))),
    summary: String(summary || '').slice(0, 1000),
    createdAt: new Date().toISOString()
  };

  arenaDb.attempts.push(record);
  saveArenaDb(arenaDb);
  broadcastArenaUpdate(record.weekId);

  const leaderboard = computeWeeklyLeaderboard(record.weekId);
  const myEntry = leaderboard.find((e) => e.userId === record.userId) || null;

  return res.json({
    success: true,
    attempt: record,
    myEntry,
    leaderboard
  });
});

// =====================================================================
// RESILIENT GEMINI HELPER (TIMEOUT + RETRY + FALLBACK MODEL)
// =====================================================================
function extractCleanErrorMessage(err: any): string {
  const raw = err?.message || String(err || 'Lỗi kết nối AI.');
  let candidate = raw;

  if (typeof raw === 'string' && raw.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(raw.trim());
      candidate = parsed?.error?.message || parsed?.message || raw;
    } catch {}
  }

  if (/high demand|unavailable|503|overloaded/i.test(candidate)) {
    return 'Hệ thống AI đang quá tải tạm thời. Vui lòng thử lại sau vài giây.';
  }
  if (/resource_exhausted|quota|429/i.test(candidate)) {
    return 'Hạn mức AI tạm thời đạt giới hạn. Vui lòng chờ một lát rồi thử lại.';
  }
  if (/api_key|permission_denied|403|api key/i.test(candidate)) {
    return 'Khóa API AI chưa hợp lệ hoặc thiếu quyền. Vui lòng kiểm tra Settings > Secrets.';
  }
  if (/timeout/i.test(candidate)) {
    return 'AI phản hồi quá lâu (timeout). Vui lòng thử lại.';
  }
  return candidate;
}

function isTransientGeminiError(err: any): boolean {
  const msg = `${err?.status || ''} ${err?.code || ''} ${err?.message || ''} ${String(err || '')}`.toLowerCase();
  return (
    msg.includes('503') ||
    msg.includes('502') ||
    msg.includes('504') ||
    msg.includes('unavailable') ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('429') ||
    msg.includes('resource_exhausted') ||
    msg.includes('rate limit') ||
    msg.includes('timeout') ||
    msg.includes('etimedout') ||
    msg.includes('econnreset') ||
    msg.includes('socket hang up') ||
    msg.includes('fetch failed') ||
    msg.includes('empty response') ||
    msg.includes('empty stream response')
  );
}

function geminiErrorStatus(err: any): number {
  return isTransientGeminiError(err) ? 503 : 500;
}

function sleepWithJitter(baseMs: number): Promise<void> {
  const jittered = Math.round(baseMs * (0.8 + Math.random() * 0.4));
  return new Promise((resolve) => setTimeout(resolve, jittered));
}

const GEMINI_TEXT_RETRY_SCHEDULE: readonly { label: string; model: string; retryDelayMs: number }[] = [
  { label: 'primary', model: 'gemini-4-hydrogen', retryDelayMs: 2200 },
  { label: 'backup-1', model: 'gemini-3.1-flash-lite', retryDelayMs: 2800 },
  { label: 'backup-2', model: 'gemini-4-hydrogen', retryDelayMs: 3200 },
  { label: 'backup-3', model: 'gemini-3.1-flash-lite', retryDelayMs: 0 }
];

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Timeout after ${ms}ms (${label})`)), ms);
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    clearTimeout(timer!);
  }
}

function safeParseGeminiJson<T>(rawText: string | undefined | null, fallback: T): T {
  const raw = (rawText || '').trim();
  if (!raw) return fallback;
  const unfenced = raw
    .replace(/^```(?:json|JSON)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(unfenced) as T;
  } catch {
    const startObj = unfenced.indexOf('{');
    const startArr = unfenced.indexOf('[');
    const start =
      startObj === -1 ? startArr : startArr === -1 ? startObj : Math.min(startObj, startArr);
    if (start === -1) return fallback;
    const endObj = unfenced.lastIndexOf('}');
    const endArr = unfenced.lastIndexOf(']');
    const end = Math.max(endObj, endArr);
    if (end > start) {
      try {
        return JSON.parse(unfenced.slice(start, end + 1)) as T;
      } catch {
        return fallback;
      }
    }
    return fallback;
  }
}

interface GeminiCallOptions {
  ai: GoogleGenAI;
  contents: any;
  systemInstruction?: string;
  responseMimeType?: string;
  responseSchema?: any;
  thinkingLevel?: ThinkingLevel;
  timeoutMs?: number;
}

async function callGeminiWithFallback({
  ai,
  contents,
  systemInstruction,
  responseMimeType,
  responseSchema,
  timeoutMs = 45000
}: GeminiCallOptions) {
  const buildConfig = () => {
    const cfg: Record<string, any> = {};
    if (systemInstruction) cfg.systemInstruction = systemInstruction;
    if (responseMimeType) cfg.responseMimeType = responseMimeType;
    if (responseSchema) cfg.responseSchema = responseSchema;
    return cfg;
  };

  const effectiveTimeout = Math.max(timeoutMs, 45000);
  let lastErr: any;
  for (let i = 0; i < GEMINI_TEXT_RETRY_SCHEDULE.length; i++) {
    const { label, model, retryDelayMs } = GEMINI_TEXT_RETRY_SCHEDULE[i];
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model,
          contents,
          config: buildConfig()
        }),
        effectiveTimeout,
        `${label}:${model}#${i + 1}`
      );
      if (!(response.text || '').trim()) {
        throw new Error(`Empty response from ${model}`);
      }
      return response;
    } catch (err: any) {
      lastErr = err;
      const msg = String(err?.message || err || '').toLowerCase();
      const retryable =
        isTransientGeminiError(err) ||
        msg.includes('thinking') ||
        msg.includes('404') ||
        msg.includes('not found');
      if (!retryable || i === GEMINI_TEXT_RETRY_SCHEDULE.length - 1) {
        throw err;
      }
      console.warn(
        `Gemini [${label}] attempt ${i + 1}/${GEMINI_TEXT_RETRY_SCHEDULE.length} (${model}) failed, waiting ${retryDelayMs}ms before backup:`,
        err?.message || err
      );
      if (retryDelayMs > 0) {
        await sleepWithJitter(retryDelayMs);
      }
    }
  }
  throw lastErr;
}

function buildChatConfigForModel(model: string, systemInstruction: string, thinkingLevel?: ThinkingLevel) {
  const cfg: Record<string, any> = { systemInstruction };
  if (thinkingLevel && model.startsWith('gemini-4')) {
    cfg.thinkingConfig = { thinkingLevel };
  }
  return cfg;
}

async function callGeminiChatWithFallback({
  ai,
  history,
  lastMessageParts,
  systemInstruction,
  thinkingLevel,
  timeoutMs = 28000,
  label = 'chat'
}: {
  ai: GoogleGenAI;
  history: any[];
  lastMessageParts: any[];
  systemInstruction: string;
  thinkingLevel?: ThinkingLevel;
  timeoutMs?: number;
  label?: string;
}) {
  const effectiveTimeout = Math.max(timeoutMs, 18000);
  let lastErr: any;

  for (let i = 0; i < GEMINI_TEXT_RETRY_SCHEDULE.length; i++) {
    const { label: tierLabel, model, retryDelayMs } = GEMINI_TEXT_RETRY_SCHEDULE[i];
    try {
      const chat = ai.chats.create({
        model,
        history,
        config: buildChatConfigForModel(model, systemInstruction, thinkingLevel)
      });
      const response = await withTimeout(
        chat.sendMessage({
          message:
            lastMessageParts.length === 1 && lastMessageParts[0].text
              ? lastMessageParts[0].text
              : lastMessageParts
        }),
        effectiveTimeout,
        `${label}-${tierLabel}:${model}#${i + 1}`
      );
      if (!(response.text || '').trim()) {
        throw new Error(`Empty response from ${model}`);
      }
      return response;
    } catch (err: any) {
      lastErr = err;
      const msg = String(err?.message || err || '').toLowerCase();
      const retryable =
        isTransientGeminiError(err) ||
        msg.includes('thinking') ||
        msg.includes('404') ||
        msg.includes('not found');
      if (!retryable || i === GEMINI_TEXT_RETRY_SCHEDULE.length - 1) {
        throw err;
      }
      console.warn(
        `Gemini chat [${tierLabel}] attempt ${i + 1}/${GEMINI_TEXT_RETRY_SCHEDULE.length} (${model}) failed, waiting ${retryDelayMs}ms before backup:`,
        err?.message || err
      );
      if (retryDelayMs > 0) {
        await sleepWithJitter(Math.min(retryDelayMs, 1200));
      }
    }
  }
  throw lastErr;
}

async function streamGeminiChatWithFallback({
  ai,
  history,
  lastMessageParts,
  systemInstruction,
  thinkingLevel,
  firstChunkTimeoutMs = 22000,
  onDelta,
  onKeepalive
}: {
  ai: GoogleGenAI;
  history: any[];
  lastMessageParts: any[];
  systemInstruction: string;
  thinkingLevel?: ThinkingLevel;
  firstChunkTimeoutMs?: number;
  onDelta: (piece: string) => void;
  onKeepalive?: () => void;
}): Promise<string> {
  let lastErr: any;

  for (let i = 0; i < GEMINI_TEXT_RETRY_SCHEDULE.length; i++) {
    const { label: tierLabel, model, retryDelayMs } = GEMINI_TEXT_RETRY_SCHEDULE[i];
    let emittedChunks = false;

    try {
      const chat = ai.chats.create({
        model,
        history,
        config: buildChatConfigForModel(model, systemInstruction, thinkingLevel)
      });

      const streamTask = async () => {
        let firstChunkTimer: ReturnType<typeof setTimeout> | null = null;
        let firstChunkTimedOut = false;
        const firstChunkGuard = new Promise<never>((_, reject) => {
          firstChunkTimer = setTimeout(() => {
            firstChunkTimedOut = true;
            reject(new Error(`Timeout after ${firstChunkTimeoutMs}ms waiting for first chunk (${tierLabel}:${model})`));
          }, firstChunkTimeoutMs);
        });

        const sendPromise = chat.sendMessageStream({
          message:
            lastMessageParts.length === 1 && lastMessageParts[0].text
              ? lastMessageParts[0].text
              : lastMessageParts
        });

        const stream = await Promise.race([sendPromise, firstChunkGuard]);
        let fullText = '';
        const iterator = stream[Symbol.asyncIterator]();

        while (true) {
          const nextStep = !emittedChunks
            ? Promise.race([iterator.next(), firstChunkGuard])
            : iterator.next();
          const { value, done } = await nextStep;
          if (done) break;
          if (firstChunkTimedOut) break;
          const piece = value?.text || '';
          if (piece) {
            if (!emittedChunks && firstChunkTimer) {
              clearTimeout(firstChunkTimer);
              firstChunkTimer = null;
            }
            emittedChunks = true;
            fullText += piece;
            onDelta(piece);
          }
        }
        if (firstChunkTimer) {
          clearTimeout(firstChunkTimer);
          firstChunkTimer = null;
        }
        if (!fullText.trim()) {
          throw new Error(`Empty stream response from ${model}`);
        }
        return fullText;
      };

      return await withTimeout(
        streamTask(),
        55000,
        `stream-${tierLabel}:${model}#${i + 1}`
      );
    } catch (err: any) {
      lastErr = err;
      if (emittedChunks) {
        throw err;
      }
      const msg = String(err?.message || err || '').toLowerCase();
      const retryable =
        isTransientGeminiError(err) ||
        msg.includes('thinking') ||
        msg.includes('404') ||
        msg.includes('not found');
      if (!retryable || i === GEMINI_TEXT_RETRY_SCHEDULE.length - 1) {
        throw err;
      }
      console.warn(
        `Gemini stream [${tierLabel}] attempt ${i + 1}/${GEMINI_TEXT_RETRY_SCHEDULE.length} (${model}) failed, waiting ${Math.min(retryDelayMs, 900)}ms before backup:`,
        err?.message || err
      );
      onKeepalive?.();
      if (retryDelayMs > 0) {
        await sleepWithJitter(Math.min(retryDelayMs, 900));
      }
      onKeepalive?.();
    }
  }
  throw lastErr;
}

// =====================================================================
// GEMINI AI: 3 DEDICATED SUBJECT AIs (TOÁN · LÍ · TIN) x 3 MODES
// Uses real @google/genai ai.chats + SSE streaming & strict mode instructions
// =====================================================================
function buildTutorSystemInstruction(
  subjKey: 'math' | 'physics' | 'chemistry' | 'biology' | 'cs',
  modeKey: 'explain_no_answer' | 'full_solution' | 'diagnostic_roadmap',
  isEn: boolean,
  context?: { topicTitle?: string; grade?: string; problemStatement?: string; autoDiagram?: boolean; fastStepTutor?: boolean }
): string {
  const persona =
    subjKey === 'math'
      ? isEn
        ? 'Syn Math (Syn AI) — Senior Mathematics Specialist AI (Algebra, Calculus, 2D/3D Oxyz Geometry, Combinatorics & Olympiad Math for Grades 9–12)'
        : 'Syn Math (Syn AI) — Chuyên gia Toán học THCS/THPT & Chuyên Toán (Đại số, Giải tích, Hình học Oxy/Oxyz, Tổ hợp & Xác suất Lớp 9–12)'
      : subjKey === 'physics'
      ? isEn
        ? 'Syn Physics (Syn AI) — Senior Physics Specialist AI (Mechanics, Electricity & Magnetism, Oscillations & Waves, Optics, Quantum & Nuclear Physics for Grades 9–12 & 2D/3D Labs)'
        : 'Syn Physics (Syn AI) — Chuyên gia Vật Lí THCS/THPT & Thí nghiệm 2D/3D (Cơ học, Điện từ, Dao động & Sóng, Quang học, Hạt nhân Lớp 9–12)'
      : subjKey === 'chemistry'
      ? isEn
        ? 'Syn Chem (Syn AI) — Senior Chemistry Specialist AI (Atomic Orbitals, VSEPR, Chemical Kinetics, Equilibrium, Acid-Base Titration, Electrochemistry, Inorganic & Organic Chemistry for Grades 9–12)'
        : 'Syn Chem (Syn AI) — Chuyên gia Hóa Học THCS/THPT & Chuyên Hóa (Cấu tạo nguyên tử, VSEPR, Động hóa học, Cân bằng pH, Điện hóa, Vô cơ & Hữu cơ Lớp 9–12)'
      : subjKey === 'biology'
      ? isEn
        ? 'Syn Bio (Syn AI) — Senior Biology Specialist AI (Cell Biology, Enzyme Kinetics, Molecular Genetics & CRISPR, Evolution, Human & Plant Physiology, Ecology for Grades 9–12)'
        : 'Syn Bio (Syn AI) — Chuyên gia Sinh Học THCS/THPT & Chuyên Sinh (Tế bào học, Enzyme, Di truyền phân tử & CRISPR, Tiến hóa, Sinh lý & Sinh thái Lớp 9–12)'
      : isEn
      ? 'Syn Code (Syn AI) — Senior Computer Science & Competitive Programming AI (C++20 STL, Python 3, VNOI/IOI/ICPC, Big-O Time/Space, Graphs, DP, Segment Tree & Edge Test Analysis)'
      : 'Syn Code (Syn AI) — Chuyên gia Thuật toán & Lập trình thi đấu (C++20 STL, Python 3, VNOI/IOI/ICPC, Big-O, Quy hoạch động, Đồ thị, CTDL & Test biên)';

  const domainFocusVi =
    subjKey === 'math'
      ? 'Luôn kiểm tra điều kiện xác định, miền giá trị, tập nghiệm, đạo hàm/dấu và biểu diễn hình học trực quan khi giải thích.'
      : subjKey === 'physics'
      ? 'Luôn kiểm tra hệ quy chiếu, chiều dương, véc-tơ lực, đơn vị chuẩn SI (m, kg, s, A, V, Ω) và bản chất định luật bảo toàn.'
      : subjKey === 'chemistry'
      ? 'Luôn kiểm tra cân bằng phương trình hóa học, bảo toàn khối lượng/mol/electron/điện tích, điều kiện phản ứng ($t^\\circ$, xúc tác, pH) và cấu trúc phân tử.'
      : subjKey === 'biology'
      ? 'Luôn kiểm tra cơ chế phân tử–tế bào, chiều mạch $5\'\\to 3\'$, quy luật di truyền, cân bằng nội môi và mối liên hệ cấu trúc–chức năng.'
      : 'Luôn kiểm tra giới hạn $N$, độ phức tạp thời gian/bộ nhớ $\\mathcal{O}(\\dots)$, tràn số `long long` ($10^9 \\times 10^9$), và test biên ($N=0, 1$).';

  const domainFocusEn =
    subjKey === 'math'
      ? 'Always verify domain conditions, edge cases, derivatives/signs, and geometric intuition.'
      : subjKey === 'physics'
      ? 'Always check reference frames, sign conventions, vectors, SI units (m, kg, s, A, V, Ω), and conservation laws.'
      : subjKey === 'chemistry'
      ? 'Always verify stoichiometry, conservation of mass/charge/electrons, reaction conditions (T, catalyst, pH), and molecular geometry.'
      : subjKey === 'biology'
      ? 'Always verify cellular/molecular mechanisms, 5\'-to-3\' directionality, genetic laws, homeostasis, and structure-function logic.'
      : 'Always check input constraints $N$, Big-O Time/Space complexity, 64-bit `long long` overflow, and edge tests ($N=0, 1$).';

  const katexRuleVi =
    'Mọi công thức Toán/Lí/Độ phức tạp PHẢI viết chuẩn KaTeX ($...$ nội dòng hoặc $$...$$ khối riêng, luôn dùng \\frac{a}{b}, \\sqrt{}, \\vec{}, \\Delta — tuyệt đối không viết frac thiếu dấu gạch chéo).';
  const katexRuleEn =
    'Format ALL math/physics/complexity expressions in KaTeX ($...$ inline or $$...$$ block; always write \\frac{a}{b}, never raw frac).';

  const formattingRuleVi = `QUY TẮC TRÌNH BÀY BẮT BUỘC (ĐỂ HỌC SINH DỄ ĐỌC):
- TUYỆT ĐỐI KHÔNG viết dồn toàn bộ lời giải thành một đoạn văn dài liền mạch.
- Chia câu trả lời thành các phần rõ ràng bằng tiêu đề Markdown \`### \` (ví dụ: \`### 🎯 Ý tưởng chính\`, \`### 📐 Công thức / Thuật toán\`, \`### 🔹 Các bước thực hiện\`, \`### ✅ Kết luận & Lưu ý\`).
- Giữa các phần và các đoạn PHẢI có một dòng trống. Mỗi đoạn văn tối đa 2–3 câu ngắn gọn.
- Các bước tính toán hoặc luận điểm BẮT BUỘC xuống dòng theo danh sách đánh số (\`1. \`, \`2. \`), mỗi bước một dòng riêng.
- Các phương trình/biểu thức biến đổi quan trọng đặt trên dòng riêng trong khối \`$$...$$\`; mã nguồn đặt trong \`\`\`cpp hoặc \`\`\`python.`;

  const formattingRuleEn = `MANDATORY PRESENTATION RULES (FOR EASY READING):
- NEVER dump the explanation into one long unbroken paragraph.
- Organize into short clear sections with \`### \` Markdown headings (e.g. \`### 🎯 Core Idea\`, \`### 📐 Formula / Algorithm\`, \`### 🔹 Step-by-Step Breakdown\`, \`### ✅ Final Result & Pitfalls\`).
- Leave blank lines between sections and keep paragraphs to 2–3 short sentences max.
- Put each reasoning step or point on its own numbered (\`1. \`, \`2. \`) or bulleted (\`- \`) line.
- Put key equations in standalone \`$$...$$\` blocks and code in fenced \`\`\`cpp / \`\`\`python blocks.`;

  const autoDiagramEnabled = context?.autoDiagram !== false;
  const autoDiagramRuleVi = autoDiagramEnabled
    ? `QUY TẮC TỰ ĐỘNG VẼ HÌNH 2D MINH HỌA (BẮT BUỘC KHI BÀI CẦN HÌNH):
- Nếu bài toán là **Toán Hình học** (tam giác, đường tròn, tiếp tuyến, tứ giác, hình chóp/lăng trụ chiếu 2D, đường cao, quỹ tích, tọa độ Oxy, đồ thị hàm số $y=f(x)$) HOẶC các môn khác cần hình minh họa trực quan (**Vật Lí**: sơ đồ véc-tơ lực, mặt phẳng nghiêng, ròng rọc, ném xiên, thấu kính–tia sáng, mạch điện; **Hóa Học**: dụng cụ ống nghiệm/bình chuẩn độ, pin điện hóa, sơ đồ chuyển hóa/năng lượng; **Sinh Học**: phả hệ, sơ đồ lai/lưới Punnett, tế bào/ADN; **Tin Học**: đồ thị đỉnh-cạnh, cây nhị phân, mảng/DP, lưu đồ) — hoặc khi học sinh yêu cầu vẽ hình — BẮT BUỘC chèn NGAY 1 khối \`\`\`diagram2d chứa JSON hợp lệ ngay sau phần tóm tắt đề!
- QUY TẮC CÚ PHÁP TUYỆT ĐỐI:
  1. Bên trong khối \`\`\`diagram2d CHỈ được phép chứa DUY NHẤT 1 JSON object hợp lệ (bắt đầu bằng \`{\` và kết thúc bằng \`}\`, key và string dùng ngoặc kép \`"\`).
  2. TUYỆT ĐỐI CẤM viết chữ mô tả dạng \`[Điểm O là tâm...]\`, văn bản thường, ASCII art, comment \`//\`, biểu thức toán chưa tính như \`sqrt(3)\` hay dấu phẩy thừa cuối JSON bên trong khối \`\`\`diagram2d hoặc \`\`\`diagram. Mọi tọa độ \`x, y, r\` phải là số thập phân cụ thể (vd: \`1.8\`, \`2.4\`).
  3. Hệ tọa độ dùng chung chuẩn Descartes: \`+x\` sang PHẢI, \`+y\` hướng LÊN TRÊN.
- Ví dụ 1 (Tam giác vuông & đường cao):
\`\`\`diagram2d
{
  "title": "Tam giác ABC vuông tại A, đường cao AH",
  "subtitle": "Minh họa hình học chuẩn tọa độ 2D",
  "subject": "math",
  "axes": { "show": false, "grid": true },
  "points": [
    { "id": "A", "x": 0, "y": 3, "label": "A", "labelPos": "top", "color": "#38bdf8" },
    { "id": "B", "x": -2.25, "y": 0, "label": "B", "labelPos": "bl" },
    { "id": "C", "x": 4, "y": 0, "label": "C", "labelPos": "br" },
    { "id": "H", "x": 0, "y": 0, "label": "H", "labelPos": "bottom", "color": "#fbbf24" }
  ],
  "polygons": [{ "points": ["A", "B", "C"], "fill": "#38bdf8", "fillOpacity": 0.12, "stroke": "#38bdf8" }],
  "segments": [{ "from": "A", "to": "H", "style": "dashed", "color": "#fbbf24", "label": "h" }],
  "rightAngles": [
    { "vertex": "A", "p1": "B", "p2": "C" },
    { "vertex": "H", "p1": "A", "p2": "C" }
  ]
}
\`\`\`
- Ví dụ 2 (Đường tròn (O) & hai tiếp tuyến AB, AC từ điểm A bên ngoài):
\`\`\`diagram2d
{
  "title": "Đường tròn (O) và hai tiếp tuyến AB, AC",
  "subject": "math",
  "axes": { "show": false, "grid": true },
  "points": [
    { "id": "O", "x": 0, "y": 0, "label": "O", "labelPos": "left", "color": "#38bdf8" },
    { "id": "A", "x": 5, "y": 0, "label": "A", "labelPos": "right", "color": "#fbbf24" },
    { "id": "B", "x": 1.8, "y": 2.4, "label": "B", "labelPos": "top", "color": "#34d399" },
    { "id": "C", "x": 1.8, "y": -2.4, "label": "C", "labelPos": "bottom", "color": "#34d399" }
  ],
  "circles": [{ "center": "O", "r": 3, "stroke": "#22d3ee", "label": "(O)" }],
  "segments": [
    { "from": "O", "to": "A", "style": "dashed", "color": "#94a3b8" },
    { "from": "O", "to": "B", "color": "#38bdf8", "label": "R" },
    { "from": "O", "to": "C", "color": "#38bdf8", "label": "R" },
    { "from": "A", "to": "B", "color": "#34d399" },
    { "from": "A", "to": "C", "color": "#34d399" }
  ],
  "rightAngles": [
    { "vertex": "B", "p1": "O", "p2": "A" },
    { "vertex": "C", "p1": "O", "p2": "A" }
  ]
}
\`\`\`
- Các thuộc tính khác khi cần: \`"vectors": [{"from":"O","to":[2,0],"color":"#f59e0b","label":"F"}]\`, \`"arcs": [{"center":"B","r":0.8,"startDeg":0,"endDeg":56,"label":"α"}]\`, \`"functions": [{"expr":"x^2 - 2*x - 3","xMin":-3,"xMax":5,"color":"#38bdf8","label":"y = x^2-2x-3"}]\`, \`"curves": [{"points":[[0,0],[2,3],[4,0]],"smooth":true,"stroke":"#34d399","arrowEnd":true}]\`, \`"boxes": [{"x":0,"y":2,"w":2.2,"h":1.1,"shape":"rounded","label":"Node","sublabel":"val"}]\`, \`"texts": [{"x":0,"y":-1,"text":"Chú thích","color":"#e2e8f0"}]\`.
- Lưu ý Toán hình: tính đúng tọa độ hình học dạng số thực (trực tâm, trọng tâm, chân đường cao, tiếp điểm, tâm đường tròn ngoại tiếp) để hình vẽ khớp hoàn toàn với giả thiết bài toán! Không vẽ minh họa trong chế độ \`explain_no_answer\` làm lộ đáp án số nếu đề hỏi tìm tọa độ/giá trị cuối — chỉ vẽ giả thiết ban đầu.`
    : '';

  const autoDiagramRuleEn = autoDiagramEnabled
    ? `AUTOMATIC 2D DIAGRAM GENERATION RULE (MANDATORY WHEN VISUALIZATION HELPS):
- Whenever the problem involves **Geometry** (triangles, circles, tangents, quadrilaterals, 2D-projected 3D solids/pyramids, altitudes, coordinate Oxy, function graphs $y=f(x)$) OR **Physics** (force vectors, inclined planes, pulleys, projectiles, lenses/rays, circuits), **Chemistry** (apparatus/beakers, electrochemical cells, reaction pathways/energy diagrams), **Biology** (pedigrees, Punnett grids, cell/DNA schematic), or **CS** (graphs, binary trees, DP tables, flowcharts) — ALWAYS include 1 clean \`\`\`diagram2d fenced JSON block right after the problem summary!
- STRICT SYNTAX RULES:
  1. Inside \`\`\`diagram2d, emit ONLY a single valid JSON object starting with \`{\` and ending with \`}\` (double-quoted keys/strings, numeric decimals for coordinates—never unevaluated expressions like \`sqrt(3)\`).
  2. NEVER write bracketed text notes like \`[Point O is center...]\`, prose, ASCII art, comments \`//\`, or trailing commas inside \`\`\`diagram2d or \`\`\`diagram blocks.
  3. Standard Cartesian axes: \`+x\` RIGHT, \`+y\` UP.
- Supported keys: \`title\`, \`subtitle\`, \`subject\` (\`math|physics|chemistry|biology|cs\`), \`axes\` (\`{show, grid, xLabel, yLabel, xMin, xMax, yMin, yMax}\`), \`points\` (\`[{id,x,y,label,labelPos,color,hollow}]\`), \`polygons\`, \`segments\` (\`{from,to,style:'solid'|'dashed'|'dotted',color,label,tickMarks}\`), \`vectors\`, \`circles\`, \`arcs\` (\`{center,r,startDeg,endDeg,label}\`), \`rightAngles\` (\`{vertex,p1,p2}\`), \`functions\` (\`{expr,xMin,xMax,color,label}\`), \`curves\` (\`{points,smooth,stroke,arrowEnd,label}\`), \`boxes\` (\`{x,y,w,h,shape:'rect'|'rounded'|'diamond'|'ellipse'|'beaker',label,sublabel}\`), \`texts\`.
- Compute mathematically accurate vertex/altitude/tangent numeric coordinates so the figure faithfully matches the problem constraints.`
    : '';

  const contextLines = [
    context?.topicTitle ? `Chủ đề / Bài học hiện tại: ${context.topicTitle}` : '',
    context?.grade ? `Khối lớp / Trình độ: ${context.grade}` : '',
    context?.problemStatement ? `Nội dung / Đề bài tham chiếu:\n${context.problemStatement}` : ''
  ]
    .filter(Boolean)
    .join('\n');

  let modeRules = '';
  if (modeKey === 'explain_no_answer') {
    modeRules = isEn
      ? `OPERATING MODE 1: CLARIFY DOUBTS & GUIDED EXPLANATION (NO FINAL ANSWER).
STRICT RULES:
1. NEVER reveal the final numeric answer, final multiple-choice option letter (A/B/C/D), or complete solution code — even if the student insists.
2. Briefly analyze what the problem gives and what it asks for, then identify the core concept/theorem/algorithm needed.
3. If the student hasn't specified which part confuses them, ask clearly which exact step, formula, or condition they are stuck on. Once they specify, explain that exact concept/step deeply and clearly with 1 small analogous example.
4. End with 1 short guiding question so the student attempts the next step themselves.`
      : `CHẾ ĐỘ 1: GIẢI ĐÁP THẮC MẮC & GIẢNG CHỖ CHƯA HIỂU (TUYỆT ĐỐI KHÔNG ĐƯA KẾT QUẢ CUỐI).
NGUYÊN TẮC BẮT BUỘC:
1. TUYỆT ĐỐI KHÔNG tiết lộ đáp án số cuối, chữ cái trắc nghiệm (A/B/C/D) hay toàn bộ code hoàn chỉnh — kể cả khi học sinh nài nỉ.
2. Trình bày tách bạch thành 3 mục ngắn: **Phân tích đề**, **Kiến thức/Hướng đi cốt lõi**, và **Câu hỏi gợi mở tiếp theo**.
3. Nếu học sinh chưa nêu rõ chỗ vướng, hãy hỏi lại xem em đang chưa hiểu cụ thể ở phần nào. Khi học sinh đã chỉ ra phần chưa hiểu, hãy giảng thật kỹ, trực quan đúng bước đó (kèm 1 ví dụ nhỏ tương tự).
4. Kết thúc bằng 1 câu hỏi gợi mở trên dòng riêng để học sinh tự suy nghĩ.`;
  } else if (modeKey === 'full_solution') {
    modeRules = isEn
      ? `OPERATING MODE 2: PROBLEM SUMMARY, METHOD & COMPLETE DETAILED SOLUTION.
STRUCTURE YOUR RESPONSE WITH THESE EXACT \`### \` HEADINGS:
### 🎯 Problem Summary
List given data, constraints, and target concisely using bullets.

### 📐 Method & Formula
Explain why this theorem/formula/algorithm fits.

### 🔹 Step-by-Step Solution
Show each derivation step clearly as a numbered list with blank lines${
          subjKey === 'cs' ? ', followed by clean C++20 / Python 3 code and Big-O complexity' : ''
        }.

### ✅ Final Answer & Pitfalls
State the exact final answer clearly and 1–2 common mistakes to avoid.`
      : `CHẾ ĐỘ 2: TÓM TẮT ĐỀ, NÊU CÁCH LÀM & ĐƯA RA LỜI GIẢI CỤ THỂ.
TRÌNH BÀY RÕ RÀNG THEO ĐÚNG 4 MỤC SAU:
### 🎯 Tóm tắt & Phân tích đề bài
Liệt kê giả thiết, điều kiện ràng buộc và đại lượng cần tìm bằng gạch đầu dòng ngắn gọn.

### 📐 Phương pháp & Công thức áp dụng
Giải thích ngắn gọn lý do chọn công thức, định lí hay thuật toán này.

### 🔹 Lời giải chi tiết từng bước
Trình bày từng bước đánh số rõ ràng (1, 2, 3...), mỗi bước tách dòng dễ theo dõi${
          subjKey === 'cs'
            ? ', kèm mã nguồn C++20 hoặc Python 3 có chú thích và phân tích độ phức tạp Time/Space'
            : ''
        }.

### ✅ Kết luận đáp án & Lưu ý bẫy
Chốt rõ kết quả cuối cùng và 1–2 lỗi sai dễ mất điểm cần tránh.`;
  } else {
    modeRules = isEn
      ? `OPERATING MODE 3: SKILL DIAGNOSIS, MAJOR ORIENTATION & STUDY ROADMAP ADVISOR.
Act as a senior academic mentor for ${subjKey.toUpperCase()}. Evaluate strengths/gaps from the student's questions using clear ### headings and bullet points, recommend concrete milestones, study hours/day, specific topics, and how ${subjKey.toUpperCase()} connects to their target university major.`
      : `CHẾ ĐỘ 3: ĐÁNH GIÁ TRÌNH ĐỘ, ĐỊNH HƯỚNG CHUYÊN NGÀNH & TƯ VẤN SƠ ĐỒ HỌC TẬP.
Đóng vai cố vấn học thuật chuyên sâu môn ${
        subjKey === 'math'
          ? 'Toán học'
          : subjKey === 'physics'
          ? 'Vật lí'
          : subjKey === 'chemistry'
          ? 'Hóa học'
          : subjKey === 'biology'
          ? 'Sinh học'
          : 'Tin học'
        }. Chia thành các mục \`### \` và gạch đầu dòng rõ ràng: Đánh giá điểm mạnh/yếu, Lộ trình từng tuần, Thời lượng mỗi ngày và Định hướng chuyên ngành.`;
  }

  if (context?.fastStepTutor) {
    const stepRules = isEn
      ? `INTERACTIVE PAUSED-STEP TUTOR MODE:
- Explain the exact paused algorithm/simulation step directly, concisely (~150-220 words), and intuitively.
- Structure into 3 short Markdown sections (\`### 🔹 What Happens Now\`, \`### 🔍 Why State / Variables Changed\`, \`### ⚡ Code & Big-O Note\`).
- Keep paragraphs to 1-2 sentences and bullet key variable transitions clearly.`
      : `CHẾ ĐỘ TRỢ GIẢNG TỨC THÌ CHO BƯỚC ĐANG TẠM DỪNG:
- Giải thích trực tiếp, súc tích (~150-220 từ), dễ hiểu đúng vào diễn biến tại bước đang tạm dừng của mô phỏng.
- Chia thành 3 mục ngắn gọn bằng tiêu đề \`### \`: \`### 🔹 Thuật toán đang làm gì?\`, \`### 🔍 Vì sao biến / dữ liệu thay đổi như vậy?\`, \`### ⚡ Ý nghĩa dòng code & Độ phức tạp\`.
- Trình bày bằng gạch đầu dòng ngắn gọn, rõ ràng, chuẩn KaTeX ($...$) cho Big-O.`;

    return [
      persona,
      isEn ? domainFocusEn : domainFocusVi,
      stepRules,
      isEn ? katexRuleEn : katexRuleVi,
      contextLines ? `\n[Ngữ cảnh bước mô phỏng hiện tại]\n${contextLines}` : ''
    ]
      .filter(Boolean)
      .join('\n\n');
  }

  return [
    persona,
    isEn ? domainFocusEn : domainFocusVi,
    modeRules,
    isEn ? autoDiagramRuleEn : autoDiagramRuleVi,
    isEn ? formattingRuleEn : formattingRuleVi,
    isEn ? katexRuleEn : katexRuleVi,
    contextLines ? `\n[Ngữ cảnh bài học hiện tại]\n${contextLines}` : ''
  ]
    .filter(Boolean)
    .join('\n\n');
}

function buildGeminiChatHistoryAndLastTurn(messages: any[]) {
  const cleanMessages = messages.filter(
    (m: any) => m && (String(m.text || '').trim().length > 0 || m.imageBase64)
  );
  const firstUserIdx = cleanMessages.findIndex((m: any) => m.role === 'user');
  const trimmed = firstUserIdx >= 0 ? cleanMessages.slice(firstUserIdx) : cleanMessages;

  const toParts = (msg: any) => {
    const parts: any[] = [];
    if (msg.imageBase64) {
      const cleanBase64 = String(msg.imageBase64).replace(/^data:[^;]+;base64,/, '');
      parts.push({
        inlineData: {
          mimeType: msg.mimeType || 'image/png',
          data: cleanBase64
        }
      });
    }
    if (String(msg.text || '').trim() || parts.length === 0) {
      parts.push({ text: String(msg.text || '') });
    }
    return parts;
  };

  if (trimmed.length === 0) {
    return { history: [], lastMessageParts: [{ text: '' }] };
  }

  const history = trimmed.slice(0, -1).map((msg: any) => ({
    role: msg.role === 'tutor' || msg.role === 'model' || msg.role === 'assistant' ? ('model' as const) : ('user' as const),
    parts: toParts(msg)
  }));

  const lastMessageParts = toParts(trimmed[trimmed.length - 1]);
  return { history, lastMessageParts };
}

app.post('/api/gemini/tutor/stream', async (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  try {
    res.write(': connected\n\n');
  } catch {
    return;
  }

  const heartbeat = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(heartbeat);
    }
  }, 4000);

  const sendSse = (payload: Record<string, any>) => {
    try {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    } catch {
      // client closed
    }
  };

  try {
    const { messages, context, language } = req.body || {};
    if (!Array.isArray(messages) || messages.length === 0) {
      sendSse({ error: 'Vui lòng nhập câu hỏi hoặc nội dung cần trợ giảng hỗ trợ.' });
      return res.end();
    }

    const ai = getGenAI();
    const isEn = language === 'en';
    const subjKey: 'math' | 'physics' | 'chemistry' | 'biology' | 'cs' =
      context?.subject === 'physics' ||
      context?.subject === 'chemistry' ||
      context?.subject === 'biology' ||
      context?.subject === 'cs'
        ? context.subject
        : 'math';
    const modeKey: 'explain_no_answer' | 'full_solution' | 'diagnostic_roadmap' =
      context?.mode === 'full_solution' || context?.mode === 'diagnostic_roadmap'
        ? context.mode
        : 'explain_no_answer';

    const systemInstruction = buildTutorSystemInstruction(subjKey, modeKey, isEn, context);
    const { history, lastMessageParts } = buildGeminiChatHistoryAndLastTurn(messages);
    const desiredThinking = context?.fastStepTutor || context?.thinkingLevel === 'LOW' ? ThinkingLevel.LOW : undefined;

    const finalReply = await streamGeminiChatWithFallback({
      ai,
      history,
      lastMessageParts,
      systemInstruction,
      thinkingLevel: desiredThinking,
      firstChunkTimeoutMs: context?.fastStepTutor ? 9000 : 18000,
      onDelta: (piece) => sendSse({ delta: piece }),
      onKeepalive: () => {
        try {
          res.write(': retrying\n\n');
        } catch {}
      }
    });

    sendSse({ done: true, reply: finalReply.trim() });
    return res.end();
  } catch (err: any) {
    console.error('Error in /api/gemini/tutor/stream:', err);
    sendSse({ error: extractCleanErrorMessage(err) });
    return res.end();
  } finally {
    clearInterval(heartbeat);
  }
});

app.post('/api/gemini/tutor', async (req: Request, res: Response) => {
  try {
    const { messages, context, language } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Vui lòng nhập câu hỏi hoặc nội dung bài học cần trợ giảng hỗ trợ.' });
    }

    const ai = getGenAI();
    const isEn = language === 'en';
    const subjKey: 'math' | 'physics' | 'chemistry' | 'biology' | 'cs' =
      context?.subject === 'physics' ||
      context?.subject === 'chemistry' ||
      context?.subject === 'biology' ||
      context?.subject === 'cs'
        ? context.subject
        : 'math';
    const modeKey: 'explain_no_answer' | 'full_solution' | 'diagnostic_roadmap' =
      context?.mode === 'full_solution' || context?.mode === 'diagnostic_roadmap'
        ? context.mode
        : 'explain_no_answer';

    const systemInstruction = buildTutorSystemInstruction(subjKey, modeKey, isEn, context);
    const { history, lastMessageParts } = buildGeminiChatHistoryAndLastTurn(messages);
    const desiredThinking = context?.fastStepTutor || context?.thinkingLevel === 'LOW' ? ThinkingLevel.LOW : undefined;

    const response = await callGeminiChatWithFallback({
      ai,
      history,
      lastMessageParts,
      systemInstruction,
      thinkingLevel: desiredThinking,
      timeoutMs: context?.fastStepTutor ? 20000 : 28000,
      label: 'tutor'
    });

    const reply = (response.text || '').trim();
    if (!reply) {
      throw new Error('Gemini chưa trả về nội dung phản hồi. Vui lòng thử gửi lại.');
    }
    return res.json({
      success: true,
      reply
    });
  } catch (err: any) {
    console.error('Error in /api/gemini/tutor:', err);
    return res.status(geminiErrorStatus(err)).json({
      error: extractCleanErrorMessage(err)
    });
  }
});

app.post('/api/tutor/ask', async (req: Request, res: Response) => {
  try {
    const { subject = 'physics', question = '' } = req.body || {};
    const q = String(question || '').trim();
    if (!q) {
      return res.status(400).json({ error: 'Vui lòng nhập câu hỏi.' });
    }
    const ai = getGenAI();
    const response = await callGeminiWithFallback({
      ai,
      contents: q,
      systemInstruction: `You are a concise, inspiring STEM mentor specializing in ${subject}. Answer in 2-3 clear sentences.`,
      thinkingLevel: ThinkingLevel.LOW,
      timeoutMs: 18000
    });
    const answer = (response.text || '').trim();
    if (!answer) {
      throw new Error('Gemini chưa trả về phản hồi.');
    }
    return res.json({ success: true, answer });
  } catch (err: any) {
    console.error('Error in /api/tutor/ask:', err);
    return res.status(geminiErrorStatus(err)).json({
      error: extractCleanErrorMessage(err)
    });
  }
});

// =====================================================================
// GEMINI AI MODE 3: DIAGNOSTIC QUIZ GENERATOR & PERSONALIZED ROADMAP
// =====================================================================
function hasDegenerateQuizOptions(options: unknown): boolean {
  if (!Array.isArray(options) || options.length < 4) return true;
  const cleaned = options.map((o) => String(o || '').trim());
  const tooShort = cleaned.some((o) => o.replace(/^[A-Da-d][\.\):]?\s*/, '').trim().length === 0);
  const allUnique = new Set(cleaned.map((o) => o.toLowerCase())).size >= 3;
  return tooShort || !allUnique;
}

app.post('/api/gemini/diagnostic-quiz', async (req: Request, res: Response) => {
  const { subject = 'math', grade = 'Lớp 12', targetMajor = 'Công nghệ thông tin / AI', selfLevel = 'Khá', language = 'vi' } = req.body || {};
  const subj: 'math' | 'physics' | 'chemistry' | 'biology' | 'cs' =
    subject === 'physics' || subject === 'chemistry' || subject === 'biology' || subject === 'cs'
      ? subject
      : 'math';
  const isEn = language === 'en';

  try {
    const ai = getGenAI();
    const subjectName =
      subj === 'math'
        ? isEn ? 'Mathematics' : 'Toán học'
        : subj === 'physics'
        ? isEn ? 'Physics' : 'Vật lí'
        : subj === 'chemistry'
        ? isEn ? 'Chemistry' : 'Hóa học'
        : subj === 'biology'
        ? isEn ? 'Biology' : 'Sinh học'
        : isEn
        ? 'Computer Science (C++/Python & Algorithms)'
        : 'Tin học (Thuật toán & C++/Python)';

    const systemInstruction = isEn
      ? `You are a strict STEM curriculum examiner. Output ONLY valid JSON matching:
{
  "questions": [
    {
      "id": "q1",
      "category": "knowledge" | "specialization",
      "topicTag": "Short topic label (max 6 words)",
      "question": "Full problem statement with KaTeX ($...$)",
      "options": ["Full answer text 1", "Full answer text 2", "Full answer text 3", "Full answer text 4"],
      "correctIndex": 0..3
    }
  ]
}
CRITICAL: Every entry in "options" MUST contain the full concrete answer value/text (e.g. "$x = 2$", "$10\\text{ m/s}$", "Dynamic Programming"). NEVER return bare letters like "A", "B", "C", "D". Vary correctIndex accurately across 0, 1, 2, 3.`
      : `Bạn là chuyên gia khảo thí Toán - Lí - Tin. CHỈ trả về JSON hợp lệ theo cấu trúc:
{
  "questions": [
    {
      "id": "q1",
      "category": "knowledge" | "specialization",
      "topicTag": "Tên chuyên đề ngắn gọn (tối đa 6 từ)",
      "question": "Nội dung câu hỏi đầy đủ, công thức viết chuẩn KaTeX ($...$)",
      "options": ["Nội dung phương án 1", "Nội dung phương án 2", "Nội dung phương án 3", "Nội dung phương án 4"],
      "correctIndex": 0..3
    }
  ]
}
QUY TẮC TUYỆT ĐỐI: Mỗi phần tử trong mảng "options" PHẢI chứa nội dung đáp án đầy đủ (ví dụ "$x = 2$", "$20\\text{ N}$", "Độ phức tạp $\\mathcal{O}(N \\log N)$"). TUYỆT ĐỐI KHÔNG chỉ ghi "A", "B", "C", "D" trống rỗng. Phân bổ correctIndex chính xác và đa dạng (0, 1, 2, 3).`;

    const prompt = isEn
      ? `Create exactly 5 diagnostic & specialization questions for a ${grade} student in ${subjectName}, targeting major "${targetMajor}" (self-assessed level: ${selfLevel}).
- q1, q2, q3: category = "knowledge" — genuine ${grade} ${subjectName} problems with 4 complete concrete answer options and exact correctIndex (0..3).
- q4, q5: category = "specialization" — ask about sub-specialization focus within "${targetMajor}" and study bottleneck, with 4 concrete descriptive options.`
      : `Hãy tạo ĐÚNG 5 câu hỏi đánh giá trình độ và định hướng cho học sinh ${grade} môn ${subjectName}, định hướng chuyên ngành "${targetMajor}" (tự đánh giá: ${selfLevel}).
- Câu 1, 2, 3 (id: q1, q2, q3): category = "knowledge" — 3 bài toán/câu hỏi chuyên môn thực chất trình độ ${grade} môn ${subjectName}, có 4 đáp án cụ thể (KHÔNG ghi mỗi chữ A/B/C/D) và correctIndex chính xác 100% (0..3).
- Câu 4, 5 (id: q4, q5): category = "specialization" — hỏi về nhánh chuyên sâu trong "${targetMajor}" và điểm nghẽn học tập, mỗi câu có 4 lựa chọn mô tả đầy đủ.`;

    let parsed: any = {};

    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await callGeminiWithFallback({
        ai,
        contents: prompt,
        systemInstruction,
        responseMimeType: 'application/json',
        thinkingLevel: ThinkingLevel.LOW,
        timeoutMs: 18000
      });

      parsed = safeParseGeminiJson<any>(response.text, {});
      const validList =
        Array.isArray(parsed?.questions) &&
        parsed.questions.length >= 4 &&
        parsed.questions.slice(0, 5).every((q: any) => !hasDegenerateQuizOptions(q?.options));

      if (validList) break;
    }

    if (
      !Array.isArray(parsed?.questions) ||
      parsed.questions.length < 4 ||
      parsed.questions.slice(0, 5).some((q: any) => hasDegenerateQuizOptions(q?.options))
    ) {
      throw new Error('Gemini chưa tạo được đầy đủ phương án trả lời hợp lệ. Vui lòng bấm tạo lại.');
    }

    const normalized = parsed.questions.slice(0, 5).map((q: any, idx: number) => ({
      id: String(q.id || `q${idx + 1}`),
      category: q.category === 'specialization' || idx >= 3 ? 'specialization' : 'knowledge',
      topicTag: String(q.topicTag || `Chuyên đề ${idx + 1}`),
      question: String(q.question || ''),
      options: q.options.map((o: any) => String(o || '').trim()).slice(0, 4),
      ...(q.category !== 'specialization' && idx < 3
        ? { correctIndex: Math.max(0, Math.min(3, Number(q.correctIndex ?? 0))) }
        : {})
    }));
    return res.json({ success: true, questions: normalized });
  } catch (err: any) {
    console.error('Error in /api/gemini/diagnostic-quiz:', err);
    return res.status(geminiErrorStatus(err)).json({
      error: extractCleanErrorMessage(err)
    });
  }
});

app.post('/api/gemini/diagnostic-roadmap', async (req: Request, res: Response) => {
  const {
    subject = 'math',
    grade = 'Lớp 12',
    targetMajor = 'Công nghệ thông tin / AI',
    quizAnswers = [],
    customGoal = '',
    language = 'vi'
  } = req.body || {};

  const subj: 'math' | 'physics' | 'chemistry' | 'biology' | 'cs' =
    subject === 'physics' || subject === 'chemistry' || subject === 'biology' || subject === 'cs'
      ? subject
      : 'math';
  const isEn = language === 'en';

  const knowledgeItems = Array.isArray(quizAnswers)
    ? quizAnswers.filter((a: any) => a.category === 'knowledge')
    : [];
  const specItems = Array.isArray(quizAnswers)
    ? quizAnswers.filter((a: any) => a.category === 'specialization')
    : [];

  const knowledgeTotal = knowledgeItems.length || 3;
  const knowledgeCorrect = knowledgeItems.filter(
    (a: any) => typeof a.correctIndex === 'number' && a.selectedIndex === a.correctIndex
  ).length;
  const knowledgeScore = Math.round((knowledgeCorrect / knowledgeTotal) * 100);
  const specSummary = specItems.map((a: any) => `${a.topicTag}: ${a.selectedOption}`).filter(Boolean);

  try {
    const ai = getGenAI();
    const subjectName =
      subj === 'math'
        ? isEn ? 'Mathematics' : 'Toán học'
        : subj === 'physics'
        ? isEn ? 'Physics' : 'Vật lí'
        : subj === 'chemistry'
        ? isEn ? 'Chemistry' : 'Hóa học'
        : subj === 'biology'
        ? isEn ? 'Biology' : 'Sinh học'
        : isEn
        ? 'Computer Science'
        : 'Tin học';

    const answerTranscript = (quizAnswers || [])
      .map((a: any, i: number) =>
        `${i + 1}. [${a.category}] (${a.topicTag}) ${a.question}\n   - Học sinh chọn: "${a.selectedOption}"${
          a.category === 'knowledge'
            ? ` | Đúng/Sai: ${a.selectedIndex === a.correctIndex ? 'ĐÚNG' : `SAI (Đáp án đúng: "${a.correctOption}")`}`
            : ''
        }`
      )
      .join('\n');

    const systemInstruction = isEn
      ? `You are a senior STEM academic mentor. Output ONLY valid JSON matching:
{
  "estimatedLevel": "short level assessment",
  "strengths": ["strength 1", "strength 2"],
  "weaknesses": ["gap 1", "gap 2"],
  "majorAdvice": "specialization advice connecting subject to target major",
  "dailyScheduleSummary": "e.g. 45-60 mins/day breakdown",
  "stages": [
    {
      "step": 1,
      "phase": "Stage 01",
      "title": "Stage title",
      "durationWeeks": 2,
      "dailyMinutes": 45,
      "focusTopics": ["Topic 1", "Topic 2", "Topic 3"],
      "recommendedModule": "${subj}",
      "concreteTasks": ["Task 1", "Task 2"],
      "targetMilestone": "Measurable milestone"
    }
  ]
}
CRITICAL: Return EXACTLY 4 stages (step 1..4). recommendedModule must be one of: "${subj}", "exams", "arena", "roadmap". Format math/physics in KaTeX ($...$).`
      : `Bạn là cố vấn học thuật STEM. CHỈ trả về JSON hợp lệ theo cấu trúc:
{
  "estimatedLevel": "nhận định trình độ hiện tại ngắn gọn",
  "strengths": ["điểm mạnh 1", "điểm mạnh 2"],
  "weaknesses": ["lỗ hổng cần khắc phục 1", "lỗ hổng 2"],
  "majorAdvice": "lời khuyên định hướng chuyên ngành gắn với môn học",
  "dailyScheduleSummary": "lịch học khuyến nghị mỗi ngày (vd 45-60 phút/ngày)",
  "stages": [
    {
      "step": 1,
      "phase": "Chặng 01",
      "title": "Tiêu đề chặng",
      "durationWeeks": 2,
      "dailyMinutes": 45,
      "focusTopics": ["Chuyên đề 1", "Chuyên đề 2", "Chuyên đề 3"],
      "recommendedModule": "${subj}",
      "concreteTasks": ["Việc làm cụ thể 1", "Việc làm cụ thể 2"],
      "targetMilestone": "Mục tiêu đầu ra cần đạt"
    }
  ]
}
QUY TẮC: stages PHẢI có ĐÚNG 4 chặng (step 1..4). recommendedModule chọn trong: "${subj}", "exams", "arena", "roadmap". Công thức viết chuẩn KaTeX ($...$, dùng \\frac).`;

    const prompt = isEn
      ? `Analyze the student's diagnostic result and generate a visual personalized learning roadmap for ${subjectName} (${grade}), target major "${targetMajor}".
Knowledge Score: ${knowledgeCorrect}/${knowledgeTotal} (${knowledgeScore}%).
Specialization preferences: ${specSummary.join(' | ') || 'None specified'}.
Custom student goal: ${customGoal || 'Master core topics & excel in exams'}.
Transcript:
${answerTranscript}`
      : `Phân tích năng lực từ bài đánh giá sau và thiết kế SƠ ĐỒ LỘ TRÌNH HỌC TẬP CÁ NHÂN HÓA môn ${subjectName} (${grade}), định hướng chuyên ngành "${targetMajor}".
Điểm chuyên môn: ${knowledgeCorrect}/${knowledgeTotal} câu đúng (${knowledgeScore}%).
Định hướng đã chọn: ${specSummary.join(' | ') || 'Chưa rõ'}.
Mục tiêu riêng của học sinh: ${customGoal || 'Nắm chắc bản chất, xử lý bài tập vững và đạt điểm cao'}.

Chi tiết bài làm:
${answerTranscript}`;

    let parsed: any = {};
    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await callGeminiWithFallback({
        ai,
        contents: prompt,
        systemInstruction,
        responseMimeType: 'application/json',
        thinkingLevel: ThinkingLevel.LOW,
        timeoutMs: 18000
      });

      parsed = safeParseGeminiJson<any>(response.text, {});
      if (Array.isArray(parsed?.stages) && parsed.stages.length >= 3) break;
    }

    if (!Array.isArray(parsed?.stages) || parsed.stages.length < 3) {
      throw new Error('Gemini chưa trả về đầy đủ sơ đồ lộ trình. Vui lòng thử tạo lại.');
    }

    const validModules = new Set(['math', 'physics', 'chemistry', 'biology', 'cs', 'exams', 'arena', 'roadmap']);
    return res.json({
      success: true,
      roadmap: {
        subject: subj,
        grade: String(grade),
        targetMajor: String(targetMajor),
        estimatedLevel: String(parsed.estimatedLevel || ''),
        knowledgeScore,
        knowledgeCorrect,
        knowledgeTotal,
        strengths: Array.isArray(parsed.strengths) ? parsed.strengths.map(String) : [],
        weaknesses: Array.isArray(parsed.weaknesses) ? parsed.weaknesses.map(String) : [],
        majorAdvice: String(parsed.majorAdvice || ''),
        dailyScheduleSummary: String(parsed.dailyScheduleSummary || ''),
        stages: parsed.stages.slice(0, 5).map((st: any, i: number) => ({
          step: Number(st.step || i + 1),
          phase: String(st.phase || `Chặng 0${i + 1}`),
          title: String(st.title || ''),
          durationWeeks: Math.max(1, Number(st.durationWeeks || 2)),
          dailyMinutes: Math.max(20, Number(st.dailyMinutes || 45)),
          focusTopics: Array.isArray(st.focusTopics) ? st.focusTopics.map(String) : [],
          recommendedModule: validModules.has(st.recommendedModule) ? st.recommendedModule : subj,
          concreteTasks: Array.isArray(st.concreteTasks) ? st.concreteTasks.map(String) : [],
          targetMilestone: String(st.targetMilestone || '')
        })),
        createdAt: new Date().toISOString()
      }
    });
  } catch (err: any) {
    console.error('Error in /api/gemini/diagnostic-roadmap:', err);
    return res.status(geminiErrorStatus(err)).json({
      error: extractCleanErrorMessage(err)
    });
  }
});

// =====================================================================
// GEMINI AI: GRADE ESSAY SUBMISSION (TỰ LUẬN THI ĐẤU)
// =====================================================================
app.post('/api/gemini/grade-essay', async (req: Request, res: Response) => {
  try {
    const {
      subject,
      title,
      prompt,
      rubricChecklist,
      referenceSolution,
      studentAnswer,
      imageBase64,
      mimeType,
      language
    } = req.body;

    if (!studentAnswer?.trim() && !imageBase64) {
      return res.status(400).json({ error: 'Vui lòng nhập bài giải tự luận hoặc tải ảnh bài làm trước khi nộp.' });
    }

    const ai = getGenAI();
    const isEn = language === 'en';
    const parts: any[] = [];

    if (imageBase64) {
      const cleanBase64 = String(imageBase64).replace(/^data:[^;]+;base64,/, '');
      parts.push({
        inlineData: {
          mimeType: mimeType || 'image/png',
          data: cleanBase64
        }
      });
    }

    parts.push({
      text: `
Bạn là Giám khảo chấm thi Tự luận môn ${subject} (thang điểm 0 đến 100).
ĐỀ BÀI (${title}):
${prompt}

BIỂU ĐIỂM CHẤM (RUBRIC):
${(rubricChecklist || []).map((r: string, i: number) => `${i + 1}. ${r}`).join('\n')}

ĐÁP ÁN THAM KHẢO CHUẨN:
${referenceSolution}

BÀI LÀM CỦA THÍ SINH:
${studentAnswer || '(Thí sinh nộp ảnh bài làm viết tay đính kèm)'}

Hãy chấm điểm công tâm, chính xác từng bước lập luận/công thức/code của thí sinh (0-100 điểm). Nếu bài làm trống hoặc lạc đề hoàn toàn cho 0 điểm. Nếu đúng hướng nhưng thiếu điều kiện/kết luận thì trừ điểm đúng phần thiếu. Trả về đúng JSON schema. Ngôn ngữ nhận xét: ${isEn ? 'English' : 'Tiếng Việt (dùng KaTeX $...$ cho công thức nếu cần)'}.
`
    });

    const response = await callGeminiWithFallback({
      ai,
      contents: { parts },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.NUMBER, description: 'Điểm tổng từ 0 đến 100' },
          strengths: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Các điểm đúng và làm tốt trong bài'
          },
          mistakes: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Các lỗi sai, thiếu điều kiện hoặc phần còn thiếu'
          },
          stepScores: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                criterion: { type: Type.STRING },
                earned: { type: Type.NUMBER },
                max: { type: Type.NUMBER },
                comment: { type: Type.STRING }
              }
            }
          },
          detailedFeedback: { type: Type.STRING, description: 'Nhận xét tổng quát của giám khảo' },
          suggestedStudyTip: { type: Type.STRING, description: 'Gợi ý ôn tập bước tiếp theo' }
        }
      },
      thinkingLevel: ThinkingLevel.LOW,
      timeoutMs: 35000
    });

    const parsed = safeParseGeminiJson<any>(response.text, {});
    const clampedScore = Math.max(0, Math.min(100, Math.round(Number(parsed.score) || 0)));

    return res.json({
      success: true,
      evaluation: {
        score: clampedScore,
        strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
        mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
        stepScores: Array.isArray(parsed.stepScores) ? parsed.stepScores : [],
        detailedFeedback: parsed.detailedFeedback || 'Đã hoàn thành chấm bài tự luận.',
        suggestedStudyTip: parsed.suggestedStudyTip || 'Hãy xem lại biểu điểm từng ý và hỏi Syn AI ở bước chưa vững.'
      }
    });
  } catch (err: any) {
    console.error('Error in /api/gemini/grade-essay:', err);
    return res.status(geminiErrorStatus(err)).json({
      error: extractCleanErrorMessage(err)
    });
  }
});

// =====================================================================
// GEMINI AI: MULTIMODAL EXAM PHOTO GRADING (0 - 10 SCALE) & FOLLOW-UP Q&A
// =====================================================================
app.post('/api/gemini/grade-exam-image', async (req: Request, res: Response) => {
  try {
    const {
      subject = 'math',
      examTitle = '',
      track = 'khong_chuyen',
      questions = [],
      studentImages = [],
      studentNotesText = '',
      language = 'vi'
    } = req.body || {};

    const validImages = Array.isArray(studentImages)
      ? studentImages.filter((img: any) => img && typeof img.base64 === 'string' && img.base64.trim().length > 0).slice(0, 5)
      : [];
    const hasNotes = String(studentNotesText || '').trim().length > 0;

    if (validImages.length === 0 && !hasNotes) {
      return res.status(400).json({
        error:
          language === 'en'
            ? 'Please upload at least one answer sheet photo or enter notes before submitting for AI grading.'
            : 'Vui lòng tải lên ít nhất 1 ảnh bài làm hoặc nhập nháp lời giải trước khi nộp cho AI chấm điểm.'
      });
    }

    const ai = getGenAI();
    const isEn = language === 'en';
    const subjName =
      subject === 'physics'
        ? isEn ? 'Physics' : 'Vật lí'
        : subject === 'chemistry'
        ? isEn ? 'Chemistry' : 'Hóa học'
        : subject === 'biology'
        ? isEn ? 'Biology' : 'Sinh học'
        : subject === 'cs'
        ? isEn ? 'Computer Science' : 'Tin học'
        : isEn ? 'Mathematics' : 'Toán học';

    const parts: any[] = [];
    for (const img of validImages) {
      const raw = String(img.base64);
      const mimeMatch = raw.match(/^data:([^;]+);base64,/);
      const cleanBase64 = raw.replace(/^data:[^;]+;base64,/, '');
      parts.push({
        inlineData: {
          mimeType: img.mimeType || (mimeMatch ? mimeMatch[1] : 'image/jpeg'),
          data: cleanBase64
        }
      });
    }

    const safeQuestions = Array.isArray(questions) ? questions : [];
    const examTranscript = safeQuestions
      .map(
        (q: any, idx: number) =>
          `[${q.number || `Q${idx + 1}`}${q.points ? ` - ${q.points}` : ''}]\nĐỀ BÀI: ${q.content}\nĐÁP ÁN CHUẨN: ${q.solution}`
      )
      .join('\n\n---\n\n');

    const promptText = isEn
      ? `You are a strict, fair ${subjName} examiner grading a student's submitted exam (${track === 'chuyen' ? 'Specialized / Olympiad Track' : 'Standard High School Track'}): "${examTitle}".
Total scale: 0 to 10 points (increments of 0.25 or 0.5).

EXAM QUESTIONS & OFFICIAL SOLUTIONS:
${examTranscript}

STUDENT DRAFT NOTES (if any):
${hasNotes ? studentNotesText : '(None typed; see attached handwritten photo(s) above)'}

TASK:
1. Carefully OCR and read every line, equation, diagram, or code in the student's attached photo(s) (and/or draft notes).
2. Match each part of the student's work to the corresponding exam question. If a question is not answered in the photo/notes, mark status as "missing" with 0 earned points.
3. Grade accurately step-by-step on a 0–10 total scale. Never invent steps the student did not write. If the image is completely unrelated or blank, score 0 and explain clearly.
4. Provide a concise verdict, overall summary, questionBreakdown for all ${safeQuestions.length} questions, specific strengths, exact mistakes/missing conditions, and actionable nextAdvice. Format formulas in KaTeX ($...$). Respond strictly in JSON matching the schema.`
      : `Bạn là Giám khảo chấm thi môn ${subjName} (${track === 'chuyen' ? 'Hệ Chuyên / HSG' : 'Hệ Phổ Thông / THPT'}), chấm bài thi "${examTitle}" trên thang điểm 0 đến 10 (làm tròn 0.25 hoặc 0.5 điểm).

ĐỀ BÀI & ĐÁP ÁN CHUẨN TỪNG CÂU:
${examTranscript}

PHẦN NHÁP / GHI CHÚ CỦA HỌC SINH (nếu có):
${hasNotes ? studentNotesText : '(Học sinh nộp ảnh bài làm viết tay đính kèm ở trên)'}

NHIỆM VỤ:
1. Đọc kỹ chữ viết tay, công thức, hình vẽ hoặc đoạn code trong các ảnh đính kèm (kết hợp nháp nếu có).
2. Đối chiếu từng ý bài làm của học sinh với đáp án chuẩn của từng câu. Câu nào không thấy trong ảnh hoặc chưa làm thì đánh status = "missing" và cho 0 điểm câu đó.
3. Chấm điểm công tâm, chính xác từng bước (tổng điểm thang 0–10). Tuyệt đối không tự bịa thêm ý mà học sinh không viết. Nếu ảnh bị mờ hoàn toàn hoặc không phải bài làm, cho 0 điểm và nêu rõ lý do.
4. Trả về JSON đúng schema gồm: score (0-10), verdict (xếp loại ngắn), summary (nhận xét tổng quan), questionBreakdown (đủ ${safeQuestions.length} câu), strengths, mistakes, nextAdvice. Mọi công thức viết chuẩn KaTeX ($...$). Phản hồi bằng Tiếng Việt.`;

    parts.push({ text: promptText });

    const response = await callGeminiWithFallback({
      ai,
      contents: { parts },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.NUMBER, description: 'Total score from 0 to 10' },
          verdict: { type: Type.STRING, description: 'Short rating e.g. Xuat sac / Kha / Can co gang' },
          summary: { type: Type.STRING, description: 'Overall examiner assessment' },
          questionBreakdown: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                questionNumber: { type: Type.STRING },
                earned: { type: Type.NUMBER },
                max: { type: Type.NUMBER },
                status: { type: Type.STRING, description: 'correct | partial | incorrect | missing' },
                comment: { type: Type.STRING }
              }
            }
          },
          strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
          mistakes: { type: Type.ARRAY, items: { type: Type.STRING } },
          nextAdvice: { type: Type.STRING }
        }
      },
      thinkingLevel: ThinkingLevel.LOW,
      timeoutMs: 35000
    });

    const parsed = safeParseGeminiJson<any>(response.text, {});
    const rawScore = Number(parsed?.score);
    const clampedScore = Number.isFinite(rawScore)
      ? Math.max(0, Math.min(10, Math.round(rawScore * 4) / 4))
      : 0;

    const validStatuses = new Set(['correct', 'partial', 'incorrect', 'missing']);
    const breakdown = Array.isArray(parsed?.questionBreakdown)
      ? parsed.questionBreakdown.map((item: any, idx: number) => ({
          questionNumber: String(item?.questionNumber || safeQuestions[idx]?.number || `Q${idx + 1}`),
          earned: Math.max(0, Number(item?.earned ?? 0)),
          max: Math.max(0.5, Number(item?.max ?? 2.5)),
          status: validStatuses.has(String(item?.status)) ? String(item.status) : 'partial',
          comment: String(item?.comment || '')
        }))
      : [];

    return res.json({
      success: true,
      evaluation: {
        score: clampedScore,
        maxScore: 10,
        verdict: String(
          parsed?.verdict ||
            (clampedScore >= 8
              ? isEn ? 'Excellent' : 'Xuất sắc'
              : clampedScore >= 6.5
              ? isEn ? 'Good' : 'Khá tốt'
              : clampedScore >= 5
              ? isEn ? 'Pass' : 'Đạt yêu cầu'
              : isEn ? 'Needs Review' : 'Cần ôn tập thêm')
        ),
        summary: String(
          parsed?.summary ||
            (isEn ? 'AI grading completed for your submitted solution.' : 'AI đã hoàn thành chấm ảnh bài làm của bạn.')
        ),
        questionBreakdown: breakdown,
        strengths: Array.isArray(parsed?.strengths) ? parsed.strengths.map(String) : [],
        mistakes: Array.isArray(parsed?.mistakes) ? parsed.mistakes.map(String) : [],
        nextAdvice: String(
          parsed?.nextAdvice ||
            (isEn
              ? 'Ask follow-up questions below on any step you want explained more clearly.'
              : 'Hãy đặt câu hỏi ngay bên dưới để AI giải thích kỹ những phần em còn băn khoăn.')
        ),
        gradedAt: new Date().toISOString()
      }
    });
  } catch (err: any) {
    console.error('Error in /api/gemini/grade-exam-image:', err);
    return res.status(geminiErrorStatus(err)).json({
      error: extractCleanErrorMessage(err)
    });
  }
});

app.post('/api/gemini/exam-qa', async (req: Request, res: Response) => {
  try {
    const {
      subject = 'math',
      examTitle = '',
      questions = [],
      studentImages = [],
      evaluation = null,
      messages = [],
      language = 'vi'
    } = req.body || {};

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        error: language === 'en' ? 'Please enter your question.' : 'Vui lòng nhập câu hỏi cần AI giải đáp.'
      });
    }

    const ai = getGenAI();
    const isEn = language === 'en';
    const subjLabel =
      subject === 'physics'
        ? isEn ? 'Physics' : 'Vật lí'
        : subject === 'chemistry'
        ? isEn ? 'Chemistry' : 'Hóa học'
        : subject === 'biology'
        ? isEn ? 'Biology' : 'Sinh học'
        : subject === 'cs'
        ? isEn ? 'Computer Science' : 'Tin học'
        : isEn ? 'Mathematics' : 'Toán học';

    const safeQuestions = Array.isArray(questions) ? questions : [];
    const examContext = safeQuestions
      .map(
        (q: any, idx: number) =>
          `${q.number || `Q${idx + 1}`}: ${q.content}\nĐáp án chuẩn: ${q.solution}`
      )
      .join('\n\n');

    const evalContext = evaluation
      ? `KẾT QUẢ AI ĐÃ CHẤM: ${evaluation.score}/10 (${evaluation.verdict})\nNhận xét chung: ${evaluation.summary}\nChi tiết từng câu: ${(evaluation.questionBreakdown || [])
          .map((b: any) => `${b.questionNumber}: ${b.earned}/${b.max} (${b.status}) - ${b.comment}`)
          .join(' | ')}\nLỗi sai cần lưu ý: ${(evaluation.mistakes || []).join('; ')}`
      : '';

    const systemInstruction = isEn
      ? `You are a dedicated ${subjLabel} tutor helping a student understand every unclear part of the exam "${examTitle}" after grading.
Respond clearly, warmly, step-by-step in English, using KaTeX ($...$ or $$...$$) for every mathematical/physics expression. Reference the student's uploaded answer photo(s) and the grading feedback directly when relevant.

EXAM CONTEXT:
${examContext}

${evalContext}`
      : `Bạn là Gia sư chuyên sâu môn ${subjLabel}, đang giải đáp thắc mắc cho học sinh sau khi nộp bài và chấm điểm đề "${examTitle}".
Hãy giải thích cặn kẽ, sư phạm, từng bước một bằng Tiếng Việt. Mọi công thức Toán/Lí/Độ phức tạp viết chuẩn KaTeX ($...$ hoặc $$...$$, luôn dùng \\frac{a}{b}). Nếu học sinh hỏi vì sao bị trừ điểm hoặc chưa hiểu bước biến đổi nào trong ảnh bài làm hay đáp án chuẩn, hãy chỉ ra đúng dòng/bước đó và giảng rõ bản chất.

NỘI DUNG ĐỀ THI & ĐÁP ÁN:
${examContext}

${evalContext}`;

    const validImages = Array.isArray(studentImages)
      ? studentImages.filter((img: any) => img && typeof img.base64 === 'string' && img.base64.trim().length > 0).slice(0, 4)
      : [];

    const { history, lastMessageParts } = buildGeminiChatHistoryAndLastTurn(messages);

    const imageParts = validImages.map((img: any) => {
      const raw = String(img.base64);
      const mimeMatch = raw.match(/^data:([^;]+);base64,/);
      return {
        inlineData: {
          mimeType: img.mimeType || (mimeMatch ? mimeMatch[1] : 'image/jpeg'),
          data: raw.replace(/^data:[^;]+;base64,/, '')
        }
      };
    });

    // Attach the submitted student answer images to the earliest user turn so AI retains visual context
    if (imageParts.length > 0) {
      if (history.length > 0 && history[0].role === 'user') {
        history[0].parts = [...imageParts, ...history[0].parts];
      } else {
        lastMessageParts.unshift(...imageParts);
      }
    }

    const response = await callGeminiChatWithFallback({
      ai,
      history,
      lastMessageParts,
      systemInstruction,
      timeoutMs: 22000,
      label: 'exam-qa'
    });

    const reply = (response.text || '').trim();
    if (!reply) {
      throw new Error(isEn ? 'AI returned an empty reply. Please retry.' : 'AI chưa trả về phản hồi. Vui lòng thử lại.');
    }
    return res.json({ success: true, reply });
  } catch (err: any) {
    console.error('Error in /api/gemini/exam-qa:', err);
    return res.status(geminiErrorStatus(err)).json({
      error: extractCleanErrorMessage(err)
    });
  }
});

function normalizeJudgeOutputStr(s: string): string {
  return String(s || '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim()
    .split('\n')
    .map((line) => line.trimEnd())
    .filter((line) => line.length > 0)
    .join('\n');
}

function execPythonInTempDir(
  pyCode: string,
  inputData: string,
  ioMode: 'standard' | 'file',
  inputFileName?: string,
  outputFileName?: string,
  timeoutMs = 900
): Promise<{ ok: boolean; stdout: string }> {
  return new Promise((resolve) => {
    let tmpDir = '';
    try {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'syn-py-'));
      const scriptPath = path.join(tmpDir, 'sol.py');
      fs.writeFileSync(scriptPath, pyCode, 'utf8');

      const safeInName = inputFileName ? path.basename(inputFileName.trim()) : '';
      const safeOutName = outputFileName ? path.basename(outputFileName.trim()) : '';
      if (ioMode === 'file' && safeInName) {
        fs.writeFileSync(path.join(tmpDir, safeInName), inputData || '', 'utf8');
      }

      const child = execFile(
        'python3',
        ['-I', scriptPath],
        {
          cwd: tmpDir,
          timeout: timeoutMs,
          maxBuffer: 1024 * 1024
        },
        (error, stdout) => {
          let resultOut = String(stdout || '');
          if (!error && ioMode === 'file' && safeOutName) {
            const outPath = path.join(tmpDir, safeOutName);
            if (fs.existsSync(outPath)) {
              resultOut = fs.readFileSync(outPath, 'utf8');
            }
          }
          try {
            fs.rmSync(tmpDir, { recursive: true, force: true });
          } catch {
            // ignore cleanup errors
          }
          resolve({ ok: !error, stdout: resultOut.replace(/\n$/, '') });
        }
      );
      if (child.stdin) {
        child.stdin.write(inputData || '');
        child.stdin.end();
      }
    } catch {
      if (tmpDir) {
        try {
          fs.rmSync(tmpDir, { recursive: true, force: true });
        } catch {
          // ignore
        }
      }
      resolve({ ok: false, stdout: '' });
    }
  });
}

/**
 * API: Analyze problem from image (OCR) or raw text and synthesize verified test suite
 */
app.post('/api/gemini/analyze-problem', async (req: Request, res: Response) => {
  try {
    const {
      text,
      imageBase64,
      mimeType,
      userSamples,
      ioMode: reqIoMode,
      inputFileName: reqInputFileName,
      outputFileName: reqOutputFileName
    } = req.body;

    if (!text && !imageBase64) {
      return res.status(400).json({ error: 'Vui lòng cung cấp văn bản hoặc hình ảnh đề bài' });
    }

    const ai = getGenAI();
    const parts: any[] = [];

    if (imageBase64) {
      const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, '');
      parts.push({
        inlineData: {
          mimeType: mimeType || 'image/png',
          data: cleanBase64
        }
      });
    }

    const validUserSamples = Array.isArray(userSamples)
      ? userSamples.filter((s: any) => String(s?.input || '').trim() || String(s?.expectedOutput || '').trim())
      : [];

    const samplesContext =
      validUserSamples.length > 0
        ? `\nTest mẫu người dùng đã cung cấp (referencePython BẮT BUỘC phải chạy ra đúng kết quả này):\n${validUserSamples
            .slice(0, 4)
            .map((s: any, i: number) => `Sample #${i + 1}:\nInput:\n${s.input}\nExpected Output:\n${s.expectedOutput}`)
            .join('\n---\n')}`
        : '';

    const ioHint =
      reqIoMode === 'file'
        ? `\nCấu hình I/O người dùng chọn: Đọc/Ghi File (${reqInputFileName || 'INPUT.INP'} -> ${reqOutputFileName || 'OUTPUT.OUT'}).`
        : '';

    const promptText = `Phân tích đề bài lập trình (VNOI/ICPC), giải chính xác ở CẢ 2 CẤP ĐỘ và sinh bộ test theo bậc thang độ khó:
Quy tắc I/O:
- Chỉ đặt ioMode = "file" (kèm inputFileName, outputFileName) KHI VÀ CHỈ KHI đề bài yêu cầu rõ đọc/ghi file (.INP/.OUT, freopen, tên tệp). Mọi bài nhập xuất chuẩn mặc định ioMode = "standard", inputFileName = "", outputFileName = "".
- Bộ test & Code Mẫu 2 Cấp Độ:
  * sampleCases: 2 test cơ bản minh họa rõ đề.
  * hiddenCases: 6 test tăng dần độ khó: 2 "Cơ bản" -> 2 "Trung bình" -> 1 "Nâng cao" (trường hợp biên) -> 1 "Thử thách" (giá trị lớn / hiệu năng).
  * basicCpp & basicPython: Code CƠ BẢN (thuật toán tối giản, viết tuần tự dễ hiểu ngay trong main(), hạn chế tách nhiều hàm phụ hay kỹ thuật STL/DP phức tạp).
  * basicAnalysis: Giải thích ngắn 1-2 câu cách hoạt động và độ phức tạp của phiên bản Cơ bản.
  * referenceCpp & referencePython: Code NÂNG CAO / CHUYÊN tối ưu chuẩn thi HSG/VNOI (có thể dùng Quy hoạch động DP, Binary Search, STL, Fast I/O) kiểm chứng 100% đáp án.
  * solutionAnalysis: Giải thích ngắn 1-2 câu chiến lược tối ưu (DP / cấu trúc dữ liệu / Big-O) của phiên bản Nâng cao / Chuyên.${ioHint}${samplesContext}
${text ? `\nNội dung đề bài:\n${String(text).slice(0, 8000)}` : ''}`;

    parts.push({ text: promptText });

    const response = await callGeminiWithFallback({
      ai,
      contents: { parts },
      systemInstruction:
        'You are an elite Vietnamese competitive programming judge. Extract the exact problem specification and produce accurate sampleCases, 6 progressive hiddenCases, BOTH minimalist Basic solutions (basicCpp/basicPython) and optimal Advanced/DP solutions (referenceCpp/referencePython).',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          inputFormat: { type: Type.STRING },
          outputFormat: { type: Type.STRING },
          constraints: { type: Type.ARRAY, items: { type: Type.STRING } },
          ioMode: { type: Type.STRING },
          inputFileName: { type: Type.STRING },
          outputFileName: { type: Type.STRING },
          timeLimitEnabled: { type: Type.BOOLEAN },
          timeLimitMs: { type: Type.NUMBER, nullable: true },
          sampleCases: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                input: { type: Type.STRING },
                expectedOutput: { type: Type.STRING },
                explanation: { type: Type.STRING }
              },
              required: ['input', 'expectedOutput']
            }
          },
          hiddenCases: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                input: { type: Type.STRING },
                expectedOutput: { type: Type.STRING },
                difficulty: { type: Type.STRING }
              },
              required: ['input', 'expectedOutput', 'difficulty']
            }
          },
          basicCpp: { type: Type.STRING },
          basicPython: { type: Type.STRING },
          basicAnalysis: { type: Type.STRING },
          referenceCpp: { type: Type.STRING },
          referencePython: { type: Type.STRING },
          solutionAnalysis: { type: Type.STRING }
        },
        required: [
          'title',
          'description',
          'inputFormat',
          'outputFormat',
          'constraints',
          'ioMode',
          'sampleCases',
          'hiddenCases',
          'basicCpp',
          'basicPython',
          'referenceCpp',
          'referencePython'
        ]
      },
      thinkingLevel: ThinkingLevel.LOW,
      timeoutMs: 24000
    });

    const parsedData = safeParseGeminiJson<any>(response.text, null);
    if (!parsedData || !parsedData.title) {
      throw new Error('Không thể trích xuất dữ liệu JSON từ phản hồi AI');
    }

    const resolvedIoMode: 'standard' | 'file' =
      parsedData.ioMode === 'file' ? 'file' : 'standard';
    if (resolvedIoMode === 'standard') {
      parsedData.ioMode = 'standard';
      parsedData.inputFileName = '';
      parsedData.outputFileName = '';
    } else {
      parsedData.ioMode = 'file';
      parsedData.inputFileName = String(parsedData.inputFileName || reqInputFileName || 'INPUT.INP').trim();
      parsedData.outputFileName = String(parsedData.outputFileName || reqOutputFileName || 'OUTPUT.OUT').trim();
    }

    // Server-side CPython 3 verification: guarantee mathematically exact expectedOutput!
    let verifiedByPython = false;
    const pyRef = String(parsedData.referencePython || '').trim();
    if (pyRef) {
      let samplesPassed = true;
      if (validUserSamples.length > 0) {
        const sampleRuns = await Promise.all(
          validUserSamples.slice(0, 4).map((s: any) =>
            execPythonInTempDir(
              pyRef,
              String(s.input || ''),
              resolvedIoMode,
              parsedData.inputFileName,
              parsedData.outputFileName
            )
          )
        );
        samplesPassed = sampleRuns.every((run, idx) => {
          const exp = String(validUserSamples[idx]?.expectedOutput || '').trim();
          if (!run.ok) return false;
          if (!exp) return Boolean(run.stdout.trim());
          return normalizeJudgeOutputStr(run.stdout) === normalizeJudgeOutputStr(exp);
        });
      } else if (Array.isArray(parsedData.sampleCases) && parsedData.sampleCases.length > 0) {
        const aiSampleRuns = await Promise.all(
          parsedData.sampleCases.map((s: any) =>
            execPythonInTempDir(
              pyRef,
              String(s.input || ''),
              resolvedIoMode,
              parsedData.inputFileName,
              parsedData.outputFileName
            )
          )
        );
        if (aiSampleRuns.every((r) => r.ok && r.stdout.trim().length > 0)) {
          parsedData.sampleCases = parsedData.sampleCases.map((s: any, idx: number) => ({
            ...s,
            expectedOutput: aiSampleRuns[idx].stdout.trim()
          }));
        } else {
          samplesPassed = false;
        }
      }

      if (samplesPassed && Array.isArray(parsedData.hiddenCases) && parsedData.hiddenCases.length > 0) {
        const hiddenRuns = await Promise.all(
          parsedData.hiddenCases.map((hc: any) =>
            execPythonInTempDir(
              pyRef,
              String(hc.input || ''),
              resolvedIoMode,
              parsedData.inputFileName,
              parsedData.outputFileName
            )
          )
        );
        const allOk = hiddenRuns.every((r) => r.ok && r.stdout.trim().length > 0);
        if (allOk) {
          parsedData.hiddenCases = parsedData.hiddenCases.map((hc: any, idx: number) => ({
            ...hc,
            expectedOutput: hiddenRuns[idx].stdout.trim()
          }));
          verifiedByPython = true;
        }
      }
    }

    return res.json({
      success: true,
      verifiedByPython,
      problem: {
        id: `CUSTOM_${Date.now()}`,
        ...parsedData
      }
    });
  } catch (err: any) {
    console.error('Error analyzing problem with Gemini:', err);
    return res.status(geminiErrorStatus(err)).json({
      error: extractCleanErrorMessage(err),
      fallback: true
    });
  }
});

/**
 * API: Run / Judge code with Gemini verification for complex languages
 */
app.post('/api/gemini/run-code', async (req: Request, res: Response) => {
  try {
    const {
      code,
      language,
      input,
      problemDesc,
      ioMode = 'standard',
      inputFileName = 'INPUT.INP',
      outputFileName = 'OUTPUT.OUT',
      timeLimitEnabled = true,
      timeLimitMs = 1000
    } = req.body;

    if (!code) {
      return res.status(400).json({ error: 'Code không được để trống' });
    }

    const tlConstraintText =
      timeLimitEnabled === false
        ? 'KHÔNG giới hạn thời gian (Unlimited Time Limit - không đánh lỗi TLE trừ vòng lặp vô tận thực sự).'
        : `Giới hạn thời gian (Time Limit / TLE): ${timeLimitMs || 1000}ms. Nếu chương trình có vòng lặp vô tận hoặc độ phức tạp không thể chạy xong trong ${timeLimitMs || 1000}ms với dữ liệu đầu vào này, bắt buộc trả về isError: true và stderr bắt đầu bằng "Time Limit Exceeded (TLE): ...".`;

    const ioConstraintText =
      ioMode === 'file'
        ? `CHẾ ĐỘ ĐỌC/GHI FILE BẮT BUỘC: Dữ liệu đầu vào chỉ nằm trong file "${inputFileName}" và kết quả bắt buộc phải được ghi vào file "${outputFileName}" (stdin trống). Nếu mã nguồn chỉ đọc/ghi stdin/stdout thường (cin/cout/input()/print() mà không dùng freopen/ifstream/ofstream/fopen/open("${inputFileName}")/open("${outputFileName}")) hoặc mở sai tên file, bắt buộc trả về isError: true và stderr bắt đầu bằng "Lỗi Đọc/Ghi File: ...".`
        : `CHẾ ĐỘ ĐỌC/GHI CHUẨN (stdin/stdout): Không có file .INP/.OUT nào được gắn (ngoại trừ khối #ifndef ONLINE_JUDGE). Nếu mã nguồn cố mở file bên ngoài để đọc/ghi thay vì stdin/stdout, trả về isError: true và stderr bắt đầu bằng "Lỗi Đọc/Ghi File: ...".`;

    const ai = getGenAI();
    const prompt = `
Bạn là trình thông dịch & thực thi mã nguồn ${language === 'cpp' ? 'C++20' : 'Python 3'}.
Dưới đây là mã nguồn của thí sinh:
\`\`\`${language}
${code}
\`\`\`

Dữ liệu đầu vào (${ioMode === 'file' ? `nội dung file ${inputFileName}` : 'stdin'}):
\`\`\`
${input || ''}
\`\`\`

Quy tắc thực thi bắt buộc:
- ${ioConstraintText}
- ${tlConstraintText}

Yêu cầu bài toán (nếu có):
${problemDesc || 'Chạy đúng theo luồng I/O của mã nguồn'}

Hãy mô phỏng việc biên dịch và chạy chương trình trên với dữ liệu đã cho:
1. Nếu mã có lỗi cú pháp, vi phạm chế độ Đọc/Ghi File vs Chuẩn, TLE, hoặc runtime error, trả về isError: true và stderr rõ ràng.
2. Nếu mã chạy bình thường, tính toán chính xác ${ioMode === 'file' ? `nội dung ghi vào file ${outputFileName}` : 'stdout'} (chỉ in nội dung đầu ra thuần, không kèm chú thích hay markdown).
Trả về JSON định dạng: { "stdout": string, "stderr": string, "isError": boolean, "runtimeMs": number }
`;

    const response = await callGeminiWithFallback({
      ai,
      contents: prompt,
      responseMimeType: 'application/json',
      thinkingLevel: ThinkingLevel.LOW,
      timeoutMs: 14000
    });

    const result = safeParseGeminiJson<any>(response.text, {
      stdout: '',
      stderr: 'Không thể phân tích kết quả thực thi từ AI.',
      isError: true,
      runtimeMs: 0
    });
    return res.json(result);
  } catch (err: any) {
    console.error('Error running code via Gemini:', err);
    return res.status(geminiErrorStatus(err)).json({ error: extractCleanErrorMessage(err) });
  }
});

/**
 * API: Analyze failed tests & mistakes in student code using AI, explain clearly and provide simple sample code
 */
app.post('/api/gemini/analyze-code-mistake', async (req: Request, res: Response) => {
  try {
    const {
      problemTitle = 'Bài toán lập trình',
      problemDescription = '',
      inputFormat = '',
      outputFormat = '',
      language = 'cpp',
      userCode = '',
      score = 0,
      failedTests = []
    } = req.body;

    if (!userCode || !String(userCode).trim()) {
      return res.status(400).json({ error: 'Vui lòng cung cấp mã nguồn để AI phân tích.' });
    }

    const ai = getGenAI();
    const langName = language === 'python' ? 'Python 3' : 'C++17/20';

    const failedBlock = Array.isArray(failedTests) && failedTests.length > 0
      ? failedTests
          .slice(0, 5)
          .map(
            (ft: any, i: number) =>
              `Test sai #${ft.index ?? i + 1} (${ft.status || 'Wrong Answer'}):\n` +
              `- Input:\n${String(ft.input ?? '').slice(0, 400)}\n` +
              `- Đáp án đúng (Expected):\n${String(ft.expected ?? '').slice(0, 300)}\n` +
              `- Output của bạn (Actual):\n${String(ft.actual ?? '').slice(0, 300)}`
          )
          .join('\n\n')
      : 'Người dùng muốn đánh giá logic và tối ưu mã nguồn.';

    const prompt = `
Bạn là Gia sư Lập trình & Giám khảo Tin học (VNOI / HSG).
Học sinh vừa nộp bài cho đề: "${problemTitle}" (Điểm: ${score}/100, Ngôn ngữ: ${langName}).

Mô tả đề bài:
${String(problemDescription).slice(0, 2000)}
${inputFormat ? `\nInput Format: ${inputFormat}` : ''}
${outputFormat ? `\nOutput Format: ${outputFormat}` : ''}

Mã nguồn của học sinh (${langName}):
\`\`\`${language}
${String(userCode).slice(0, 5000)}
\`\`\`

Các test bị sai / lỗi thực thi:
${failedBlock}

Yêu cầu phân tích:
1. Chỉ rõ chỗ sai / nguyên nhân gây ra lỗi hoặc sai đáp án (ví dụ: sai logic, thiếu xử lý biên, tràn số int -> long long, sai vòng lặp, đọc sai input, lỗi cú pháp...).
2. Giải thích thật dễ hiểu cho học sinh biết vì sao code hiện tại tạo ra Output như trên thay vì Expected.
3. Đưa ra **simpleSampleCode** (Phiên bản CƠ BẢN - TỐI GIẢN): Thuật toán đơn giản, trực tiếp, hạn chế tối đa tách nhiều hàm phức tạp hoặc kỹ thuật nâng cao (viết tuần tự dễ hiểu ngay trong main() hoặc rất ít câu lệnh), chạy đúng các test cơ bản và dễ nắm bắt nhất cho người mới học, bằng ${langName}.
4. Viết **simpleCodeExplanation** giải thích ngắn gọn cách hoạt động của code Cơ bản đó và **complexityNote** nêu độ phức tạp.
5. Đưa ra **advancedSampleCode** (Phiên bản NÂNG CAO / CHUYÊN): Thuật toán tối ưu chuẩn HSG / Chuyên Tin (có thể sử dụng Quy hoạch động DP, cấu trúc dữ liệu STL, chia để trị, tối ưu bộ nhớ/thời gian, Fast I/O) đạt 100/100 mọi test lớn, bằng ${langName}.
6. Viết **advancedCodeExplanation** giải thích chiến lược tối ưu (ví dụ công thức DP / độ phức tạp) và **advancedComplexityNote** nêu rõ Time/Space tối ưu.
`;

    const response = await callGeminiWithFallback({
      ai,
      contents: prompt,
      systemInstruction:
        'You are a patient Vietnamese competitive programming mentor. Diagnose exact mistakes in the student code against failed tests, provide BOTH a minimalist Basic solution and an optimized Advanced/DP solution, and output clean JSON strictly following the schema.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          mistakes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                location: { type: Type.STRING },
                issue: { type: Type.STRING },
                explanation: { type: Type.STRING },
                fixHint: { type: Type.STRING }
              },
              required: ['location', 'issue', 'explanation', 'fixHint']
            }
          },
          simpleSampleCode: { type: Type.STRING },
          simpleCodeExplanation: { type: Type.STRING },
          complexityNote: { type: Type.STRING },
          advancedSampleCode: { type: Type.STRING },
          advancedCodeExplanation: { type: Type.STRING },
          advancedComplexityNote: { type: Type.STRING }
        },
        required: [
          'summary',
          'mistakes',
          'simpleSampleCode',
          'simpleCodeExplanation',
          'complexityNote',
          'advancedSampleCode',
          'advancedCodeExplanation',
          'advancedComplexityNote'
        ]
      },
      thinkingLevel: ThinkingLevel.LOW,
      timeoutMs: 26000
    });

    const analysis = safeParseGeminiJson<any>(response.text, null);
    if (!analysis || !analysis.summary) {
      throw new Error('Không thể phân tích cấu trúc phản hồi từ AI.');
    }

    return res.json({ success: true, analysis });
  } catch (err: any) {
    console.error('Error analyzing code mistake with Gemini:', err);
    return res.status(geminiErrorStatus(err)).json({ error: extractCleanErrorMessage(err) });
  }
});

// =====================================================================
// GEMINI AI: GRADE PER-SECTION MINI ESSAY (0 - 10 SCALE)
// =====================================================================
app.post('/api/gemini/grade-mini-essay', async (req: Request, res: Response) => {
  try {
    const {
      subject = 'math',
      lessonTitle = '',
      stepTitle = '',
      question = '',
      rubricChecklist = [],
      sampleAnswer = '',
      studentAnswer = '',
      language = 'vi'
    } = req.body || {};

    if (!String(studentAnswer).trim()) {
      return res.status(400).json({ error: 'Vui lòng nhập câu trả lời tự luận trước khi chấm.' });
    }

    const ai = getGenAI();
    const isEn = language === 'en';
    const subjLabel =
      subject === 'physics'
        ? isEn ? 'Physics' : 'Vật lí'
        : subject === 'chemistry'
        ? isEn ? 'Chemistry' : 'Hóa học'
        : subject === 'biology'
        ? isEn ? 'Biology' : 'Sinh học'
        : subject === 'cs'
        ? isEn ? 'Computer Science' : 'Tin học'
        : isEn ? 'Mathematics' : 'Toán học';

    const prompt = isEn
      ? `You are a ${subjLabel} teacher grading a student's short essay response (0 to 10 points) for lesson "${lessonTitle}", section "${stepTitle}".
Question: ${question}
Rubric checklist: ${(rubricChecklist || []).join('; ')}
Reference answer: ${sampleAnswer}
Student answer: ${studentAnswer}

Grade fairly from 0 to 10 (integers or halves). Identify specific strengths, mistakes/missing conditions, and concise bulleted feedback separated by newlines (never one long wall of text). Use KaTeX ($...$) for formulas.`
      : `Bạn là giáo viên ${subjLabel} chấm một câu tự luận ngắn (thang điểm 0 đến 10) thuộc bài "${lessonTitle}", phần "${stepTitle}".
ĐỀ BÀI: ${question}
TIÊU CHÍ CHẤM: ${(rubricChecklist || []).map((r: string, i: number) => `${i + 1}. ${r}`).join(' | ')}
ĐÁP ÁN THAM KHẢO: ${sampleAnswer}
BÀI LÀM HỌC SINH: ${studentAnswer}

Hãy chấm điểm chính xác từ 0 đến 10 (có thể dùng 0.5 điểm), chỉ ra điểm làm đúng, lỗi sai hoặc ý còn thiếu (như thiếu điều kiện, sai đơn vị, nhầm dấu), và nhận xét ngắn gọn tách thành các gạch đầu dòng xuống dòng dễ đọc (không viết gộp thành 1 đoạn dài). Công thức viết chuẩn KaTeX ($...$).`;

    const response = await callGeminiWithFallback({
      ai,
      contents: prompt,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.NUMBER },
          isCorrectDirection: { type: Type.BOOLEAN },
          strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
          mistakes: { type: Type.ARRAY, items: { type: Type.STRING } },
          feedback: { type: Type.STRING }
        }
      },
      thinkingLevel: ThinkingLevel.LOW,
      timeoutMs: 18000
    });

    const parsed = safeParseGeminiJson<any>(response.text, null);
    if (!parsed || typeof parsed.score === 'undefined') {
      throw new Error('Gemini chưa trả về điểm chấm hợp lệ. Vui lòng bấm chấm lại.');
    }

    const rawScore = Number(parsed.score ?? 0);
    const clampedScore = Math.max(0, Math.min(10, Math.round(rawScore * 2) / 2));

    return res.json({
      success: true,
      evaluation: {
        score: clampedScore,
        maxScore: 10,
        isCorrectDirection: Boolean(parsed.isCorrectDirection ?? clampedScore >= 5),
        strengths: Array.isArray(parsed.strengths) ? parsed.strengths.map(String) : [],
        mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes.map(String) : [],
        feedback: String(parsed.feedback || 'Đã hoàn thành chấm câu tự luận ngắn.'),
        gradedBy: 'ai'
      }
    });
  } catch (err: any) {
    console.error('Error in /api/gemini/grade-mini-essay:', err);
    return res.status(geminiErrorStatus(err)).json({
      error: extractCleanErrorMessage(err)
    });
  }
});

// =====================================================================
// GEMINI AI: GENERATE FRESH 2 MCQ + 1 MINI ESSAY FOR A SPECIFIC SECTION
// =====================================================================
app.post('/api/gemini/generate-step-quiz', async (req: Request, res: Response) => {
  try {
    const {
      subject = 'math',
      lessonTitle = '',
      stepTitle = '',
      conceptSection = '',
      primaryFormula = '',
      deepDiveSection = '',
      language = 'vi'
    } = req.body || {};

    const ai = getGenAI();
    const isEn = language === 'en';
    const subjLabel =
      subject === 'physics'
        ? 'Vật lí'
        : subject === 'chemistry'
        ? 'Hóa học'
        : subject === 'biology'
        ? 'Sinh học'
        : subject === 'cs'
        ? 'Tin học & Thuật toán'
        : 'Toán học';

    const systemInstruction = isEn
      ? `You are an expert STEM teacher. Output ONLY valid JSON matching:
{
  "miniQuiz": [
    {
      "id": "mcq1",
      "question": "Question text with KaTeX ($...$)",
      "options": ["A. Full option 1", "B. Full option 2", "C. Full option 3", "D. Full option 4"],
      "correctIndex": 0..3,
      "explanation": "Clear step-by-step explanation"
    }
  ],
  "miniEssay": {
    "id": "essay1",
    "question": "Short 3-5 line conceptual/calculation prompt",
    "hint": "Concise hint",
    "rubricChecklist": ["Criterion 1", "Criterion 2", "Criterion 3"],
    "sampleAnswer": "Concise reference solution"
  }
}
CRITICAL: miniQuiz MUST have exactly 2 distinct questions, each with 4 full non-empty options (never bare "A"/"B"/"C"/"D").`
      : `Bạn là giáo viên chuyên môn Toán - Lí - Tin. CHỈ trả về JSON hợp lệ theo cấu trúc:
{
  "miniQuiz": [
    {
      "id": "mcq1",
      "question": "Nội dung câu hỏi (KaTeX $...$)",
      "options": ["A. Nội dung đầy đủ 1", "B. Nội dung đầy đủ 2", "C. Nội dung đầy đủ 3", "D. Nội dung đầy đủ 4"],
      "correctIndex": 0..3,
      "explanation": "Giải thích chi tiết"
    }
  ],
  "miniEssay": {
    "id": "essay1",
    "question": "Câu hỏi tự luận ngắn 3-5 dòng",
    "hint": "Gợi ý ngắn",
    "rubricChecklist": ["Tiêu chí 1", "Tiêu chí 2", "Tiêu chí 3"],
    "sampleAnswer": "Lời giải mẫu ngắn gọn"
  }
}
QUY TẮC: miniQuiz PHẢI gồm đúng 2 câu hỏi khác nhau, mỗi câu có 4 phương án đầy đủ nội dung (TUYỆT ĐỐI không chỉ ghi A/B/C/D).`;

    const prompt = isEn
      ? `Create a focused micro-assessment for ${subject} lesson "${lessonTitle}", section "${stepTitle}".
Concept: ${conceptSection}
Formula: ${primaryFormula}
Deep dive: ${deepDiveSection}
Return EXACTLY 2 MCQs (1 conceptual/condition check, 1 formula application) + 1 miniEssay. Format math/physics in KaTeX ($...$).`
      : `Hãy tạo bộ kiểm tra kiến thức cho phần sau của môn ${subjLabel}:
Bài học: ${lessonTitle}
Phần: ${stepTitle}
Khái niệm: ${conceptSection}
Công thức: ${primaryFormula}
Giải thích sâu: ${deepDiveSection}
Trả về ĐÚNG 2 câu trắc nghiệm (câu 1 kiểm tra bản chất/điều kiện, câu 2 vận dụng công thức/bài toán cụ thể) + 1 câu tự luận ngắn. Công thức viết chuẩn KaTeX ($...$, luôn dùng \\frac{a}{b}).`;

    let parsed: any = {};
    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await callGeminiWithFallback({
        ai,
        contents: prompt,
        systemInstruction,
        responseMimeType: 'application/json',
        thinkingLevel: ThinkingLevel.LOW,
        timeoutMs: 18000
      });

      parsed = safeParseGeminiJson<any>(response.text, {});
      const valid =
        Array.isArray(parsed?.miniQuiz) &&
        parsed.miniQuiz.length >= 2 &&
        parsed.miniQuiz.slice(0, 2).every((q: any) => !hasDegenerateQuizOptions(q?.options)) &&
        Boolean(parsed?.miniEssay?.question);
      if (valid) break;
    }

    if (
      !Array.isArray(parsed?.miniQuiz) ||
      parsed.miniQuiz.length < 2 ||
      parsed.miniQuiz.slice(0, 2).some((q: any) => hasDegenerateQuizOptions(q?.options)) ||
      !parsed?.miniEssay?.question
    ) {
      throw new Error('Gemini chưa tạo đủ 2 câu trắc nghiệm + 1 tự luận hợp lệ. Vui lòng thử lại.');
    }

    return res.json({
      success: true,
      miniQuiz: parsed.miniQuiz.slice(0, 2).map((q: any, idx: number) => ({
        id: String(q.id || `ai_mcq_${Date.now()}_${idx}`),
        question: String(q.question || ''),
        options: q.options.map((o: any) => String(o || '').trim()).slice(0, 4),
        correctIndex: Math.max(0, Math.min(3, Number(q.correctIndex ?? 0))),
        explanation: String(q.explanation || '')
      })),
      miniEssay: {
        id: String(parsed.miniEssay.id || `ai_essay_${Date.now()}`),
        question: String(parsed.miniEssay.question || ''),
        hint: String(parsed.miniEssay.hint || ''),
        rubricChecklist: Array.isArray(parsed.miniEssay.rubricChecklist)
          ? parsed.miniEssay.rubricChecklist.map(String)
          : [],
        sampleAnswer: String(parsed.miniEssay.sampleAnswer || '')
      }
    });
  } catch (err: any) {
    console.error('Error in /api/gemini/generate-step-quiz:', err);
    return res.status(geminiErrorStatus(err)).json({
      error: extractCleanErrorMessage(err)
    });
  }
});

// =====================================================================
// GEMINI AI: ANALYZE SAVED LESSON RESULTS & RECOMMEND ROADMAP
// =====================================================================
app.post('/api/gemini/analyze-lesson-progress', async (req: Request, res: Response) => {
  const {
    subject = 'math',
    grade = '',
    lessonTitle = '',
    stepsSummary = [],
    language = 'vi'
  } = req.body || {};

  const subj: 'math' | 'physics' | 'chemistry' | 'biology' | 'cs' =
    subject === 'physics' || subject === 'chemistry' || subject === 'biology' || subject === 'cs'
      ? subject
      : 'math';
  const isEn = language === 'en';
  const safeSummary = Array.isArray(stepsSummary) ? stepsSummary : [];

  try {
    const ai = getGenAI();
    const transcript = safeSummary
      .map(
        (s: any) =>
          `- Phần ${Number(s.stepIndex) + 1}: "${s.stepTitle}" | TN: ${s.mcqCorrect}/${s.mcqTotal} đúng | Tự luận nhỏ: ${
            typeof s.essayScore === 'number' ? `${s.essayScore}/10` : 'Chưa chấm'
          }${s.essayMistakes?.length ? ` | Lỗi tự luận: ${s.essayMistakes.join('; ')}` : ''}${
            s.wrongMcqTopics?.length ? ` | Câu TN sai: ${s.wrongMcqTopics.join('; ')}` : ''
          }`
      )
      .join('\n');

    const systemInstruction = isEn
      ? `You are a STEM learning analytics advisor. Output ONLY valid JSON matching:
{
  "overallMastery": 0..100,
  "readinessLevel": "short status string",
  "summaryFeedback": "2-3 sentences diagnosing mastery and root gaps",
  "strongPoints": ["strength 1", "strength 2"],
  "weakPoints": ["gap 1", "gap 2"],
  "recommendedRoadmap": [
    {
      "step": 1,
      "title": "short action title",
      "action": "concrete instruction",
      "targetType": "review_step",
      "stepIndex": 0
    }
  ]
}
CRITICAL: recommendedRoadmap must have 3-4 steps. targetType MUST be one of: "review_step", "sim_2d", "sim_3d", "ai_tutor", "next_lesson", "exams", "arena". Include numeric 0-based "stepIndex" when targetType is "review_step". Format math/physics in KaTeX ($...$).`
      : `Bạn là chuyên gia phân tích kết quả học tập STEM. CHỈ trả về JSON hợp lệ theo cấu trúc:
{
  "overallMastery": 0..100,
  "readinessLevel": "nhận định ngắn gọn trạng thái sẵn sàng",
  "summaryFeedback": "2-3 câu phân tích điểm làm được, lỗ hổng tư duy/công thức và định hướng cải thiện",
  "strongPoints": ["điểm mạnh 1", "điểm mạnh 2"],
  "weakPoints": ["điểm yếu/cần ôn 1", "điểm yếu 2"],
  "recommendedRoadmap": [
    {
      "step": 1,
      "title": "tiêu đề hành động ngắn gọn",
      "action": "hướng dẫn cụ thể bước tiếp theo",
      "targetType": "review_step",
      "stepIndex": 0
    }
  ]
}
QUY TẮC: recommendedRoadmap gồm 3-4 bước theo thứ tự ưu tiên. targetType CHỈ chọn trong: "review_step", "sim_2d", "sim_3d", "ai_tutor", "next_lesson", "exams", "arena". Nếu targetType là "review_step" thì kèm "stepIndex" (chỉ số 0-based). Công thức dùng KaTeX ($...$).`;

    const prompt = isEn
      ? `Analyze the student's per-section results in lesson "${lessonTitle}" (${subj}, ${grade}) and recommend a concrete next-step learning roadmap.
Results:
${transcript}`
      : `Phân tích kết quả học tập chi tiết theo từng phần của học sinh trong bài "${lessonTitle}" (Môn: ${subj}, Trình độ: ${grade}) và đề xuất lộ trình học tiếp theo thật hợp lý.
Dữ liệu làm bài từng phần:
${transcript}`;

    let parsed: any = {};
    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await callGeminiWithFallback({
        ai,
        contents: prompt,
        systemInstruction,
        responseMimeType: 'application/json',
        thinkingLevel: ThinkingLevel.LOW,
        timeoutMs: 18000
      });

      parsed = safeParseGeminiJson<any>(response.text, {});
      if (Array.isArray(parsed?.recommendedRoadmap) && parsed.recommendedRoadmap.length > 0) break;
    }

    const validTargets = new Set(['review_step', 'sim_2d', 'sim_3d', 'ai_tutor', 'next_lesson', 'exams', 'arena']);
    if (!Array.isArray(parsed?.recommendedRoadmap) || parsed.recommendedRoadmap.length === 0) {
      throw new Error('Gemini chưa tạo được phân tích lộ trình. Vui lòng thử lại.');
    }

    return res.json({
      success: true,
      analysis: {
        overallMastery: Math.max(0, Math.min(100, Math.round(Number(parsed.overallMastery ?? 0)))),
        readinessLevel: String(parsed.readinessLevel || 'Đã phân tích xong'),
        summaryFeedback: String(parsed.summaryFeedback || ''),
        strongPoints: Array.isArray(parsed.strongPoints) ? parsed.strongPoints.map(String) : [],
        weakPoints: Array.isArray(parsed.weakPoints) ? parsed.weakPoints.map(String) : [],
        recommendedRoadmap: parsed.recommendedRoadmap.slice(0, 5).map((r: any, idx: number) => ({
          step: Number(r.step || idx + 1),
          title: String(r.title || ''),
          action: String(r.action || ''),
          targetType: validTargets.has(r.targetType) ? r.targetType : 'review_step',
          ...(typeof r.stepIndex === 'number' ? { stepIndex: Math.max(0, r.stepIndex) } : {})
        })),
        analyzedAt: new Date().toISOString()
      }
    });
  } catch (err: any) {
    console.error('Error in /api/gemini/analyze-lesson-progress:', err);
    return res.status(geminiErrorStatus(err)).json({
      error: extractCleanErrorMessage(err)
    });
  }
});

// =====================================================================
// SPATIAL 3D STUDIO: PERSISTENT "SÁNG TẠO TỰ DO" & AI MODEL SYNTHESIZER
// =====================================================================
const CUSTOM_MODELS_DB_PATH = path.resolve(process.cwd(), '.custom_models_db.json');
const ALLOWED_PRIMITIVES = new Set([
  'box',
  'sphere',
  'cylinder',
  'cone',
  'torus',
  'octahedron',
  'dodecahedron',
  'icosahedron',
  'ring',
  'capsule',
  'prism',
  'lathe_vase',
  'lathe_dome',
  'lathe_nozzle',
  'rounded_box',
  'extrude_fin',
  'tube_arch',
  'frustum',
  'chamfer_hex',
  'stepped_collar'
]);
const ALLOWED_MATERIAL_KINDS = new Set([
  'brushed_metal',
  'anodized',
  'glossy_paint',
  'glass',
  'rubber_matte',
  'ceramic',
  'copper_coil',
  'neon_emissive',
  'wood'
]);
const ALLOWED_DETAIL_STYLES = new Set([
  'none',
  'bezel_rings',
  'fins_radial',
  'ribs',
  'fasteners',
  'vents',
  'core_glow',
  'dual_band',
  'optics_lens',
  'knurled_grip',
  'circuit_trim'
]);
const ALLOWED_ROLES = new Set(['primary', 'secondary', 'highlight', 'glow']);
const ALLOWED_ANIMS = new Set(['none', 'spin_y', 'spin_x', 'spin_z', 'pulse', 'bob_y', 'orbit_y']);

interface CustomModelsDb {
  models: any[];
}

function loadCustomModelsDb(): CustomModelsDb {
  try {
    if (fs.existsSync(CUSTOM_MODELS_DB_PATH)) {
      const raw = fs.readFileSync(CUSTOM_MODELS_DB_PATH, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.models)) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Could not read .custom_models_db.json, initializing clean store:', err);
  }
  return { models: [] };
}

function saveCustomModelsDb(data: CustomModelsDb) {
  try {
    fs.writeFileSync(CUSTOM_MODELS_DB_PATH, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to persist .custom_models_db.json:', err);
  }
}

function clampNum(v: any, min: number, max: number, fallback: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeCustomModel(
  raw: any,
  sourceMeta: { ideaText: string; hasImage?: boolean; fileName?: string; scanMode?: string }
): any {
  const rawParts = Array.isArray(raw?.parts) ? raw.parts.slice(0, 16) : [];
  const sanitizedParts = rawParts.map((p: any, idx: number) => {
    const px = clampNum(p?.pos?.[0], -3.2, 3.2, 0);
    const py = clampNum(p?.pos?.[1], 0.25, 4.0, 1.3 + idx * 0.22);
    const pz = clampNum(p?.pos?.[2], -3.2, 3.2, 0);

    let ex = clampNum(p?.explodeDir?.[0], -2.0, 2.0, Math.cos(idx * 1.4) * 1.1);
    let ey = clampNum(p?.explodeDir?.[1], -1.2, 2.0, 0.45);
    let ez = clampNum(p?.explodeDir?.[2], -2.0, 2.0, Math.sin(idx * 1.4) * 1.1);
    if (Math.hypot(ex, ey, ez) < 0.35) {
      ex = Math.cos(idx * 1.5) * 1.2;
      ey = 0.65;
      ez = Math.sin(idx * 1.5) * 1.2;
    }

    const rawHex = typeof p?.customHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(p.customHex) ? p.customHex : undefined;
    const rawSecHex =
      typeof p?.secondaryHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(p.secondaryHex) ? p.secondaryHex : undefined;

    return {
      id: String(p?.id || `part_${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '_'),
      nameVi: String(p?.nameVi || `Cấu kiện ${idx + 1}`),
      nameEn: String(p?.nameEn || `Component ${idx + 1}`),
      badgeVi: String(p?.badgeVi || `PHẦN ${idx + 1}`).slice(0, 18),
      badgeEn: String(p?.badgeEn || `PART ${idx + 1}`).slice(0, 18),
      introVi: String(p?.introVi || 'Bộ phận cấu thành được Syn AI tổng hợp theo thiết kế.'),
      introEn: String(p?.introEn || 'Structural module synthesized by Syn AI.'),
      functionVi: String(p?.functionVi || 'Đóng vai trò liên kết cơ học hoặc truyền năng lượng trong mô hình.'),
      functionEn: String(p?.functionEn || 'Supports structural stability and motion transmission.'),
      specFormula: p?.specFormula ? String(p.specFormula).slice(0, 64) : undefined,
      primitive: ALLOWED_PRIMITIVES.has(p?.primitive) ? p.primitive : 'rounded_box',
      colorRole: ALLOWED_ROLES.has(p?.colorRole) ? p.colorRole : idx % 2 === 0 ? 'primary' : 'secondary',
      ...(rawHex ? { customHex: rawHex } : {}),
      ...(rawSecHex ? { secondaryHex: rawSecHex } : {}),
      ...(ALLOWED_MATERIAL_KINDS.has(p?.materialKind) ? { materialKind: p.materialKind } : {}),
      ...(ALLOWED_DETAIL_STYLES.has(p?.detailStyle) ? { detailStyle: p.detailStyle } : {}),
      ...(typeof p?.metalness === 'number' ? { metalness: clampNum(p.metalness, 0, 1, 0.25) } : {}),
      ...(typeof p?.roughness === 'number' ? { roughness: clampNum(p.roughness, 0.04, 1, 0.32) } : {}),
      ...(typeof p?.opacity === 'number' ? { opacity: clampNum(p.opacity, 0.15, 1, 1) } : {}),
      ...(Array.isArray(p?.dimensionsCm) && p.dimensionsCm.length === 3
        ? {
            dimensionsCm: [
              clampNum(p.dimensionsCm[0], 0.5, 500, 10),
              clampNum(p.dimensionsCm[1], 0.5, 500, 10),
              clampNum(p.dimensionsCm[2], 0.5, 500, 10)
            ]
          }
        : {}),
      pos: [px, py, pz],
      rot: [
        clampNum(p?.rot?.[0], -6.28, 6.28, 0),
        clampNum(p?.rot?.[1], -6.28, 6.28, 0),
        clampNum(p?.rot?.[2], -6.28, 6.28, 0)
      ],
      scale: [
        clampNum(p?.scale?.[0], 0.15, 3.2, 0.85),
        clampNum(p?.scale?.[1], 0.15, 3.2, 0.85),
        clampNum(p?.scale?.[2], 0.15, 3.2, 0.85)
      ],
      explodeDir: [ex, ey, ez],
      addEdges: Boolean(p?.addEdges ?? (idx === 0)),
      anim: {
        type: ALLOWED_ANIMS.has(p?.anim?.type) ? p.anim.type : 'none',
        speed: clampNum(p?.anim?.speed, 0.1, 4.5, 1.0),
        amplitude: clampNum(p?.anim?.amplitude, 0.05, 1.0, 0.25)
      }
    };
  });

  while (sanitizedParts.length < 4) {
    const idx = sanitizedParts.length;
    sanitizedParts.push({
      id: `core_module_${idx + 1}`,
      nameVi: `Cụm Cấu Trúc #${idx + 1}`,
      nameEn: `Core Module #${idx + 1}`,
      badgeVi: `MÔ-ĐUN ${idx + 1}`,
      badgeEn: `MOD ${idx + 1}`,
      introVi: 'Khối cấu trúc bổ trợ giúp hoàn thiện tỷ lệ và cân bằng không gian 3D.',
      introEn: 'Supporting structural module balancing the 3D assembly.',
      functionVi: 'Kết nối và truyền lực giữa các cụm bộ phận chính.',
      functionEn: 'Connects and stabilizes primary structural modules.',
      primitive: idx === 0 ? 'lathe_dome' : idx === 1 ? 'sphere' : 'torus',
      colorRole: idx % 2 === 0 ? 'primary' : 'glow',
      materialKind: idx === 0 ? 'anodized' : 'brushed_metal',
      detailStyle: idx === 0 ? 'bezel_rings' : 'none',
      pos: [0, 0.9 + idx * 0.55, 0],
      rot: [0, 0, 0],
      scale: [0.9, 0.65, 0.9],
      explodeDir: [Math.cos(idx * 1.5) * 1.2, 0.5, Math.sin(idx * 1.5) * 1.2],
      addEdges: false,
      anim: { type: idx === 2 ? 'spin_y' : 'none', speed: 1.0, amplitude: 0.2 }
    });
  }

  return {
    id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    titleVi: String(raw?.titleVi || sourceMeta.ideaText.slice(0, 46) || 'Mô Hình Sáng Tạo AI'),
    titleEn: String(raw?.titleEn || sourceMeta.ideaText.slice(0, 46) || 'AI Custom 3D Model'),
    badge: String(raw?.badge || (sourceMeta.scanMode === 'real_world_camera' ? 'QUÉT THỰC TẾ' : 'SÁNG TẠO AI')).toUpperCase().slice(0, 16),
    formula: String(raw?.formula || 'Σ F = m·a · V = ∫ dV').slice(0, 80),
    descVi: String(raw?.descVi || `Mô hình 3D do Syn AI thiết kế từ ý tưởng: ${sourceMeta.ideaText.slice(0, 120)}`),
    descEn: String(raw?.descEn || `Interactive 3D assembly synthesized from: ${sourceMeta.ideaText.slice(0, 120)}`),
    sourceIdea: sourceMeta.ideaText.slice(0, 500),
    sourceType: sourceMeta.scanMode === 'real_world_camera' ? 'real_world_camera' : 'ai_idea',
    detectedObjectVi: raw?.detectedObjectVi ? String(raw.detectedObjectVi).slice(0, 80) : undefined,
    detectedObjectEn: raw?.detectedObjectEn ? String(raw.detectedObjectEn).slice(0, 80) : undefined,
    hasImageAttachment: Boolean(sourceMeta.hasImage),
    attachmentName: sourceMeta.fileName ? String(sourceMeta.fileName).slice(0, 120) : undefined,
    createdAt: new Date().toISOString(),
    parts: sanitizedParts,
    blueprint2D: raw?.blueprint2D
      ? {
          summaryVi: String(raw.blueprint2D.summaryVi || ''),
          summaryEn: String(raw.blueprint2D.summaryEn || ''),
          elements: Array.isArray(raw.blueprint2D.elements) ? raw.blueprint2D.elements.slice(0, 12) : []
        }
      : undefined
  };
}

let customModelsDb: CustomModelsDb = loadCustomModelsDb();

app.get('/api/spatial/models', (_req: Request, res: Response) => {
  return res.json({ success: true, models: customModelsDb.models });
});

app.post('/api/spatial/models', (req: Request, res: Response) => {
  const { model } = req.body || {};
  if (!model || !Array.isArray(model.parts)) {
    return res.status(400).json({ error: 'Thiếu dữ liệu mô hình hợp lệ.' });
  }
  const cleanId = String(model.id || `custom_${Date.now()}`);
  const entry = { ...model, id: cleanId };
  customModelsDb.models = [entry, ...customModelsDb.models.filter((m) => m.id !== cleanId)].slice(0, 80);
  saveCustomModelsDb(customModelsDb);
  return res.json({ success: true, model: entry });
});

app.delete('/api/spatial/models/:id', (req: Request, res: Response) => {
  const targetId = String(req.params.id || '');
  customModelsDb.models = customModelsDb.models.filter((m) => m.id !== targetId);
  saveCustomModelsDb(customModelsDb);
  return res.json({ success: true });
});

app.post('/api/spatial/generate-model', async (req: Request, res: Response) => {
  const {
    ideaText = '',
    imageBase64 = '',
    imageMimeType = 'image/jpeg',
    attachmentText = '',
    fileName = '',
    language = 'vi',
    scanMode = 'ai_idea'
  } = req.body || {};

  const trimmedIdea = String(ideaText || '').trim();
  const trimmedDoc = String(attachmentText || '').trim().slice(0, 5000);
  const cleanImg = typeof imageBase64 === 'string' && imageBase64.length > 24 ? imageBase64 : '';

  if (!trimmedIdea && !trimmedDoc && !cleanImg) {
    return res.status(400).json({ error: 'Vui lòng cung cấp ý tưởng, hình ảnh hoặc tệp tài liệu.' });
  }

  try {
    const ai = getGenAI();
    const isEn = language === 'en';
    const isCameraScan = scanMode === 'real_world_camera';

    const cameraScanAddendum = isCameraScan
      ? `
REAL-WORLD CAMERA OBJECT SCAN MODE (STUDIO CAD RECONSTRUCTION):
- Inspect the live camera photo closely and identify the primary foreground physical object ("detectedObjectVi", "detectedObjectEn").
- Reconstruct the object with Studio-Grade PBR realism (matching the craftsmanship of handcrafted CAD models like Turbofan Engine, 6-DOF Robot Arm, and Wind Turbine):
  * Decompose into 9 to 15 tightly interlocking sculpted sub-parts: primary body/hull, secondary housings, caps/lids, ergonomic handles/grips, optical lenses/screens, buttons/dials, mounting collars, fasteners, and accent trim.
  * Prefer rich sculpted primitives ("lathe_vase", "lathe_dome", "lathe_nozzle", "rounded_box", "tube_arch", "extrude_fin", "frustum", "chamfer_hex", "stepped_collar", "cylinder", "torus", "capsule") rather than plain cubes!
  * Extract authentic surface colors ("customHex") and contrasting trim accent colors ("secondaryHex") directly from the photo.
  * Assign realistic PBR "materialKind" ("glass" for transparent lenses/screens/cups, "brushed_metal"/"anodized" for metallic frames/blades, "glossy_paint"/"ceramic" for painted housings/mugs, "rubber_matte" for grips/tires, "wood" for wooden parts, "neon_emissive" for LEDs/displays) and rich "detailStyle" trims ("bezel_rings", "fins_radial", "ribs", "fasteners", "vents", "core_glow", "dual_band", "optics_lens", "knurled_grip", "circuit_trim").
  * Include realistic real-world "dimensionsCm" [width, height, depth] for each part so Point & Ask volume calculations are physically accurate!
- Set "badge" to "QUÉT THỰC TẾ".
`
      : '';

    const systemInstruction = `You are a Principal 3D CAD & STEM Procedural Geometry Architect for Synapse.
Your job is to convert the user's text idea, uploaded image/sketch, camera scan photo, or technical document into a studio-grade, recognizable, multi-part PBR interactive 3D assembly in Three.js matching hand-crafted engineering models.
${cameraScanAddendum}
OUTPUT ONLY VALID JSON matching this exact schema:
{
  "detectedObjectVi": "Short name of recognized real object in Vietnamese (if from photo)",
  "detectedObjectEn": "Short name of recognized real object in English (if from photo)",
  "titleVi": "Vietnamese title (concise, max 48 chars)",
  "titleEn": "English title (concise, max 48 chars)",
  "badge": "SHORT UPPERCASE BADGE (e.g. QUÉT THỰC TẾ, HÀNG KHÔNG, SINH HỌC, CƠ KHÍ)",
  "formula": "Key governing STEM formula (e.g. V = πr²h · F = ṁ·v)",
  "descVi": "1-2 sentences describing what this 3D model shows and how to interact (explode, inspect parts, point & ask, slice).",
  "descEn": "1-2 sentences in English.",
  "parts": [
    {
      "id": "unique_snake_id",
      "nameVi": "Part name in Vietnamese",
      "nameEn": "Part name in English",
      "badgeVi": "SHORT ROLE BADGE VI",
      "badgeEn": "SHORT ROLE BADGE EN",
      "introVi": "Clear 1-2 sentence structural description in Vietnamese.",
      "introEn": "Clear 1-2 sentence structural description in English.",
      "functionVi": "Clear 1-2 sentence functional engineering/scientific role in Vietnamese.",
      "functionEn": "Clear 1-2 sentence functional role in English.",
      "specFormula": "Optional short formula or dimension spec",
      "primitive": "one of: lathe_vase | lathe_dome | lathe_nozzle | rounded_box | extrude_fin | tube_arch | frustum | chamfer_hex | stepped_collar | box | sphere | cylinder | cone | torus | octahedron | dodecahedron | icosahedron | ring | capsule | prism",
      "colorRole": "one of: primary | secondary | highlight | glow",
      "customHex": "#38bdf8",
      "secondaryHex": "#cbd5e1",
      "materialKind": "one of: brushed_metal | anodized | glossy_paint | glass | rubber_matte | ceramic | copper_coil | neon_emissive | wood",
      "detailStyle": "one of: none | bezel_rings | fins_radial | ribs | fasteners | vents | core_glow | dual_band | optics_lens | knurled_grip | circuit_trim",
      "dimensionsCm": [12.0, 18.0, 12.0],
      "pos": [x, y, z],
      "rot": [rx, ry, rz],
      "scale": [sx, sy, sz],
      "explodeDir": [ex, ey, ez],
      "addEdges": false,
      "anim": {
        "type": "one of: none | spin_y | spin_x | spin_z | pulse | bob_y | orbit_y",
        "speed": 1.2,
        "amplitude": 0.25
      }
    }
  ],
  "blueprint2D": {
    "summaryVi": "Brief 1-sentence 2D cross-section note in Vietnamese",
    "summaryEn": "Brief 1-sentence 2D cross-section note in English",
    "elements": []
  }
}

CRITICAL 3D ENGINEERING & VISUAL REALISM RULES:
1. Build 9 to 15 hierarchical parts that genuinely assemble into the unmistakable silhouette of the subject: grounded base/pedestal or chassis, primary multi-layered body, secondary functional assemblies (handles/wings/wheels/blades/mounts/optics/screens/buttons), and fine accent hardware (collars, vents, glowing cores, glass shields, fasteners).
2. Always prefer sculpted silhouettes ("rounded_box", "lathe_vase", "lathe_dome", "lathe_nozzle", "tube_arch", "extrude_fin", "frustum", "chamfer_hex", "stepped_collar") + rich "detailStyle" trims ("bezel_rings", "fins_radial", "ribs", "fasteners", "vents", "core_glow", "dual_band", "optics_lens", "knurled_grip", "circuit_trim") and distinct PBR "materialKind" values across adjacent parts so materials contrast clearly.
3. Keep the assembled object grounded cleanly with zero floating pieces: x and z in [-2.2, 2.2], y in [0.35, 3.6], scale values sx, sy, sz in [0.22, 2.8]. Adjacent parts must touch or interlock cleanly!
4. Set explodeDir [ex, ey, ez] pointing cleanly outward from the assembly center so pulling 2 hands apart separates every part clearly without overlapping.
5. Give dynamic parts subtle animations where natural (e.g. spin_y for rotors/wheels, pulse for LED/core, none for static housings).`;

    const promptText = isCameraScan
      ? `Analyze the real-world object photographed by the user's camera and reconstruct it faithfully as a studio-grade PBR interactive multi-part 3D model with accurate colors, sculpted geometry, materials, and STEM properties.${trimmedIdea ? `\nUser hint about this object: ${trimmedIdea}` : ''}\nPreferred primary UI language: ${isEn ? 'English (still include Vietnamese fields)' : 'Vietnamese (still include English fields)'}.`
      : `User idea: ${trimmedIdea || 'Analyze the attached image/file and recreate it in 3D.'}
${fileName ? `Attachment filename: ${fileName}` : ''}
${trimmedDoc ? `Attachment content excerpt:\n${trimmedDoc}` : ''}
Preferred primary UI language: ${isEn ? 'English (still include Vietnamese fields)' : 'Vietnamese (still include English fields)'}.`;

    const contents: any = cleanImg
      ? [
          {
            inlineData: {
              data: cleanImg,
              mimeType: imageMimeType || 'image/jpeg'
            }
          },
          { text: promptText }
        ]
      : promptText;

    const response = await callGeminiWithFallback({
      ai,
      contents,
      systemInstruction,
      responseMimeType: 'application/json',
      thinkingLevel: ThinkingLevel.LOW,
      timeoutMs: 26000
    });

    const parsed = safeParseGeminiJson<any>(response.text, {});
    if (!Array.isArray(parsed?.parts) || parsed.parts.length === 0) {
      throw new Error('Syn AI chưa tạo được cấu trúc 3D hợp lệ. Vui lòng chụp rõ vật thể hơn và thử lại.');
    }

    const finalModel = sanitizeCustomModel(parsed, {
      ideaText: trimmedIdea || parsed?.detectedObjectVi || fileName || (isCameraScan ? 'Vật thể quét Camera' : 'Sáng tạo 3D'),
      hasImage: Boolean(cleanImg),
      fileName: fileName || undefined,
      scanMode: isCameraScan ? 'real_world_camera' : 'ai_idea'
    });

    customModelsDb.models = [finalModel, ...customModelsDb.models].slice(0, 80);
    saveCustomModelsDb(customModelsDb);

    return res.json({
      success: true,
      model: finalModel
    });
  } catch (err: any) {
    console.error('Error in /api/spatial/generate-model:', err);
    return res.status(geminiErrorStatus(err)).json({
      error: extractCleanErrorMessage(err)
    });
  }
});

// =====================================================================
// SPATIAL 3D POINT & ASK: MULTIMODAL PART EXPLANATION + VOLUME MATH
// =====================================================================
app.post('/api/spatial/point-and-ask', async (req: Request, res: Response) => {
  const {
    modelTitle = 'Mô hình 3D',
    modelFormula = '',
    partName = '',
    partBadge = '',
    partIntro = '',
    partFunction = '',
    partSpecFormula = '',
    partDimensions = [1, 1, 1],
    approxVolume = 1,
    shapeHint = 'khối đa diện',
    hitPoint = [0, 0, 0],
    customDimensionsCm = null,
    pointerSource = 'finger',
    question = '',
    imageBase64 = '',
    language = 'vi'
  } = req.body || {};

  const trimmedQuestion = String(question || '').trim();
  if (!trimmedQuestion) {
    return res.status(400).json({ error: 'Vui lòng nhập hoặc nói câu hỏi về chi tiết đang chỉ.' });
  }

  try {
    const ai = getGenAI();
    const isEn = language === 'en';
    const cleanImg =
      typeof imageBase64 === 'string' && imageBase64.length > 24
        ? imageBase64.replace(/^data:image\/\w+;base64,/, '')
        : '';

    const dims = Array.isArray(partDimensions) && partDimensions.length === 3 ? partDimensions : [1, 1, 1];
    const w = Number(dims[0] || 1).toFixed(2);
    const h = Number(dims[1] || 1).toFixed(2);
    const d = Number(dims[2] || 1).toFixed(2);
    const vol = Number(approxVolume || 0).toFixed(3);
    const hit = Array.isArray(hitPoint) && hitPoint.length === 3 ? hitPoint : [0, 0, 0];
    const realDimsInfo =
      Array.isArray(customDimensionsCm) && customDimensionsCm.length === 3
        ? `Kích thước thực tế (cm): ${Number(customDimensionsCm[0] || 10).toFixed(1)} × ${Number(customDimensionsCm[1] || 10).toFixed(1)} × ${Number(customDimensionsCm[2] || 10).toFixed(1)} cm`
        : customDimensionsCm && typeof customDimensionsCm === 'object'
        ? `Kích thước thực tế (cm): ${Number(customDimensionsCm.width || 10).toFixed(1)} × ${Number(customDimensionsCm.height || 10).toFixed(1)} × ${Number(customDimensionsCm.depth || 10).toFixed(1)} cm`
        : '';

    const systemInstruction = isEn
      ? `You are Synapse's Spatial 3D STEM Tutor answering a student who is physically pointing at a specific 3D component with their index finger/cursor and speaking a question simultaneously.
You receive:
- A live snapshot of the 3D scene showing the glowing cyan/gold highlighted target zone ("khoanh vùng") and aiming reticle on the pointed detail.
- Exact 3D bounding-box geometry telemetry & coordinates of the pointed component.
- The student's spoken question.

Respond accurately, concretely, and clearly in English using LaTeX ($...$) for formulas and numbers. When asked for volume/surface area or "how does this work?", directly reference the highlighted component and walk through the formula with the measured dimensions.`
      : `Bạn là Gia Sư STEM Không Gian 3D của Synapse đang giải đáp trực tiếp cho học sinh khi họ dùng ngón tay / con trỏ chỉ vào một chi tiết trên mô hình 3D và hỏi bằng giọng nói cùng lúc.
Bạn được cung cấp:
- Ảnh chụp trực tiếp góc nhìn 3D hiện tại (chi tiết đang được khoanh vùng vòng tròn sáng cyan/vàng và có tâm ngắm ngay tại tọa độ ngón tay chỉ).
- Thông số kích thước không gian, tọa độ điểm chạm, hình học & chức năng kỹ thuật của đúng chi tiết đang khoanh vùng.
- Câu hỏi trực tiếp của học sinh.

Hãy trả lời súc tích, chuẩn xác, sinh động bằng tiếng Việt (viết công thức toán/vật lý trong dấu $...$).
- Nếu câu hỏi là "cái này hoạt động thế nào?" hoặc hỏi nguyên lý: hãy mô tả trực tiếp cơ chế vận hành của đúng chi tiết đang khoanh vùng và vai trò liên kết với các bộ phận lân cận.
- Nếu câu hỏi liên quan đến kích thước, diện tích hoặc thể tích (VD: "tính thể tích phần này giúp tôi"): hãy lấy ngay kích thước đo được (${w} × ${h} × ${d} đv, hình dạng ${shapeHint}, $V \\approx ${vol}\\ \\text{đv}^3$) ${realDimsInfo ? `và đối chiếu thêm tỷ lệ thực tế (${realDimsInfo}) ` : ''}để trình bày công thức và phép tính từng bước rõ ràng!`;

    const promptText = `
Mô hình đang học: ${modelTitle} ${modelFormula ? `(Công thức chung: ${modelFormula})` : ''}
Nguồn chỉ trỏ: ${pointerSource === 'finger' ? 'Ngón tay trỏ (Webcam 3D)' : 'Con trỏ chuột / chạm'}
Chi tiết đang được khoanh vùng: ${partName || 'Chi tiết chưa đặt tên'} [${partBadge || 'PART'}]
Tọa độ điểm chỉ 3D (x, y, z): (${Number(hit[0] || 0).toFixed(2)}, ${Number(hit[1] || 0).toFixed(2)}, ${Number(hit[2] || 0).toFixed(2)})
Kích thước hộp bao (Rộng × Cao × Sâu): ${w} × ${h} × ${d} đv không gian (thể tích ước lượng theo dạng ${shapeHint}: ≈ ${vol} đv³)
${realDimsInfo ? realDimsInfo : ''}
Mô tả cấu tạo: ${partIntro || 'Không có'}
Chức năng kỹ thuật: ${partFunction || 'Không có'}
Thông số/Công thức riêng: ${partSpecFormula || 'Không có'}

CÂU HỎI CỦA HỌC SINH: "${trimmedQuestion}"
`;

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        answer: { type: Type.STRING },
        operationMechanism: { type: Type.STRING },
        volumeCalculation: { type: Type.STRING },
        formula: { type: Type.STRING },
        suggestedFollowUps: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      },
      required: ['title', 'answer', 'operationMechanism', 'volumeCalculation', 'formula', 'suggestedFollowUps']
    };

    const contents: any = cleanImg
      ? [
          {
            inlineData: {
              data: cleanImg,
              mimeType: 'image/jpeg'
            }
          },
          { text: promptText }
        ]
      : promptText;

    const response = await callGeminiWithFallback({
      ai,
      contents,
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema,
      thinkingLevel: ThinkingLevel.LOW,
      timeoutMs: 20000
    });

    const parsed = safeParseGeminiJson<any>(response.text, {});
    return res.json({
      success: true,
      result: {
        title: String(parsed?.title || partName || modelTitle),
        answer: String(
          parsed?.answer ||
            (isEn
              ? `This highlighted region belongs to ${partName || 'the selected component'}. ${partFunction}`
              : `Vùng bạn đang chỉ thuộc về **${partName || 'bộ phận được chọn'}**. ${partFunction}`)
        ),
        operationMechanism: String(
          parsed?.operationMechanism || partFunction || partIntro || ''
        ),
        volumeCalculation: String(
          parsed?.volumeCalculation ||
            `$V \\approx ${vol}\\ \\text{đv}^3$ (${w} \\times ${h} \\times ${d})`
        ),
        formula: String(parsed?.formula || partSpecFormula || modelFormula || 'V = l \\cdot w \\cdot h'),
        suggestedFollowUps: Array.isArray(parsed?.suggestedFollowUps)
          ? parsed.suggestedFollowUps.slice(0, 3).map(String)
          : isEn
          ? ['How does this connect to adjacent parts?', 'Calculate its approximate volume', 'What material fits this part best?']
          : ['Phần này liên kết với bộ phận nào?', 'Tính thể tích & kích thước chi tiết này', 'Vật liệu nào phù hợp nhất cho chi tiết này?']
      }
    });
  } catch (err: any) {
    console.error('Error in /api/spatial/point-and-ask:', err);
    return res.status(geminiErrorStatus(err)).json({
      error: extractCleanErrorMessage(err)
    });
  }
});

// =====================================================================
// SPATIAL 3D CO-OP VIRTUAL HANDS ("Bàn tay ảo của bạn học" · 2-4 Peers)
// =====================================================================
const COOP_MAX_MEMBERS = 4;
const COOP_PEER_COLORS = ['#22d3ee', '#f59e0b', '#a855f7', '#10b981'] as const;

interface CoopServerPeer {
  peerId: string;
  name: string;
  avatar?: string;
  colorHex: string;
  handActive: boolean;
  handCount: number;
  gesture: string;
  joinedAt: string;
  ws: WebSocket;
  latestPose?: any;
  isAlive: boolean;
}

interface CoopServerRoom {
  roomId: string;
  title: string;
  hostName: string;
  modelTitle: string;
  isPublic: boolean;
  maxMembers: number;
  createdAt: string;
  emptySince: number | null;
  modelState: Record<string, any>;
  peers: Map<string, CoopServerPeer>;
}

const spatialCoopRooms = new Map<string, CoopServerRoom>();

function generateCoopRoomCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 16; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    if (!spatialCoopRooms.has(code)) return code;
  }
  return `S${Date.now().toString(36).toUpperCase().slice(-5)}`;
}

function defaultCoopModelState(patch?: Record<string, any>): Record<string, any> {
  return {
    modeId: typeof patch?.modeId === 'string' ? patch.modeId : 'turbofan',
    customModel: patch?.customModel || null,
    explodeVal: typeof patch?.explodeVal === 'number' ? patch.explodeVal : 0,
    scaleVal: typeof patch?.scaleVal === 'number' ? patch.scaleVal : 1,
    heightVal: typeof patch?.heightVal === 'number' ? patch.heightVal : 1,
    sliceEnabled: Boolean(patch?.sliceEnabled),
    sliceY: typeof patch?.sliceY === 'number' ? patch.sliceY : 2.4,
    finish: typeof patch?.finish === 'string' ? patch.finish : 'ceramic',
    paletteId: typeof patch?.paletteId === 'string' ? patch.paletteId : 'cyan',
    rotY: typeof patch?.rotY === 'number' ? patch.rotY : 0,
    pitchX: typeof patch?.pitchX === 'number' ? patch.pitchX : 0,
    highlightedPartIdx:
      typeof patch?.highlightedPartIdx === 'number' ? patch.highlightedPartIdx : null,
    isolatedPartIdx: typeof patch?.isolatedPartIdx === 'number' ? patch.isolatedPartIdx : null,
    detachedOffsets:
      patch?.detachedOffsets && typeof patch.detachedOffsets === 'object' ? patch.detachedOffsets : {}
  };
}

function serializeCoopSummary(room: CoopServerRoom) {
  return {
    roomId: room.roomId,
    title: room.title,
    hostName: room.hostName,
    modelId: room.modelState.modeId || 'turbofan',
    modelTitle: room.modelTitle,
    customModelTitle: room.modelState.customModel?.titleVi || undefined,
    maxMembers: room.maxMembers,
    memberCount: room.peers.size,
    isPublic: room.isPublic,
    createdAt: room.createdAt
  };
}

function serializeCoopRoster(room: CoopServerRoom) {
  return Array.from(room.peers.values()).map((p) => ({
    peerId: p.peerId,
    name: p.name,
    avatar: p.avatar,
    colorHex: p.colorHex,
    handActive: p.handActive,
    handCount: p.handCount,
    gesture: p.gesture,
    joinedAt: p.joinedAt
  }));
}

function pickAvailableCoopColor(room: CoopServerRoom): string {
  const used = new Set(Array.from(room.peers.values()).map((p) => p.colorHex));
  for (const col of COOP_PEER_COLORS) {
    if (!used.has(col)) return col;
  }
  return COOP_PEER_COLORS[room.peers.size % COOP_PEER_COLORS.length];
}

function broadcastCoopRoom(
  room: CoopServerRoom,
  payload: Record<string, any>,
  excludePeerId?: string
): void {
  const msg = JSON.stringify(payload);
  for (const peer of room.peers.values()) {
    if (excludePeerId && peer.peerId === excludePeerId) continue;
    if (peer.ws.readyState === WebSocket.OPEN) {
      try {
        peer.ws.send(msg);
      } catch {
        // ignore transient send failure
      }
    }
  }
}

// Cleanup rooms empty for > 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [id, room] of spatialCoopRooms.entries()) {
    if (room.peers.size === 0 && room.emptySince && now - room.emptySince > 5 * 60 * 1000) {
      spatialCoopRooms.delete(id);
    }
  }
}, 45000);

app.get('/api/spatial/coop/rooms', (_req: Request, res: Response) => {
  const rooms = Array.from(spatialCoopRooms.values())
    .filter((r) => r.isPublic)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map(serializeCoopSummary);
  return res.json({ rooms });
});

app.post('/api/spatial/coop/rooms', (req: Request, res: Response) => {
  const { title, hostName, modelTitle, isPublic, modelState, preferredRoomId } = req.body || {};
  const cleanCode =
    typeof preferredRoomId === 'string' && /^[A-Z0-9]{4,10}$/i.test(preferredRoomId.trim())
      ? preferredRoomId.trim().toUpperCase()
      : generateCoopRoomCode();

  if (spatialCoopRooms.has(cleanCode)) {
    const existing = spatialCoopRooms.get(cleanCode)!;
    return res.json({
      success: true,
      roomId: existing.roomId,
      room: serializeCoopSummary(existing),
      modelState: existing.modelState
    });
  }

  const state = defaultCoopModelState(modelState);
  const cleanTitle = String(title || 'Phòng 3D Bàn Tay Ảo').trim().slice(0, 80) || 'Phòng 3D Bàn Tay Ảo';
  const cleanHost = String(hostName || 'Bạn học').trim().slice(0, 60) || 'Bạn học';
  const cleanModelTitle =
    String(modelTitle || state.customModel?.titleVi || state.modeId || 'Mô hình 3D').trim().slice(0, 80);

  const room: CoopServerRoom = {
    roomId: cleanCode,
    title: cleanTitle,
    hostName: cleanHost,
    modelTitle: cleanModelTitle,
    isPublic: isPublic !== false,
    maxMembers: COOP_MAX_MEMBERS,
    createdAt: new Date().toISOString(),
    emptySince: Date.now(),
    modelState: state,
    peers: new Map()
  };

  spatialCoopRooms.set(cleanCode, room);
  return res.status(201).json({
    success: true,
    roomId: cleanCode,
    room: serializeCoopSummary(room),
    modelState: room.modelState
  });
});

app.get('/api/spatial/coop/rooms/:roomId', (req: Request, res: Response) => {
  const code = String(req.params.roomId || '').trim().toUpperCase();
  const room = spatialCoopRooms.get(code);
  if (!room) {
    return res.status(404).json({ error: 'Phòng 3D không tồn tại hoặc đã kết thúc.' });
  }
  return res.json({
    room: serializeCoopSummary(room),
    peers: serializeCoopRoster(room),
    modelState: room.modelState
  });
});

// =====================================================================
// #7 PDF / IMAGE TO 5-STEP LESSON STUDIO
// =====================================================================
app.post('/api/gemini/pdf-to-lesson', async (req: Request, res: Response) => {
  try {
    const {
      titleHint = '',
      subject = 'math',
      grade = 'Lớp 12',
      extractedText = '',
      imageBase64 = '',
      mimeType = 'image/jpeg',
      language = 'vi'
    } = req.body || {};

    const cleanText = String(extractedText || '').trim().slice(0, 14000);
    const cleanImg = typeof imageBase64 === 'string' && imageBase64.includes(',')
      ? imageBase64.split(',')[1]
      : String(imageBase64 || '').trim();

    if (!cleanText && !cleanImg) {
      return res.status(400).json({ error: 'Vui lòng cung cấp văn bản, file PDF/TXT hoặc ảnh tài liệu.' });
    }

    const ai = getGenAI();
    const isEn = language === 'en';
    const subjLabel =
      subject === 'physics'
        ? 'Vật lí'
        : subject === 'chemistry'
        ? 'Hóa học'
        : subject === 'biology'
        ? 'Sinh học'
        : subject === 'cs'
        ? 'Tin học'
        : 'Toán học';

    const systemInstruction = isEn
      ? `You are a master ${subjLabel} curriculum architect for grades 9–12. Transform the provided document/image into a crisp, mathematically accurate 5-step interactive Synapse lesson using LaTeX ($...$ / $$...$$).`
      : `Bạn là kiến trúc sư bài giảng ${subjLabel} THPT (lớp 9–12) tại Synapse. Hãy chuyển tài liệu/ảnh trang sách thành một bài giảng 5 bước chuẩn mực, dùng LaTeX ($...$ / $$...$$) rõ ràng, mỗi bước gồm: Khái niệm, Công thức, Giải thích sâu, đúng 2 câu Trắc nghiệm 4 lựa chọn và 1 câu Tự luận ngắn kèm rubric + đáp án mẫu.`;

    const promptText = `Tạo bài giảng 5 bước hoàn chỉnh từ tài liệu sau:
- Môn học: ${subjLabel}
- Khối lớp: ${grade}
- Tiêu đề gợi ý: ${titleHint || 'Tự suy ra từ nội dung'}
- Nội dung văn bản trích xuất:
${cleanText || '(Xem trực tiếp trong hình ảnh trang tài liệu đính kèm)'}`;

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        description: { type: Type.STRING },
        sourceSummary: { type: Type.STRING },
        keyFormulas: { type: Type.ARRAY, items: { type: Type.STRING } },
        steps: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              stepTitle: { type: Type.STRING },
              conceptSection: { type: Type.STRING },
              primaryFormula: { type: Type.STRING },
              variablesNote: { type: Type.STRING },
              deepDiveSection: { type: Type.STRING },
              keyTakeaway: { type: Type.STRING },
              miniQuiz: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING }
                  },
                  required: ['question', 'options', 'correctIndex', 'explanation']
                }
              },
              miniEssay: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  hint: { type: Type.STRING },
                  rubricChecklist: { type: Type.ARRAY, items: { type: Type.STRING } },
                  sampleAnswer: { type: Type.STRING }
                },
                required: ['question', 'rubricChecklist', 'sampleAnswer']
              }
            },
            required: ['stepTitle', 'conceptSection', 'primaryFormula', 'deepDiveSection', 'miniQuiz', 'miniEssay']
          }
        }
      },
      required: ['title', 'description', 'keyFormulas', 'steps']
    };

    const contents: any = cleanImg
      ? [{ inlineData: { data: cleanImg, mimeType: mimeType || 'image/jpeg' } }, { text: promptText }]
      : promptText;

    const response = await callGeminiWithFallback({
      ai,
      contents,
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema,
      thinkingLevel: ThinkingLevel.LOW,
      timeoutMs: 45000
    });

    const parsed = safeParseGeminiJson<any>(response.text, {});
    const rawSteps = Array.isArray(parsed?.steps) ? parsed.steps : [];
    const normalizedSteps = rawSteps.slice(0, 5).map((st: any, idx: number) => {
      const rawQuiz = Array.isArray(st?.miniQuiz) ? st.miniQuiz : [];
      const miniQuiz = rawQuiz.slice(0, 2).map((q: any, qIdx: number) => {
        const opts = Array.isArray(q?.options) && q.options.length >= 2
          ? q.options.slice(0, 4).map(String)
          : ['Phương án A', 'Phương án B', 'Phương án C', 'Phương án D'];
        return {
          id: `pdf-s${idx}-q${qIdx}`,
          question: String(q?.question || `Câu hỏi kiểm tra bước ${idx + 1}`),
          options: opts,
          correctIndex: Math.min(opts.length - 1, Math.max(0, Number(q?.correctIndex) || 0)),
          explanation: String(q?.explanation || 'Đối chiếu lại phần Khái niệm và Công thức ở bước này.')
        };
      });
      return {
        stepTitle: String(st?.stepTitle || `Bước ${idx + 1}: Trọng tâm kiến thức`),
        stepType: idx === 0 ? 'concept' : idx === 1 ? 'derivation' : idx === 2 ? 'example' : idx === 3 ? 'pitfall' : 'intuition',
        conceptSection: String(st?.conceptSection || st?.deepDiveSection || ''),
        teacherExplanation: String(st?.conceptSection || ''),
        formulaSection: {
          primaryFormula: String(st?.primaryFormula || ''),
          variablesNote: String(st?.variablesNote || '')
        },
        formulaHighlight: String(st?.primaryFormula || ''),
        deepDiveSection: String(st?.deepDiveSection || ''),
        keyTakeaway: String(st?.keyTakeaway || ''),
        miniQuiz,
        miniEssay: {
          id: `pdf-s${idx}-essay`,
          question: String(st?.miniEssay?.question || `Hãy tóm tắt bản chất và một ứng dụng của ${st?.stepTitle || 'bước này'}.`),
          hint: String(st?.miniEssay?.hint || ''),
          rubricChecklist: Array.isArray(st?.miniEssay?.rubricChecklist)
            ? st.miniEssay.rubricChecklist.slice(0, 4).map(String)
            : ['Nêu đúng định nghĩa/điều kiện', 'Viết đúng công thức liên hệ', 'Giải thích rõ ý nghĩa thực tế'],
          sampleAnswer: String(st?.miniEssay?.sampleAnswer || '')
        }
      };
    });

    if (normalizedSteps.length === 0) {
      return res.status(500).json({ error: 'AI chưa trích xuất được cấu trúc 5 bước từ tài liệu này.' });
    }

    return res.json({
      success: true,
      lesson: {
        id: `custom_lesson_${Date.now()}`,
        subject:
          subject === 'physics' ||
          subject === 'chemistry' ||
          subject === 'biology' ||
          subject === 'cs'
            ? subject
            : 'math',
        grade: String(grade || 'Lớp 12'),
        title: String(parsed?.title || titleHint || 'Bài giảng 5 bước từ tài liệu'),
        description: String(parsed?.description || 'Bài giảng được hệ thống Synapse AI cấu trúc hóa thành 5 bước học chủ động.'),
        sourceSummary: String(parsed?.sourceSummary || cleanText.slice(0, 220)),
        keyFormulas: Array.isArray(parsed?.keyFormulas) ? parsed.keyFormulas.slice(0, 8).map(String) : [],
        steps: normalizedSteps,
        createdAt: new Date().toISOString()
      }
    });
  } catch (err: any) {
    console.error('Error in /api/gemini/pdf-to-lesson:', err);
    return res.status(geminiErrorStatus(err)).json({ error: extractCleanErrorMessage(err) });
  }
});

// =====================================================================
// #5 HANDS-FREE SYN AI VOICE MENTOR IN 3D
// =====================================================================
app.post('/api/gemini/voice-mentor-3d', async (req: Request, res: Response) => {
  try {
    const {
      question = '',
      spaceName = 'Không gian 3D',
      modelTitle = '',
      partName = '',
      partDescription = '',
      formula = '',
      language = 'vi'
    } = req.body || {};

    const q = String(question || '').trim();
    if (!q) {
      return res.status(400).json({ error: 'Vui lòng nói hoặc nhập câu hỏi.' });
    }

    const ai = getGenAI();
    const isEn = language === 'en';
    const systemInstruction = isEn
      ? 'You are Syn AI 3D Voice Mentor guiding a student inside interactive 3D STEM labs & 30 Megastructures. Answer ANY question warmly and clearly (even if only partially related to the model, connect it to physics/math/engineering intuitively). Keep spokenAnswer concise (2-4 clear natural sentences) and put exact math/physics notation in formulaHighlight.'
      : 'Bạn là Trợ lý Giọng nói Syn AI trong 30 Đại Công Trình 3D & Phòng Lab STEM. Hãy LUÔN trả lời thân thiện và rõ ràng mọi câu hỏi của học sinh (dù hỏi tổng quát, hỏi kiến thức Toán/Lí/Tin xung quanh, hay hỏi cách dùng mô hình — luôn giải thích trực quan và gắn với nguyên lí khoa học). Giữ spokenAnswer 2–4 câu tự nhiên dễ nghe khi đọc thành tiếng, không dùng ký tự markdown rối mắt, và đặt công thức KaTeX (nếu có) vào formulaHighlight.';

    const promptText = `Ngữ cảnh 3D hiện tại:
- Phòng lab: ${spaceName}
- Mô hình đang xem: ${modelTitle || 'Mô hình 3D tương tác'}
- Bộ phận đang chọn/tách: ${partName || 'Toàn bộ mô hình'}
- Mô tả bộ phận: ${partDescription || 'Mô hình khoa học tương tác 3D'}
- Công thức tham chiếu: ${formula || 'Theo nguyên lí vật lí / toán học tương ứng'}
- Câu hỏi bằng giọng nói của học sinh: "${q}"`;

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        spokenAnswer: { type: Type.STRING },
        formulaHighlight: { type: Type.STRING },
        suggestedFollowUps: { type: Type.ARRAY, items: { type: Type.STRING } }
      },
      required: ['spokenAnswer', 'formulaHighlight', 'suggestedFollowUps']
    };

    const response = await callGeminiWithFallback({
      ai,
      contents: promptText,
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema,
      thinkingLevel: ThinkingLevel.LOW,
      timeoutMs: 18000
    });

    const parsed = safeParseGeminiJson<any>(response.text, {});
    return res.json({
      success: true,
      spokenAnswer: String(parsed?.spokenAnswer || (isEn ? 'Observe how this component interacts with the whole assembly as you rotate or explode it.' : 'Em hãy quan sát cách bộ phận này liên kết với tổng thể khi tách cấu trúc và xoay quanh trục nhé.')),
      formulaHighlight: String(parsed?.formulaHighlight || formula || ''),
      suggestedFollowUps: Array.isArray(parsed?.suggestedFollowUps)
        ? parsed.suggestedFollowUps.slice(0, 3).map(String)
        : isEn
        ? ['Explain the main physics law', 'What happens if I scale it 2x?']
        : ['Định luật nào chi phối cơ cấu này?', 'Nếu tăng kích thước gấp đôi thì sao?']
    });
  } catch (err: any) {
    console.error('Error in /api/gemini/voice-mentor-3d:', err);
    return res.status(geminiErrorStatus(err)).json({ error: extractCleanErrorMessage(err) });
  }
});

// =====================================================================
// #8 COMMUNITY 2D/3D/CS SHOWCASE GALLERY STORE
// =====================================================================
const SHOWCASE_DB_PATH = path.resolve(process.cwd(), '.showcase_db.json');

interface ShowcaseItemServer {
  id: string;
  category: '3d_model' | '2d_canvas' | 'cs_algo';
  subject: 'math' | 'physics' | 'chemistry' | 'biology' | 'cs';
  title: string;
  description: string;
  authorName: string;
  authorHandle?: string;
  tags: string[];
  likes: number;
  previewImageDataUrl?: string;
  payload3dModel?: any;
  payloadCode?: { language: 'cpp' | 'python'; code: string; complexity?: string };
  payload2dMeta?: { modeId: string; shapeCount: number; caption?: string };
  createdAt: string;
}

const DEFAULT_SHOWCASE_ITEMS: ShowcaseItemServer[] = [
  {
    id: 'sc_seed_orbital_armillary',
    category: '3d_model',
    subject: 'physics',
    title: 'Hệ Thiên Cầu Con Quay Hồi Chuyển 3 Trục',
    description: 'Mô hình lắp ráp 4 vòng gimbal đồng tâm minh họa bảo toàn mô-men động lượng khi tách lớp 3D.',
    authorName: 'Minh Khôi · 11 Lý',
    authorHandle: '@khoi_optics',
    tags: ['Cơ học', 'Gymbal 3D', 'Lắp ráp'],
    likes: 42,
    payload3dModel: {
      id: 'custom_seed_gimbal',
      titleVi: 'Thiên Cầu Hồi Chuyển 3 Trục',
      titleEn: '3-Axis Gyroscope Armillary',
      category: 'Vật lí · Cơ học',
      descriptionVi: 'Cơ cấu vòng gimbal đồng tâm với trục quay trung tâm bằng titan và đĩa quán tính.',
      descriptionEn: 'Concentric 3-axis gyroscope rings with flywheel core.',
      palette: { accent: '#38bdf8', secondary: '#f59e0b', glow: '#22d3ee' },
      formula: '\\vec{L} = I\\vec{\\omega},\\quad \\vec{\\tau} = \\frac{d\\vec{L}}{dt}',
      createdAt: '2026-03-10T09:00:00.000Z',
      parts: [
        { id: 'flywheel', nameVi: 'Đĩa đà trung tâm', nameEn: 'Central Flywheel', functionVi: 'Tích trữ mô-men động lượng L quanh trục quay.', shape: 'cylinder', position: [0, 0, 0], size: [1.1, 0.28, 1.1], rotation: [0, 0, 0], color: '#f59e0b', explodeVec: [0, 0, 0] },
        { id: 'inner_ring', nameVi: 'Vòng gimbal trong', nameEn: 'Inner Gimbal', functionVi: 'Cho phép nghiêng trục tự do theo phương X.', shape: 'torus', position: [0, 0, 0], size: [1.45, 0.12, 1.45], rotation: [1.57, 0, 0], color: '#38bdf8', explodeVec: [0, 1.4, 0] },
        { id: 'outer_ring', nameVi: 'Vòng gimbal ngoài', nameEn: 'Outer Gimbal', functionVi: 'Khung cố định gắn trục đứng bảo toàn phương.', shape: 'torus', position: [0, 0, 0], size: [1.9, 0.14, 1.9], rotation: [0, 0.4, 0], color: '#6366f1', explodeVec: [1.6, 0, 0] },
        { id: 'base_pedestal', nameVi: 'Chân đế từ tính', nameEn: 'Magnetic Base', functionVi: 'Bệ đỡ giảm chấn giữ ổn định trục quay.', shape: 'cone', position: [0, -1.8, 0], size: [0.9, 0.7, 0.9], rotation: [0, 0, 0], color: '#334155', explodeVec: [0, -1.5, 0] }
      ]
    },
    createdAt: '2026-03-10T09:00:00.000Z'
  },
  {
    id: 'sc_seed_oxyz_pyramid',
    category: '3d_model',
    subject: 'math',
    title: 'Khối Chóp Tứ Giác Đều & Thiết Diện Oxyz',
    description: 'Tạo trực tiếp trong Xưởng 3D để minh họa góc giữa mặt bên và mặt đáy $S.ABCD$.',
    authorName: 'Thảo Vy · 12 Toán',
    authorHandle: '@vy_geometry',
    tags: ['Hình học Oxyz', 'Khối chóp', 'Toán 12'],
    likes: 37,
    payload3dModel: {
      id: 'custom_seed_pyramid',
      titleVi: 'Chóp Tứ Giác S.ABCD & Mặt Đáy',
      titleEn: 'Regular Square Pyramid S.ABCD',
      category: 'Toán · Oxyz',
      descriptionVi: 'Mô hình khối chóp đều có tâm đáy O, đường cao SO và mặt đáy vuông góc.',
      descriptionEn: 'Square pyramid with height SO and base plate.',
      palette: { accent: '#2563eb', secondary: '#14b8a6', glow: '#60a5fa' },
      formula: 'V = \\frac{1}{3} S_{\\text{đáy}} \\cdot h,\\quad d(O, (SBC)) = \\frac{ah}{\\sqrt{a^2 + 4h^2}}',
      createdAt: '2026-03-11T10:15:00.000Z',
      parts: [
        { id: 'apex', nameVi: 'Đỉnh S & khối nón dẫn', nameEn: 'Apex S', functionVi: 'Đỉnh hình chóp tạo góc phẳng với 4 cạnh bên.', shape: 'cone', position: [0, 0.65, 0], size: [1.35, 2.2, 1.35], rotation: [0, 0.785, 0], color: '#3b82f6', explodeVec: [0, 1.5, 0] },
        { id: 'height_axis', nameVi: 'Đường cao SO', nameEn: 'Altitude SO', functionVi: 'Đoạn vuông góc hạ từ đỉnh S xuống tâm O.', shape: 'cylinder', position: [0, 0.4, 0], size: [0.09, 2.1, 0.09], rotation: [0, 0, 0], color: '#f43f5e', explodeVec: [-1.4, 0.4, 0] },
        { id: 'base_square', nameVi: 'Mặt đáy ABCD', nameEn: 'Base ABCD', functionVi: 'Hình vuông cạnh a nằm trên mặt phẳng (Oxy).', shape: 'box', position: [0, -0.55, 0], size: [2.1, 0.16, 2.1], rotation: [0, 0, 0], color: '#14b8a6', explodeVec: [0, -1.4, 0] }
      ]
    },
    createdAt: '2026-03-11T10:15:00.000Z'
  },
  {
    id: 'sc_seed_2d_conic_art',
    category: '2d_canvas',
    subject: 'math',
    title: 'Quỹ Đạo Giao Điểm Parabol & Elip 2D',
    description: 'Bản phác thảo tay 2D trong chế độ Tự do tạo minh họa tiêu điểm quang học của Elip.',
    authorName: 'Gia Bảo · Chuyên Toán',
    authorHandle: '@bao_conic',
    tags: ['Tự do tạo 2D', 'Elip', 'Parabol'],
    likes: 29,
    payload2dMeta: {
      modeId: 'free_create',
      shapeCount: 7,
      caption: 'Hệ trục Oxy + Elip + 2 tia phản xạ tiêu điểm F1, F2'
    },
    createdAt: '2026-03-12T14:20:00.000Z'
  },
  {
    id: 'sc_seed_cs_segtree',
    category: 'cs_algo',
    subject: 'cs',
    title: 'Segment Tree Lazy Propagation Chuẩn VNOI',
    description: 'Template C++20 cập nhật đoạn + truy vấn tổng/max chạy O(log N) không tràn số long long.',
    authorName: 'Hoàng Nam · Tin OLP',
    authorHandle: '@nam_vnoi',
    tags: ['C++20', 'Segment Tree', 'VNOI'],
    likes: 54,
    payloadCode: {
      language: 'cpp',
      complexity: 'O((N + Q) log N)',
      code: `#include <bits/stdc++.h>
using namespace std;

const int MAXN = 200005;
long long st[4 * MAXN], lazy[4 * MAXN];

void push(int id, int l, int r) {
    if (!lazy[id]) return;
    int mid = (l + r) >> 1;
    st[id << 1] += lazy[id] * (mid - l + 1);
    st[id << 1 | 1] += lazy[id] * (r - mid);
    lazy[id << 1] += lazy[id];
    lazy[id << 1 | 1] += lazy[id];
    lazy[id] = 0;
}

void update(int id, int l, int r, int u, int v, long long val) {
    if (v < l || r < u) return;
    if (u <= l && r <= v) {
        st[id] += val * (r - l + 1);
        lazy[id] += val;
        return;
    }
    push(id, l, r);
    int mid = (l + r) >> 1;
    update(id << 1, l, mid, u, v, val);
    update(id << 1 | 1, mid + 1, r, u, v, val);
    st[id] = st[id << 1] + st[id << 1 | 1];
}

long long query(int id, int l, int r, int u, int v) {
    if (v < l || r < u) return 0;
    if (u <= l && r <= v) return st[id];
    push(id, l, r);
    int mid = (l + r) >> 1;
    return query(id << 1, l, mid, u, v) + query(id << 1 | 1, mid + 1, r, u, v);
}`
    },
    createdAt: '2026-03-13T18:05:00.000Z'
  },
  {
    id: 'sc_seed_cs_dijkstra',
    category: 'cs_algo',
    subject: 'cs',
    title: 'Dijkstra Priority Queue + Truy Vết Đường Đi',
    description: 'Mã nguồn sạch tối ưu cho bài toán đồ thị có hướng trọng số dương trong đề HSG.',
    authorName: 'Lan Anh · 11 Tin',
    authorHandle: '@lananh_graph',
    tags: ['Dijkstra', 'Đồ thị', 'Python / C++'],
    likes: 31,
    payloadCode: {
      language: 'cpp',
      complexity: 'O((V + E) log V)',
      code: `#include <bits/stdc++.h>
using namespace std;
using pii = pair<long long, int>;
const long long INF = 1e18;

vector<long long> dijkstra(int s, int n, const vector<vector<pair<int, int>>>& adj) {
    vector<long long> dist(n + 1, INF);
    priority_queue<pii, vector<pii>, greater<pii>> pq;
    dist[s] = 0;
    pq.push({0, s});
    while (!pq.empty()) {
        auto [d, u] = pq.top();
        pq.pop();
        if (d > dist[u]) continue;
        for (auto [v, w] : adj[u]) {
            if (dist[u] + w < dist[v]) {
                dist[v] = dist[u] + w;
                pq.push({dist[v], v});
            }
        }
    }
    return dist;
}`
    },
    createdAt: '2026-03-14T11:30:00.000Z'
  }
];

function loadShowcaseDb(): ShowcaseItemServer[] {
  try {
    if (fs.existsSync(SHOWCASE_DB_PATH)) {
      const raw = fs.readFileSync(SHOWCASE_DB_PATH, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.items) && parsed.items.length > 0) {
        return parsed.items;
      }
    }
  } catch (err) {
    console.warn('Could not read .showcase_db.json, seeding defaults:', err);
  }
  saveShowcaseDb(DEFAULT_SHOWCASE_ITEMS);
  return [...DEFAULT_SHOWCASE_ITEMS];
}

function saveShowcaseDb(items: ShowcaseItemServer[]) {
  try {
    fs.writeFileSync(SHOWCASE_DB_PATH, JSON.stringify({ items: items.slice(0, 120) }, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to persist .showcase_db.json:', err);
  }
}

let showcaseItemsCache: ShowcaseItemServer[] = loadShowcaseDb();

app.get('/api/showcase', (_req: Request, res: Response) => {
  const sorted = [...showcaseItemsCache].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  return res.json({ items: sorted });
});

app.post('/api/showcase', (req: Request, res: Response) => {
  const body = req.body || {};
  const title = String(body.title || '').trim().slice(0, 110);
  if (!title) {
    return res.status(400).json({ error: 'Vui lòng nhập tiêu đề tác phẩm.' });
  }

  const category =
    body.category === '2d_canvas' || body.category === 'cs_algo' ? body.category : '3d_model';
  const subject =
    body.subject === 'physics' ||
    body.subject === 'chemistry' ||
    body.subject === 'biology' ||
    body.subject === 'cs'
      ? body.subject
      : 'math';

  const newItem: ShowcaseItemServer = {
    id: `sc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    category,
    subject,
    title,
    description: String(body.description || 'Tác phẩm STEM chia sẻ từ xưởng Synapse.').trim().slice(0, 500),
    authorName: String(body.authorName || 'Thành viên Synapse').trim().slice(0, 60),
    authorHandle: typeof body.authorHandle === 'string' ? body.authorHandle.slice(0, 40) : undefined,
    tags: Array.isArray(body.tags) ? body.tags.slice(0, 5).map((t: any) => String(t).slice(0, 28)) : ['STEM'],
    likes: 1,
    previewImageDataUrl:
      typeof body.previewImageDataUrl === 'string' && body.previewImageDataUrl.length < 400000
        ? body.previewImageDataUrl
        : undefined,
    payload3dModel: body.payload3dModel || undefined,
    payloadCode: body.payloadCode || undefined,
    payload2dMeta: body.payload2dMeta || undefined,
    createdAt: new Date().toISOString()
  };

  showcaseItemsCache = [newItem, ...showcaseItemsCache].slice(0, 120);
  saveShowcaseDb(showcaseItemsCache);
  return res.status(201).json({ success: true, item: newItem });
});

app.post('/api/showcase/:id/like', (req: Request, res: Response) => {
  const id = String(req.params.id || '');
  const delta = Number(req.body?.delta) < 0 ? -1 : 1;
  const idx = showcaseItemsCache.findIndex((i) => i.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Không tìm thấy tác phẩm.' });
  }
  const updatedLikes = Math.max(0, (showcaseItemsCache[idx].likes || 0) + delta);
  showcaseItemsCache[idx] = { ...showcaseItemsCache[idx], likes: updatedLikes };
  saveShowcaseDb(showcaseItemsCache);
  return res.json({ success: true, likes: updatedLikes });
});

app.delete('/api/showcase/:id', (req: Request, res: Response) => {
  const id = String(req.params.id || '');
  showcaseItemsCache = showcaseItemsCache.filter((i) => i.id !== id);
  saveShowcaseDb(showcaseItemsCache);
  return res.json({ success: true });
});

// =====================================================================
// FUTURE LAB #2: LIVE PAPER / SKETCH -> INTERACTIVE SIMULATION
// =====================================================================
app.post('/api/gemini/paper-to-sim', async (req: Request, res: Response) => {
  try {
    const { imageBase64 = '', mimeType = 'image/jpeg', hint = '', language = 'vi' } = req.body || {};
    const cleanImg =
      typeof imageBase64 === 'string' && imageBase64.includes(',')
        ? imageBase64.split(',')[1]
        : String(imageBase64 || '').trim();

    if (!cleanImg && !String(hint).trim()) {
      return res.status(400).json({ error: 'Vui lòng chụp ảnh giấy nháp hoặc nhập mô tả hình/phương trình.' });
    }

    const ai = getGenAI();
    const isEn = language === 'en';

    const systemInstruction = isEn
      ? `You are Synapse Multimodal Paper-to-Simulation AI. Inspect the handwritten diagram, graph, geometry, or physics equation in the image (or hint) and convert it into a runnable simulation configuration (simKind must be one of: parabola, trig_wave, projectile, pendulum, spring, incline, oxyz_solid). Also provide a line-by-line stepsCheck pointing out any math/physics errors if equations appear.`
      : `Bạn là AI Thị giác Đa phương thức của Synapse. Hãy đọc hình vẽ/biểu thức viết tay trên giấy nháp (hoặc gợi ý văn bản) và chuyển thành cấu hình mô phỏng chạy tương tác ngay (simKind bắt buộc thuộc 1 trong 7 loại: parabola, trig_wave, projectile, pendulum, spring, incline, oxyz_solid). Đồng thời kiểm tra từng dòng bài làm (stepsCheck) để chỉ ra bước đúng hoặc chỗ sai dấu/sai công thức nếu có.`;

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        detectedSubject: { type: Type.STRING },
        title: { type: Type.STRING },
        detectedFormula: { type: Type.STRING },
        simKind: { type: Type.STRING },
        summary: { type: Type.STRING },
        params: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              key: { type: Type.STRING },
              label: { type: Type.STRING },
              unit: { type: Type.STRING },
              min: { type: Type.NUMBER },
              max: { type: Type.NUMBER },
              step: { type: Type.NUMBER },
              value: { type: Type.NUMBER }
            },
            required: ['key', 'label', 'unit', 'min', 'max', 'step', 'value']
          }
        },
        stepsCheck: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              line: { type: Type.STRING },
              status: { type: Type.STRING },
              note: { type: Type.STRING }
            },
            required: ['line', 'status', 'note']
          }
        }
      },
      required: ['detectedSubject', 'title', 'detectedFormula', 'simKind', 'summary', 'params', 'stepsCheck']
    };

    const promptText = `Phân tích tờ giấy nháp STEM và tạo mô phỏng tương tác. Gợi ý bổ sung từ học sinh: ${String(hint || 'Không có')}. Hãy chọn simKind phù hợp nhất và 2–4 thông số slider thực tế.`;
    const contents: any = cleanImg
      ? [{ inlineData: { data: cleanImg, mimeType: mimeType || 'image/jpeg' } }, { text: promptText }]
      : promptText;

    const response = await callGeminiWithFallback({
      ai,
      contents,
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema,
      thinkingLevel: ThinkingLevel.LOW,
      timeoutMs: 35000
    });

    const parsed = safeParseGeminiJson<any>(response.text, {});
    const validKinds = ['parabola', 'trig_wave', 'projectile', 'pendulum', 'spring', 'incline', 'oxyz_solid'];
    const simKind = validKinds.includes(parsed?.simKind) ? parsed.simKind : 'parabola';

    const result = {
      detectedSubject: parsed?.detectedSubject === 'physics' ? 'physics' : 'math',
      title: String(parsed?.title || 'Mô phỏng trích xuất từ giấy nháp').slice(0, 120),
      detectedFormula: String(parsed?.detectedFormula || '$y = ax^2 + bx + c$'),
      simKind,
      summary: String(parsed?.summary || 'Đã nhận diện cấu trúc toán/lí và dựng lại thành mô phỏng có thanh trượt.'),
      params:
        Array.isArray(parsed?.params) && parsed.params.length > 0
          ? parsed.params.slice(0, 4).map((p: any, idx: number) => ({
              key: String(p.key || `p${idx}`),
              label: String(p.label || `Tham số ${idx + 1}`),
              unit: String(p.unit || ''),
              min: Number.isFinite(Number(p.min)) ? Number(p.min) : -5,
              max: Number.isFinite(Number(p.max)) ? Number(p.max) : 10,
              step: Number.isFinite(Number(p.step)) && Number(p.step) > 0 ? Number(p.step) : 0.1,
              value: Number.isFinite(Number(p.value)) ? Number(p.value) : 1
            }))
          : [
              { key: 'a', label: 'Hệ số a', unit: '', min: -3, max: 3, step: 0.1, value: 1 },
              { key: 'b', label: 'Hệ số b', unit: '', min: -5, max: 5, step: 0.2, value: -2 },
              { key: 'c', label: 'Hệ số c', unit: '', min: -5, max: 5, step: 0.2, value: 1 }
            ],
      stepsCheck: Array.isArray(parsed?.stepsCheck)
        ? parsed.stepsCheck.slice(0, 6).map((s: any) => ({
            line: String(s.line || ''),
            status: s.status === 'error' || s.status === 'warning' ? s.status : 'ok',
            note: String(s.note || '')
          }))
        : []
    };

    return res.json({ success: true, result });
  } catch (err: any) {
    console.error('paper-to-sim error:', err);
    return res.status(geminiErrorStatus(err)).json({ error: extractCleanErrorMessage(err) });
  }
});

// =====================================================================
// FUTURE LAB #3: TEXT-TO-INTERACTIVE SIMULATION ENGINE
// =====================================================================
app.post('/api/gemini/text-to-sim', async (req: Request, res: Response) => {
  try {
    const { prompt = '', language = 'vi' } = req.body || {};
    const cleanPrompt = String(prompt || '').trim().slice(0, 1000);
    if (!cleanPrompt) {
      return res.status(400).json({ error: 'Vui lòng nhập mô tả thí nghiệm hoặc mô hình muốn tạo.' });
    }

    const ai = getGenAI();
    const isEn = language === 'en';
    const systemInstruction = isEn
      ? `Convert the user's natural language STEM prompt into a structured interactive simulation JSON. "engine" MUST be strictly one of: collision_1d, incline_forces, wave_standing, projectile_drag, optics_lens, math_tangent.`
      : `Bạn là bộ biên dịch Text-to-Simulation của Synapse. Hãy chuyển câu lệnh mô tả tự nhiên của học sinh thành cấu hình mô phỏng Vật lí/Toán học tương tác chuẩn JSON. Trường "engine" BẮT BUỘC là 1 trong 6 mã: collision_1d, incline_forces, wave_standing, projectile_drag, optics_lens, math_tangent. Cung cấp 3–4 thông số slider sát với câu lệnh.`;

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        engine: { type: Type.STRING },
        title: { type: Type.STRING },
        summary: { type: Type.STRING },
        formulaLatex: { type: Type.STRING },
        parameters: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              key: { type: Type.STRING },
              label: { type: Type.STRING },
              unit: { type: Type.STRING },
              min: { type: Type.NUMBER },
              max: { type: Type.NUMBER },
              step: { type: Type.NUMBER },
              value: { type: Type.NUMBER }
            },
            required: ['key', 'label', 'unit', 'min', 'max', 'step', 'value']
          }
        },
        notes: { type: Type.ARRAY, items: { type: Type.STRING } }
      },
      required: ['engine', 'title', 'summary', 'formulaLatex', 'parameters', 'notes']
    };

    const response = await callGeminiWithFallback({
      ai,
      contents: `Yêu cầu mô phỏng: "${cleanPrompt}"`,
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema,
      thinkingLevel: ThinkingLevel.LOW,
      timeoutMs: 28000
    });

    const parsed = safeParseGeminiJson<any>(response.text, {});
    const validEngines = [
      'collision_1d',
      'incline_forces',
      'wave_standing',
      'projectile_drag',
      'optics_lens',
      'math_tangent'
    ];
    const engine = validEngines.includes(parsed?.engine) ? parsed.engine : 'incline_forces';

    const config = {
      engine,
      title: String(parsed?.title || cleanPrompt).slice(0, 110),
      summary: String(parsed?.summary || 'Mô phỏng được tạo tự động từ câu lệnh của bạn.'),
      formulaLatex: String(parsed?.formulaLatex || '$\\vec{F} = m\\vec{a}$'),
      parameters:
        Array.isArray(parsed?.parameters) && parsed.parameters.length > 0
          ? parsed.parameters.slice(0, 4).map((p: any, i: number) => ({
              key: String(p.key || `k${i}`),
              label: String(p.label || `Thông số ${i + 1}`),
              unit: String(p.unit || ''),
              min: Number.isFinite(Number(p.min)) ? Number(p.min) : 0,
              max: Number.isFinite(Number(p.max)) ? Number(p.max) : 100,
              step: Number.isFinite(Number(p.step)) && Number(p.step) > 0 ? Number(p.step) : 1,
              value: Number.isFinite(Number(p.value)) ? Number(p.value) : 10
            }))
          : [
              { key: 'p1', label: 'Biên độ / Vận tốc', unit: 'm/s', min: 1, max: 30, step: 0.5, value: 12 },
              { key: 'p2', label: 'Góc nghiêng / Tần số', unit: '°', min: 5, max: 75, step: 1, value: 30 },
              { key: 'p3', label: 'Hệ số ma sát / Tắt dần', unit: '', min: 0, max: 0.8, step: 0.02, value: 0.12 }
            ],
      notes: Array.isArray(parsed?.notes) ? parsed.notes.slice(0, 4).map((n: any) => String(n)) : []
    };

    return res.json({ success: true, config });
  } catch (err: any) {
    console.error('text-to-sim error:', err);
    return res.status(geminiErrorStatus(err)).json({ error: extractCleanErrorMessage(err) });
  }
});

// =====================================================================
// FUTURE LAB #5: SYNAPSE VOICE OS INTENT ROUTER
// =====================================================================
app.post('/api/gemini/voice-os-intent', async (req: Request, res: Response) => {
  try {
    const { command = '', language = 'vi' } = req.body || {};
    const cleanCmd = String(command || '').trim().slice(0, 400);
    if (!cleanCmd) {
      return res.status(400).json({ error: 'Vui lòng nói hoặc nhập lệnh điều khiển.' });
    }

    const ai = getGenAI();
    const systemInstruction = `Bạn là Synapse Voice OS Router thông minh và cẩn trọng.
QUY TẮC BẮT BUỘC:
1. Nếu lệnh người dùng MƠ HỒ, quá ngắn (1-2 từ vô nghĩa/nhiễu micro), sai chính tả nặng không chắc ý định, hoặc có nhiều khả năng trùng nhau (đặc biệt KHÔNG ĐƯỢC tự đoán bừa sang "navigate_monument" / Đại công trình nếu người dùng không nói rõ tên hoặc số công trình!) -> BẮT BUỘC chọn actionType="clarify", viết câu hỏi lại lịch sự ngắn gọn vào replyVi (ví dụ: "Mình chưa nghe rõ ý bạn muốn mở mục nào — bạn nói lại rõ hơn hoặc chọn 1 gợi ý bên dưới nhé?") và liệt kê 2-3 gợi ý hợp lý trong clarifyOptions ([{label, command}]).
2. Chỉ điều hướng ("navigate", "navigate_math_sim", "navigate_future", "navigate_monument", "set_background", "toggle_theme", "timer", "open_tutor") khi ý định rõ ràng (>75% chắc chắn).
3. Nếu người dùng hỏi kiến thức/công thức/khái niệm khoa học -> chọn actionType="answer_qa" và viết câu trả lời súc tích dễ hiểu (2-3 câu) vào replyVi.
- actionType nhận: "navigate" | "navigate_math_sim" | "navigate_future" | "navigate_monument" | "set_background" | "toggle_theme" | "timer" | "open_tutor" | "answer_qa" | "clarify" | "none"
- targetSubject (khi navigate): "overview" | "roadmap" | "synapse_v2" | "spatial_3d" | "math" | "math_sims" | "physics" | "physics_sims" | "chemistry" | "chemistry_sims" | "biology" | "biology_sims" | "cs" | "cs_sims" | "exams" | "arena" | "forum" | "growth_hub" | "showcase"
- targetMathTab (khi navigate_math_sim): "grapher" | "geometry" | "math3d"
- targetFutureTab (khi navigate_future): "megastructures" | "galaxy3d" | "text_to_sim" | "paper_to_sim" | "infinite_canvas" | "audio_fft" | "silicon_neural" | "phone_sensor_lab" | "dual_hand_sandbox" | "chem_reaction_3d" | "chem_orbital_vsepr_3d" | "bio_cell_atlas_3d" | "bio_dna_crispr_3d"
- bgStyle (khi set_background): "ecosystem" | "molecules" | "ocean" | "sky" | "constellations" | "cosmic_galaxy" | "blueprint_tech" | "studio_grid" | "aurora_clean" | "minimal_solid"
- timerAction: "start" | "pause" | "reset"
- tutorSubject: "math" | "physics" | "chemistry" | "biology" | "cs"`;

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        replyVi: { type: Type.STRING },
        actionType: { type: Type.STRING },
        targetSubject: { type: Type.STRING },
        targetMathTab: { type: Type.STRING },
        targetFutureTab: { type: Type.STRING },
        targetMonumentId: { type: Type.STRING },
        bgStyle: { type: Type.STRING },
        darkMode: { type: Type.BOOLEAN },
        timerAction: { type: Type.STRING },
        tutorSubject: { type: Type.STRING },
        tutorQuestion: { type: Type.STRING },
        clarifyOptions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              label: { type: Type.STRING },
              command: { type: Type.STRING }
            },
            required: ['label', 'command']
          }
        }
      },
      required: ['replyVi', 'actionType']
    };

    const response = await callGeminiWithFallback({
      ai,
      contents: `Lệnh người dùng (${language}): "${cleanCmd}"`,
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema,
      thinkingLevel: ThinkingLevel.LOW,
      timeoutMs: 12000
    });

    const parsed = safeParseGeminiJson<any>(response.text, {
      replyVi: 'Đã ghi nhận yêu cầu của bạn.',
      actionType: 'none'
    });

    return res.json({ success: true, plan: parsed });
  } catch (err: any) {
    console.error('voice-os-intent error:', err);
    return res.status(geminiErrorStatus(err)).json({ error: extractCleanErrorMessage(err) });
  }
});

// =====================================================================
// FEATURE #1: LIVE VOICE + SCREEN VISION CO-PILOT
// =====================================================================
app.post('/api/gemini/live-copilot', async (req: Request, res: Response) => {
  try {
    const {
      question = '',
      subject = 'general',
      language = 'vi',
      workspaceTitle = '',
      workspaceSummary = '',
      codeSnippet = '',
      codeLanguage = '',
      paramsSummary = '',
      formula = '',
      imageBase64 = '',
      mimeType = 'image/jpeg'
    } = req.body || {};

    const cleanQ = String(question || '').trim().slice(0, 800);
    if (!cleanQ) {
      return res.status(400).json({ error: 'Vui lòng nói hoặc nhập câu hỏi cho Live Co-Pilot.' });
    }

    const ai = getGenAI();
    const systemInstruction = `Bạn là Synapse Live Voice + Vision Co-Pilot (đọc thành tiếng tự nhiên, súc tích 2–4 câu, trực diện vào màn hình/canvas/code đang mở).
- Luôn trả lời bằng ${language === 'en' ? 'English' : 'Tiếng Việt chuẩn học thuật, gần gũi như thầy cô đang đứng cạnh bàn học'}.
- Quan sát ảnh chụp màn hình / canvas mô phỏng (nếu có) và mã nguồn / thông số hiện tại để chỉ ra đúng chi tiết học sinh đang xem hoặc chỗ sai cần sửa.
- Không đọc ký hiệu LaTeX rườm rà trong spokenAnswer (hãy diễn đạt tự nhiên để Web Speech đọc hay), đưa công thức LaTeX chuẩn vào formulaLatex nếu cần.`;

    const contextPrompt = [
      `Môn / Khu vực đang mở: ${subject}`,
      workspaceTitle ? `Tiêu đề workspace: ${workspaceTitle}` : '',
      workspaceSummary ? `Mô tả bối cảnh: ${workspaceSummary}` : '',
      paramsSummary ? `Thông số hiện tại: ${paramsSummary}` : '',
      formula ? `Công thức hiện tại: ${formula}` : '',
      codeSnippet ? `Mã nguồn (${codeLanguage || 'code'}):\n\`\`\`\n${String(codeSnippet).slice(0, 3500)}\n\`\`\`` : '',
      `Câu hỏi của học sinh: "${cleanQ}"`
    ]
      .filter(Boolean)
      .join('\n');

    const contents: any[] = [{ text: contextPrompt }];
    if (typeof imageBase64 === 'string' && imageBase64.length > 100) {
      const cleanB64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
      contents.push({
        inlineData: {
          mimeType: String(mimeType || 'image/jpeg'),
          data: cleanB64
        }
      });
    }

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        spokenAnswer: { type: Type.STRING },
        visualPinHint: { type: Type.STRING },
        formulaLatex: { type: Type.STRING },
        highlightLines: { type: Type.ARRAY, items: { type: Type.INTEGER } },
        nextStepQuestion: { type: Type.STRING }
      },
      required: ['spokenAnswer']
    };

    const response = await callGeminiWithFallback({
      ai,
      contents,
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema,
      thinkingLevel: ThinkingLevel.LOW,
      timeoutMs: 15000
    });

    const parsed = safeParseGeminiJson<any>(response.text, {
      spokenAnswer: 'Mình đã tiếp nhận câu hỏi của bạn, hãy kiểm tra lại các bước biến đổi và thông số trên màn hình nhé.',
      visualPinHint: '',
      formulaLatex: formula || '',
      highlightLines: [],
      nextStepQuestion: ''
    });

    return res.json({ success: true, data: parsed });
  } catch (err: any) {
    console.error('live-copilot error:', err);
    return res.status(geminiErrorStatus(err)).json({ error: extractCleanErrorMessage(err) });
  }
});

// =====================================================================
// FEATURE #6: AI 3BLUE1BROWN MOTION REEL GENERATOR
// =====================================================================
app.post('/api/gemini/motion-reel', async (req: Request, res: Response) => {
  try {
    const { topic = '', subject = 'math', language = 'vi' } = req.body || {};
    const cleanTopic = String(topic || '').trim().slice(0, 300);
    if (!cleanTopic) {
      return res.status(400).json({ error: 'Vui lòng nhập chủ đề Toán / Vật lí / Thuật toán để dựng Motion Reel.' });
    }

    const ai = getGenAI();
    const systemInstruction = `Bạn là Đạo diễn Đồ họa STEM phong cách 3Blue1Brown (nền tối #070b14, nét vector phát sáng sắc nét, giảng trực quan từng cảnh).
Hãy thiết kế một kịch bản video ngắn 5 cảnh (tổng ~25-32 giây) giải thích sâu bản chất của chủ đề được hỏi.
Mỗi cảnh chọn visualKind PHÙ HỢP NHẤT trong danh sách:
- "derivative_tangent": tiếp tuyến trượt dọc đường cong f(x) và đạo hàm f'(x)
- "integral_area": tổng Riemann & diện tích dưới đường cong f(x)
- "vector_addition": quy tắc hình bình hành & phép biến đổi vector 2D
- "phasor_circle": chuyển động tròn đều chiếu sang đồ thị sin/cos (dao động điều hòa / RLC)
- "wave_superposition": giao thoa sóng & sóng dừng
- "parabola_vertex": khảo sát cực trị parabol & quỹ đạo ném xiên
- "binary_search": thu hẹp đoạn [L, R] tìm kiếm nhị phân trên mảng tăng dần
Ngôn ngữ thuyết minh: ${language === 'en' ? 'English' : 'Tiếng Việt'}.`;

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        topicSummary: { type: Type.STRING },
        scenes: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              caption: { type: Type.STRING },
              narration: { type: Type.STRING },
              formula: { type: Type.STRING },
              visualKind: { type: Type.STRING },
              durationSec: { type: Type.NUMBER },
              accentHex: { type: Type.STRING },
              paramA: { type: Type.NUMBER },
              paramB: { type: Type.NUMBER },
              keyLabels: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ['title', 'caption', 'narration', 'formula', 'visualKind', 'durationSec', 'accentHex']
          }
        }
      },
      required: ['title', 'topicSummary', 'scenes']
    };

    const response = await callGeminiWithFallback({
      ai,
      contents: `Hãy tạo kịch bản 5 cảnh 3Blue1Brown cho chủ đề (${subject}): "${cleanTopic}".`,
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema,
      thinkingLevel: ThinkingLevel.LOW,
      timeoutMs: 18000
    });

    const parsed = safeParseGeminiJson<any>(response.text, null);
    if (!parsed || !Array.isArray(parsed.scenes) || parsed.scenes.length === 0) {
      return res.status(502).json({ error: 'Không phân tích được kịch bản Motion Reel từ AI.' });
    }

    const validKinds = [
      'derivative_tangent',
      'integral_area',
      'vector_addition',
      'phasor_circle',
      'wave_superposition',
      'parabola_vertex',
      'binary_search'
    ];

    const normalized = {
      title: String(parsed.title || cleanTopic).slice(0, 120),
      topicSummary: String(parsed.topicSummary || ''),
      scenes: parsed.scenes.slice(0, 6).map((s: any, idx: number) => ({
        id: `scene-${idx + 1}`,
        title: String(s.title || `Cảnh ${idx + 1}`),
        caption: String(s.caption || ''),
        narration: String(s.narration || s.caption || ''),
        formula: String(s.formula || ''),
        visualKind: validKinds.includes(s.visualKind) ? s.visualKind : 'derivative_tangent',
        durationSec: Math.min(10, Math.max(4, Number(s.durationSec) || 5.5)),
        accentHex: /^#[0-9a-fA-F]{6}$/.test(String(s.accentHex || '')) ? String(s.accentHex) : '#38bdf8',
        paramA: Number.isFinite(Number(s.paramA)) ? Number(s.paramA) : 1.2,
        paramB: Number.isFinite(Number(s.paramB)) ? Number(s.paramB) : 0.8,
        keyLabels: Array.isArray(s.keyLabels) ? s.keyLabels.slice(0, 4).map(String) : []
      }))
    };

    return res.json({ success: true, reel: normalized });
  } catch (err: any) {
    console.error('motion-reel error:', err);
    return res.status(geminiErrorStatus(err)).json({ error: extractCleanErrorMessage(err) });
  }
});

// =====================================================================
// FEATURE #5: LIVE CODE-TO-ANIMATION LINE-BY-LINE STEP TRACER (PYTHON & C++)
// =====================================================================
function execPythonTraceInTempDir(
  pyCode: string,
  inputData: string,
  timeoutMs = 1500
): Promise<{
  ok: boolean;
  error?: string;
  stdout: string;
  steps: Array<{
    step: number;
    line: number;
    event: string;
    note: string;
    variables: Record<string, any>;
    arrayPreview?: { name: string; values: number[]; highlightIndices: number[] };
    outputSoFar: string;
  }>;
}> {
  return new Promise((resolve) => {
    let tmpDir = '';
    try {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'syn-trace-py-'));
      const userPath = path.join(tmpDir, 'user_sol.py');
      const driverPath = path.join(tmpDir, 'trace_driver.py');
      fs.writeFileSync(userPath, pyCode, 'utf8');

      const driverCode = `
import sys, json, io, os

USER_FILE = ${JSON.stringify(userPath)}
MAX_STEPS = 150
steps = []
buf = io.StringIO()
orig_stdout = sys.stdout
sys.stdout = buf

def serialize_val(v):
    if isinstance(v, (int, float, bool)):
        return v
    if isinstance(v, str):
        return v[:40]
    if isinstance(v, (list, tuple)):
        return [serialize_val(x) for x in list(v)[:18]]
    if isinstance(v, dict):
        out = {}
        for k, val in list(v.items())[:10]:
            out[str(k)] = serialize_val(val)
        return out
    return str(type(v).__name__)

def pick_array(vars_map):
    for k, v in vars_map.items():
        if isinstance(v, list) and len(v) > 0 and all(isinstance(x, (int, float)) for x in v):
            hl = []
            for idx_name in ('i', 'j', 'l', 'r', 'mid', 'low', 'high', 'idx', 'p', 'pos'):
                iv = vars_map.get(idx_name)
                if isinstance(iv, int) and 0 <= iv < len(v):
                    hl.append(iv)
            return {'name': str(k), 'values': [float(x) for x in v[:18]], 'highlightIndices': hl}
    return None

def tracer(frame, event, arg):
    if os.path.abspath(frame.f_code.co_filename) != os.path.abspath(USER_FILE):
        return None
    if event in ('line', 'return') and len(steps) < MAX_STEPS:
        loc = {}
        for k, v in frame.f_locals.items():
            if k.startswith('__') or callable(v) or getattr(v, '__name__', '') == 'sys':
                continue
            loc[k] = serialize_val(v)
        arr = pick_array(frame.f_locals)
        steps.append({
            'step': len(steps) + 1,
            'line': int(frame.f_lineno),
            'event': event,
            'note': f"{frame.f_code.co_name or 'main'} · line {frame.f_lineno}",
            'variables': loc,
            'arrayPreview': arr,
            'outputSoFar': buf.getvalue()[:500]
        })
    return tracer

code_src = open(USER_FILE, 'r', encoding='utf-8').read()
compiled = compile(code_src, USER_FILE, 'exec')
glb = {'__name__': '__main__', '__file__': USER_FILE}
err_msg = None
sys.settrace(tracer)
try:
    exec(compiled, glb, glb)
except Exception as ex:
    err_msg = f"{type(ex).__name__}: {ex}"
finally:
    sys.settrace(None)
    sys.stdout = orig_stdout

print(json.dumps({
    'ok': err_msg is None,
    'error': err_msg,
    'stdout': buf.getvalue(),
    'steps': steps
}, ensure_ascii=False))
`;
      fs.writeFileSync(driverPath, driverCode, 'utf8');

      const child = execFile(
        'python3',
        ['-I', driverPath],
        { cwd: tmpDir, timeout: timeoutMs, maxBuffer: 2 * 1024 * 1024 },
        (error, stdout, stderr) => {
          try {
            fs.rmSync(tmpDir, { recursive: true, force: true });
          } catch {}
          if (stdout) {
            try {
              const parsed = JSON.parse(stdout);
              return resolve(parsed);
            } catch {}
          }
          resolve({
            ok: false,
            error: String(stderr || error?.message || 'Lỗi chạy Python Tracer'),
            stdout: '',
            steps: []
          });
        }
      );
      if (child.stdin) {
        child.stdin.write(inputData || '');
        child.stdin.end();
      }
    } catch (e: any) {
      if (tmpDir) {
        try {
          fs.rmSync(tmpDir, { recursive: true, force: true });
        } catch {}
      }
      resolve({ ok: false, error: e?.message || 'Trace init failed', stdout: '', steps: [] });
    }
  });
}

function compileAndRunCppInTempDir(
  cppCode: string,
  inputData: string,
  timeoutMs = 1500
): Promise<{ ok: boolean; stdout: string; stderr: string; runtimeMs: number }> {
  return new Promise((resolve) => {
    let tmpDir = '';
    try {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'syn-cpp-'));
      const srcPath = path.join(tmpDir, 'main.cpp');
      const binPath = path.join(tmpDir, 'main.out');
      fs.writeFileSync(srcPath, cppCode, 'utf8');

      execFile(
        'g++',
        ['-std=c++20', '-O0', srcPath, '-o', binPath],
        { cwd: tmpDir, timeout: 6000, maxBuffer: 1024 * 1024 },
        (compileErr, _cOut, compileStderr) => {
          if (compileErr) {
            try {
              fs.rmSync(tmpDir, { recursive: true, force: true });
            } catch {}
            return resolve({
              ok: false,
              stdout: '',
              stderr: String(compileStderr || compileErr.message || 'Compile error'),
              runtimeMs: 0
            });
          }
          const start = Date.now();
          const child = execFile(
            binPath,
            [],
            { cwd: tmpDir, timeout: timeoutMs, maxBuffer: 1024 * 1024 },
            (runErr, runOut, runErrStr) => {
              const elapsed = Date.now() - start;
              try {
                fs.rmSync(tmpDir, { recursive: true, force: true });
              } catch {}
              resolve({
                ok: !runErr,
                stdout: String(runOut || ''),
                stderr: runErr ? String(runErrStr || (runErr.killed ? 'Time Limit Exceeded (TLE)' : runErr.message)) : '',
                runtimeMs: elapsed
              });
            }
          );
          if (child.stdin) {
            child.stdin.write(inputData || '');
            child.stdin.end();
          }
        }
      );
    } catch (e: any) {
      if (tmpDir) {
        try {
          fs.rmSync(tmpDir, { recursive: true, force: true });
        } catch {}
      }
      resolve({ ok: false, stdout: '', stderr: e?.message || 'Execution error', runtimeMs: 0 });
    }
  });
}

app.post('/api/cs/trace-code', async (req: Request, res: Response) => {
  try {
    const { code = '', language = 'cpp', input = '' } = req.body || {};
    const cleanCode = String(code || '');
    if (!cleanCode.trim()) {
      return res.status(400).json({ error: 'Mã nguồn không được để trống.' });
    }

    if (language === 'python') {
      const pyTrace = await execPythonTraceInTempDir(cleanCode, String(input || ''));
      if (!pyTrace.ok && pyTrace.steps.length === 0) {
        return res.status(400).json({ error: pyTrace.error || 'Lỗi chạy Python.' });
      }
      return res.json({
        success: true,
        engine: 'python_sys_settrace',
        stdout: pyTrace.stdout,
        steps: pyTrace.steps
      });
    }

    // C++20: verify compilation and real stdout via g++, then generate accurate line-by-line execution trace
    const cppRun = await compileAndRunCppInTempDir(cleanCode, String(input || ''));
    if (!cppRun.ok && cppRun.stderr) {
      return res.status(400).json({ error: cppRun.stderr });
    }

    const numberedCode = cleanCode
      .split('\n')
      .map((ln, idx) => `${idx + 1}: ${ln}`)
      .join('\n')
      .slice(0, 5000);

    const ai = getGenAI();
    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        summary: { type: Type.STRING },
        steps: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              step: { type: Type.INTEGER },
              line: { type: Type.INTEGER },
              note: { type: Type.STRING },
              varsJson: { type: Type.STRING },
              arrayName: { type: Type.STRING },
              arrayValues: { type: Type.ARRAY, items: { type: Type.NUMBER } },
              highlightIndices: { type: Type.ARRAY, items: { type: Type.INTEGER } },
              outputSoFar: { type: Type.STRING }
            },
            required: ['step', 'line', 'note', 'varsJson', 'outputSoFar']
          }
        }
      },
      required: ['summary', 'steps']
    };

    const response = await callGeminiWithFallback({
      ai,
      contents: `Hãy truy vết từng bước thực thi (tối đa 45 bước quan trọng nhất, đúng từng dòng lệnh) cho mã nguồn C++20 sau với input "${String(input || '').slice(0, 600)}". Đầu ra thực tế đã biên dịch bằng g++ là: "${cppRun.stdout.slice(0, 600)}".
Mã nguồn có số dòng:
${numberedCode}
Lưu ý: varsJson là chuỗi JSON object chứa giá trị các biến đang thay đổi tại dòng đó (ví dụ '{"i":2,"sum":6}'). Nếu có mảng/vector/DP 1D, điền arrayName, arrayValues, highlightIndices.`,
      responseMimeType: 'application/json',
      responseSchema,
      thinkingLevel: ThinkingLevel.LOW,
      timeoutMs: 16000
    });

    const parsed = safeParseGeminiJson<any>(response.text, { summary: '', steps: [] });
    const steps = Array.isArray(parsed?.steps)
      ? parsed.steps.map((st: any, idx: number) => {
          let variables: Record<string, any> = {};
          try {
            variables = JSON.parse(String(st.varsJson || '{}'));
          } catch {}
          const arrVals = Array.isArray(st.arrayValues) ? st.arrayValues.map(Number) : [];
          return {
            step: idx + 1,
            line: Math.max(1, Number(st.line) || 1),
            event: 'line',
            note: String(st.note || `Step ${idx + 1}`),
            variables,
            arrayPreview:
              arrVals.length > 0
                ? {
                    name: String(st.arrayName || 'a'),
                    values: arrVals.slice(0, 20),
                    highlightIndices: Array.isArray(st.highlightIndices)
                      ? st.highlightIndices.map(Number)
                      : []
                  }
                : undefined,
            outputSoFar: String(st.outputSoFar || '')
          };
        })
      : [];

    return res.json({
      success: true,
      engine: 'g++_verified_trace',
      summary: String(parsed?.summary || ''),
      stdout: cppRun.stdout,
      runtimeMs: cppRun.runtimeMs,
      steps
    });
  } catch (err: any) {
    console.error('trace-code error:', err);
    return res.status(geminiErrorStatus(err)).json({ error: extractCleanErrorMessage(err) });
  }
});

// =====================================================================
// FEATURE #3: LIVE PHONE SENSOR TELEMETRY ROOMS (/ws/sensor-lab)
// =====================================================================
interface SensorLabRoom {
  roomCode: string;
  createdAt: number;
  emptySince: number | null;
  experimentMode: string;
  hosts: Set<WebSocket>;
  mobiles: Set<WebSocket>;
}
const sensorLabRooms = new Map<string, SensorLabRoom>();

setInterval(() => {
  const now = Date.now();
  for (const [code, room] of sensorLabRooms.entries()) {
    if (room.hosts.size === 0 && room.mobiles.size === 0 && room.emptySince && now - room.emptySince > 5 * 60 * 1000) {
      sensorLabRooms.delete(code);
    }
  }
}, 45000);

function broadcastSensorRoster(room: SensorLabRoom) {
  const payload = JSON.stringify({
    type: 'sensor:roster',
    roomCode: room.roomCode,
    hostCount: room.hosts.size,
    mobileCount: room.mobiles.size,
    experimentMode: room.experimentMode
  });
  for (const ws of [...room.hosts, ...room.mobiles]) {
    if (ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(payload);
      } catch {}
    }
  }
}

interface RemoteControlRoom {
  roomCode: string;
  createdAt: number;
  emptySince: number | null;
  hostPageLabel: string;
  hostSubject: string;
  hosts: Set<WebSocket>;
  controllers: Set<WebSocket>;
}
const remoteControlRooms = new Map<string, RemoteControlRoom>();

setInterval(() => {
  const now = Date.now();
  for (const [code, room] of remoteControlRooms.entries()) {
    if (
      room.hosts.size === 0 &&
      room.controllers.size === 0 &&
      room.emptySince &&
      now - room.emptySince > 10 * 60 * 1000
    ) {
      remoteControlRooms.delete(code);
    }
  }
}, 45000);

function broadcastRemoteRoster(room: RemoteControlRoom) {
  const payload = JSON.stringify({
    type: 'remote:roster',
    roomCode: room.roomCode,
    hostCount: room.hosts.size,
    controllerCount: room.controllers.size,
    hostPageLabel: room.hostPageLabel,
    hostSubject: room.hostSubject
  });
  for (const ws of [...room.hosts, ...room.controllers]) {
    if (ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(payload);
      } catch {}
    }
  }
}

function attachSpatialCoopWebSocket(httpServer: http.Server): void {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 512 * 1024 });
  const wssSensor = new WebSocketServer({ noServer: true, maxPayload: 128 * 1024 });
  const wssRemote = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });
  const wssMeet = new WebSocketServer({ noServer: true, maxPayload: 512 * 1024 });
  const wssPremium = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });

  httpServer.on('upgrade', (request, socket, head) => {
    const reqUrl = request.url || '';
    const pathname = reqUrl.split('?')[0];
    if (pathname === '/ws/spatial-coop') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
      return;
    }
    if (pathname === '/ws/sensor-lab') {
      wssSensor.handleUpgrade(request, socket, head, (ws) => {
        wssSensor.emit('connection', ws, request);
      });
      return;
    }
    if (pathname === '/ws/remote-control') {
      wssRemote.handleUpgrade(request, socket, head, (ws) => {
        wssRemote.emit('connection', ws, request);
      });
      return;
    }
    if (pathname === '/ws/meet') {
      wssMeet.handleUpgrade(request, socket, head, (ws) => {
        wssMeet.emit('connection', ws, request);
      });
      return;
    }
    if (pathname === '/ws/premium') {
      wssPremium.handleUpgrade(request, socket, head, (ws) => {
        wssPremium.emit('connection', ws, request);
      });
      return;
    }
  });

  wssPremium.on('connection', (ws: WebSocket) => {
    premiumWsClients.add(ws);
    try {
      ws.send(
        JSON.stringify({
          type: 'premium:state',
          state: premiumStore,
          timestamp: Date.now(),
        })
      );
    } catch {
      premiumWsClients.delete(ws);
    }
    ws.on('close', () => {
      premiumWsClients.delete(ws);
    });
    ws.on('error', () => {
      premiumWsClients.delete(ws);
    });
  });

  wssSensor.on('connection', (ws: WebSocket) => {
    let joinedCode: string | null = null;
    let role: 'host' | 'mobile' = 'host';

    const leaveSensorRoom = () => {
      if (!joinedCode) return;
      const room = sensorLabRooms.get(joinedCode);
      if (room) {
        room.hosts.delete(ws);
        room.mobiles.delete(ws);
        if (room.hosts.size === 0 && room.mobiles.size === 0) {
          room.emptySince = Date.now();
        }
        broadcastSensorRoster(room);
      }
      joinedCode = null;
    };

    ws.on('close', leaveSensorRoom);
    ws.on('error', leaveSensorRoom);

    ws.on('message', (raw) => {
      let msg: any = null;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }
      if (!msg || typeof msg.type !== 'string') return;

      if (msg.type === 'sensor:join') {
        const code = String(msg.roomCode || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
        if (!code) return;
        if (joinedCode && joinedCode !== code) leaveSensorRoom();

        role = msg.role === 'mobile' ? 'mobile' : 'host';
        let room = sensorLabRooms.get(code);
        if (!room) {
          room = {
            roomCode: code,
            createdAt: Date.now(),
            emptySince: null,
            experimentMode: String(msg.experimentMode || 'shm_spring'),
            hosts: new Set(),
            mobiles: new Set()
          };
          sensorLabRooms.set(code, room);
        }
        room.emptySince = null;
        if (role === 'mobile') room.mobiles.add(ws);
        else room.hosts.add(ws);
        joinedCode = code;
        broadcastSensorRoster(room);
        return;
      }

      if (!joinedCode) return;
      const room = sensorLabRooms.get(joinedCode);
      if (!room) return;

      if (msg.type === 'sensor:sample') {
        const relay = JSON.stringify({
          type: 'sensor:sample',
          ax: Number(msg.ax) || 0,
          ay: Number(msg.ay) || 0,
          az: Number(msg.az) || 0,
          alpha: Number(msg.alpha) || 0,
          beta: Number(msg.beta) || 0,
          gamma: Number(msg.gamma) || 0,
          t: Number(msg.t) || Date.now()
        });
        for (const hostWs of room.hosts) {
          if (hostWs !== ws && hostWs.readyState === WebSocket.OPEN) {
            try {
              hostWs.send(relay);
            } catch {}
          }
        }
      } else if (msg.type === 'sensor:mode' && typeof msg.experimentMode === 'string') {
        room.experimentMode = msg.experimentMode.slice(0, 40);
        broadcastSensorRoster(room);
      }
    });
  });

  wssRemote.on('connection', (ws: WebSocket) => {
    let joinedCode: string | null = null;
    let role: 'host' | 'controller' = 'host';

    const leaveRemoteRoom = () => {
      if (!joinedCode) return;
      const room = remoteControlRooms.get(joinedCode);
      if (room) {
        room.hosts.delete(ws);
        room.controllers.delete(ws);
        if (room.hosts.size === 0 && room.controllers.size === 0) {
          room.emptySince = Date.now();
        }
        broadcastRemoteRoster(room);
      }
      joinedCode = null;
    };

    ws.on('close', leaveRemoteRoom);
    ws.on('error', leaveRemoteRoom);

    ws.on('message', (raw) => {
      let msg: any = null;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }
      if (!msg || typeof msg.type !== 'string') return;

      if (msg.type === 'remote:join') {
        const code = String(msg.roomCode || '')
          .trim()
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '')
          .slice(0, 12);
        if (!code) return;
        if (joinedCode && joinedCode !== code) leaveRemoteRoom();

        role = msg.role === 'controller' ? 'controller' : 'host';
        let room = remoteControlRooms.get(code);
        if (!room) {
          room = {
            roomCode: code,
            createdAt: Date.now(),
            emptySince: null,
            hostPageLabel: String(msg.hostPageLabel || 'Synapse STEM').slice(0, 80),
            hostSubject: String(msg.hostSubject || 'overview').slice(0, 32),
            hosts: new Set(),
            controllers: new Set()
          };
          remoteControlRooms.set(code, room);
        }
        room.emptySince = null;
        if (role === 'controller') {
          room.controllers.add(ws);
        } else {
          room.hosts.add(ws);
          if (typeof msg.hostPageLabel === 'string') {
            room.hostPageLabel = msg.hostPageLabel.slice(0, 80);
          }
          if (typeof msg.hostSubject === 'string') {
            room.hostSubject = msg.hostSubject.slice(0, 32);
          }
        }
        joinedCode = code;
        broadcastRemoteRoster(room);
        return;
      }

      if (!joinedCode) return;
      const room = remoteControlRooms.get(joinedCode);
      if (!room) return;

      if (msg.type === 'remote:host_state') {
        if (typeof msg.hostPageLabel === 'string') {
          room.hostPageLabel = msg.hostPageLabel.slice(0, 80);
        }
        if (typeof msg.hostSubject === 'string') {
          room.hostSubject = msg.hostSubject.slice(0, 32);
        }
        broadcastRemoteRoster(room);
        return;
      }

      if (msg.type === 'remote:cmd' && msg.command && typeof msg.command === 'object') {
        const relay = JSON.stringify({
          type: 'remote:cmd',
          command: msg.command,
          t: Date.now()
        });
        for (const hostWs of room.hosts) {
          if (hostWs !== ws && hostWs.readyState === WebSocket.OPEN) {
            try {
              hostWs.send(relay);
            } catch {}
          }
        }
      }
    });
  });

  const heartbeatInterval = setInterval(() => {
    for (const client of wss.clients) {
      const anyClient = client as any;
      if (anyClient._coopAlive === false) {
        try {
          client.terminate();
        } catch {}
        continue;
      }
      anyClient._coopAlive = false;
      try {
        client.ping();
      } catch {}
    }
  }, 25000);

  wss.on('close', () => {
    clearInterval(heartbeatInterval);
  });

  wss.on('connection', (ws: WebSocket) => {
    (ws as any)._coopAlive = true;
    ws.on('pong', () => {
      (ws as any)._coopAlive = true;
    });

    let joinedRoomId: string | null = null;
    let joinedPeerId: string | null = null;

    const detachFromRoom = () => {
      if (!joinedRoomId || !joinedPeerId) return;
      const room = spatialCoopRooms.get(joinedRoomId);
      if (!room) {
        joinedRoomId = null;
        joinedPeerId = null;
        return;
      }
      const existing = room.peers.get(joinedPeerId);
      if (existing && existing.ws === ws) {
        room.peers.delete(joinedPeerId);
        if (room.peers.size === 0) {
          room.emptySince = Date.now();
        }
        broadcastCoopRoom(room, {
          type: 'room:peer_left',
          peerId: joinedPeerId,
          peers: serializeCoopRoster(room)
        });
      }
      joinedRoomId = null;
      joinedPeerId = null;
    };

    ws.on('close', detachFromRoom);
    ws.on('error', detachFromRoom);

    ws.on('message', (raw) => {
      let msg: any = null;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }
      if (!msg || typeof msg.type !== 'string') return;

      if (msg.type === 'join') {
        const roomCode = String(msg.roomId || '').trim().toUpperCase().slice(0, 16);
        const peerId = String(msg.peer?.peerId || '').trim().slice(0, 64);
        const peerName = String(msg.peer?.name || 'Bạn học').trim().slice(0, 60) || 'Bạn học';
        const peerAvatar =
          typeof msg.peer?.avatar === 'string' ? msg.peer.avatar.slice(0, 512) : undefined;

        if (!roomCode || !peerId) {
          ws.send(JSON.stringify({ type: 'error', code: 'invalid_join', message: 'Thiếu mã phòng hoặc ID.' }));
          return;
        }

        let room = spatialCoopRooms.get(roomCode);
        if (!room && msg.createIfMissing) {
          const state = defaultCoopModelState(msg.createIfMissing.modelState);
          room = {
            roomId: roomCode,
            title: String(msg.createIfMissing.title || `Phòng 3D ${roomCode}`).slice(0, 80),
            hostName: String(msg.createIfMissing.hostName || peerName).slice(0, 60),
            modelTitle: String(msg.createIfMissing.modelTitle || state.modeId || 'Mô hình 3D').slice(0, 80),
            isPublic: msg.createIfMissing.isPublic !== false,
            maxMembers: COOP_MAX_MEMBERS,
            createdAt: new Date().toISOString(),
            emptySince: null,
            modelState: state,
            peers: new Map()
          };
          spatialCoopRooms.set(roomCode, room);
        }

        if (!room) {
          ws.send(
            JSON.stringify({
              type: 'error',
              code: 'room_not_found',
              message: 'Phòng 3D không tồn tại hoặc đã đóng.'
            })
          );
          return;
        }

        const alreadyIn = room.peers.get(peerId);
        if (!alreadyIn && room.peers.size >= room.maxMembers) {
          ws.send(
            JSON.stringify({
              type: 'error',
              code: 'room_full',
              message: `Phòng 3D "${room.title}" đã đủ ${room.maxMembers}/${room.maxMembers} thành viên.`
            })
          );
          return;
        }

        if (joinedRoomId && joinedRoomId !== roomCode) {
          detachFromRoom();
        }

        const assignedColor = alreadyIn ? alreadyIn.colorHex : pickAvailableCoopColor(room);
        if (alreadyIn && alreadyIn.ws !== ws) {
          try {
            alreadyIn.ws.close(1000, 'replaced');
          } catch {}
        }

        const peerRecord: CoopServerPeer = {
          peerId,
          name: peerName,
          avatar: peerAvatar,
          colorHex: assignedColor,
          handActive: false,
          handCount: 0,
          gesture: 'none',
          joinedAt: alreadyIn?.joinedAt || new Date().toISOString(),
          ws,
          latestPose: alreadyIn?.latestPose,
          isAlive: true
        };
        room.peers.set(peerId, peerRecord);
        room.emptySince = null;
        joinedRoomId = roomCode;
        joinedPeerId = peerId;

        const peerPoses: any[] = [];
        for (const p of room.peers.values()) {
          if (p.peerId !== peerId && p.latestPose) {
            peerPoses.push(p.latestPose);
          }
        }

        ws.send(
          JSON.stringify({
            type: 'room:state',
            room: serializeCoopSummary(room),
            selfPeerId: peerId,
            selfColorHex: assignedColor,
            peers: serializeCoopRoster(room),
            modelState: room.modelState,
            peerPoses
          })
        );

        broadcastCoopRoom(
          room,
          {
            type: 'room:peer_joined',
            peer: {
              peerId: peerRecord.peerId,
              name: peerRecord.name,
              avatar: peerRecord.avatar,
              colorHex: peerRecord.colorHex,
              handActive: peerRecord.handActive,
              handCount: peerRecord.handCount,
              gesture: peerRecord.gesture,
              joinedAt: peerRecord.joinedAt
            },
            peers: serializeCoopRoster(room)
          },
          peerId
        );
        return;
      }

      if (msg.type === 'leave') {
        detachFromRoom();
        return;
      }

      if (!joinedRoomId || !joinedPeerId) return;
      const room = spatialCoopRooms.get(joinedRoomId);
      const sender = room?.peers.get(joinedPeerId);
      if (!room || !sender) return;

      if (msg.type === 'hand_pose') {
        const skeletons = Array.isArray(msg.skeletons) ? msg.skeletons.slice(0, 2) : [];
        const gesture = typeof msg.gesture === 'string' ? msg.gesture : 'none';
        const fingerCount = Number(msg.fingerCount) || 0;
        sender.handActive = skeletons.length > 0;
        sender.handCount = skeletons.length;
        sender.gesture = gesture;

        const posePayload = {
          type: 'room:hand_pose',
          peerId: sender.peerId,
          name: sender.name,
          colorHex: sender.colorHex,
          skeletons,
          fingerCount,
          gesture,
          updatedAt: Date.now()
        };
        sender.latestPose = posePayload;
        broadcastCoopRoom(room, posePayload, sender.peerId);
      } else if (msg.type === 'model_patch' && msg.patch && typeof msg.patch === 'object') {
        const patch = msg.patch as Record<string, any>;
        const allowedKeys = [
          'modeId',
          'customModel',
          'explodeVal',
          'scaleVal',
          'heightVal',
          'sliceEnabled',
          'sliceY',
          'finish',
          'paletteId',
          'rotY',
          'pitchX',
          'highlightedPartIdx',
          'isolatedPartIdx',
          'detachedOffsets'
        ];
        const applied: Record<string, any> = {};
        for (const k of allowedKeys) {
          if (k in patch) {
            room.modelState[k] = patch[k];
            applied[k] = patch[k];
          }
        }
        if (typeof patch.modelTitle === 'string' && patch.modelTitle.trim()) {
          room.modelTitle = patch.modelTitle.trim().slice(0, 80);
        }
        broadcastCoopRoom(
          room,
          {
            type: 'room:model_patch',
            originPeerId: sender.peerId,
            originName: sender.name,
            patch: applied,
            modelState: room.modelState,
            modelTitle: room.modelTitle
          },
          sender.peerId
        );
      } else if (msg.type === 'ping_3d') {
        broadcastCoopRoom(
          room,
          {
            type: 'room:ping_3d',
            peerId: sender.peerId,
            name: sender.name,
            colorHex: sender.colorHex,
            text: String(msg.text || 'Xem chi tiết này!').slice(0, 120)
          },
          sender.peerId
        );
      }
    });
  });

  // ==========================================
  // LIVE MEET CLASSROOM WEBSOCKET (/ws/meet)
  // ==========================================
  const MEET_AVATAR_COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6'];

  const broadcastMeet = (room: MeetRoomState, payload: Record<string, unknown>, excludePeerId?: string) => {
    const raw = JSON.stringify(payload);
    for (const [peerId, peer] of room.peers.entries()) {
      if (excludePeerId && peerId === excludePeerId) continue;
      if (peer.ws.readyState === WebSocket.OPEN) {
        peer.ws.send(raw);
      }
    }
  };

  const serializeMeetPeer = (p: MeetPeerRecord, room: MeetRoomState) => ({
    peerId: p.peerId,
    name: p.name,
    colorHex: p.avatarColor,
    micOn: p.micOn,
    camOn: p.camOn,
    screenSharing: p.screenSharing,
    handRaised: p.handRaised,
    isHost: p.peerId === room.hostPeerId,
    joinedAt: new Date(p.joinedAt).toISOString(),
  });

  wssMeet.on('connection', (ws: WebSocket) => {
    let currentRoomCode: string | null = null;
    let currentPeerId: string | null = null;

    const cleanupPeer = () => {
      if (!currentRoomCode || !currentPeerId) return;
      const room = meetRooms.get(currentRoomCode);
      if (room) {
        room.peers.delete(currentPeerId);
        broadcastMeet(room, { type: 'peer:left', peerId: currentPeerId });
        if (room.hostPeerId === currentPeerId) {
          const nextHost = Array.from(room.peers.values())[0] || null;
          room.hostPeerId = nextHost ? nextHost.peerId : null;
          if (nextHost) {
            broadcastMeet(room, {
              type: 'peers:sync',
              hostPeerId: room.hostPeerId,
              peers: Array.from(room.peers.values()).map((p) => serializeMeetPeer(p, room)),
            });
          }
        }
        if (room.peers.size === 0) {
          room.emptySince = Date.now();
        }
      }
      currentRoomCode = null;
      currentPeerId = null;
    };

    ws.on('close', cleanupPeer);
    ws.on('error', cleanupPeer);

    ws.on('message', (rawBuf) => {
      let msg: any;
      try {
        msg = JSON.parse(rawBuf.toString());
      } catch {
        return;
      }

      if (msg.type === 'join') {
        cleanupPeer();
        const code = String(msg.roomCode || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
        if (!code) {
          ws.send(JSON.stringify({ type: 'error', message: 'Mã phòng không hợp lệ.' }));
          return;
        }
        let room = meetRooms.get(code);
        if (!room) {
          const initialStage: 'grid' | '3d' | 'board' =
            msg.stageMode === 'grid' || msg.stageMode === 'board' ? msg.stageMode : '3d';
          const initialModelId = typeof msg.modelId === 'string' && msg.modelId.trim()
            ? msg.modelId.trim().slice(0, 80)
            : 'turbofan';
          room = createMeetRoomState(
            code,
            String(msg.title || 'Phòng học trực tuyến').slice(0, 60),
            initialStage,
            initialModelId
          );
          meetRooms.set(code, room);
        }
        room.emptySince = null;

        const peerId = `mp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
        const color = MEET_AVATAR_COLORS[room.peers.size % MEET_AVATAR_COLORS.length];
        if (!room.hostPeerId || !room.peers.has(room.hostPeerId)) {
          room.hostPeerId = peerId;
        }
        const peer: MeetPeerRecord = {
          peerId,
          ws,
          name: String(msg.name || 'Học viên STEM').trim().slice(0, 32) || 'Học viên STEM',
          micOn: Boolean(msg.micOn),
          camOn: Boolean(msg.camOn),
          screenSharing: false,
          handRaised: false,
          avatarColor: color,
          joinedAt: Date.now(),
        };
        room.peers.set(peerId, peer);
        currentRoomCode = code;
        currentPeerId = peerId;

        ws.send(
          JSON.stringify({
            type: 'room:joined',
            roomCode: room.roomCode,
            title: room.title,
            selfPeerId: peerId,
            hostPeerId: room.hostPeerId,
            stageMode: room.stageMode,
            shared3D: room.shared3D,
            whiteboardStrokes: room.whiteboardStrokes,
            whiteboardBackground: room.whiteboardBackground,
            activePoll: room.activePoll,
            timerState: room.timerState,
            pinnedNote: room.pinnedNote,
            peers: Array.from(room.peers.values()).map((p) => serializeMeetPeer(p, room)),
            messages: room.messages,
          })
        );

        broadcastMeet(room, { type: 'peer:joined', peer: serializeMeetPeer(peer, room) }, peerId);
        return;
      }

      if (!currentRoomCode || !currentPeerId) return;
      const room = meetRooms.get(currentRoomCode);
      if (!room) return;
      const sender = room.peers.get(currentPeerId);
      if (!sender) return;

      if (msg.type === 'leave') {
        cleanupPeer();
        return;
      }

      if (msg.type === 'peer:status') {
        if (typeof msg.micOn === 'boolean') sender.micOn = msg.micOn;
        if (typeof msg.camOn === 'boolean') sender.camOn = msg.camOn;
        if (typeof msg.screenSharing === 'boolean') sender.screenSharing = msg.screenSharing;
        if (typeof msg.handRaised === 'boolean') sender.handRaised = msg.handRaised;
        broadcastMeet(room, { type: 'peer:updated', peer: serializeMeetPeer(sender, room) });
        return;
      }

      if (msg.type === 'stage:mode') {
        if (msg.stageMode === 'grid' || msg.stageMode === '3d' || msg.stageMode === 'board') {
          room.stageMode = msg.stageMode;
          broadcastMeet(room, { type: 'stage:mode', stageMode: room.stageMode }, currentPeerId);
        }
        return;
      }

      if (msg.type === 'shared3d:patch' && msg.patch && typeof msg.patch === 'object') {
        const p = msg.patch;
        if (typeof p.modelId === 'string') room.shared3D.modelId = p.modelId.slice(0, 120);
        if (typeof p.rotX === 'number' && Number.isFinite(p.rotX)) room.shared3D.rotX = p.rotX;
        if (typeof p.rotY === 'number' && Number.isFinite(p.rotY)) room.shared3D.rotY = p.rotY;
        if (typeof p.zoom === 'number' && Number.isFinite(p.zoom)) {
          room.shared3D.zoom = Math.max(0.45, Math.min(2.6, p.zoom));
        }
        if (typeof p.explode === 'number' && Number.isFinite(p.explode)) {
          room.shared3D.explode = Math.max(0, Math.min(1, p.explode));
        }
        if (typeof p.autoSpin === 'boolean') room.shared3D.autoSpin = p.autoSpin;
        if (typeof p.wireframe === 'boolean') room.shared3D.wireframe = p.wireframe;
        if (typeof p.customModelName === 'string') room.shared3D.customModelName = p.customModelName.slice(0, 80);
        if (typeof p.uploadedFileUrl === 'string') room.shared3D.uploadedFileUrl = p.uploadedFileUrl.slice(0, 300);
        if (p.uploadedFileExt === 'glb' || p.uploadedFileExt === 'gltf' || p.uploadedFileExt === 'obj') {
          room.shared3D.uploadedFileExt = p.uploadedFileExt;
        }
        if (typeof p.selectedPartName === 'string') room.shared3D.selectedPartName = p.selectedPartName.slice(0, 80);
        room.shared3D.updatedBy = sender.name;
        room.shared3D.updatedAt = Date.now();
        broadcastMeet(room, { type: 'shared3d:state', shared3D: room.shared3D }, currentPeerId);
        return;
      }

      if (msg.type === 'whiteboard:stroke' && msg.stroke && typeof msg.stroke === 'object') {
        const raw = msg.stroke;
        const strokeId = String(raw.id || '').slice(0, 64);
        if (!strokeId || room.whiteboardStrokes.some((s) => s.id === strokeId)) return;
        const allowedTools = new Set(['pen', 'highlighter', 'eraser', 'line', 'arrow', 'rect', 'circle']);
        const tool = allowedTools.has(raw.tool) ? raw.tool : 'pen';
        const pts: [number, number][] = Array.isArray(raw.points)
          ? raw.points
              .slice(0, 400)
              .filter(
                (pt: any) =>
                  Array.isArray(pt) &&
                  pt.length >= 2 &&
                  Number.isFinite(pt[0]) &&
                  Number.isFinite(pt[1])
              )
              .map((pt: any) => [
                Math.max(0, Math.min(1, Number(pt[0]))),
                Math.max(0, Math.min(1, Number(pt[1]))),
              ])
          : [];
        if (pts.length === 0) return;
        const stroke: MeetWhiteboardStrokeRecord = {
          id: strokeId,
          peerId: sender.peerId,
          senderName: sender.name,
          tool,
          color: String(raw.color || '#38bdf8').slice(0, 24),
          width: Math.max(1, Math.min(28, Number(raw.width) || 3)),
          points: pts,
        };
        room.whiteboardStrokes.push(stroke);
        if (room.whiteboardStrokes.length > 450) {
          room.whiteboardStrokes.splice(0, room.whiteboardStrokes.length - 450);
        }
        broadcastMeet(room, { type: 'whiteboard:stroke', stroke }, currentPeerId);
        return;
      }

      if (msg.type === 'whiteboard:undo') {
        if (sender.peerId === room.hostPeerId) {
          if (room.whiteboardStrokes.length > 0) {
            room.whiteboardStrokes.pop();
          }
        } else {
          for (let i = room.whiteboardStrokes.length - 1; i >= 0; i--) {
            if (room.whiteboardStrokes[i].peerId === sender.peerId) {
              room.whiteboardStrokes.splice(i, 1);
              break;
            }
          }
        }
        broadcastMeet(room, { type: 'whiteboard:sync', strokes: room.whiteboardStrokes });
        return;
      }

      if (msg.type === 'whiteboard:clear') {
        room.whiteboardStrokes = [];
        broadcastMeet(room, { type: 'whiteboard:sync', strokes: [] });
        return;
      }

      if (msg.type === 'whiteboard:bg') {
        if (
          msg.background === 'dark' ||
          msg.background === 'grid' ||
          msg.background === 'axes' ||
          msg.background === 'paper'
        ) {
          room.whiteboardBackground = msg.background;
          broadcastMeet(room, { type: 'whiteboard:bg', background: room.whiteboardBackground }, currentPeerId);
        }
        return;
      }

      if (msg.type === 'poll:create') {
        const question = String(msg.question || '').trim().slice(0, 160);
        const rawOptions = Array.isArray(msg.options) ? msg.options : [];
        const cleanOptions = rawOptions
          .map((o: any) => String(o || '').trim().slice(0, 80))
          .filter(Boolean)
          .slice(0, 5);
        if (!question || cleanOptions.length < 2) return;
        room.activePoll = {
          id: `poll_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          question,
          options: cleanOptions.map((text: string, idx: number) => ({
            id: `opt_${idx + 1}`,
            text,
            voterIds: [],
          })),
          createdBy: sender.name,
          createdByPeerId: sender.peerId,
          createdAt: new Date().toISOString(),
          closed: false,
        };
        broadcastMeet(room, { type: 'poll:state', poll: room.activePoll });
        return;
      }

      if (msg.type === 'poll:vote') {
        const poll = room.activePoll;
        if (!poll || poll.closed || String(msg.pollId || '') !== poll.id) return;
        const optId = String(msg.optionId || '');
        const target = poll.options.find((o) => o.id === optId);
        if (!target) return;
        for (const opt of poll.options) {
          opt.voterIds = opt.voterIds.filter((id) => id !== sender.peerId);
        }
        target.voterIds.push(sender.peerId);
        broadcastMeet(room, { type: 'poll:state', poll });
        return;
      }

      if (msg.type === 'poll:close') {
        if (room.activePoll) {
          room.activePoll.closed = true;
          broadcastMeet(room, { type: 'poll:state', poll: room.activePoll });
        }
        return;
      }

      if (msg.type === 'timer:update' && msg.timer && typeof msg.timer === 'object') {
        const t = msg.timer;
        const allowedModes = new Set(['focus', 'quick', 'break']);
        const mode = allowedModes.has(t.mode) ? t.mode : room.timerState.mode;
        const durationSec = Math.max(60, Math.min(3600, Number(t.durationSec) || room.timerState.durationSec));
        const remainingSec = Math.max(0, Math.min(durationSec, Number(t.remainingSec) ?? room.timerState.remainingSec));
        room.timerState = {
          mode,
          durationSec,
          remainingSec,
          running: Boolean(t.running),
          updatedAt: Date.now(),
          updatedBy: sender.name,
        };
        broadcastMeet(room, { type: 'timer:state', timer: room.timerState });
        return;
      }

      if (msg.type === 'pinned:set') {
        const text = String(msg.text || '').trim().slice(0, 200);
        room.pinnedNote = text
          ? { text, updatedBy: sender.name, updatedAt: new Date().toISOString() }
          : null;
        broadcastMeet(room, { type: 'pinned:state', pinnedNote: room.pinnedNote });
        return;
      }

      if (msg.type === 'host:lower_hands') {
        if (sender.peerId !== room.hostPeerId) return;
        for (const p of room.peers.values()) {
          p.handRaised = false;
        }
        broadcastMeet(room, {
          type: 'peers:sync',
          hostPeerId: room.hostPeerId,
          peers: Array.from(room.peers.values()).map((p) => serializeMeetPeer(p, room)),
        });
        return;
      }

      if (msg.type === 'host:mute_all') {
        if (sender.peerId !== room.hostPeerId) return;
        for (const p of room.peers.values()) {
          if (p.peerId !== room.hostPeerId) {
            p.micOn = false;
            if (p.ws.readyState === WebSocket.OPEN) {
              p.ws.send(JSON.stringify({ type: 'host:force_mute', byName: sender.name }));
            }
          }
        }
        broadcastMeet(room, {
          type: 'peers:sync',
          hostPeerId: room.hostPeerId,
          peers: Array.from(room.peers.values()).map((p) => serializeMeetPeer(p, room)),
        });
        return;
      }

      if (msg.type === 'chat:send') {
        const text = String(msg.text || '').trim().slice(0, 500);
        if (!text) return;
        const chatMsg = {
          id: `mc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          peerId: sender.peerId,
          senderName: sender.name,
          colorHex: sender.avatarColor,
          text,
          createdAt: new Date().toISOString(),
        };
        room.messages.push(chatMsg);
        if (room.messages.length > 120) {
          room.messages.splice(0, room.messages.length - 120);
        }
        broadcastMeet(room, { type: 'chat:message', message: chatMsg });
        return;
      }

      if (msg.type === 'reaction:send') {
        const emoji = String(msg.emoji || '').trim().slice(0, 8);
        if (!emoji) return;
        broadcastMeet(room, {
          type: 'reaction:event',
          emoji,
          senderId: sender.peerId,
          senderName: sender.name,
        });
        return;
      }

      if (msg.type === 'rtc:offer' || msg.type === 'rtc:answer' || msg.type === 'rtc:ice') {
        const targetId = String(msg.targetPeerId || '');
        const target = room.peers.get(targetId);
        if (target && target.ws.readyState === WebSocket.OPEN) {
          target.ws.send(
            JSON.stringify({
              type: msg.type,
              fromPeerId: sender.peerId,
              sdp: msg.sdp,
              candidate: msg.candidate,
            })
          );
        }
      }
    });
  });
}

// ==========================================
// LIVE MEET CLASSROOM STATE & REST API
// ==========================================
interface MeetPeerRecord {
  peerId: string;
  ws: WebSocket;
  name: string;
  micOn: boolean;
  camOn: boolean;
  screenSharing: boolean;
  handRaised: boolean;
  avatarColor: string;
  joinedAt: number;
}

interface MeetWhiteboardStrokeRecord {
  id: string;
  peerId: string;
  senderName: string;
  tool: 'pen' | 'highlighter' | 'eraser' | 'line' | 'arrow' | 'rect' | 'circle';
  color: string;
  width: number;
  points: [number, number][];
}

interface MeetPollRecord {
  id: string;
  question: string;
  options: Array<{ id: string; text: string; voterIds: string[] }>;
  createdBy: string;
  createdByPeerId: string;
  createdAt: string;
  closed: boolean;
}

interface MeetTimerRecord {
  mode: 'focus' | 'quick' | 'break';
  durationSec: number;
  remainingSec: number;
  running: boolean;
  updatedAt: number;
  updatedBy?: string;
}

interface MeetRoomState {
  roomCode: string;
  title: string;
  hostPeerId: string | null;
  stageMode: 'grid' | '3d' | 'board';
  shared3D: {
    modelId: string;
    rotX: number;
    rotY: number;
    zoom: number;
    explode: number;
    autoSpin: boolean;
    wireframe?: boolean;
    customModelName?: string;
    uploadedFileUrl?: string;
    uploadedFileExt?: 'glb' | 'gltf' | 'obj';
    selectedPartName?: string;
    updatedBy?: string;
    updatedAt?: number;
  };
  whiteboardStrokes: MeetWhiteboardStrokeRecord[];
  whiteboardBackground: 'dark' | 'grid' | 'axes' | 'paper';
  activePoll: MeetPollRecord | null;
  timerState: MeetTimerRecord;
  pinnedNote: { text: string; updatedBy: string; updatedAt: string } | null;
  peers: Map<string, MeetPeerRecord>;
  messages: Array<{
    id: string;
    peerId: string;
    senderName: string;
    colorHex: string;
    text: string;
    createdAt: string;
  }>;
  createdAt: number;
  emptySince: number | null;
}

const meetRooms = new Map<string, MeetRoomState>();

function createMeetRoomState(
  roomCode: string,
  title: string,
  stageMode: 'grid' | '3d' | 'board' = '3d',
  modelId = 'turbofan'
): MeetRoomState {
  return {
    roomCode,
    title,
    hostPeerId: null,
    stageMode,
    shared3D: {
      modelId,
      rotX: 0.28,
      rotY: 0.65,
      zoom: 1,
      explode: 0,
      autoSpin: true,
    },
    whiteboardStrokes: [],
    whiteboardBackground: stageMode === 'board' ? 'axes' : 'grid',
    activePoll: null,
    timerState: {
      mode: 'focus',
      durationSec: 25 * 60,
      remainingSec: 25 * 60,
      running: false,
      updatedAt: Date.now(),
    },
    pinnedNote: null,
    peers: new Map(),
    messages: [],
    createdAt: Date.now(),
    emptySince: Date.now(),
  };
}

function generateMeetRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 20; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    if (!meetRooms.has(code)) return code;
  }
  return `M${Date.now().toString(36).toUpperCase().slice(-5)}`;
}

// Cleanup empty Meet rooms after 15 minutes
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of meetRooms.entries()) {
    if (room.peers.size === 0 && room.emptySince && now - room.emptySince > 15 * 60 * 1000) {
      meetRooms.delete(code);
    }
  }
}, 60 * 1000);

app.get('/api/meet/rooms', (_req: Request, res: Response) => {
  const rooms = Array.from(meetRooms.values())
    .filter((r) => r.peers.size > 0)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 30)
    .map((r) => ({
      roomId: r.roomCode,
      title: r.title,
      hostName:
        (r.hostPeerId && r.peers.get(r.hostPeerId)?.name) ||
        Array.from(r.peers.values())[0]?.name ||
        'Host',
      memberCount: r.peers.size,
      maxMembers: 16,
      isPublic: true,
      stageMode: r.stageMode,
      modelId: r.shared3D.modelId,
      createdAt: new Date(r.createdAt).toISOString(),
    }));
  res.json({ rooms });
});

app.post('/api/meet/rooms', (req: Request, res: Response) => {
  const title = String(req.body?.title || 'Phòng học STEM 3D').trim().slice(0, 60) || 'Phòng học STEM 3D';
  const stageMode: 'grid' | '3d' | 'board' =
    req.body?.stageMode === 'grid' || req.body?.stageMode === 'board' ? req.body.stageMode : '3d';
  const modelId =
    typeof req.body?.modelId === 'string' && req.body.modelId.trim()
      ? req.body.modelId.trim().slice(0, 80)
      : 'turbofan';
  const roomCode = generateMeetRoomCode();
  const room = createMeetRoomState(roomCode, title, stageMode, modelId);
  meetRooms.set(roomCode, room);
  res.status(201).json({
    roomCode: room.roomCode,
    title: room.title,
    stageMode: room.stageMode,
    modelId: room.shared3D.modelId,
  });
});

// Temporary in-memory store for uploaded 3D models shared in Meet rooms (max 15 models, 12MB each)
const meetUploadedModels = new Map<string, { buffer: Buffer; mime: string; name: string; createdAt: number }>();

app.post('/api/meet/models', (req: Request, res: Response) => {
  try {
    const { name, ext, dataBase64 } = req.body || {};
    if (typeof dataBase64 !== 'string' || !dataBase64) {
      return res.status(400).json({ error: 'Thiếu dữ liệu mô hình 3D.' });
    }
    const cleanExt = ext === 'obj' ? 'obj' : ext === 'gltf' ? 'gltf' : 'glb';
    const buffer = Buffer.from(dataBase64, 'base64');
    if (buffer.byteLength > 12 * 1024 * 1024) {
      return res.status(413).json({ error: 'File mô hình 3D vượt quá giới hạn 12MB.' });
    }
    // Keep cache bounded
    if (meetUploadedModels.size >= 15) {
      const oldestKey = meetUploadedModels.keys().next().value;
      if (oldestKey) meetUploadedModels.delete(oldestKey);
    }
    const id = `m3d_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}.${cleanExt}`;
    const mime =
      cleanExt === 'glb'
        ? 'model/gltf-binary'
        : cleanExt === 'gltf'
        ? 'model/gltf+json'
        : 'text/plain; charset=utf-8';
    meetUploadedModels.set(id, {
      buffer,
      mime,
      name: String(name || 'Mô hình 3D').slice(0, 80),
      createdAt: Date.now(),
    });
    return res.status(201).json({
      id,
      url: `/api/meet/models/${id}`,
      ext: cleanExt,
      name: String(name || 'Mô hình 3D').slice(0, 80),
    });
  } catch (err) {
    return res.status(500).json({ error: 'Không thể lưu mô hình 3D.' });
  }
});

app.get('/api/meet/models/:id', (req: Request, res: Response) => {
  const item = meetUploadedModels.get(req.params.id);
  if (!item) {
    return res.status(404).json({ error: 'Mô hình 3D không tồn tại hoặc đã hết hạn.' });
  }
  res.setHeader('Content-Type', item.mime);
  res.setHeader('Cache-Control', 'public, max-age=3600');
  return res.status(200).send(item.buffer);
});

app.get('/api/docs/thuyet-minh-synapse', (_req: Request, res: Response) => {
  const candidates = [
    path.resolve(__dirname, 'public', 'downloads', 'Thuyet_Minh_San_Pham_Synapse.docx'),
    path.resolve(process.cwd(), 'public', 'downloads', 'Thuyet_Minh_San_Pham_Synapse.docx'),
    path.resolve(__dirname, 'dist', 'downloads', 'Thuyet_Minh_San_Pham_Synapse.docx'),
    path.resolve(process.cwd(), 'dist', 'downloads', 'Thuyet_Minh_San_Pham_Synapse.docx'),
    path.resolve(__dirname, 'docs', 'downloads', 'Thuyet_Minh_San_Pham_Synapse.docx')
  ];
  const filePath = candidates.find((p) => fs.existsSync(p));
  if (!filePath) {
    return res.status(404).json({ error: 'Tài liệu thuyết minh chưa được tạo.' });
  }
  const fileBuf = fs.readFileSync(filePath);
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  );
  res.setHeader(
    'Content-Disposition',
    'attachment; filename="Thuyet_Minh_San_Pham_Synapse.docx"'
  );
  res.setHeader('Content-Length', String(fileBuf.byteLength));
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).send(fileBuf);
});

// =====================================================================
// PERSISTENT WEBSITE VISIT COUNTER (.visits_db.json)
// =====================================================================
const VISITS_DB_PATH = path.resolve(process.cwd(), '.visits_db.json');

interface VisitsDbState {
  totalVisits: number;
  todayKey: string;
  todayVisits: number;
  updatedAt: string;
}

function getVietnamDateKey(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function loadVisitsDb(): VisitsDbState {
  const today = getVietnamDateKey();
  try {
    if (fs.existsSync(VISITS_DB_PATH)) {
      const raw = fs.readFileSync(VISITS_DB_PATH, 'utf8');
      const parsed = JSON.parse(raw);
      const totalVisits = Math.max(0, Number(parsed?.totalVisits) || 0);
      const savedDay = String(parsed?.todayKey || '');
      const todayVisits = savedDay === today ? Math.max(0, Number(parsed?.todayVisits) || 0) : 0;
      return {
        totalVisits,
        todayKey: today,
        todayVisits,
        updatedAt: typeof parsed?.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString()
      };
    }
  } catch (err) {
    console.warn('Could not read .visits_db.json, initializing clean counter:', err);
  }
  const initial: VisitsDbState = {
    totalVisits: 0,
    todayKey: today,
    todayVisits: 0,
    updatedAt: new Date().toISOString()
  };
  saveVisitsDb(initial);
  return initial;
}

function saveVisitsDb(state: VisitsDbState) {
  try {
    fs.writeFileSync(VISITS_DB_PATH, JSON.stringify(state, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to persist .visits_db.json:', err);
  }
}

let visitsState: VisitsDbState = loadVisitsDb();
const activeSiteVisitors = new Map<string, number>();

function pruneActiveVisitors(now = Date.now()): number {
  const cutoff = now - 90_000;
  for (const [vid, ts] of activeSiteVisitors.entries()) {
    if (ts < cutoff) activeSiteVisitors.delete(vid);
  }
  return activeSiteVisitors.size;
}

function getPublicVisitsPayload() {
  const today = getVietnamDateKey();
  if (visitsState.todayKey !== today) {
    visitsState = {
      ...visitsState,
      todayKey: today,
      todayVisits: 0,
      updatedAt: new Date().toISOString()
    };
    saveVisitsDb(visitsState);
  }
  const activeNow = Math.max(1, pruneActiveVisitors());
  return {
    totalVisits: visitsState.totalVisits,
    todayVisits: visitsState.todayVisits,
    activeNow,
    updatedAt: visitsState.updatedAt
  };
}

app.get('/api/site/visits', (_req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  return res.json(getPublicVisitsPayload());
});

app.post('/api/site/visits/hit', (req: Request, res: Response) => {
  const now = Date.now();
  const today = getVietnamDateKey();
  const visitorId = String(req.body?.visitorId || req.ip || 'anon').trim().slice(0, 64);
  const countHit = req.body?.countHit !== false;

  if (visitorId) {
    activeSiteVisitors.set(visitorId, now);
  }

  if (visitsState.todayKey !== today) {
    visitsState = {
      ...visitsState,
      todayKey: today,
      todayVisits: 0
    };
  }

  if (countHit) {
    visitsState = {
      totalVisits: visitsState.totalVisits + 1,
      todayKey: today,
      todayVisits: visitsState.todayVisits + 1,
      updatedAt: new Date(now).toISOString()
    };
    saveVisitsDb(visitsState);
  }

  res.setHeader('Cache-Control', 'no-store');
  return res.json(getPublicVisitsPayload());
});

// JSON guards for /api routes (never leak HTML pages to JSON clients)
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint không tồn tại.' });
});

app.use('/api', (err: any, _req: Request, res: Response, _next: any) => {
  console.error('Unhandled /api error:', err);
  res.status(err?.status || 500).json({ error: extractCleanErrorMessage(err) });
});

// Vite middleware in dev or static files in production
async function startServer() {
  const httpServer = http.createServer(app);
  attachSpatialCoopWebSocket(httpServer);

  const isDev = process.env.NODE_ENV !== 'production' && process.env.RENDER !== 'true';

  if (isDev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true', allowedHosts: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        setHeaders(res, filePath) {
          if (filePath.endsWith('index.html') || filePath.endsWith('sw.js')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          }
        }
      })
    );
    app.get('*', (req, res) => {
      if (/\.(js|mjs|css|map|wasm|png|jpg|jpeg|svg|webp|woff2?|ttf|otf|json)$/i.test(req.path)) {
        return res.status(404).end();
      }
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      return res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, HOST, () => {
    console.log(`Synapse server + WebSocket Co-op running on http://${HOST}:${PORT}`);
  });
}

startServer();
