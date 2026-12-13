import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Box,
  Check,
  ChevronUp,
  Clock,
  Copy,
  Crown,
  Hand,
  LayoutGrid,
  Link2,
  Maximize2,
  MessageSquare,
  Mic,
  MicOff,
  Minimize2,
  Monitor,
  MonitorOff,
  Pause,
  PenTool,
  PhoneOff,
  Pin,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  Smile,
  Sparkles,
  Timer,
  Users,
  Video,
  VideoOff,
  Volume2,
  X,
} from 'lucide-react';
import { MeetShared3DStage } from './MeetShared3DStage';
import { MeetLobbyAmbientStage } from './MeetLobbyAmbientStage';
import { MeetWhiteboardStage } from './MeetWhiteboardStage';
import { PerformanceMode, useBackgroundTheme } from '../../context/BackgroundContext';
import {
  MEET_ROOM_TEMPLATES,
  MeetChatMessage,
  MeetFloatingReaction,
  MeetGraphicsQuality,
  MeetPeerInfo,
  MeetPinnedNote,
  MeetPoll,
  MeetRoomSummary,
  MeetRoomTemplate,
  MeetShared3DState,
  MeetStageMode,
  MeetTimerState,
  MeetWhiteboardBackground,
  MeetWhiteboardStroke,
} from './meetTypes';
import { resolveApiUrl, resolveWsUrl } from '../../lib/apiClient';

const DEFAULT_SHARED_3D_STATE: MeetShared3DState = {
  modelId: 'turbofan',
  rotX: 0.28,
  rotY: 0.65,
  zoom: 1,
  explode: 0,
  autoSpin: true,
};

const DEFAULT_TIMER_STATE: MeetTimerState = {
  mode: 'focus',
  durationSec: 25 * 60,
  remainingSec: 25 * 60,
  running: false,
  updatedAt: Date.now(),
};

interface LiveMeetClassroomProps {
  currentUserName?: string;
  initialRoomCode?: string | null;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
    { urls: 'stun:stun4.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ],
  iceCandidatePoolSize: 4,
};

const QUICK_REACTIONS = ['👍', '👏', '🔥', '💡', '❓', '❤️'];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'HS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatClockSeconds(totalSec: number): string {
  const clamped = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface RemoteVideoTileProps {
  peer: MeetPeerInfo;
  stream?: MediaStream;
  compact?: boolean;
  pinned?: boolean;
  graphicsQuality?: MeetGraphicsQuality;
  onPin?: () => void;
}

const PeerVideoTile: React.FC<
  RemoteVideoTileProps & { isLocal?: boolean; onAudioBlockedChange?: (blocked: boolean) => void }
> = ({
  peer,
  stream,
  compact = false,
  pinned = false,
  isLocal = false,
  graphicsQuality = 'medium',
  onPin,
  onAudioBlockedChange,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastVideoIdsRef = useRef<string>('');
  const lastAudioIdsRef = useRef<string>('');
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [speakingLevel, setSpeakingLevel] = useState(0);

  const videoTrackIdsKey = stream
    ? stream
        .getVideoTracks()
        .filter((t) => t.readyState === 'live')
        .map((t) => t.id)
        .join(',')
    : '';

  const audioTrackIdsKey = stream
    ? stream
        .getAudioTracks()
        .filter((t) => t.readyState === 'live')
        .map((t) => t.id)
        .join(',')
    : '';

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    const liveVideoTracks = stream ? stream.getVideoTracks().filter((t) => t.readyState === 'live') : [];
    const nextIds = liveVideoTracks.map((t) => t.id).join(',');

    if (liveVideoTracks.length > 0) {
      if (lastVideoIdsRef.current !== nextIds || !el.srcObject) {
        lastVideoIdsRef.current = nextIds;
        el.srcObject = new MediaStream(liveVideoTracks);
      }
      const tryPlayVideo = () => {
        el.play().catch(() => {});
      };
      tryPlayVideo();
      el.onloadedmetadata = tryPlayVideo;
      liveVideoTracks.forEach((t) => {
        t.addEventListener('unmute', tryPlayVideo);
      });
      return () => {
        el.onloadedmetadata = null;
        liveVideoTracks.forEach((t) => {
          t.removeEventListener('unmute', tryPlayVideo);
        });
      };
    } else {
      lastVideoIdsRef.current = '';
      el.srcObject = null;
    }
  }, [stream, videoTrackIdsKey, peer.camOn, peer.screenSharing]);

  useEffect(() => {
    if (isLocal) return;
    const audioEl = audioRef.current;
    if (!audioEl) return;
    const audioTracks = stream ? stream.getAudioTracks().filter((t) => t.readyState === 'live') : [];
    const nextIds = audioTracks.map((t) => t.id).join(',');

    if (audioTracks.length > 0) {
      if (lastAudioIdsRef.current !== nextIds || !audioEl.srcObject) {
        lastAudioIdsRef.current = nextIds;
        audioEl.srcObject = new MediaStream(audioTracks);
      }
      audioEl.muted = false;
      audioEl.volume = 1;
      const tryPlayAudio = () => {
        audioEl
          .play()
          .then(() => {
            setAudioBlocked(false);
            onAudioBlockedChange?.(false);
          })
          .catch(() => {
            setAudioBlocked(true);
            onAudioBlockedChange?.(true);
          });
      };
      tryPlayAudio();
      audioTracks.forEach((t) => {
        t.addEventListener('unmute', tryPlayAudio);
      });
      const onGlobalInteract = () => {
        if (audioEl.paused && audioEl.srcObject) {
          tryPlayAudio();
        }
      };
      window.addEventListener('pointerdown', onGlobalInteract, { passive: true });
      return () => {
        audioTracks.forEach((t) => {
          t.removeEventListener('unmute', tryPlayAudio);
        });
        window.removeEventListener('pointerdown', onGlobalInteract);
      };
    } else {
      lastAudioIdsRef.current = '';
      audioEl.srcObject = null;
      setAudioBlocked(false);
      onAudioBlockedChange?.(false);
    }
  }, [isLocal, stream, audioTrackIdsKey, peer.micOn, onAudioBlockedChange]);

  useEffect(() => {
    if (graphicsQuality === 'low' || !peer.micOn || !stream) {
      setSpeakingLevel(0);
      return;
    }
    const audioTracks = stream.getAudioTracks().filter((t) => t.readyState === 'live' && t.enabled);
    if (audioTracks.length === 0) {
      setSpeakingLevel(0);
      return;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    let closed = false;
    let timerId = 0;
    let ctx: AudioContext | null = null;
    try {
      ctx = new AudioCtx();
      const src = ctx.createMediaStreamSource(new MediaStream([audioTracks[0]]));
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.7;
      src.connect(analyser);
      const bins = new Uint8Array(analyser.frequencyBinCount);

      const sample = () => {
        if (closed) return;
        analyser.getByteFrequencyData(bins);
        let sum = 0;
        for (let i = 0; i < bins.length; i++) sum += bins[i];
        const avg = sum / Math.max(1, bins.length);
        const norm = Math.min(1, avg / 52);
        setSpeakingLevel(norm > 0.08 ? norm : 0);
        timerId = window.setTimeout(sample, graphicsQuality === 'high' ? 85 : 140);
      };
      sample();
    } catch {
      setSpeakingLevel(0);
    }

    return () => {
      closed = true;
      window.clearTimeout(timerId);
      if (ctx) {
        ctx.close().catch(() => {});
      }
    };
  }, [graphicsQuality, peer.micOn, stream, audioTrackIdsKey]);

  const handleUnlockAudio = (e: React.MouseEvent) => {
    e.stopPropagation();
    const audioEl = audioRef.current;
    if (audioEl) {
      audioEl.muted = false;
      audioEl.volume = 1;
      audioEl
        .play()
        .then(() => {
          setAudioBlocked(false);
          onAudioBlockedChange?.(false);
        })
        .catch(() => {});
    }
  };

  const hasLiveVideo = Boolean(
    (peer.camOn || peer.screenSharing) &&
      stream &&
      stream.getVideoTracks().some((t) => t.readyState === 'live' && t.enabled)
  );
  const isSpeaking = speakingLevel > 0.12;

  return (
    <div
      onClick={onPin}
      className={`relative overflow-hidden rounded-2xl border bg-slate-900 select-none transition-all duration-200 ${
        pinned
          ? 'border-sky-400/75'
          : isSpeaking && graphicsQuality === 'high'
          ? 'border-emerald-400 shadow-[0_0_24px_-4px_rgba(16,185,129,0.55)]'
          : isSpeaking
          ? 'border-emerald-400/80'
          : peer.handRaised
          ? 'border-amber-400/75'
          : 'border-slate-800 hover:border-slate-700'
      } ${onPin ? 'cursor-pointer' : ''} ${compact ? 'h-24 w-40 shrink-0' : 'h-full w-full min-h-[180px]'}`}
    >
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={`h-full w-full ${
          peer.screenSharing ? 'object-contain bg-black' : 'object-cover'
        } ${isLocal && !peer.screenSharing ? '-scale-x-100' : ''} ${
          hasLiveVideo ? 'opacity-100' : 'opacity-0'
        }`}
      />
      {!isLocal && (
        <audio
          ref={audioRef}
          autoPlay
          playsInline
          className="sr-only pointer-events-none"
          data-meet-remote-audio="true"
        />
      )}
      {!isLocal && audioBlocked && (
        <button
          type="button"
          onClick={handleUnlockAudio}
          className="absolute right-2.5 top-2.5 z-20 inline-flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-slate-950 shadow-lg hover:bg-amber-400 cursor-pointer whitespace-nowrap"
        >
          <Volume2 className="h-3.5 w-3.5" />
          Bật loa
        </button>
      )}

      {!hasLiveVideo && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800">
          <div
            data-circle="true"
            className={`flex items-center justify-center rounded-full font-bold text-white shadow-lg ${
              compact ? 'h-10 w-10 text-xs' : 'h-20 w-20 text-2xl'
            }`}
            style={{ backgroundColor: peer.colorHex || '#0ea5e9' }}
          >
            {getInitials(peer.name)}
          </div>
          {!compact && (
            <span className="mt-3 text-xs font-medium text-slate-400">
              {peer.camOn ? 'Đang kết nối camera...' : 'Camera đang tắt'}
            </span>
          )}
        </div>
      )}

      {/* Top badges */}
      <div className="absolute left-2 top-2 flex flex-wrap items-center gap-1">
        {peer.isHost && (
          <span className="inline-flex items-center gap-1 rounded-md bg-sky-500/90 px-1.5 py-0.5 text-[10px] font-bold text-slate-950 whitespace-nowrap">
            <Crown className="h-2.5 w-2.5" />
            Host
          </span>
        )}
        {peer.screenSharing && (
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600/90 px-2 py-0.5 text-[10px] font-semibold text-white whitespace-nowrap">
            <Monitor className="h-3 w-3" />
            Màn hình
          </span>
        )}
        {peer.handRaised && (
          <span className="inline-flex items-center gap-1 rounded-md bg-amber-500 px-1.5 py-0.5 text-[10px] font-semibold text-slate-950 whitespace-nowrap">
            <Hand className="h-3 w-3" />
            Giơ tay
          </span>
        )}
      </div>

      {/* Bottom name bar */}
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/80 via-black/45 to-transparent px-2.5 py-1.5">
        <span className="truncate text-xs font-semibold text-white">
          {peer.name} {isLocal ? '(Bạn)' : ''}
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          {graphicsQuality !== 'low' && peer.micOn && (
            <div className="flex items-end gap-0.5 h-3.5 px-0.5" aria-hidden="true">
              {[0.45, 0.9, 0.65].map((scale, barIdx) => {
                const barH = Math.max(20, Math.min(100, Math.round(speakingLevel * 100 * scale + 18)));
                return (
                  <span
                    key={barIdx}
                    className={`w-0.5 rounded-sm transition-all duration-100 ${
                      isSpeaking ? 'bg-emerald-400' : 'bg-slate-500/70'
                    }`}
                    style={{ height: `${isSpeaking ? barH : 22}%` }}
                  />
                );
              })}
            </div>
          )}
          <span
            data-circle="true"
            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
              peer.micOn ? 'bg-slate-800/80 text-emerald-400' : 'bg-rose-600/90 text-white'
            }`}
          >
            {peer.micOn ? <Mic className="h-3 w-3" /> : <MicOff className="h-3 w-3" />}
          </span>
        </div>
      </div>
    </div>
  );
};

export const LiveMeetClassroom: React.FC<LiveMeetClassroomProps> = ({
  currentUserName,
  initialRoomCode,
}) => {
  const { perfMode, applyGraphicsTier } = useBackgroundTheme();
  const rootStageRef = useRef<HTMLDivElement | null>(null);

  // Lobby & template state
  const [displayName, setDisplayName] = useState<string>(() => {
    const saved = localStorage.getItem('synapse_meet_name');
    return currentUserName?.trim() || saved || 'Học viên STEM';
  });
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(MEET_ROOM_TEMPLATES[0].id);
  const [roomTitleInput, setRoomTitleInput] = useState<string>(MEET_ROOM_TEMPLATES[0].title);
  const [joinCodeInput, setJoinCodeInput] = useState<string>(() =>
    initialRoomCode ? initialRoomCode.trim().toUpperCase() : ''
  );
  const [publicRooms, setPublicRooms] = useState<MeetRoomSummary[]>([]);
  const [loadingRooms, setLoadingRooms] = useState<boolean>(false);
  const [lobbyError, setLobbyError] = useState<string | null>(null);
  const [isJoining, setIsJoining] = useState<boolean>(false);

  // Pre-join device management & mic level meter
  const [audioInputs, setAudioInputs] = useState<MediaDeviceInfo[]>([]);
  const [videoInputs, setVideoInputs] = useState<MediaDeviceInfo[]>([]);
  const [selectedAudioId, setSelectedAudioId] = useState<string>('');
  const [selectedVideoId, setSelectedVideoId] = useState<string>('');
  const [localMicLevel, setLocalMicLevel] = useState<number>(0);
  const [showDeviceMenu, setShowDeviceMenu] = useState<'audio' | 'video' | null>(null);
  const lobbyPreviewVideoRef = useRef<HTMLVideoElement | null>(null);

  // Active room state
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [roomTitle, setRoomTitle] = useState<string>('');
  const [selfPeerId, setSelfPeerId] = useState<string | null>(null);
  const [hostPeerId, setHostPeerId] = useState<string | null>(null);
  const [peers, setPeers] = useState<MeetPeerInfo[]>([]);
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [callStartedAt, setCallStartedAt] = useState<number | null>(null);
  const [callElapsedSec, setCallElapsedSec] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Media controls
  const [micOn, setMicOn] = useState<boolean>(false);
  const [camOn, setCamOn] = useState<boolean>(false);
  const [screenSharing, setScreenSharing] = useState<boolean>(false);
  const [handRaised, setHandRaised] = useState<boolean>(false);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);
  const [anyAudioBlocked, setAnyAudioBlocked] = useState<boolean>(false);

  // Synced Graphics quality ('low' | 'medium' | 'high') <-> BackgroundContext ('smooth' | 'balanced' | 'ultra')
  const graphicsQuality: MeetGraphicsQuality =
    perfMode === 'smooth' ? 'low' : perfMode === 'ultra' ? 'high' : 'medium';

  const handleSetGraphicsQuality = (q: MeetGraphicsQuality) => {
    const mapped: PerformanceMode = q === 'low' ? 'smooth' : q === 'high' ? 'ultra' : 'balanced';
    applyGraphicsTier(mapped, false);
    try {
      localStorage.setItem('synapse_meet_graphics', q);
    } catch {}
  };

  // Stage, Whiteboard, Polls, Timer, Pinned Note
  const [stageMode, setStageMode] = useState<MeetStageMode>('3d');
  const [shared3D, setShared3D] = useState<MeetShared3DState>(DEFAULT_SHARED_3D_STATE);
  const [pinnedPeerId, setPinnedPeerId] = useState<string | null>(null);
  const [whiteboardStrokes, setWhiteboardStrokes] = useState<MeetWhiteboardStroke[]>([]);
  const [whiteboardBg, setWhiteboardBg] = useState<MeetWhiteboardBackground>('grid');
  const [activePoll, setActivePoll] = useState<MeetPoll | null>(null);
  const [timerState, setTimerState] = useState<MeetTimerState>(DEFAULT_TIMER_STATE);
  const [displayTimerSec, setDisplayTimerSec] = useState<number>(DEFAULT_TIMER_STATE.remainingSec);
  const [showTimerPopover, setShowTimerPopover] = useState<boolean>(false);
  const [pinnedNote, setPinnedNote] = useState<MeetPinnedNote | null>(null);
  const [pinDraft, setPinDraft] = useState<string>('');
  const [editingPin, setEditingPin] = useState<boolean>(false);

  // Poll creation draft
  const [pollQuestionDraft, setPollQuestionDraft] = useState<string>('');
  const [pollOptionsDraft, setPollOptionsDraft] = useState<string[]>(['', '']);

  // Side drawer ('chat' | 'people' | 'poll' | null)
  const [drawerTab, setDrawerTab] = useState<'chat' | 'people' | 'poll' | null>('chat');
  const [messages, setMessages] = useState<MeetChatMessage[]>([]);
  const [chatInput, setChatInput] = useState<string>('');
  const [unreadCount, setUnreadCount] = useState<number>(0);

  // Reactions & Clipboard
  const [showReactions, setShowReactions] = useState<boolean>(false);
  const [floatingReactions, setFloatingReactions] = useState<MeetFloatingReaction[]>([]);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [copiedInvite, setCopiedInvite] = useState<boolean>(false);
  const [wsConnected, setWsConnected] = useState<boolean>(false);

  // Refs for WebSocket & WebRTC
  const wsRef = useRef<WebSocket | null>(null);
  const pcsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const pendingIceRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());
  const makingOfferRef = useRef<Map<string, boolean>>(new Map());
  const ignoreOfferRef = useRef<Map<string, boolean>>(new Map());
  const pendingNegotiateRef = useRef<Set<string>>(new Set());
  const iceRestartAttemptedRef = useRef<Map<string, boolean>>(new Map());
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const selfPeerIdRef = useRef<string | null>(null);
  const micOnRef = useRef<boolean>(false);
  const camOnRef = useRef<boolean>(false);
  const drawerTabRef = useRef<'chat' | 'people' | 'poll' | null>(drawerTab);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const autoJoinedInitialRef = useRef<boolean>(false);

  micOnRef.current = micOn;
  camOnRef.current = camOn;

  useEffect(() => {
    drawerTabRef.current = drawerTab;
    if (drawerTab === 'chat') {
      setUnreadCount(0);
    }
  }, [drawerTab]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, drawerTab]);

  // Enumerate connected media devices safely
  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      const audios = list.filter((d) => d.kind === 'audioinput');
      const videos = list.filter((d) => d.kind === 'videoinput');
      setAudioInputs(audios);
      setVideoInputs(videos);
      if (!selectedAudioId && audios[0]?.deviceId) setSelectedAudioId(audios[0].deviceId);
      if (!selectedVideoId && videos[0]?.deviceId) setSelectedVideoId(videos[0].deviceId);
    } catch {}
  }, [selectedAudioId, selectedVideoId]);

  useEffect(() => {
    void refreshDevices();
  }, [refreshDevices]);

  // Bind localStream to lobby video preview when in Lobby
  useEffect(() => {
    if (roomCode) return;
    const vid = lobbyPreviewVideoRef.current;
    if (!vid) return;
    const tracks = localStream ? localStream.getVideoTracks().filter((t) => t.readyState === 'live') : [];
    if (tracks.length > 0 && camOn) {
      vid.srcObject = new MediaStream(tracks);
      vid.play().catch(() => {});
    } else {
      vid.srcObject = null;
    }
  }, [roomCode, localStream, camOn]);

  // Local microphone volume meter for Lobby preview
  useEffect(() => {
    if (roomCode || !micOn || !localStream) {
      setLocalMicLevel(0);
      return;
    }
    const aud = localStream.getAudioTracks().find((t) => t.readyState === 'live' && t.enabled);
    if (!aud) {
      setLocalMicLevel(0);
      return;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    let closed = false;
    let tid = 0;
    let ctx: AudioContext | null = null;
    try {
      ctx = new AudioCtx();
      const src = ctx.createMediaStreamSource(new MediaStream([aud]));
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      src.connect(analyser);
      const bins = new Uint8Array(analyser.frequencyBinCount);
      const loop = () => {
        if (closed) return;
        analyser.getByteFrequencyData(bins);
        let sum = 0;
        for (let i = 0; i < bins.length; i++) sum += bins[i];
        setLocalMicLevel(Math.min(1, sum / Math.max(1, bins.length) / 50));
        tid = window.setTimeout(loop, 85);
      };
      loop();
    } catch {}
    return () => {
      closed = true;
      window.clearTimeout(tid);
      ctx?.close().catch(() => {});
    };
  }, [roomCode, micOn, localStream]);

  // Call elapsed duration & synchronized Pomodoro countdown tick
  useEffect(() => {
    if (!roomCode || !callStartedAt) {
      setCallElapsedSec(0);
      return;
    }
    const tick = () => {
      setCallElapsedSec(Math.floor((Date.now() - callStartedAt) / 1000));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [roomCode, callStartedAt]);

  useEffect(() => {
    const computeRemaining = () => {
      if (!timerState.running) {
        setDisplayTimerSec(timerState.remainingSec);
        return;
      }
      const elapsed = Math.floor((Date.now() - timerState.updatedAt) / 1000);
      setDisplayTimerSec(Math.max(0, timerState.remainingSec - elapsed));
    };
    computeRemaining();
    if (!timerState.running) return;
    const id = window.setInterval(computeRemaining, 500);
    return () => window.clearInterval(id);
  }, [timerState]);

  // Sync fullscreen status
  useEffect(() => {
    const onFs = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleRootFullscreen = () => {
    const el = rootStageRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  // Fetch public active rooms
  const fetchRooms = useCallback(async () => {
    setLoadingRooms(true);
    try {
      const res = await fetch(resolveApiUrl('/api/meet/rooms'));
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const data = await res.json();
        setPublicRooms(Array.isArray(data.rooms) ? data.rooms : []);
      }
    } catch {
      // Ignore network hiccup
    } finally {
      setLoadingRooms(false);
    }
  }, []);

  useEffect(() => {
    if (!roomCode) {
      fetchRooms();
      const timer = window.setInterval(fetchRooms, 10000);
      return () => window.clearInterval(timer);
    }
  }, [roomCode, fetchRooms]);

  const sendWs = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }, []);

  const getActiveOutgoingVideoTrack = useCallback((): MediaStreamTrack | null => {
    const scr = screenStreamRef.current?.getVideoTracks().find((t) => t.readyState === 'live');
    if (scr) return scr;
    const cam = localStreamRef.current?.getVideoTracks().find((t) => t.readyState === 'live');
    return cam || null;
  }, []);

  const getActiveOutgoingAudioTrack = useCallback((): MediaStreamTrack | null => {
    const aud = localStreamRef.current?.getAudioTracks().find((t) => t.readyState === 'live');
    return aud || null;
  }, []);

  const closePeerConnection = useCallback((remotePeerId: string) => {
    const pc = pcsRef.current.get(remotePeerId);
    if (pc) {
      try {
        pc.onicecandidate = null;
        pc.ontrack = null;
        pc.onconnectionstatechange = null;
        pc.onsignalingstatechange = null;
        pc.close();
      } catch {}
      pcsRef.current.delete(remotePeerId);
    }
    pendingIceRef.current.delete(remotePeerId);
    makingOfferRef.current.delete(remotePeerId);
    ignoreOfferRef.current.delete(remotePeerId);
    pendingNegotiateRef.current.delete(remotePeerId);
    iceRestartAttemptedRef.current.delete(remotePeerId);
    setRemoteStreams((prev) => {
      if (!prev[remotePeerId]) return prev;
      const next = { ...prev };
      delete next[remotePeerId];
      return next;
    });
  }, []);

  const renegotiatePeerRef = useRef<(remotePeerId: string) => Promise<void>>(async () => {});

  const ensurePeerConnection = useCallback(
    (remotePeerId: string, createInitialTransceivers = false): RTCPeerConnection => {
      const existing = pcsRef.current.get(remotePeerId);
      if (existing && existing.connectionState !== 'closed' && existing.connectionState !== 'failed') {
        return existing;
      }
      if (existing) {
        closePeerConnection(remotePeerId);
      }

      const pc = new RTCPeerConnection(RTC_CONFIG);

      if (createInitialTransceivers) {
        const audioTrack = getActiveOutgoingAudioTrack();
        const videoTrack = getActiveOutgoingVideoTrack();
        const mediaStream = new MediaStream();
        if (audioTrack) {
          mediaStream.addTrack(audioTrack);
          pc.addTransceiver(audioTrack, { direction: 'sendrecv', streams: [mediaStream] });
        } else {
          pc.addTransceiver('audio', { direction: 'sendrecv', streams: [mediaStream] });
        }
        if (videoTrack) {
          mediaStream.addTrack(videoTrack);
          pc.addTransceiver(videoTrack, { direction: 'sendrecv', streams: [mediaStream] });
        } else {
          pc.addTransceiver('video', { direction: 'sendrecv', streams: [mediaStream] });
        }
      }

      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          sendWs({
            type: 'rtc:ice',
            targetPeerId: remotePeerId,
            candidate: ev.candidate.toJSON(),
          });
        }
      };

      pc.ontrack = (ev) => {
        const track = ev.track;
        const syncRemote = () => {
          setRemoteStreams((prev) => {
            const incomingStream = ev.streams[0];
            const prevTracks = prev[remotePeerId]?.getTracks() || [];
            const merged = new Map<string, MediaStreamTrack>();
            prevTracks.forEach((t) => {
              if (t.readyState === 'live') merged.set(t.id, t);
            });
            if (incomingStream) {
              incomingStream.getTracks().forEach((t) => {
                if (t.readyState === 'live') merged.set(t.id, t);
              });
            }
            if (track.readyState === 'live') {
              merged.set(track.id, track);
            } else {
              merged.delete(track.id);
            }
            return { ...prev, [remotePeerId]: new MediaStream(Array.from(merged.values())) };
          });
        };
        syncRemote();
        track.onended = syncRemote;
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') {
          iceRestartAttemptedRef.current.set(remotePeerId, false);
        } else if (pc.connectionState === 'failed') {
          if (!iceRestartAttemptedRef.current.get(remotePeerId)) {
            iceRestartAttemptedRef.current.set(remotePeerId, true);
            try {
              pc.restartIce?.();
            } catch {}
            void renegotiatePeerRef.current(remotePeerId);
          } else {
            closePeerConnection(remotePeerId);
          }
        } else if (pc.connectionState === 'closed') {
          closePeerConnection(remotePeerId);
        }
      };

      pcsRef.current.set(remotePeerId, pc);
      return pc;
    },
    [closePeerConnection, getActiveOutgoingAudioTrack, getActiveOutgoingVideoTrack, sendWs]
  );

  const renegotiatePeer = useCallback(
    async (remotePeerId: string) => {
      const pc = ensurePeerConnection(remotePeerId, true);
      if (makingOfferRef.current.get(remotePeerId) || pc.signalingState !== 'stable') {
        pendingNegotiateRef.current.add(remotePeerId);
        return;
      }
      try {
        makingOfferRef.current.set(remotePeerId, true);
        const offer = await pc.createOffer();
        if (pc.signalingState !== 'stable') {
          pendingNegotiateRef.current.add(remotePeerId);
          return;
        }
        await pc.setLocalDescription(offer);
        sendWs({
          type: 'rtc:offer',
          targetPeerId: remotePeerId,
          sdp: pc.localDescription,
        });
      } catch {
        pendingNegotiateRef.current.add(remotePeerId);
      } finally {
        makingOfferRef.current.set(remotePeerId, false);
      }
    },
    [ensurePeerConnection, sendWs]
  );

  useEffect(() => {
    renegotiatePeerRef.current = renegotiatePeer;
  }, [renegotiatePeer]);

  const syncTrackToAllPeers = useCallback(
    async (kind: 'audio' | 'video', newTrack: MediaStreamTrack | null) => {
      const entries = Array.from(pcsRef.current.entries());
      for (const [remotePeerId, pc] of entries) {
        const matching = pc
          .getTransceivers()
          .filter((t) => t.sender?.track?.kind === kind || t.receiver?.track?.kind === kind)
          .sort((a, b) => Number(b.mid !== null) - Number(a.mid !== null));
        const transceiver = matching[0];
        if (transceiver?.sender) {
          try {
            await transceiver.sender.replaceTrack(newTrack);
            if (transceiver.direction !== 'sendrecv') {
              transceiver.direction = 'sendrecv';
            }
            if (newTrack && transceiver.currentDirection !== 'sendrecv' && transceiver.currentDirection !== 'sendonly') {
              await renegotiatePeer(remotePeerId);
            }
          } catch {
            if (newTrack) {
              pc.addTransceiver(newTrack, {
                direction: 'sendrecv',
                streams: [new MediaStream([newTrack])],
              });
              await renegotiatePeer(remotePeerId);
            }
          }
        } else if (newTrack) {
          pc.addTransceiver(newTrack, {
            direction: 'sendrecv',
            streams: [new MediaStream([newTrack])],
          });
          await renegotiatePeer(remotePeerId);
        }
      }
    },
    [renegotiatePeer]
  );

  const patchLocalPeerOptimistic = useCallback((patch: Partial<MeetPeerInfo>) => {
    const id = selfPeerIdRef.current;
    if (!id) return;
    setPeers((prev) => prev.map((p) => (p.peerId === id ? { ...p, ...patch } : p)));
  }, []);

  const stopAllMedia = useCallback(() => {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      setScreenStream(null);
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
      setLocalStream(null);
    }
    setMicOn(false);
    setCamOn(false);
    setScreenSharing(false);
  }, []);

  const leaveRoom = useCallback(() => {
    sendWs({ type: 'leave' });
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {}
      wsRef.current = null;
    }
    Array.from(pcsRef.current.keys()).forEach((id) => closePeerConnection(id));
    stopAllMedia();
    setRoomCode(null);
    setRoomTitle('');
    setSelfPeerId(null);
    setHostPeerId(null);
    selfPeerIdRef.current = null;
    setPeers([]);
    setRemoteStreams({});
    setMessages([]);
    setWhiteboardStrokes([]);
    setActivePoll(null);
    setTimerState(DEFAULT_TIMER_STATE);
    setPinnedNote(null);
    setPinnedPeerId(null);
    setHandRaised(false);
    setWsConnected(false);
    setMediaNotice(null);
    setCallStartedAt(null);
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
  }, [closePeerConnection, sendWs, stopAllMedia]);

  useEffect(() => {
    return () => {
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {}
      }
      Array.from(pcsRef.current.keys()).forEach((id) => {
        try {
          pcsRef.current.get(id)?.close();
        } catch {}
      });
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const selectedTemplate: MeetRoomTemplate = useMemo(
    () => MEET_ROOM_TEMPLATES.find((t) => t.id === selectedTemplateId) || MEET_ROOM_TEMPLATES[0],
    [selectedTemplateId]
  );

  const handleSelectTemplate = (tpl: MeetRoomTemplate) => {
    setSelectedTemplateId(tpl.id);
    setRoomTitleInput(tpl.title);
  };

  const connectToRoom = useCallback(
    (
      code: string,
      titleHint?: string,
      forceRemote = false,
      templateOpts?: { stageMode?: MeetStageMode; modelId?: string }
    ) => {
      const cleanCode = code.trim().toUpperCase();
      if (!cleanCode) return;
      const cleanName = displayName.trim() || 'Học viên STEM';
      localStorage.setItem('synapse_meet_name', cleanName);

      setIsJoining(true);
      setLobbyError(null);

      let joined = false;
      const wsUrl = resolveWsUrl('/ws/meet', forceRemote);
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setWsConnected(true);
        ws.send(
          JSON.stringify({
            type: 'join',
            roomCode: cleanCode,
            title: titleHint || roomTitleInput.trim() || 'Syn Meet',
            name: cleanName,
            micOn: micOnRef.current,
            camOn: camOnRef.current,
            stageMode: templateOpts?.stageMode,
            modelId: templateOpts?.modelId,
          })
        );
      };

      ws.onmessage = async (event) => {
        let msg: any;
        try {
          msg = JSON.parse(event.data);
        } catch {
          return;
        }

        switch (msg.type) {
          case 'room:joined': {
            joined = true;
            setIsJoining(false);
            setRoomCode(msg.roomCode);
            setRoomTitle(msg.title || 'Syn Meet');
            setSelfPeerId(msg.selfPeerId);
            setHostPeerId(msg.hostPeerId || null);
            selfPeerIdRef.current = msg.selfPeerId;
            setCallStartedAt(Date.now());
            setPeers(Array.isArray(msg.peers) ? msg.peers : []);
            setMessages(Array.isArray(msg.messages) ? msg.messages : []);
            if (msg.stageMode === 'grid' || msg.stageMode === '3d' || msg.stageMode === 'board') {
              setStageMode(msg.stageMode);
            }
            if (msg.shared3D) {
              setShared3D(msg.shared3D);
            }
            setWhiteboardStrokes(Array.isArray(msg.whiteboardStrokes) ? msg.whiteboardStrokes : []);
            if (msg.whiteboardBackground) {
              setWhiteboardBg(msg.whiteboardBackground);
            }
            setActivePoll(msg.activePoll || null);
            if (msg.timerState) {
              setTimerState(msg.timerState);
            }
            setPinnedNote(msg.pinnedNote || null);

            const others: MeetPeerInfo[] = (msg.peers || []).filter(
              (p: MeetPeerInfo) => p.peerId !== msg.selfPeerId
            );
            for (const other of others) {
              await renegotiatePeer(other.peerId);
            }
            break;
          }

          case 'peer:joined': {
            const peer: MeetPeerInfo = msg.peer;
            if (!peer) break;
            setPeers((prev) => {
              const filtered = prev.filter((p) => p.peerId !== peer.peerId);
              return [...filtered, peer];
            });
            break;
          }

          case 'peer:left': {
            const peerId: string = msg.peerId;
            setPeers((prev) => prev.filter((p) => p.peerId !== peerId));
            closePeerConnection(peerId);
            setPinnedPeerId((prev) => (prev === peerId ? null : prev));
            break;
          }

          case 'peer:updated': {
            const peer: MeetPeerInfo = msg.peer;
            if (!peer) break;
            setPeers((prev) => prev.map((p) => (p.peerId === peer.peerId ? peer : p)));
            break;
          }

          case 'peers:sync': {
            if (msg.hostPeerId !== undefined) {
              setHostPeerId(msg.hostPeerId || null);
            }
            if (Array.isArray(msg.peers)) {
              setPeers(msg.peers);
              const selfUpdated = msg.peers.find((p: MeetPeerInfo) => p.peerId === selfPeerIdRef.current);
              if (selfUpdated) {
                setHandRaised(Boolean(selfUpdated.handRaised));
              }
            }
            break;
          }

          case 'host:force_mute': {
            localStreamRef.current?.getAudioTracks().forEach((t) => {
              t.enabled = false;
            });
            setMicOn(false);
            setMediaNotice(`Chủ phòng (${msg.byName || 'Host'}) đã tắt micro của cả lớp.`);
            break;
          }

          case 'stage:mode': {
            if (msg.stageMode === 'grid' || msg.stageMode === '3d' || msg.stageMode === 'board') {
              setStageMode(msg.stageMode);
            }
            break;
          }

          case 'shared3d:state': {
            if (msg.shared3D) {
              setShared3D(msg.shared3D);
            }
            break;
          }

          case 'whiteboard:stroke': {
            if (msg.stroke) {
              setWhiteboardStrokes((prev) =>
                prev.some((s) => s.id === msg.stroke.id) ? prev : [...prev.slice(-449), msg.stroke]
              );
            }
            break;
          }

          case 'whiteboard:sync': {
            if (Array.isArray(msg.strokes)) {
              setWhiteboardStrokes(msg.strokes);
            }
            break;
          }

          case 'whiteboard:bg': {
            if (msg.background) {
              setWhiteboardBg(msg.background);
            }
            break;
          }

          case 'poll:state': {
            setActivePoll(msg.poll || null);
            break;
          }

          case 'timer:state': {
            if (msg.timer) {
              setTimerState(msg.timer);
            }
            break;
          }

          case 'pinned:state': {
            setPinnedNote(msg.pinnedNote || null);
            break;
          }

          case 'chat:message': {
            if (msg.message) {
              setMessages((prev) => [...prev.slice(-119), msg.message]);
              if (drawerTabRef.current !== 'chat') {
                setUnreadCount((c) => c + 1);
              }
            }
            break;
          }

          case 'reaction:event': {
            if (msg.emoji) {
              const item: MeetFloatingReaction = {
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                emoji: msg.emoji,
                senderName: msg.senderName || 'Bạn học',
                xPercent: 18 + Math.round(Math.random() * 64),
              };
              setFloatingReactions((prev) => [...prev.slice(-10), item]);
              window.setTimeout(() => {
                setFloatingReactions((prev) => prev.filter((r) => r.id !== item.id));
              }, 2600);
            }
            break;
          }

          case 'rtc:offer': {
            const fromPeerId: string = msg.fromPeerId;
            if (!fromPeerId || !msg.sdp) break;
            const pc = ensurePeerConnection(fromPeerId, false);
            try {
              const polite = (selfPeerIdRef.current || '') < fromPeerId;
              const makingOffer = Boolean(makingOfferRef.current.get(fromPeerId));
              const offerCollision = makingOffer || pc.signalingState !== 'stable';
              const ignoreOffer = !polite && offerCollision;
              ignoreOfferRef.current.set(fromPeerId, ignoreOffer);
              if (ignoreOffer) break;

              if (offerCollision && pc.signalingState !== 'stable') {
                await pc.setLocalDescription({ type: 'rollback' }).catch(() => {});
              }

              await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
              const queued = pendingIceRef.current.get(fromPeerId);
              if (queued && queued.length > 0) {
                pendingIceRef.current.delete(fromPeerId);
                for (const c of queued) {
                  await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
                }
              }

              const localAud = getActiveOutgoingAudioTrack();
              const localVid = getActiveOutgoingVideoTrack();
              for (const t of pc.getTransceivers()) {
                if (t.mid === null) continue;
                const kind = t.receiver?.track?.kind || t.sender?.track?.kind;
                t.direction = 'sendrecv';
                if (kind === 'audio' && localAud) {
                  await t.sender.replaceTrack(localAud).catch(() => {});
                } else if (kind === 'video' && localVid) {
                  await t.sender.replaceTrack(localVid).catch(() => {});
                }
              }

              const answer = await pc.createAnswer();
              await pc.setLocalDescription(answer);
              sendWs({
                type: 'rtc:answer',
                targetPeerId: fromPeerId,
                sdp: pc.localDescription,
              });
              if (pendingNegotiateRef.current.has(fromPeerId)) {
                pendingNegotiateRef.current.delete(fromPeerId);
                void renegotiatePeer(fromPeerId);
              }
            } catch {}
            break;
          }

          case 'rtc:answer': {
            const fromPeerId: string = msg.fromPeerId;
            if (!fromPeerId || !msg.sdp) break;
            const pc = pcsRef.current.get(fromPeerId);
            if (pc) {
              try {
                await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
                const queued = pendingIceRef.current.get(fromPeerId);
                if (queued && queued.length > 0) {
                  pendingIceRef.current.delete(fromPeerId);
                  for (const c of queued) {
                    await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
                  }
                }
                if (pendingNegotiateRef.current.has(fromPeerId)) {
                  pendingNegotiateRef.current.delete(fromPeerId);
                  void renegotiatePeer(fromPeerId);
                }
              } catch {}
            }
            break;
          }

          case 'rtc:ice': {
            const fromPeerId: string = msg.fromPeerId;
            if (!fromPeerId || !msg.candidate) break;
            const pc = ensurePeerConnection(fromPeerId, false);
            if (!pc.remoteDescription) {
              const queue = pendingIceRef.current.get(fromPeerId) || [];
              queue.push(msg.candidate);
              pendingIceRef.current.set(fromPeerId, queue);
            } else {
              try {
                await pc.addIceCandidate(new RTCIceCandidate(msg.candidate));
              } catch {}
            }
            break;
          }

          case 'error': {
            setIsJoining(false);
            setLobbyError(msg.message || 'Không thể kết nối phòng học.');
            break;
          }
        }
      };

      ws.onerror = () => {
        if (!joined && !forceRemote) {
          const remoteUrl = resolveWsUrl('/ws/meet', true);
          if (remoteUrl !== wsUrl) {
            try {
              ws.close();
            } catch {}
            connectToRoom(cleanCode, titleHint, true, templateOpts);
            return;
          }
        }
        setIsJoining(false);
        setLobbyError('Không thể kết nối máy chủ phòng học trực tuyến. Vui lòng thử lại sau vài giây.');
      };

      ws.onclose = () => {
        setWsConnected(false);
      };
    },
    [
      closePeerConnection,
      displayName,
      ensurePeerConnection,
      getActiveOutgoingAudioTrack,
      getActiveOutgoingVideoTrack,
      renegotiatePeer,
      roomTitleInput,
      sendWs,
    ]
  );

  // Auto-join from invite link (?meetRoom=CODE) once on initial load
  useEffect(() => {
    if (!initialRoomCode || roomCode || autoJoinedInitialRef.current) return;
    const clean = initialRoomCode.trim().toUpperCase();
    if (/^[A-Z0-9]{4,12}$/.test(clean)) {
      autoJoinedInitialRef.current = true;
      setJoinCodeInput(clean);
      connectToRoom(clean);
    }
  }, [initialRoomCode, roomCode, connectToRoom]);

  const handleCreateRoom = async () => {
    setLobbyError(null);
    setIsJoining(true);
    const title = roomTitleInput.trim() || selectedTemplate.title || 'Phòng học STEM 3D';
    const tplStage = selectedTemplate.stageMode;
    const tplModel = selectedTemplate.modelId;

    const generateLocalCode = () => {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let out = '';
      for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
      return out;
    };
    try {
      const res = await fetch(resolveApiUrl('/api/meet/rooms'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          stageMode: tplStage,
          modelId: tplModel,
          hostName: displayName.trim() || 'Học viên STEM',
        }),
      });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const data = await res.json();
        if (data?.roomCode) {
          connectToRoom(data.roomCode, data.title || title, false, {
            stageMode: tplStage,
            modelId: tplModel,
          });
          return;
        }
      }
      connectToRoom(generateLocalCode(), title, false, { stageMode: tplStage, modelId: tplModel });
    } catch {
      connectToRoom(generateLocalCode(), title, false, { stageMode: tplStage, modelId: tplModel });
    }
  };

  const handleJoinByCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCodeInput.trim()) {
      setLobbyError('Vui lòng nhập mã phòng gồm 6 ký tự.');
      return;
    }
    connectToRoom(joinCodeInput.trim().toUpperCase());
  };

  // Toggle Microphone (works both in Lobby pre-join & In-Call)
  const toggleMic = async (overrideDeviceId?: string) => {
    setMediaNotice(null);
    setLobbyError(null);
    if (micOn && !overrideDeviceId) {
      localStreamRef.current?.getAudioTracks().forEach((t) => {
        t.enabled = false;
      });
      setMicOn(false);
      if (roomCode) {
        patchLocalPeerOptimistic({ micOn: false });
        sendWs({ type: 'peer:status', micOn: false });
      }
      return;
    }

    try {
      const existingAudio = !overrideDeviceId
        ? localStreamRef.current?.getAudioTracks().find((t) => t.readyState === 'live')
        : undefined;
      if (existingAudio) {
        existingAudio.enabled = true;
        if (roomCode) await syncTrackToAllPeers('audio', existingAudio);
      } else {
        const deviceId = overrideDeviceId || selectedAudioId;
        let audioStream: MediaStream;
        try {
          audioStream = await navigator.mediaDevices.getUserMedia({
            audio: {
              ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
          });
        } catch {
          audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        }
        const track = audioStream.getAudioTracks()[0];
        if (!localStreamRef.current) {
          localStreamRef.current = new MediaStream();
        }
        localStreamRef.current.getAudioTracks().forEach((t) => {
          t.stop();
          localStreamRef.current?.removeTrack(t);
        });
        localStreamRef.current.addTrack(track);
        setLocalStream(new MediaStream(localStreamRef.current.getTracks()));
        void refreshDevices();
        if (roomCode) await syncTrackToAllPeers('audio', track);
      }
      setMicOn(true);
      if (roomCode) {
        patchLocalPeerOptimistic({ micOn: true });
        sendWs({ type: 'peer:status', micOn: true });
      }
    } catch {
      const msg = 'Không thể truy cập Micro. Hãy cấp quyền Micro trong trình duyệt.';
      if (roomCode) setMediaNotice(msg);
      else setLobbyError(msg);
    }
  };

  // Toggle Camera (works both in Lobby pre-join & In-Call)
  const toggleCam = async (overrideDeviceId?: string) => {
    setMediaNotice(null);
    setLobbyError(null);
    if (camOn && !overrideDeviceId) {
      localStreamRef.current?.getVideoTracks().forEach((t) => {
        t.stop();
        localStreamRef.current?.removeTrack(t);
      });
      setLocalStream(
        localStreamRef.current ? new MediaStream(localStreamRef.current.getTracks()) : null
      );
      if (roomCode && !screenSharing) {
        await syncTrackToAllPeers('video', null);
      }
      setCamOn(false);
      if (roomCode) {
        patchLocalPeerOptimistic({ camOn: false });
        sendWs({ type: 'peer:status', camOn: false });
      }
      return;
    }

    try {
      const deviceId = overrideDeviceId || selectedVideoId;
      let camStream: MediaStream;
      try {
        camStream = await navigator.mediaDevices.getUserMedia({
          video: {
            ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
            width: { ideal: 640 },
            height: { ideal: 360 },
            frameRate: { ideal: 24 },
          },
        });
      } catch {
        camStream = await navigator.mediaDevices.getUserMedia({ video: true });
      }
      const track = camStream.getVideoTracks()[0];
      if (!localStreamRef.current) {
        localStreamRef.current = new MediaStream();
      }
      localStreamRef.current.getVideoTracks().forEach((t) => {
        t.stop();
        localStreamRef.current?.removeTrack(t);
      });
      localStreamRef.current.addTrack(track);
      setLocalStream(new MediaStream(localStreamRef.current.getTracks()));
      void refreshDevices();
      if (roomCode && !screenSharing) {
        await syncTrackToAllPeers('video', track);
      }
      setCamOn(true);
      if (roomCode) {
        patchLocalPeerOptimistic({ camOn: true });
        sendWs({ type: 'peer:status', camOn: true });
      }
    } catch {
      const msg = 'Không thể bật Camera. Hãy cấp quyền Camera trong trình duyệt.';
      if (roomCode) setMediaNotice(msg);
      else setLobbyError(msg);
    }
  };

  // Toggle Screen Sharing
  const stopScreenShare = useCallback(async () => {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      setScreenStream(null);
    }
    setScreenSharing(false);
    patchLocalPeerOptimistic({ screenSharing: false });
    sendWs({ type: 'peer:status', screenSharing: false });
    const fallbackCam =
      localStreamRef.current?.getVideoTracks().find((t) => t.readyState === 'live') || null;
    await syncTrackToAllPeers('video', fallbackCam);
  }, [patchLocalPeerOptimistic, sendWs, syncTrackToAllPeers]);

  const toggleScreenShare = async () => {
    setMediaNotice(null);
    if (screenSharing) {
      await stopScreenShare();
      return;
    }

    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getDisplayMedia !== 'function') {
      setMediaNotice('Trình duyệt hiện tại không hỗ trợ chia sẻ màn hình (getDisplayMedia).');
      return;
    }

    try {
      let displayStream: MediaStream;
      try {
        displayStream = await navigator.mediaDevices.getDisplayMedia({
          video: { frameRate: { ideal: 24 } },
          audio: false,
        });
      } catch {
        displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      }
      const screenTrack = displayStream.getVideoTracks()[0];
      if (!screenTrack) {
        throw new Error('Không nhận được luồng video màn hình.');
      }
      screenStreamRef.current = displayStream;
      setScreenStream(new MediaStream([screenTrack]));
      setScreenSharing(true);
      patchLocalPeerOptimistic({ screenSharing: true });
      setStageMode('grid');
      if (selfPeerIdRef.current) {
        setPinnedPeerId(selfPeerIdRef.current);
      }
      sendWs({ type: 'peer:status', screenSharing: true });
      sendWs({ type: 'stage:mode', stageMode: 'grid' });
      await syncTrackToAllPeers('video', screenTrack);

      screenTrack.onended = () => {
        stopScreenShare();
      };
    } catch (err: any) {
      if (err?.name === 'NotAllowedError') {
        setMediaNotice('Bạn đã hủy chia sẻ màn hình hoặc trình duyệt chặn quyền chia sẻ màn hình trong khung nhúng.');
      } else {
        setMediaNotice('Không thể chia sẻ màn hình. Hãy thử mở ứng dụng trong tab riêng hoặc kiểm tra quyền trình duyệt.');
      }
    }
  };

  const toggleHand = () => {
    const next = !handRaised;
    setHandRaised(next);
    patchLocalPeerOptimistic({ handRaised: next });
    sendWs({ type: 'peer:status', handRaised: next });
  };

  const handleStageModeChange = (nextMode: MeetStageMode) => {
    setStageMode(nextMode);
    sendWs({ type: 'stage:mode', stageMode: nextMode });
  };

  const handleShared3DPatch = useCallback(
    (patch: Partial<MeetShared3DState>) => {
      setShared3D((prev) => ({
        ...prev,
        ...patch,
        updatedBy: displayName,
      }));
      sendWs({ type: 'shared3d:patch', patch });
    },
    [displayName, sendWs]
  );

  // Whiteboard callbacks
  const handleCommitStroke = useCallback(
    (stroke: MeetWhiteboardStroke) => {
      setWhiteboardStrokes((prev) => [...prev.slice(-449), stroke]);
      sendWs({ type: 'whiteboard:stroke', stroke });
    },
    [sendWs]
  );

  const handleWhiteboardUndo = useCallback(() => {
    sendWs({ type: 'whiteboard:undo' });
  }, [sendWs]);

  const handleWhiteboardClear = useCallback(() => {
    setWhiteboardStrokes([]);
    sendWs({ type: 'whiteboard:clear' });
  }, [sendWs]);

  const handleWhiteboardBg = useCallback(
    (bg: MeetWhiteboardBackground) => {
      setWhiteboardBg(bg);
      sendWs({ type: 'whiteboard:bg', background: bg });
    },
    [sendWs]
  );

  // Shared Timer controls
  const updateRoomTimer = (patch: {
    mode?: 'focus' | 'quick' | 'break';
    durationSec?: number;
    remainingSec?: number;
    running?: boolean;
  }) => {
    const mode = patch.mode ?? timerState.mode;
    const durationSec = patch.durationSec ?? timerState.durationSec;
    const remainingSec = patch.remainingSec ?? displayTimerSec;
    const running = patch.running ?? timerState.running;
    const next: MeetTimerState = {
      mode,
      durationSec,
      remainingSec,
      running,
      updatedAt: Date.now(),
      updatedBy: displayName,
    };
    setTimerState(next);
    sendWs({ type: 'timer:update', timer: next });
  };

  // Poll handlers
  const handleCreatePoll = (question: string, options: string[]) => {
    const q = question.trim();
    const opts = options.map((o) => o.trim()).filter(Boolean);
    if (!q || opts.length < 2) return;
    sendWs({ type: 'poll:create', question: q, options: opts });
    setPollQuestionDraft('');
    setPollOptionsDraft(['', '']);
  };

  const handleVotePoll = (pollId: string, optionId: string) => {
    sendWs({ type: 'poll:vote', pollId, optionId });
  };

  const handleClosePoll = () => {
    sendWs({ type: 'poll:close' });
  };

  // Pinned Note handlers
  const handleSavePinnedNote = (e: React.FormEvent) => {
    e.preventDefault();
    sendWs({ type: 'pinned:set', text: pinDraft.trim() });
    setEditingPin(false);
  };

  // Chat & Reactions
  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    sendWs({ type: 'chat:send', text });
    setChatInput('');
  };

  const handleSendReaction = (emoji: string) => {
    sendWs({ type: 'reaction:send', emoji });
    setShowReactions(false);
  };

  const handleCopyCode = () => {
    if (!roomCode) return;
    navigator.clipboard?.writeText(roomCode).catch(() => {});
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleCopyInviteLink = () => {
    if (!roomCode) return;
    const url = `${window.location.origin}${window.location.pathname}?meetRoom=${roomCode}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedInvite(true);
    window.setTimeout(() => setCopiedInvite(false), 2000);
  };

  const localDisplayStream = useMemo(() => {
    if (screenSharing && screenStream) return screenStream;
    return localStream || undefined;
  }, [localStream, screenSharing, screenStream]);

  const activeScreenSharer = useMemo(() => peers.find((p) => p.screenSharing) || null, [peers]);
  const effectivePinnedId = pinnedPeerId || activeScreenSharer?.peerId || null;
  const isSelfHost = Boolean(selfPeerId && hostPeerId === selfPeerId);
  const raisedHandPeers = useMemo(() => peers.filter((p) => p.handRaised), [peers]);

  // ==========================
  // LOBBY VIEW (WITH PRE-JOIN STUDIO & ROOM TEMPLATES)
  // ==========================
  if (!roomCode) {
    return (
      <div className="relative min-h-[calc(100vh-5rem)] overflow-hidden bg-slate-950 text-slate-100 p-4 md:p-8">
        <MeetLobbyAmbientStage graphicsQuality={graphicsQuality} />

        <div className="relative z-10 mx-auto max-w-6xl space-y-6">
          {/* Header */}
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-300">
                <Video className="h-3.5 w-3.5" />
                Syn Meet · Phòng học STEM Cộng tác Thời gian thực
              </div>
              <h1 className="mt-2 text-2xl font-bold tracking-tight text-white md:text-3xl">
                Học nhóm cùng Bảng trắng, 3D & Video trực tiếp
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                Kiểm tra camera/micro trước khi vào lớp, dùng chung bảng vẽ Oxy, bình chọn nhanh và xoay mô hình 3D đồng bộ.
              </p>
            </div>

            {/* 3-Tier Graphics Quality Selector */}
            <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/95 p-1 self-start md:self-auto">
              <button
                type="button"
                onClick={() => handleSetGraphicsQuality('low')}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                  graphicsQuality === 'low'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                Thấp (Mượt)
              </button>
              <button
                type="button"
                onClick={() => handleSetGraphicsQuality('medium')}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                  graphicsQuality === 'medium'
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                Trung bình
              </button>
              <button
                type="button"
                onClick={() => handleSetGraphicsQuality('high')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                  graphicsQuality === 'high'
                    ? 'bg-gradient-to-r from-sky-400 to-violet-500 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Cao (Pro)
              </button>
            </div>
          </div>

          {lobbyError && (
            <div className="flex items-center justify-between rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
              <span>{lobbyError}</span>
              <button onClick={() => setLobbyError(null)} className="text-rose-300 hover:text-white cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Main 12-Col Grid */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left 7 cols: Pre-join Camera/Mic Check + Room Templates + Create/Join */}
            <div className="space-y-5 lg:col-span-7">
              {/* Pre-Join Media Check Studio */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-5 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-center">
                  {/* Live Video Preview Box */}
                  <div className="relative aspect-video overflow-hidden rounded-xl border border-slate-800 bg-slate-950 sm:col-span-5">
                    <video
                      ref={lobbyPreviewVideoRef}
                      autoPlay
                      playsInline
                      muted
                      className={`h-full w-full object-cover -scale-x-100 ${
                        camOn ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                    {!camOn && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90">
                        <div
                          data-circle="true"
                          className="flex h-14 w-14 items-center justify-center rounded-full bg-sky-500/20 text-lg font-bold text-sky-300 border border-sky-500/40"
                        >
                          {getInitials(displayName)}
                        </div>
                        <span className="mt-2 text-[11px] text-slate-400">Camera đang tắt</span>
                      </div>
                    )}
                    {/* Bottom Preview Controls */}
                    <div className="absolute inset-x-0 bottom-2 flex items-center justify-center gap-2">
                      <button
                        type="button"
                        data-circle="true"
                        onClick={() => void toggleMic()}
                        title={micOn ? 'Tắt Micro' : 'Thử Micro'}
                        className={`flex h-9 w-9 items-center justify-center rounded-full border transition cursor-pointer ${
                          micOn
                            ? 'border-emerald-400/50 bg-slate-900/90 text-emerald-400'
                            : 'border-rose-500/50 bg-rose-600 text-white'
                        }`}
                      >
                        {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                      </button>
                      <button
                        type="button"
                        data-circle="true"
                        onClick={() => void toggleCam()}
                        title={camOn ? 'Tắt Camera' : 'Thử Camera'}
                        className={`flex h-9 w-9 items-center justify-center rounded-full border transition cursor-pointer ${
                          camOn
                            ? 'border-sky-400/50 bg-slate-900/90 text-sky-400'
                            : 'border-rose-500/50 bg-rose-600 text-white'
                        }`}
                      >
                        {camOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Name & Audio Test Meter */}
                  <div className="space-y-3 sm:col-span-7">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Tên hiển thị trong lớp
                      </label>
                      <input
                        type="text"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="Nhập tên của bạn..."
                        maxLength={32}
                        className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white outline-none focus:border-sky-500"
                      />
                    </div>

                    {/* Mic Audio Level Indicator */}
                    <div className="rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2">
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>Kiểm tra âm thanh Micro</span>
                        <span className={micOn ? 'text-emerald-400 font-medium' : 'text-slate-500'}>
                          {micOn ? 'Đang thu âm' : 'Đang tắt'}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-emerald-400 transition-all duration-75"
                          style={{ width: `${micOn ? Math.max(6, Math.round(localMicLevel * 100)) : 0}%` }}
                        />
                      </div>
                    </div>

                    {/* Optional device selectors when devices are labeled */}
                    {(audioInputs.some((d) => d.label) || videoInputs.some((d) => d.label)) && (
                      <div className="grid grid-cols-2 gap-2">
                        {audioInputs.some((d) => d.label) && (
                          <select
                            value={selectedAudioId}
                            onChange={(e) => {
                              setSelectedAudioId(e.target.value);
                              if (micOn) void toggleMic(e.target.value);
                            }}
                            className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-[11px] text-slate-200 outline-none focus:border-sky-500 truncate"
                          >
                            {audioInputs.map((d, idx) => (
                              <option key={d.deviceId || idx} value={d.deviceId}>
                                {d.label || `Micro ${idx + 1}`}
                              </option>
                            ))}
                          </select>
                        )}
                        {videoInputs.some((d) => d.label) && (
                          <select
                            value={selectedVideoId}
                            onChange={(e) => {
                              setSelectedVideoId(e.target.value);
                              if (camOn) void toggleCam(e.target.value);
                            }}
                            className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-[11px] text-slate-200 outline-none focus:border-sky-500 truncate"
                          >
                            {videoInputs.map((d, idx) => (
                              <option key={d.deviceId || idx} value={d.deviceId}>
                                {d.label || `Camera ${idx + 1}`}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Quick Room Templates */}
                <div className="pt-1">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Mẫu phòng học gợi ý
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {MEET_ROOM_TEMPLATES.map((tpl) => {
                      const active = selectedTemplateId === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => handleSelectTemplate(tpl)}
                          className={`flex flex-col items-start rounded-xl border p-3 text-left transition cursor-pointer ${
                            active
                              ? 'border-sky-500/70 bg-sky-500/10'
                              : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between gap-2">
                            <span className="truncate text-xs font-bold text-white">{tpl.title}</span>
                            <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300 whitespace-nowrap">
                              {tpl.tag}
                            </span>
                          </div>
                          <span className="mt-1 text-[11px] text-slate-400 line-clamp-1">
                            {tpl.description}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Create & Join Actions */}
                <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
                  <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/75 p-4 space-y-3">
                    <div>
                      <h2 className="text-sm font-bold text-white">Tạo phòng học mới</h2>
                      <input
                        type="text"
                        value={roomTitleInput}
                        onChange={(e) => setRoomTitleInput(e.target.value)}
                        placeholder="Tên phòng học..."
                        maxLength={48}
                        className="mt-2.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-sky-500"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleCreateRoom}
                      disabled={isJoining}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      {isJoining ? 'Đang tạo phòng...' : 'Tạo phòng ngay'}
                    </button>
                  </div>

                  <form
                    onSubmit={handleJoinByCode}
                    className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/75 p-4 space-y-3"
                  >
                    <div>
                      <h2 className="text-sm font-bold text-white">Tham gia bằng mã phòng</h2>
                      <input
                        type="text"
                        value={joinCodeInput}
                        onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                        placeholder="VD: ABC123"
                        maxLength={8}
                        className="mt-2.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-sm uppercase tracking-widest text-white outline-none focus:border-emerald-500"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isJoining}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                    >
                      <Video className="h-4 w-4" />
                      Vào phòng
                    </button>
                  </form>
                </div>
              </div>
            </div>

            {/* Right 5 cols: Active Public Rooms + Core Highlights */}
            <div className="space-y-4 lg:col-span-5 flex flex-col">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-5 flex-1 flex flex-col">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-white flex items-center gap-2">
                    <Users className="h-4 w-4 text-sky-400" />
                    <span className="tabular-nums">Phòng đang mở ({publicRooms.length})</span>
                  </h2>
                  <button
                    type="button"
                    onClick={fetchRooms}
                    disabled={loadingRooms}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-700 whitespace-nowrap cursor-pointer"
                  >
                    <RefreshCw className={`h-3 w-3 ${loadingRooms ? 'animate-spin' : ''}`} />
                    Làm mới
                  </button>
                </div>

                <div className="mt-4 flex-1 space-y-2.5 overflow-y-auto max-h-[370px]">
                  {publicRooms.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 py-12 text-center px-4">
                      <Video className="h-8 w-8 text-slate-600" />
                      <p className="mt-2 text-sm font-medium text-slate-400">
                        Chưa có phòng nào đang hoạt động
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Chọn mẫu phòng bên trái và nhấn &ldquo;Tạo phòng ngay&rdquo; để mở buổi học mới.
                      </p>
                    </div>
                  ) : (
                    publicRooms.map((room) => (
                      <div
                        key={room.roomId}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 hover:border-slate-700"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-white">
                            {room.title}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-sky-300">
                              {room.roomId}
                            </span>
                            <span className="tabular-nums">· {room.memberCount}/{room.maxMembers}</span>
                            <span>· Host: {room.hostName}</span>
                            <span className="text-emerald-400">
                              · {room.stageMode === 'board' ? 'Bảng trắng' : room.stageMode === '3d' ? 'Mô hình 3D' : 'Video'}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => connectToRoom(room.roomId, room.title)}
                          className="shrink-0 rounded-lg bg-sky-500/20 px-3 py-1.5 text-xs font-semibold text-sky-300 hover:bg-sky-500 hover:text-slate-950 transition whitespace-nowrap cursor-pointer"
                        >
                          Tham gia
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Compact Feature Strip */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    <PenTool className="h-4 w-4 text-sky-400" />
                    Bảng trắng Oxy
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400">
                    Vẽ hình, giải toán & xuất ảnh PNG cùng lớp.
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    <BarChart3 className="h-4 w-4 text-emerald-400" />
                    Bình chọn & Pomodoro
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400">
                    Tạo trắc nghiệm nhanh & đếm giờ học chung.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==========================
  // IN-CALL VIEW
  // ==========================
  const pinnedPeer = effectivePinnedId
    ? peers.find((p) => p.peerId === effectivePinnedId) || null
    : null;
  const unpinnedPeers = pinnedPeer ? peers.filter((p) => p.peerId !== pinnedPeer.peerId) : peers;

  const gridColsClass =
    peers.length <= 1
      ? 'grid-cols-1 max-w-4xl mx-auto'
      : peers.length === 2
      ? 'grid-cols-1 md:grid-cols-2'
      : peers.length <= 4
      ? 'grid-cols-2'
      : 'grid-cols-2 lg:grid-cols-3';

  const hostPeer = peers.find((p) => p.peerId === hostPeerId) || peers.find((p) => p.isHost);
  const pollTotalVotes = activePoll
    ? activePoll.options.reduce((sum, opt) => sum + opt.voterIds.length, 0)
    : 0;

  return (
    <div
      ref={rootStageRef}
      className="relative flex h-[calc(100vh-4.5rem)] w-full flex-col overflow-hidden bg-slate-950 text-slate-100"
    >
      {/* Top Bar */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-800/90 bg-slate-900/95 px-3 py-2 md:px-4">
        {/* Room Identity & Live Duration */}
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
            <Video className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-bold text-white">{roomTitle}</span>
              {isSelfHost && (
                <span className="hidden sm:inline-flex items-center gap-1 rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300 border border-sky-500/30 whitespace-nowrap">
                  <Crown className="h-2.5 w-2.5" />
                  Chủ phòng
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              <span className={wsConnected ? 'text-emerald-400' : 'text-amber-400'}>
                {wsConnected ? 'Đã kết nối' : 'Đang kết nối lại...'}
              </span>
              <span>·</span>
              <span className="tabular-nums">{peers.length} người</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 tabular-nums text-slate-300">
                <Clock className="h-3 w-3 text-slate-400" />
                {formatClockSeconds(callElapsedSec)}
              </span>
            </div>
          </div>
        </div>

        {/* Center: 3-Mode Stage Switcher */}
        <div className="hidden md:flex items-center rounded-xl border border-slate-800 bg-slate-950 p-1">
          <button
            type="button"
            onClick={() => handleStageModeChange('grid')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
              stageMode === 'grid'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Lưới Video
          </button>
          <button
            type="button"
            onClick={() => handleStageModeChange('3d')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
              stageMode === '3d'
                ? 'bg-emerald-500 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Box className="h-3.5 w-3.5" />
            Mô hình 3D
          </button>
          <button
            type="button"
            onClick={() => handleStageModeChange('board')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
              stageMode === 'board'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <PenTool className="h-3.5 w-3.5" />
            Bảng trắng
          </button>
        </div>

        {/* Right: Synced Pomodoro + Graphics + Invite + Fullscreen */}
        <div className="flex shrink-0 items-center gap-1.5">
          {/* Shared Study Timer */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowTimerPopover((v) => !v)}
              title="Đồng hồ học tập đồng bộ cả phòng"
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold tabular-nums transition whitespace-nowrap cursor-pointer ${
                timerState.running
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-700'
              }`}
            >
              <Timer className="h-3.5 w-3.5" />
              <span>{formatClockSeconds(displayTimerSec)}</span>
            </button>

            {showTimerPopover && (
              <div className="absolute right-0 top-11 z-40 w-64 rounded-2xl border border-slate-700 bg-slate-900 p-3.5 shadow-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Đồng hồ học chung</span>
                  <button
                    type="button"
                    onClick={() => setShowTimerPopover(false)}
                    className="text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="text-center font-mono text-2xl font-bold tabular-nums text-sky-300">
                  {formatClockSeconds(displayTimerSec)}
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'focus' as const, label: '25p Học', sec: 1500 },
                      { id: 'quick' as const, label: '10p Ôn', sec: 600 },
                      { id: 'break' as const, label: '5p Nghỉ', sec: 300 },
                    ]
                  ).map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        updateRoomTimer({
                          mode: preset.id,
                          durationSec: preset.sec,
                          remainingSec: preset.sec,
                          running: false,
                        })
                      }
                      className={`rounded-lg py-1 text-[11px] font-semibold transition cursor-pointer whitespace-nowrap ${
                        timerState.mode === preset.id
                          ? 'bg-sky-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateRoomTimer({
                        running: !timerState.running,
                        remainingSec: displayTimerSec,
                      })
                    }
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-semibold cursor-pointer ${
                      timerState.running
                        ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                        : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                    }`}
                  >
                    {timerState.running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {timerState.running ? 'Tạm dừng' : 'Bắt đầu'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateRoomTimer({
                        running: false,
                        remainingSec: timerState.durationSec,
                      })
                    }
                    title="Đặt lại"
                    className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
                {timerState.updatedBy && (
                  <div className="text-[10px] text-slate-400 text-center">
                    Cập nhật bởi {timerState.updatedBy}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Graphics Tier */}
          <div className="hidden lg:flex items-center rounded-xl border border-slate-800 bg-slate-950 p-0.5">
            {(
              [
                { id: 'low' as MeetGraphicsQuality, label: 'Thấp' },
                { id: 'medium' as MeetGraphicsQuality, label: 'TB' },
                { id: 'high' as MeetGraphicsQuality, label: 'Pro' },
              ]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSetGraphicsQuality(opt.id)}
                className={`rounded-lg px-2 py-1 text-[11px] font-bold transition whitespace-nowrap cursor-pointer ${
                  graphicsQuality === opt.id
                    ? opt.id === 'high'
                      ? 'bg-gradient-to-r from-sky-400 to-violet-500 text-slate-950'
                      : opt.id === 'medium'
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Copy Room Code */}
          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/90 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 whitespace-nowrap cursor-pointer"
            title="Sao chép mã phòng"
          >
            <span className="font-mono tracking-widest text-sky-300">{roomCode}</span>
            {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5 text-slate-400" />}
          </button>

          {/* Copy Invite Link */}
          <button
            type="button"
            onClick={handleCopyInviteLink}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-sky-500/35 bg-sky-500/15 px-2.5 py-1.5 text-xs font-semibold text-sky-300 hover:bg-sky-500/25 whitespace-nowrap cursor-pointer"
            title="Sao chép liên kết mời trực tiếp"
          >
            {copiedInvite ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Link2 className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{copiedInvite ? 'Đã chép link' : 'Mời bạn'}</span>
          </button>

          {/* Fullscreen */}
          <button
            type="button"
            onClick={toggleRootFullscreen}
            title={isFullscreen ? 'Thu gọn' : 'Toàn màn hình'}
            className="hidden sm:flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-800/90 text-slate-300 hover:bg-slate-700 hover:text-white cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </header>

      {/* Banners (Audio Unlock / Media Notice / Pinned Lesson Note / Raised Hands Queue) */}
      {anyAudioBlocked && (
        <div className="flex shrink-0 items-center justify-between gap-3 bg-sky-500/15 px-4 py-2 text-xs text-sky-200 border-b border-sky-500/30">
          <span>Trình duyệt đang tạm chặn tự phát âm thanh cuộc họp. Nhấn nút bên phải để nghe giọng nói từ mọi người.</span>
          <button
            type="button"
            onClick={() => {
              document.querySelectorAll<HTMLAudioElement>('audio[data-meet-remote-audio="true"]').forEach((a) => {
                a.muted = false;
                a.volume = 1;
                a.play().catch(() => {});
              });
              setAnyAudioBlocked(false);
            }}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-sky-500 px-3 py-1 text-xs font-bold text-slate-950 hover:bg-sky-400 cursor-pointer whitespace-nowrap"
          >
            <Volume2 className="h-3.5 w-3.5" />
            Bật loa cuộc họp
          </button>
        </div>
      )}

      {mediaNotice && (
        <div className="flex shrink-0 items-center justify-between bg-amber-500/15 px-4 py-2 text-xs text-amber-200 border-b border-amber-500/30">
          <span>{mediaNotice}</span>
          <button onClick={() => setMediaNotice(null)} className="text-amber-300 hover:text-white cursor-pointer">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {(pinnedNote || raisedHandPeers.length > 0) && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-slate-900/75 px-4 py-1.5 text-xs">
          {pinnedNote ? (
            <div className="flex items-center gap-2 text-sky-200 min-w-0">
              <Pin className="h-3.5 w-3.5 shrink-0 text-sky-400" />
              <span className="truncate font-medium">{pinnedNote.text}</span>
              <span className="shrink-0 text-[10px] text-slate-400">({pinnedNote.updatedBy})</span>
            </div>
          ) : (
            <div />
          )}

          {raisedHandPeers.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[11px] font-medium text-amber-300">
                <Hand className="h-3 w-3" />
                Đang giơ tay: {raisedHandPeers.map((p) => p.name).join(', ')}
              </span>
              {isSelfHost && (
                <button
                  type="button"
                  onClick={() => sendWs({ type: 'host:lower_hands' })}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                >
                  Hạ tất cả
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Main Content Area */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Stage Column */}
        <div className="relative flex min-w-0 flex-1 flex-col p-3 gap-3 overflow-hidden">
          {stageMode === '3d' ? (
            <>
              <div
                className={`relative min-h-0 flex-1 overflow-hidden rounded-2xl border transition-all duration-300 ${
                  graphicsQuality === 'high'
                    ? 'border-sky-400/50 meet-stage-high-frame'
                    : 'border-slate-800'
                }`}
              >
                <MeetShared3DStage
                  isEn={false}
                  graphicsQuality={graphicsQuality}
                  sharedState={shared3D}
                  onPatchState={handleShared3DPatch}
                />
              </div>

              <div className="flex shrink-0 items-center gap-2.5 overflow-x-auto pb-1">
                {peers.map((peer) => {
                  const isLocal = peer.peerId === selfPeerId;
                  return (
                    <PeerVideoTile
                      key={peer.peerId}
                      peer={peer}
                      stream={isLocal ? localDisplayStream : remoteStreams[peer.peerId]}
                      isLocal={isLocal}
                      graphicsQuality={graphicsQuality}
                      onAudioBlockedChange={setAnyAudioBlocked}
                      compact
                    />
                  );
                })}
              </div>
            </>
          ) : stageMode === 'board' ? (
            <>
              <div className="relative min-h-0 flex-1 overflow-hidden rounded-2xl border border-slate-800">
                <MeetWhiteboardStage
                  strokes={whiteboardStrokes}
                  background={whiteboardBg}
                  selfPeerId={selfPeerId}
                  selfName={displayName}
                  onCommitStroke={handleCommitStroke}
                  onUndo={handleWhiteboardUndo}
                  onClear={handleWhiteboardClear}
                  onChangeBackground={handleWhiteboardBg}
                />
              </div>

              <div className="flex shrink-0 items-center gap-2.5 overflow-x-auto pb-1">
                {peers.map((peer) => {
                  const isLocal = peer.peerId === selfPeerId;
                  return (
                    <PeerVideoTile
                      key={peer.peerId}
                      peer={peer}
                      stream={isLocal ? localDisplayStream : remoteStreams[peer.peerId]}
                      isLocal={isLocal}
                      graphicsQuality={graphicsQuality}
                      onAudioBlockedChange={setAnyAudioBlocked}
                      compact
                    />
                  );
                })}
              </div>
            </>
          ) : pinnedPeer ? (
            <div className="flex min-h-0 flex-1 flex-col gap-3 lg:flex-row">
              <div className="relative min-h-0 flex-1">
                <PeerVideoTile
                  peer={pinnedPeer}
                  stream={
                    pinnedPeer.peerId === selfPeerId
                      ? localDisplayStream
                      : remoteStreams[pinnedPeer.peerId]
                  }
                  isLocal={pinnedPeer.peerId === selfPeerId}
                  graphicsQuality={graphicsQuality}
                  onAudioBlockedChange={setAnyAudioBlocked}
                  pinned
                  onPin={() => setPinnedPeerId(null)}
                />
              </div>
              {unpinnedPeers.length > 0 && (
                <div className="flex shrink-0 gap-2.5 overflow-x-auto lg:w-48 lg:flex-col lg:overflow-y-auto">
                  {unpinnedPeers.map((peer) => {
                    const isLocal = peer.peerId === selfPeerId;
                    return (
                      <PeerVideoTile
                        key={peer.peerId}
                        peer={peer}
                        stream={isLocal ? localDisplayStream : remoteStreams[peer.peerId]}
                        isLocal={isLocal}
                        graphicsQuality={graphicsQuality}
                        onAudioBlockedChange={setAnyAudioBlocked}
                        compact
                        onPin={() => setPinnedPeerId(peer.peerId)}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className={`grid min-h-0 flex-1 gap-3 ${gridColsClass}`}>
              {peers.map((peer) => {
                const isLocal = peer.peerId === selfPeerId;
                return (
                  <PeerVideoTile
                    key={peer.peerId}
                    peer={peer}
                    stream={isLocal ? localDisplayStream : remoteStreams[peer.peerId]}
                    isLocal={isLocal}
                    graphicsQuality={graphicsQuality}
                    onAudioBlockedChange={setAnyAudioBlocked}
                    onPin={() => setPinnedPeerId(peer.peerId)}
                  />
                );
              })}
            </div>
          )}

          {/* Floating Reactions Overlay */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {floatingReactions.map((r) => (
              <div
                key={r.id}
                style={{ left: `${r.xPercent}%` }}
                className="absolute bottom-8 flex flex-col items-center meet-reaction-float"
              >
                <span className="text-3xl drop-shadow-lg">{r.emoji}</span>
                <span className="mt-0.5 rounded bg-slate-900/90 px-1.5 py-0.5 text-[10px] font-medium text-white">
                  {r.senderName}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Side Drawer (Chat / People / Poll) */}
        {drawerTab && (
          <aside className="flex w-80 shrink-0 flex-col border-l border-slate-800 bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-800 px-2.5 py-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setDrawerTab('chat')}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                    drawerTab === 'chat'
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Trò chuyện
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerTab('people')}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer whitespace-nowrap tabular-nums ${
                    drawerTab === 'people'
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Lớp ({peers.length})
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerTab('poll')}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                    drawerTab === 'poll'
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Bình chọn
                </button>
              </div>
              <button
                type="button"
                onClick={() => setDrawerTab(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {drawerTab === 'chat' ? (
              <>
                {/* Pinned Note Manager */}
                <div className="border-b border-slate-800/80 bg-slate-950/60 px-3 py-2">
                  {editingPin ? (
                    <form onSubmit={handleSavePinnedNote} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={pinDraft}
                        onChange={(e) => setPinDraft(e.target.value)}
                        placeholder="Ghim mục tiêu hoặc công thức..."
                        maxLength={200}
                        className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-white outline-none focus:border-sky-500"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-sky-500 px-2.5 py-1 text-[11px] font-semibold text-slate-950 cursor-pointer"
                      >
                        Lưu
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingPin(false)}
                        className="rounded-lg p-1 text-slate-400 hover:text-white cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5 text-[11px] text-slate-400">
                        <Pin className="h-3 w-3 shrink-0 text-sky-400" />
                        <span className="truncate">
                          {pinnedNote ? pinnedNote.text : 'Chưa ghim ghi chú buổi học'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setPinDraft(pinnedNote?.text || '');
                          setEditingPin(true);
                        }}
                        className="shrink-0 text-[11px] font-semibold text-sky-400 hover:text-sky-300 cursor-pointer whitespace-nowrap"
                      >
                        {pinnedNote ? 'Sửa' : 'Ghim'}
                      </button>
                    </div>
                  )}
                </div>

                {/* Messages */}
                <div className="flex-1 space-y-3 overflow-y-auto p-3">
                  {messages.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-500">
                      Chưa có tin nhắn nào. Hãy gửi lời chào hoặc công thức đến cả phòng!
                    </div>
                  ) : (
                    messages.map((m) => {
                      const isMine = m.peerId === selfPeerId;
                      return (
                        <div
                          key={m.id}
                          className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                        >
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                            <span className="font-semibold text-slate-300">
                              {isMine ? 'Bạn' : m.senderName}
                            </span>
                            <span className="tabular-nums">
                              {new Date(m.createdAt).toLocaleTimeString('vi-VN', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <div
                            className={`mt-1 max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-relaxed break-words ${
                              isMine
                                ? 'bg-sky-500 text-slate-950 font-medium'
                                : 'bg-slate-800 text-slate-100'
                            }`}
                          >
                            {m.text}
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={chatEndRef} />
                </div>

                <form
                  onSubmit={handleSendChat}
                  className="flex items-center gap-2 border-t border-slate-800 p-3"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Nhắn tin cho cả phòng..."
                    maxLength={500}
                    className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-sky-500"
                  />
                  <button
                    type="submit"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500 text-slate-950 hover:bg-sky-400 cursor-pointer"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </>
            ) : drawerTab === 'people' ? (
              <div className="flex flex-1 flex-col overflow-hidden">
                {isSelfHost && (
                  <div className="flex items-center gap-2 border-b border-slate-800 bg-slate-950/60 p-2.5">
                    <button
                      type="button"
                      onClick={() => sendWs({ type: 'host:mute_all' })}
                      className="flex-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                    >
                      Tắt mic cả lớp
                    </button>
                    <button
                      type="button"
                      onClick={() => sendWs({ type: 'host:lower_hands' })}
                      className="flex-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                    >
                      Hạ tất cả tay
                    </button>
                  </div>
                )}

                <div className="flex-1 space-y-2 overflow-y-auto p-3">
                  {[...peers]
                    .sort((a, b) => Number(Boolean(b.handRaised)) - Number(Boolean(a.handRaised)))
                    .map((p) => (
                      <div
                        key={p.peerId}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div
                            data-circle="true"
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                            style={{ backgroundColor: p.colorHex || '#0ea5e9' }}
                          >
                            {getInitials(p.name)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-xs font-semibold text-white">
                                {p.name} {p.peerId === selfPeerId ? '(Bạn)' : ''}
                              </span>
                              {(p.isHost || p.peerId === hostPeer?.peerId) && (
                                <Crown className="h-3 w-3 shrink-0 text-sky-400" />
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {p.screenSharing
                                ? 'Đang chia sẻ màn hình'
                                : p.handRaised
                                ? 'Đang giơ tay'
                                : p.isHost
                                ? 'Chủ phòng'
                                : 'Đang tham gia'}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-400">
                          {p.handRaised && <Hand className="h-3.5 w-3.5 text-amber-400" />}
                          {p.micOn ? (
                            <Mic className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <MicOff className="h-3.5 w-3.5 text-rose-400" />
                          )}
                          {p.camOn ? (
                            <Video className="h-3.5 w-3.5 text-sky-400" />
                          ) : (
                            <VideoOff className="h-3.5 w-3.5 text-slate-500" />
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            ) : (
              /* LIVE POLL TAB */
              <div className="flex-1 space-y-4 overflow-y-auto p-3">
                {activePoll ? (
                  <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-400">
                          {activePoll.closed ? 'Đã kết thúc bình chọn' : 'Đang bình chọn trực tiếp'}
                        </span>
                        <h3 className="mt-1 text-sm font-bold text-white leading-snug">
                          {activePoll.question}
                        </h3>
                      </div>
                      <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] tabular-nums text-slate-300">
                        {pollTotalVotes} phiếu
                      </span>
                    </div>

                    <div className="space-y-2">
                      {activePoll.options.map((opt) => {
                        const count = opt.voterIds.length;
                        const pct = pollTotalVotes > 0 ? Math.round((count / pollTotalVotes) * 100) : 0;
                        const picked = Boolean(selfPeerId && opt.voterIds.includes(selfPeerId));
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={activePoll.closed}
                            onClick={() => handleVotePoll(activePoll.id, opt.id)}
                            className={`relative w-full overflow-hidden rounded-xl border p-2.5 text-left transition cursor-pointer disabled:cursor-default ${
                              picked
                                ? 'border-sky-400 bg-sky-500/10'
                                : 'border-slate-800 bg-slate-900 hover:border-slate-700'
                            }`}
                          >
                            <div
                              className="absolute inset-y-0 left-0 bg-sky-500/20 transition-all duration-300"
                              style={{ width: `${pct}%` }}
                            />
                            <div className="relative flex items-center justify-between gap-2 text-xs">
                              <span className="font-semibold text-white">{opt.text}</span>
                              <span className="shrink-0 tabular-nums text-slate-300">
                                {pct}% ({count})
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                      <span>Tạo bởi {activePoll.createdBy}</span>
                      {!activePoll.closed && (isSelfHost || activePoll.createdByPeerId === selfPeerId) && (
                        <button
                          type="button"
                          onClick={handleClosePoll}
                          className="font-semibold text-rose-400 hover:text-rose-300 cursor-pointer"
                        >
                          Đóng bình chọn
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-800 py-6 text-center text-xs text-slate-400">
                    Chưa có bình chọn nào đang mở.
                  </div>
                )}

                {/* Quick Poll Templates */}
                <div className="space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Khởi tạo nhanh
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        handleCreatePoll('Mức độ hiểu bài hiện tại của bạn?', [
                          'Hiểu rõ, đi tiếp được',
                          'Cần giảng chậm lại một chút',
                          'Cần giải thích lại phần này',
                        ])
                      }
                      className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-left text-xs font-medium text-slate-200 hover:border-sky-500/50 cursor-pointer"
                    >
                      Kiểm tra mức độ hiểu bài (3 mức)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleCreatePoll('Chọn đáp án đúng (Trắc nghiệm nhanh)', [
                          'Đáp án A',
                          'Đáp án B',
                          'Đáp án C',
                          'Đáp án D',
                        ])
                      }
                      className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-left text-xs font-medium text-slate-200 hover:border-emerald-500/50 cursor-pointer"
                    >
                      Trắc nghiệm nhanh A / B / C / D
                    </button>
                  </div>
                </div>

                {/* Custom Poll Form */}
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 space-y-2.5">
                  <div className="text-xs font-bold text-white">Tạo câu hỏi tùy chỉnh</div>
                  <input
                    type="text"
                    value={pollQuestionDraft}
                    onChange={(e) => setPollQuestionDraft(e.target.value)}
                    placeholder="Nhập câu hỏi bình chọn..."
                    maxLength={160}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white outline-none focus:border-sky-500"
                  />
                  {pollOptionsDraft.map((opt, idx) => (
                    <input
                      key={idx}
                      type="text"
                      value={opt}
                      onChange={(e) => {
                        const next = [...pollOptionsDraft];
                        next[idx] = e.target.value;
                        setPollOptionsDraft(next);
                      }}
                      placeholder={`Lựa chọn ${idx + 1}...`}
                      maxLength={80}
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white outline-none focus:border-sky-500"
                    />
                  ))}
                  <div className="flex items-center justify-between gap-2">
                    {pollOptionsDraft.length < 4 ? (
                      <button
                        type="button"
                        onClick={() => setPollOptionsDraft((prev) => [...prev, ''])}
                        className="text-[11px] font-semibold text-sky-400 hover:text-sky-300 cursor-pointer"
                      >
                        + Thêm lựa chọn
                      </button>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      onClick={() => handleCreatePoll(pollQuestionDraft, pollOptionsDraft)}
                      className="rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 cursor-pointer"
                    >
                      Đăng bình chọn
                    </button>
                  </div>
                </div>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Bottom Call Control Bar */}
      <footer className="relative flex shrink-0 flex-wrap items-center justify-center gap-2 border-t border-slate-800/90 bg-slate-900/95 px-3 py-2.5">
        {/* Mic + Optional Device Switcher */}
        <div className="relative flex items-center">
          <button
            data-circle="true"
            onClick={() => void toggleMic()}
            title={micOn ? 'Tắt Micro' : 'Bật Micro'}
            className={`flex h-10 w-10 items-center justify-center rounded-full transition cursor-pointer ${
              micOn
                ? 'bg-slate-800 text-white hover:bg-slate-700'
                : 'bg-rose-600 text-white hover:bg-rose-500'
            }`}
          >
            {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
          </button>
          {audioInputs.length > 1 && (
            <button
              type="button"
              onClick={() => setShowDeviceMenu((v) => (v === 'audio' ? null : 'audio'))}
              title="Chọn Micro"
              className="ml-0.5 flex h-7 w-5 items-center justify-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <ChevronUp className="h-3.5 w-3.5" />
            </button>
          )}
          {showDeviceMenu === 'audio' && (
            <div className="absolute bottom-13 left-0 z-40 w-60 rounded-xl border border-slate-700 bg-slate-900 p-2 shadow-2xl space-y-1">
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Chọn nguồn Micro
              </div>
              {audioInputs.map((d, idx) => (
                <button
                  key={d.deviceId || idx}
                  type="button"
                  onClick={() => {
                    setSelectedAudioId(d.deviceId);
                    setShowDeviceMenu(null);
                    void toggleMic(d.deviceId);
                  }}
                  className={`w-full truncate rounded-lg px-2.5 py-1.5 text-left text-xs cursor-pointer ${
                    selectedAudioId === d.deviceId
                      ? 'bg-sky-500/20 text-sky-300 font-semibold'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {d.label || `Micro ${idx + 1}`}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Camera + Optional Device Switcher */}
        <div className="relative flex items-center">
          <button
            data-circle="true"
            onClick={() => void toggleCam()}
            title={camOn ? 'Tắt Camera' : 'Bật Camera'}
            className={`flex h-10 w-10 items-center justify-center rounded-full transition cursor-pointer ${
              camOn
                ? 'bg-slate-800 text-white hover:bg-slate-700'
                : 'bg-rose-600 text-white hover:bg-rose-500'
            }`}
          >
            {camOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
          </button>
          {videoInputs.length > 1 && (
            <button
              type="button"
              onClick={() => setShowDeviceMenu((v) => (v === 'video' ? null : 'video'))}
              title="Chọn Camera"
              className="ml-0.5 flex h-7 w-5 items-center justify-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <ChevronUp className="h-3.5 w-3.5" />
            </button>
          )}
          {showDeviceMenu === 'video' && (
            <div className="absolute bottom-13 left-0 z-40 w-60 rounded-xl border border-slate-700 bg-slate-900 p-2 shadow-2xl space-y-1">
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Chọn Camera
              </div>
              {videoInputs.map((d, idx) => (
                <button
                  key={d.deviceId || idx}
                  type="button"
                  onClick={() => {
                    setSelectedVideoId(d.deviceId);
                    setShowDeviceMenu(null);
                    void toggleCam(d.deviceId);
                  }}
                  className={`w-full truncate rounded-lg px-2.5 py-1.5 text-left text-xs cursor-pointer ${
                    selectedVideoId === d.deviceId
                      ? 'bg-sky-500/20 text-sky-300 font-semibold'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {d.label || `Camera ${idx + 1}`}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Screen Share */}
        <button
          data-circle="true"
          onClick={toggleScreenShare}
          title={screenSharing ? 'Dừng chia sẻ màn hình' : 'Chia sẻ màn hình'}
          className={`flex h-10 items-center gap-2 rounded-full px-3.5 text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
            screenSharing
              ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
              : 'bg-slate-800 text-white hover:bg-slate-700'
          }`}
        >
          {screenSharing ? <MonitorOff className="h-4 w-4" /> : <Monitor className="h-4 w-4" />}
          <span className="hidden lg:inline">
            {screenSharing ? 'Dừng chia sẻ' : 'Màn hình'}
          </span>
        </button>

        {/* Shared 3D Model Toggle */}
        <button
          data-circle="true"
          onClick={() => handleStageModeChange(stageMode === '3d' ? 'grid' : '3d')}
          title="Chuyển đổi Mô hình 3D chung"
          className={`flex h-10 items-center gap-2 rounded-full px-3.5 text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
            stageMode === '3d'
              ? 'bg-sky-500 text-slate-950 hover:bg-sky-400'
              : 'bg-slate-800 text-white hover:bg-slate-700'
          }`}
        >
          <Box className="h-4 w-4" />
          <span className="hidden lg:inline">Mô hình 3D</span>
        </button>

        {/* Collaborative Whiteboard Toggle */}
        <button
          data-circle="true"
          onClick={() => handleStageModeChange(stageMode === 'board' ? 'grid' : 'board')}
          title="Mở Bảng trắng cộng tác"
          className={`flex h-10 items-center gap-2 rounded-full px-3.5 text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
            stageMode === 'board'
              ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
              : 'bg-slate-800 text-white hover:bg-slate-700'
          }`}
        >
          <PenTool className="h-4 w-4" />
          <span className="hidden lg:inline">Bảng trắng</span>
        </button>

        {/* Raise Hand */}
        <button
          data-circle="true"
          onClick={toggleHand}
          title={handRaised ? 'Hạ tay' : 'Giơ tay phát biểu'}
          className={`flex h-10 w-10 items-center justify-center rounded-full transition cursor-pointer ${
            handRaised
              ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
              : 'bg-slate-800 text-white hover:bg-slate-700'
          }`}
        >
          <Hand className="h-4 w-4" />
        </button>

        {/* Reactions */}
        <div className="relative">
          <button
            data-circle="true"
            onClick={() => setShowReactions((v) => !v)}
            title="Thả cảm xúc"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-800 text-white hover:bg-slate-700 cursor-pointer"
          >
            <Smile className="h-4 w-4" />
          </button>
          {showReactions && (
            <div className="absolute bottom-13 left-1/2 -translate-x-1/2 flex items-center gap-1 rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1.5 shadow-xl">
              {QUICK_REACTIONS.map((emoji) => (
                <button
                  key={emoji}
                  data-circle="true"
                  onClick={() => handleSendReaction(emoji)}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-lg hover:bg-slate-800 transition cursor-pointer"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Chat Drawer */}
        <button
          data-circle="true"
          onClick={() => setDrawerTab((prev) => (prev === 'chat' ? null : 'chat'))}
          title="Trò chuyện"
          className={`relative flex h-10 w-10 items-center justify-center rounded-full transition cursor-pointer ${
            drawerTab === 'chat'
              ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
              : 'bg-slate-800 text-white hover:bg-slate-700'
          }`}
        >
          <MessageSquare className="h-4 w-4" />
          {unreadCount > 0 && (
            <span
              data-circle="true"
              className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white tabular-nums"
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        {/* People Drawer */}
        <button
          data-circle="true"
          onClick={() => setDrawerTab((prev) => (prev === 'people' ? null : 'people'))}
          title="Thành viên"
          className={`flex h-10 w-10 items-center justify-center rounded-full transition cursor-pointer ${
            drawerTab === 'people'
              ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
              : 'bg-slate-800 text-white hover:bg-slate-700'
          }`}
        >
          <Users className="h-4 w-4" />
        </button>

        {/* Poll Drawer */}
        <button
          data-circle="true"
          onClick={() => setDrawerTab((prev) => (prev === 'poll' ? null : 'poll'))}
          title="Bình chọn trực tiếp"
          className={`relative flex h-10 w-10 items-center justify-center rounded-full transition cursor-pointer ${
            drawerTab === 'poll'
              ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
              : 'bg-slate-800 text-white hover:bg-slate-700'
          }`}
        >
          <BarChart3 className="h-4 w-4" />
          {activePoll && !activePoll.closed && (
            <span
              data-circle="true"
              className="absolute right-0.5 top-0.5 h-2 w-2 rounded-full bg-emerald-400"
            />
          )}
        </button>

        {/* Leave Call */}
        <button
          data-circle="true"
          onClick={leaveRoom}
          title="Rời phòng học"
          className="ml-1 flex h-10 items-center gap-2 rounded-full bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-500 transition whitespace-nowrap cursor-pointer"
        >
          <PhoneOff className="h-4 w-4" />
          <span className="hidden sm:inline">Rời phòng</span>
        </button>
      </footer>
    </div>
  );
};

export default LiveMeetClassroom;
