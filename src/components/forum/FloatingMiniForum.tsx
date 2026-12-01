import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ExternalLink,
  Megaphone,
  MessageCircle,
  Minus,
  Play,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  X
} from 'lucide-react';
import { ForumFeedPost, ForumGroup, ForumMessage } from '../../types';
import { SYNAPSE_ADMIN_EMAIL, SYNAPSE_LOGO_AVATAR, useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useNavigation } from '../../context/NavigationContext';
import { safeFetchJson } from '../../lib/apiClient';
import { launchExperienceAttachment } from './forumExperienceCatalog';
import { BrandLogo } from '../common/BrandLogo';

import {
  MINI_FORUM_OPEN_EVENT,
  MINI_FORUM_STATE_EVENT,
  MINI_FORUM_STATE_STORAGE_KEY,
  MINI_PERIODIC_OPEN_EVENT,
  MINI_PERIODIC_STATE_EVENT,
  MINI_SUBJECT_TOOL_OPEN_EVENT,
  MINI_SUBJECT_TOOL_STATE_EVENT,
  MINI_UTILITIES_OPEN_EVENT,
  MINI_UTILITIES_STATE_EVENT,
  MiniWidgetDisplayState,
  readStoredMiniForumState,
  readStoredMiniPeriodicState,
  readStoredMiniUtilitiesState
} from '../../lib/miniWidgetEvents';

export type MiniForumDisplayState = MiniWidgetDisplayState;

export {
  MINI_FORUM_STATE_STORAGE_KEY,
  MINI_FORUM_OPEN_EVENT,
  MINI_FORUM_STATE_EVENT
};

export function getInitialMiniForumState(): MiniForumDisplayState {
  return readStoredMiniForumState();
}

interface FloatingMiniForumProps {
  hidden?: boolean;
}

export const FloatingMiniForum: React.FC<FloatingMiniForumProps> = ({ hidden = false }) => {
  const { user, openAuthModal } = useAuth();
  const { language } = useLanguage();
  const { selectSubject, navigate, setMath3DMode } = useNavigation();
  const isEn = language === 'en';
  const isAdmin = (user?.email || '').trim().toLowerCase() === SYNAPSE_ADMIN_EMAIL;

  const [displayState, setDisplayState] = useState<MiniForumDisplayState>(getInitialMiniForumState);
  const [periodicState, setPeriodicState] = useState<MiniWidgetDisplayState>('closed');
  const [utilitiesState, setUtilitiesState] = useState<MiniWidgetDisplayState>(
    readStoredMiniUtilitiesState
  );
  const [subjectToolState, setSubjectToolState] = useState<MiniWidgetDisplayState>('closed');
  const [activeTab, setActiveTab] = useState<'feed' | 'chat' | 'compose'>('feed');

  const [posts, setPosts] = useState<ForumFeedPost[]>([]);
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [groups, setGroups] = useState<ForumGroup[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string>('official-announcements');
  const [messages, setMessages] = useState<ForumMessage[]>([]);
  const [unreadBadge, setUnreadBadge] = useState<number>(0);

  // Quick compose post state
  const [quickPostTitle, setQuickPostTitle] = useState('');
  const [quickPostContent, setQuickPostContent] = useState('');
  const [sendingPost, setSendingPost] = useState(false);

  // Quick group message state
  const [chatDraft, setChatDraft] = useState('');
  const [sendingChat, setSendingChat] = useState(false);

  // Inline toast inside mini forum
  const [noticeText, setNoticeText] = useState<string | null>(null);

  const flashNotice = useCallback((msg: string) => {
    setNoticeText(msg);
    window.setTimeout(() => {
      setNoticeText((cur) => (cur === msg ? null : cur));
    }, 2800);
  }, []);

  const updateDisplayState = useCallback((next: MiniForumDisplayState) => {
    setDisplayState(next);
    try {
      localStorage.setItem(MINI_FORUM_STATE_STORAGE_KEY, next);
    } catch {}
    window.dispatchEvent(new CustomEvent(MINI_FORUM_STATE_EVENT, { detail: { state: next } }));
    if (next === 'open') {
      setUnreadBadge(0);
      window.dispatchEvent(
        new CustomEvent(MINI_PERIODIC_OPEN_EVENT, { detail: { state: 'minimized', onlyIfOpen: true } })
      );
      window.dispatchEvent(
        new CustomEvent(MINI_UTILITIES_OPEN_EVENT, {
          detail: { state: 'minimized', onlyIfOpen: true }
        })
      );
      window.dispatchEvent(
        new CustomEvent(MINI_SUBJECT_TOOL_OPEN_EVENT, {
          detail: { state: 'minimized', onlyIfOpen: true }
        })
      );
    }
  }, []);

  // Track Mini Periodic Table, Floating Utilities & Subject Tool state so bubbles never overlap
  useEffect(() => {
    const onPeriodicState = (e: Event) => {
      const next = (e as CustomEvent<{ state?: MiniWidgetDisplayState }>).detail?.state;
      if (next) setPeriodicState(next);
    };
    const onUtilitiesState = (e: Event) => {
      const next = (e as CustomEvent<{ state?: MiniWidgetDisplayState }>).detail?.state;
      if (next) setUtilitiesState(next);
    };
    const onSubjectToolState = (e: Event) => {
      const next = (e as CustomEvent<{ state?: MiniWidgetDisplayState }>).detail?.state;
      if (next) setSubjectToolState(next);
    };
    window.addEventListener(MINI_PERIODIC_STATE_EVENT, onPeriodicState);
    window.addEventListener(MINI_UTILITIES_STATE_EVENT, onUtilitiesState);
    window.addEventListener(MINI_SUBJECT_TOOL_STATE_EVENT, onSubjectToolState);
    return () => {
      window.removeEventListener(MINI_PERIODIC_STATE_EVENT, onPeriodicState);
      window.removeEventListener(MINI_UTILITIES_STATE_EVENT, onUtilitiesState);
      window.removeEventListener(MINI_SUBJECT_TOOL_STATE_EVENT, onSubjectToolState);
    };
  }, []);

  // Listen for external restore/open events (from Header/Sidebar)
  useEffect(() => {
    const handleOpenEvent = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      const next: MiniForumDisplayState =
        detail?.state === 'minimized' || detail?.state === 'closed' || detail?.state === 'open'
          ? detail.state
          : 'open';
      if (detail?.onlyIfOpen) {
        setDisplayState((prev) => {
          if (prev !== 'open') return prev;
          try {
            localStorage.setItem(MINI_FORUM_STATE_STORAGE_KEY, next);
          } catch {}
          window.dispatchEvent(new CustomEvent(MINI_FORUM_STATE_EVENT, { detail: { state: next } }));
          return next;
        });
        return;
      }
      updateDisplayState(next);
    };
    window.addEventListener(MINI_FORUM_OPEN_EVENT, handleOpenEvent);
    return () => window.removeEventListener(MINI_FORUM_OPEN_EVENT, handleOpenEvent);
  }, [updateDisplayState]);

  const fetchFeed = useCallback(async () => {
    const qs = new URLSearchParams();
    if (user?.uid) qs.set('userId', user.uid);
    if (user?.email) qs.set('userEmail', user.email);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const res = await safeFetchJson<{ posts: ForumFeedPost[]; pendingCount?: number }>(
      `/api/forum/posts${suffix}`,
      { method: 'GET' }
    );
    if (res.ok && Array.isArray(res.data?.posts)) {
      setPosts(res.data.posts);
      setPendingCount(Number(res.data.pendingCount || 0));
    }
  }, [user?.uid, user?.email]);

  const fetchGroups = useCallback(async () => {
    const res = await safeFetchJson<{ groups: ForumGroup[] }>('/api/forum/groups', { method: 'GET' });
    if (res.ok && Array.isArray(res.data?.groups) && res.data.groups.length > 0) {
      setGroups(res.data.groups);
      setSelectedGroupId((prev) =>
        res.data!.groups.some((g) => g.id === prev) ? prev : res.data!.groups[0].id
      );
    }
  }, []);

  const fetchMessages = useCallback(
    async (groupId: string) => {
      if (!groupId) return;
      if (groupId === 'official-announcements' && !user) {
        setMessages([]);
        return;
      }
      const res = await safeFetchJson<{ messages: ForumMessage[] }>(
        `/api/forum/groups/${encodeURIComponent(groupId)}/messages`,
        { method: 'GET' }
      );
      if (res.ok && Array.isArray(res.data?.messages)) {
        setMessages(res.data.messages.slice(-25));
      }
    },
    [user]
  );

  useEffect(() => {
    if (hidden || displayState === 'closed') return;
    void fetchFeed();
    void fetchGroups();
  }, [hidden, displayState, fetchFeed, fetchGroups]);

  useEffect(() => {
    if (hidden || displayState !== 'open') return;
    void fetchMessages(selectedGroupId);
  }, [hidden, displayState, selectedGroupId, fetchMessages]);

  // Real-time SSE stream for instant notifications + messages + approval updates
  useEffect(() => {
    if (hidden || displayState === 'closed' || typeof EventSource === 'undefined') return;
    const es = new EventSource('/api/forum/stream');
    es.onmessage = (evt) => {
      try {
        const payload = JSON.parse(evt.data);
        if (payload.type === 'forum:post_created' && payload.post) {
          const p = payload.post as ForumFeedPost;
          const visible =
            (p.approvalStatus || 'approved') === 'approved' ||
            isAdmin ||
            Boolean(user && p.authorId === user.uid);
          if (visible) {
            setPosts((prev) => (prev.some((x) => x.id === p.id) ? prev : [p, ...prev]));
            if (displayState === 'minimized') setUnreadBadge((c) => Math.min(99, c + 1));
          }
        } else if (payload.type === 'forum:post_updated' && payload.post) {
          const p = payload.post as ForumFeedPost;
          const visible =
            (p.approvalStatus || 'approved') === 'approved' ||
            isAdmin ||
            Boolean(user && p.authorId === user.uid);
          setPosts((prev) => {
            if (!visible) return prev.filter((x) => x.id !== p.id);
            const exists = prev.some((x) => x.id === p.id);
            return exists ? prev.map((x) => (x.id === p.id ? p : x)) : [p, ...prev];
          });
        } else if (payload.type === 'forum:post_deleted' && payload.postId) {
          setPosts((prev) => prev.filter((x) => x.id !== payload.postId));
        } else if (payload.type === 'forum:group_created' && payload.group) {
          const grp = payload.group as ForumGroup;
          setGroups((prev) => (prev.some((g) => g.id === grp.id) ? prev : [...prev, grp]));
        } else if (payload.type === 'forum:message_created' && payload.message) {
          if (payload.groupId === selectedGroupId) {
            setMessages((prev) =>
              prev.some((m) => m.id === payload.message.id)
                ? prev
                : [...prev, payload.message].slice(-25)
            );
          }
          if (displayState === 'minimized') setUnreadBadge((c) => Math.min(99, c + 1));
        }
      } catch {}
    };
    return () => es.close();
  }, [hidden, displayState, isAdmin, user, selectedGroupId]);

  useEffect(() => {
    setPendingCount(posts.filter((p) => (p.approvalStatus || 'approved') === 'pending').length);
  }, [posts]);

  const handleQuickPublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('login');
      return;
    }
    const clean = quickPostContent.trim();
    if (!clean || sendingPost) return;
    setSendingPost(true);
    try {
      const res = await safeFetchJson<{
        success: boolean;
        post?: ForumFeedPost;
        requiresApproval?: boolean;
        error?: string;
      }>('/api/forum/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorId: user.uid,
          authorName: isAdmin ? 'Synapse' : user.displayName,
          authorUsername: isAdmin ? 'Synapse' : user.username,
          authorEmail: user.email,
          authorAvatar: isAdmin ? SYNAPSE_LOGO_AVATAR : user.avatarUrl || '',
          authorRole: isAdmin ? 'admin' : user.role,
          postType: 'discussion',
          subject: 'general',
          title: quickPostTitle.trim() || undefined,
          content: clean
        })
      });
      if (res.ok && res.data?.post) {
        const created = res.data.post;
        setPosts((prev) => (prev.some((p) => p.id === created.id) ? prev : [created, ...prev]));
        setQuickPostTitle('');
        setQuickPostContent('');
        setActiveTab('feed');
        flashNotice(
          res.data.requiresApproval
            ? isEn
              ? 'Sent to Admin Synapse for approval!'
              : 'Đã gửi bài chờ Admin Synapse phê duyệt!'
            : isEn
            ? 'Published to feed!'
            : 'Đã đăng lên Bảng tin!'
        );
      } else {
        flashNotice(res.data?.error || (isEn ? 'Failed to post.' : 'Không thể đăng bài.'));
      }
    } finally {
      setSendingPost(false);
    }
  };

  const handleQuickApprove = async (post: ForumFeedPost, decision: 'approve' | 'reject') => {
    if (!user || !isAdmin) return;
    const res = await safeFetchJson<{ success: boolean; post?: ForumFeedPost }>(
      `/api/forum/posts/${encodeURIComponent(post.id)}/review`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.uid, userEmail: user.email, decision })
      }
    );
    if (res.ok && res.data?.post) {
      setPosts((prev) => prev.map((p) => (p.id === post.id ? res.data!.post! : p)));
      flashNotice(
        decision === 'approve'
          ? isEn ? 'Approved!' : 'Đã duyệt bài viết!'
          : isEn ? 'Declined.' : 'Đã từ chối.'
      );
    }
  };

  const handleSendQuickChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('login');
      return;
    }
    const clean = chatDraft.trim();
    if (!clean || sendingChat || !selectedGroupId) return;
    setSendingChat(true);
    try {
      const res = await safeFetchJson<{ success: boolean; message?: ForumMessage; error?: string }>(
        `/api/forum/groups/${encodeURIComponent(selectedGroupId)}/messages`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            senderId: user.uid,
            senderName: isAdmin ? 'Synapse' : user.displayName,
            senderUsername: isAdmin ? 'Synapse' : user.username,
            senderEmail: user.email,
            senderAvatar: isAdmin ? SYNAPSE_LOGO_AVATAR : user.avatarUrl || '',
            senderRole: isAdmin ? 'admin' : user.role,
            content: clean
          })
        }
      );
      if (res.ok && res.data?.message) {
        setMessages((prev) =>
          prev.some((m) => m.id === res.data!.message!.id) ? prev : [...prev, res.data!.message!].slice(-25)
        );
        setChatDraft('');
      } else if (res.data?.error) {
        flashNotice(res.data.error);
      }
    } finally {
      setSendingChat(false);
    }
  };

  const selectedGroup = useMemo(
    () => groups.find((g) => g.id === selectedGroupId) || null,
    [groups, selectedGroupId]
  );

  const badgeCount = isAdmin ? unreadBadge + pendingCount : unreadBadge;

  if (hidden || displayState === 'closed') return null;

  // MINIMIZED: Messenger-style floating right-side bubble with quick "Mở" & "Tắt"
  if (displayState === 'minimized') {
    const forumBubblePosClass =
      subjectToolState === 'open' || utilitiesState === 'open'
        ? 'bottom-[calc(min(572px,calc(100dvh-160px))+142px)] right-3 sm:right-4 lg:bottom-[calc(min(572px,calc(100dvh-160px))+80px)] lg:right-5'
        : periodicState === 'open'
        ? 'bottom-[calc(min(556px,calc(100dvh-165px))+142px)] right-3 sm:right-4 lg:bottom-[calc(min(556px,calc(100dvh-165px))+80px)] lg:right-5'
        : 'bottom-[134px] right-3 sm:right-4 lg:bottom-[72px] lg:right-5';

    return (
      <div className={`fixed z-[86] ${forumBubblePosClass} flex items-center gap-1.5 select-none`}>
        <button
          type="button"
          onClick={() => updateDisplayState('closed')}
          title={isEn ? 'Turn off Mini Forum' : 'Tắt khung Diễn đàn'}
          aria-label={isEn ? 'Turn off Mini Forum' : 'Tắt khung Diễn đàn'}
          className="w-7 h-7 rounded-full bg-slate-900/90 hover:bg-rose-600 border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center shadow-lg transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          data-no-lift="true"
          onClick={() => updateDisplayState('open')}
          title={isEn ? 'Open Mini Forum' : 'Mở khung Diễn đàn nhanh'}
          className="relative group flex items-center gap-2 pl-3 pr-3.5 py-2.5 rounded-full bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-600 hover:brightness-110 text-white border border-sky-300/60 shadow-[0_14px_34px_-8px_rgba(37,99,235,0.65)] text-xs font-extrabold cursor-pointer transition-all"
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">{isEn ? 'Forum' : 'Diễn đàn'}</span>
          {badgeCount > 0 && (
            <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-mono font-extrabold flex items-center justify-center tabular-nums">
              {badgeCount > 9 ? '9+' : badgeCount}
            </span>
          )}
        </button>
      </div>
    );
  }

  // OPEN: Compact Messenger-style floating right-side panel
  return (
    <aside
      aria-label={isEn ? 'Quick Study Forum' : 'Khung Diễn đàn nhanh'}
      className="fixed z-[86] bottom-[134px] right-3 sm:right-4 lg:bottom-[72px] lg:right-5 w-[min(368px,calc(100vw-24px))] h-[min(450px,calc(100dvh-205px))] rounded-2xl bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl border border-indigo-400/55 dark:border-sky-500/40 shadow-[0_24px_64px_-14px_rgba(15,23,42,0.55)] flex flex-col overflow-hidden"
    >
      {/* Top Bar with Open Full Forum, Minimize (Ẩn), and Close (Tắt) */}
      <div className="px-3.5 py-2.5 bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-600 text-white flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <MessageCircle className="w-4 h-4 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-extrabold leading-tight truncate">
              {isEn ? 'Synapse Mini Forum' : 'Diễn đàn Nhanh'}
            </div>
            <div className="text-[10px] text-sky-100/90 truncate">
              {isAdmin && pendingCount > 0
                ? isEn
                  ? `${pendingCount} posts pending approval`
                  : `${pendingCount} bài chờ duyệt`
                : isEn
                ? 'Live Feed & Group Chat'
                : 'Bảng tin & Nhóm chat trực tuyến'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => selectSubject('forum')}
            title={isEn ? 'Open Full Forum' : 'Mở trang Diễn đàn đầy đủ'}
            className="px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
          >
            <span>{isEn ? 'Full' : 'Mở rộng'}</span>
            <ArrowUpRight className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => updateDisplayState('minimized')}
            title={isEn ? 'Minimize to bubble' : 'Ẩn thành bong bóng'}
            aria-label={isEn ? 'Minimize Mini Forum' : 'Ẩn khung Diễn đàn'}
            className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => updateDisplayState('closed')}
            title={isEn ? 'Turn off Mini Forum' : 'Tắt khung Diễn đàn'}
            aria-label={isEn ? 'Turn off Mini Forum' : 'Tắt khung Diễn đàn'}
            className="p-1.5 rounded-lg bg-white/15 hover:bg-rose-500 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="grid grid-cols-3 gap-1 p-1.5 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0 text-[11px] font-bold">
        <button
          type="button"
          onClick={() => setActiveTab('feed')}
          className={`py-1.5 px-2 rounded-lg flex items-center justify-center gap-1 cursor-pointer transition-colors ${
            activeTab === 'feed'
              ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-sky-300 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Sparkles className="w-3 h-3" />
          <span>{isEn ? 'Feed' : 'Bảng tin'}</span>
          {isAdmin && pendingCount > 0 && (
            <span className="px-1 rounded bg-amber-500 text-white text-[9px] font-mono tabular-nums">
              {pendingCount}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('chat')}
          className={`py-1.5 px-2 rounded-lg flex items-center justify-center gap-1 cursor-pointer transition-colors ${
            activeTab === 'chat'
              ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-sky-300 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Users className="w-3 h-3" />
          <span>{isEn ? 'Groups' : 'Nhóm Chat'}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('compose')}
          className={`py-1.5 px-2 rounded-lg flex items-center justify-center gap-1 cursor-pointer transition-colors ${
            activeTab === 'compose'
              ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-sky-300 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Megaphone className="w-3 h-3" />
          <span>{isEn ? 'Post' : 'Đăng nhanh'}</span>
        </button>
      </div>

      {noticeText && (
        <div className="px-3 py-1.5 bg-emerald-500/15 border-b border-emerald-500/30 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
          {noticeText}
        </div>
      )}

      {/* Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2.5 text-xs">
        {activeTab === 'feed' && (
          <>
            {posts.slice(0, 15).map((p) => {
              const status = p.approvalStatus || 'approved';
              return (
                <div
                  key={p.id}
                  className={`p-2.5 rounded-xl border space-y-1.5 ${
                    status === 'pending'
                      ? 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700/70'
                      : 'bg-slate-50 dark:bg-slate-900/90 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {p.authorRole === 'admin' ? (
                        <BrandLogo sizeClass="w-5 h-5 shrink-0" />
                      ) : (
                        <div className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                          {p.authorName.slice(0, 1).toUpperCase()}
                        </div>
                      )}
                      <span className="font-extrabold text-slate-900 dark:text-white truncate">
                        {p.authorName}
                      </span>
                      {status !== 'approved' && (
                        <span className="text-[10px] font-bold text-amber-600 dark:text-amber-300 shrink-0">
                          · {status === 'pending' ? (isEn ? 'Pending' : 'Chờ duyệt') : (isEn ? 'Declined' : 'Từ chối')}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0 tabular-nums">
                      {new Date(p.createdAt).toLocaleTimeString('vi-VN', {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>

                  {p.title && (
                    <div className="font-bold text-slate-900 dark:text-slate-100 leading-snug">
                      {p.title}
                    </div>
                  )}
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-3 leading-snug">
                    {p.content}
                  </p>

                  {p.attachment && (
                    <button
                      type="button"
                      onClick={() => launchExperienceAttachment(p.attachment!, { navigate, setMath3DMode })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        <Play className="w-3 h-3 fill-current shrink-0" />
                        <span className="truncate">{p.attachment.title}</span>
                      </span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </button>
                  )}

                  {isAdmin && status === 'pending' && (
                    <div className="flex items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => void handleQuickApprove(p, 'approve')}
                        className="flex-1 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-extrabold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        <span>{isEn ? 'Approve' : 'Duyệt ngay'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleQuickApprove(p, 'reject')}
                        className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-extrabold cursor-pointer"
                      >
                        {isEn ? 'Decline' : 'Từ chối'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </>
        )}

        {activeTab === 'chat' && (
          <div className="flex flex-col h-full gap-2">
            <select
              value={selectedGroupId}
              onChange={(e) => setSelectedGroupId(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-slate-100"
            >
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>

            {selectedGroup && !selectedGroup.isMandatoryAdminGroup && (
              <div className="flex items-center gap-1.5 text-[10px] text-amber-700 dark:text-amber-300 font-semibold px-1">
                <ShieldCheck className="w-3 h-3 shrink-0" />
                <span>
                  {isEn ? 'Admin Synapse active in this group' : 'Có sẵn Admin Synapse quản lí trong nhóm'}
                </span>
              </div>
            )}

            <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5">
              {selectedGroupId === 'official-announcements' && !user ? (
                <div className="p-4 text-center rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 space-y-2">
                  <p className="text-[11px] font-semibold text-amber-900 dark:text-amber-200">
                    {isEn
                      ? 'Sign in to view official Admin Synapse updates.'
                      : 'Đăng nhập để xem kênh thông báo chính thức từ Admin Synapse.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => openAuthModal('login')}
                    className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-[11px] font-bold cursor-pointer"
                  >
                    {isEn ? 'Sign In' : 'Đăng nhập'}
                  </button>
                </div>
              ) : messages.length === 0 ? (
                <p className="text-center py-6 text-[11px] text-slate-400">
                  {isEn ? 'No messages yet in this group.' : 'Chưa có tin nhắn nào trong nhóm.'}
                </p>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-1 text-[10px]">
                      <span className="font-extrabold text-indigo-600 dark:text-sky-400 truncate">
                        {m.senderName}
                      </span>
                      <span className="text-slate-400 tabular-nums">
                        {new Date(m.createdAt).toLocaleTimeString('vi-VN', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-700 dark:text-slate-200 whitespace-pre-line break-words">
                      {m.content}
                    </p>
                  </div>
                ))
              )}
            </div>

            {(!selectedGroup?.isMandatoryAdminGroup || isAdmin) && (
              <form onSubmit={handleSendQuickChat} className="flex items-center gap-1.5 pt-1 shrink-0">
                <input
                  type="text"
                  value={chatDraft}
                  onChange={(e) => setChatDraft(e.target.value)}
                  placeholder={user ? (isEn ? 'Message group...' : 'Nhắn nhanh vào nhóm...') : isEn ? 'Sign in to chat' : 'Đăng nhập để nhắn'}
                  className="flex-1 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
                <button
                  type="submit"
                  disabled={sendingChat}
                  className="p-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            )}
          </div>
        )}

        {activeTab === 'compose' && (
          <form onSubmit={handleQuickPublishPost} className="space-y-2.5">
            {!user && (
              <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-600 dark:text-slate-300">
                  {isEn ? 'Sign in required to publish.' : 'Đăng nhập để đăng bài mới.'}
                </span>
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-bold cursor-pointer"
                >
                  {isEn ? 'Sign In' : 'Đăng nhập'}
                </button>
              </div>
            )}
            <input
              type="text"
              maxLength={140}
              value={quickPostTitle}
              onChange={(e) => setQuickPostTitle(e.target.value)}
              placeholder={isEn ? 'Post title (optional)...' : 'Tiêu đề ngắn (tùy chọn)...'}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white"
            />
            <textarea
              rows={5}
              maxLength={2000}
              value={quickPostContent}
              onChange={(e) => setQuickPostContent(e.target.value)}
              placeholder={
                isEn
                  ? 'Share a question, study note, or experiment takeaway...'
                  : 'Chia sẻ nhanh câu hỏi, công thức ($E=mc^2$) hoặc cảm nhận thí nghiệm...'
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 resize-none"
            />
            {!isAdmin && (
              <div className="flex items-start gap-1.5 text-[10px] text-amber-700 dark:text-amber-300">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>
                  {isEn
                    ? 'Submitted posts are reviewed by Admin Synapse before public display.'
                    : 'Bài viết sẽ gửi qua Admin Synapse duyệt trước khi lên Bảng tin.'}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => selectSubject('forum')}
                className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                {isEn ? 'Attach 2D/3D Lab →' : 'Gắn Thí nghiệm 2D/3D →'}
              </button>
              <button
                type="submit"
                disabled={sendingPost || !quickPostContent.trim()}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{sendingPost ? (isEn ? 'Sending...' : 'Đang gửi...') : (isEn ? 'Post' : 'Đăng bài')}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </aside>
  );
};
