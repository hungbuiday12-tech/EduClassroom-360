import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Atom,
  Award,
  Camera,
  CheckCircle2,
  Download,
  EyeOff,
  Flame,
  Lock,
  Orbit,
  Palette,
  RotateCcw,
  Sparkles,
  Timer,
  Trophy,
  X,
  Zap
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useNavigation } from '../../context/NavigationContext';
import { MINI_UTILITIES_OPEN_EVENT } from '../../lib/miniWidgetEvents';
import { SynFoxMascot } from './SynFoxMascot';

export type SecretSkinId = 'default' | 'cyber_neon' | 'golden_fox' | 'notebook_paper';
export type SecretId =
  | 'konami'
  | 'fox_vault'
  | 'slash_cmds'
  | 'webcam_snap'
  | 'boss_key'
  | 'scientist_streak';

export const SECRET_DISCOVERED_KEY = 'synapse_secrets_discovered_v1';
export const SECRET_SKIN_KEY = 'synapse_secret_skin_v1';
export const SECRET_BLACKHOLE_KEY = 'synapse_secret_blackhole_v1';
export const SECRET_DOUBLE_XP_KEY = 'synapse_secret_double_xp_v1';

interface HiddenFeaturesHubProps {
  zenMode: boolean;
  setZenMode: React.Dispatch<React.SetStateAction<boolean>>;
  onEarnXP: (xp: number) => void;
}

interface BlitzQuestion {
  subject: 'Toán' | 'Vật lí' | 'Hóa học' | 'Sinh học' | 'Tin học';
  prompt: string;
  options: [string, string, string, string];
  answerIdx: number;
}

const BLITZ_BANK: BlitzQuestion[] = [
  {
    subject: 'Vật lí',
    prompt: 'Gia tốc trọng trường chuẩn trên bề mặt Trái Đất xấp xỉ bao nhiêu?',
    options: ['8.91 m/s²', '9.81 m/s²', '10.8 m/s²', '6.67 m/s²'],
    answerIdx: 1
  },
  {
    subject: 'Toán',
    prompt: 'Đạo hàm của hàm số y = sin(x) là gì?',
    options: ['cos(x)', '-cos(x)', 'tan(x)', '-sin(x)'],
    answerIdx: 0
  },
  {
    subject: 'Hóa học',
    prompt: 'Thể tích mol của chất khí ở điều kiện chuẩn (25°C, 1 bar) theo GDPT 2018 là:',
    options: ['22.4 lít/mol', '24.79 lít/mol', '24.0 lít/mol', '22.71 lít/mol'],
    answerIdx: 1
  },
  {
    subject: 'Sinh học',
    prompt: 'Theo nguyên tắc bổ sung trong phân tử DNA, bazơ A luôn liên kết với:',
    options: ['G', 'C', 'T', 'U'],
    answerIdx: 2
  },
  {
    subject: 'Tin học',
    prompt: 'Độ phức tạp thời gian trung bình của thuật toán tìm kiếm nhị phân (Binary Search) là:',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    answerIdx: 1
  },
  {
    subject: 'Toán',
    prompt: 'Trong không gian Oxyz, bán kính mặt cầu (x - 1)² + (y + 2)² + z² = 25 là:',
    options: ['25', '10', '5', '√5'],
    answerIdx: 2
  },
  {
    subject: 'Vật lí',
    prompt: 'Công thức liên hệ giữa tần số f, bước sóng λ và tốc độ truyền sóng v là:',
    options: ['λ = v · f', 'v = λ · f', 'v = f / λ', 'f = v · λ'],
    answerIdx: 1
  },
  {
    subject: 'Hóa học',
    prompt: 'Kim loại nào sau đây có tính dẫn điện tốt nhất ở nhiệt độ thường?',
    options: ['Cu', 'Au', 'Ag', 'Al'],
    answerIdx: 2
  },
  {
    subject: 'Sinh học',
    prompt: 'Bào quan nào là "nhà máy năng lượng" tổng hợp ATP chủ yếu của tế bào nhân thực?',
    options: ['Ribosome', 'Ty thể', 'Bộ máy Golgi', 'Không bào'],
    answerIdx: 1
  },
  {
    subject: 'Tin học',
    prompt: 'Trong hệ nhị phân, giá trị của số 10110₂ ở hệ thập phân là:',
    options: ['20', '22', '24', '18'],
    answerIdx: 1
  },
  {
    subject: 'Toán',
    prompt: 'Tổng 3 góc trong một tam giác phẳng theo hình học Euclid bằng:',
    options: ['π/2 rad', 'π rad', '2π rad', '3π/2 rad'],
    answerIdx: 1
  },
  {
    subject: 'Vật lí',
    prompt: 'Đơn vị đo cường độ dòng điện trong hệ SI là:',
    options: ['Vôn (V)', 'Ôm (Ω)', 'Ampe (A)', 'Oát (W)'],
    answerIdx: 2
  },
  {
    subject: 'Hóa học',
    prompt: 'Giá trị pH của dung dịch trung tính ở 25°C là:',
    options: ['1', '7', '10', '14'],
    answerIdx: 1
  },
  {
    subject: 'Sinh học',
    prompt: 'Quá trình tổng hợp mRNA từ mạch khuôn DNA được gọi là gì?',
    options: ['Nhân đôi', 'Phiên mã', 'Dịch mã', 'Đột biến'],
    answerIdx: 1
  },
  {
    subject: 'Tin học',
    prompt: 'Cấu trúc dữ liệu nào hoạt động theo nguyên tắc LIFO (Vào sau - Ra trước)?',
    options: ['Queue (Hàng đợi)', 'Stack (Ngăn xếp)', 'Linked List', 'Hash Table'],
    answerIdx: 1
  },
  {
    subject: 'Vật lí',
    prompt: 'Phương trình năng lượng nghỉ nổi tiếng của Albert Einstein là:',
    options: ['E = mv', 'E = mc²', 'E = ½mv²', 'E = hf²'],
    answerIdx: 1
  }
];

const SKIN_OPTIONS: {
  id: SecretSkinId;
  nameVi: string;
  nameEn: string;
  descVi: string;
  previewClass: string;
}[] = [
  {
    id: 'default',
    nameVi: 'Synapse Mặc Định',
    nameEn: 'Default Synapse',
    descVi: 'Giao diện tiêu chuẩn thanh lịch',
    previewClass: 'from-sky-500 to-indigo-600'
  },
  {
    id: 'cyber_neon',
    nameVi: 'Cyber Neon Matrix',
    nameEn: 'Cyber Neon Matrix',
    descVi: 'Viền phát sáng Cyan & Lưới Neon 3D',
    previewClass: 'from-cyan-400 via-fuchsia-500 to-emerald-400'
  },
  {
    id: 'golden_fox',
    nameVi: 'Golden SynFox Pro',
    nameEn: 'Golden SynFox Pro',
    descVi: 'Ánh vàng hổ phách hoàng gia',
    previewClass: 'from-amber-400 via-orange-500 to-yellow-500'
  },
  {
    id: 'notebook_paper',
    nameVi: 'Giấy Vở Ô Ly STEM',
    nameEn: 'STEM Graph Paper',
    descVi: 'Nền kẻ ô ly học sinh ôn thi',
    previewClass: 'from-emerald-400 to-teal-500'
  }
];

const SECRET_CATALOG: {
  id: SecretId;
  titleVi: string;
  clueVi: string;
  xp: number;
}[] = [
  {
    id: 'fox_vault',
    titleVi: 'Kho Báu Linh Vật SynFox',
    clueVi: 'Click 7 lần liên tiếp vào chú cáo SynFox ở góc màn hình hoặc thanh bên.',
    xp: 35
  },
  {
    id: 'konami',
    titleVi: 'Mật Mã Thiên Văn Konami',
    clueVi: 'Bấm tổ hợp ↑ ↑ ↓ ↓ ← → ← → B A để bắn pháo hoa STEM & mở khóa Hố đen 3D.',
    xp: 50
  },
  {
    id: 'slash_cmds',
    titleVi: 'Lệnh Ngầm Command Palette',
    clueVi: 'Mở tìm kiếm (Ctrl+K) và gõ lệnh bắt đầu bằng dấu / như /gravity0, /speedrun.',
    xp: 30
  },
  {
    id: 'webcam_snap',
    titleVi: 'Ảnh Chụp 3 Ngón WebCam',
    clueVi: 'Khi bật điều khiển WebCam, giơ 3 ngón tay (Trỏ+Giữa+Áp út) giữ ~1s để chụp nhanh.',
    xp: 30
  },
  {
    id: 'boss_key',
    titleVi: 'Phím Học Nhanh (Boss Key)',
    clueVi: 'Nhấn đúp Shift + Space thật nhanh để vào chế độ Tập trung + Bảng nháp.',
    xp: 25
  },
  {
    id: 'scientist_streak',
    titleVi: 'Danh Hiệu "Nhà Khoa Học Nhí"',
    clueVi: 'Đạt chuỗi 5 câu đúng liên tiếp trong Speedrun 60s STEM Blitz (Mở khóa x2 XP!).',
    xp: 100
  }
];

function readStringArray(key: string): SecretId[] {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function playSecretSynth(kind: 'konami' | 'badge' | 'snap' | 'hit'): void {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes =
      kind === 'konami'
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
        : kind === 'badge'
        ? [587.33, 739.99, 880, 1174.66]
        : kind === 'snap'
        ? [880, 1318.5]
        : [659.25, 880];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === 'snap' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.065);
      gain.gain.setValueAtTime(0.08, ctx.currentTime + i * 0.065);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.065 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.065);
      osc.stop(ctx.currentTime + i * 0.065 + 0.26);
    });
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 900);
  } catch {}
}

export const HiddenFeaturesHub: React.FC<HiddenFeaturesHubProps> = ({
  zenMode,
  setZenMode,
  onEarnXP
}) => {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const { navigate } = useNavigation();

  const [discovered, setDiscovered] = useState<SecretId[]>(() =>
    readStringArray(SECRET_DISCOVERED_KEY)
  );
  const [skin, setSkin] = useState<SecretSkinId>(() => {
    try {
      const saved = localStorage.getItem(SECRET_SKIN_KEY) as SecretSkinId | null;
      if (saved === 'cyber_neon' || saved === 'golden_fox' || saved === 'notebook_paper') {
        return saved;
      }
    } catch {}
    return 'default';
  });
  const [blackholeUnlocked, setBlackholeUnlocked] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SECRET_BLACKHOLE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [doubleXpUnlocked, setDoubleXpUnlocked] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SECRET_DOUBLE_XP_KEY) === '1';
    } catch {
      return false;
    }
  });

  const [vaultOpen, setVaultOpen] = useState(false);
  const [speedrunOpen, setSpeedrunOpen] = useState(false);
  const [gravityActive, setGravityActive] = useState(false);
  const [fireworksActive, setFireworksActive] = useState(false);
  const [toastInfo, setToastInfo] = useState<{
    title: string;
    subtitle: string;
    actionLabel?: string;
    onAction?: () => void;
  } | null>(null);
  const [snapshotToast, setSnapshotToast] = useState<{
    dataUrl: string;
    label: string;
  } | null>(null);

  // Speedrun 60s STEM Blitz state
  const [blitzActive, setBlitzActive] = useState(false);
  const [blitzSecLeft, setBlitzSecLeft] = useState(60);
  const [blitzIdx, setBlitzIdx] = useState(0);
  const [blitzScore, setBlitzScore] = useState(0);
  const [blitzStreak, setBlitzStreak] = useState(0);
  const [blitzBestStreak, setBlitzBestStreak] = useState(0);
  const [blitzFeedback, setBlitzFeedback] = useState<'correct' | 'wrong' | null>(null);

  const fireworksCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lastShiftSpaceRef = useRef<number>(0);
  const konamiBufferRef = useRef<string[]>([]);

  const showToast = useCallback(
    (title: string, subtitle: string, actionLabel?: string, onAction?: () => void) => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      setToastInfo({ title, subtitle, actionLabel, onAction });
      toastTimerRef.current = window.setTimeout(() => {
        setToastInfo(null);
      }, 6500);
    },
    []
  );

  const unlockSecret = useCallback(
    (id: SecretId, customTitle?: string, customSub?: string) => {
      setDiscovered((prev) => {
        if (prev.includes(id)) return prev;
        const next = [...prev, id];
        try {
          localStorage.setItem(SECRET_DISCOVERED_KEY, JSON.stringify(next));
        } catch {}
        const meta = SECRET_CATALOG.find((s) => s.id === id);
        if (meta) {
          onEarnXP(meta.xp);
          if (id === 'scientist_streak') {
            try {
              localStorage.setItem(SECRET_DOUBLE_XP_KEY, '1');
            } catch {}
            setDoubleXpUnlocked(true);
            playSecretSynth('badge');
          }
          showToast(
            customTitle || `Mở khóa Bí mật: ${meta.titleVi}`,
            customSub || `+${meta.xp} XP · Đã khám phá ${next.length}/${SECRET_CATALOG.length} bí mật`
          );
        }
        return next;
      });
    },
    [onEarnXP, showToast]
  );

  // Sync Secret Skin onto <html>
  useEffect(() => {
    try {
      if (skin === 'default') {
        delete document.documentElement.dataset.synSkin;
      } else {
        document.documentElement.dataset.synSkin = skin;
      }
      localStorage.setItem(SECRET_SKIN_KEY, skin);
    } catch {}
  }, [skin]);

  const shuffledBlitz = useMemo(() => {
    if (!speedrunOpen) return BLITZ_BANK;
    return [...BLITZ_BANK].sort(() => Math.random() - 0.5);
  }, [speedrunOpen]);

  // Trigger Konami Action
  const triggerKonami = useCallback(() => {
    try {
      localStorage.setItem(SECRET_BLACKHOLE_KEY, '1');
    } catch {}
    setBlackholeUnlocked(true);
    window.dispatchEvent(new CustomEvent('synapse:blackhole-unlocked'));
    setFireworksActive(true);
    playSecretSynth('konami');
    unlockSecret(
      'konami',
      isEn ? 'Konami Code Activated!' : 'Mật mã Thiên văn Konami đã kích hoạt!',
      isEn
        ? 'Event Horizon Black Hole 3D unlocked in Syn Meet (+50 XP)'
        : 'Đã mở khóa mô hình 3D Hố đen Chân trời Sự kiện trong Syn Meet (+50 XP)'
    );
    showToast(
      isEn ? 'Konami Code · Black Hole 3D Unlocked!' : 'Pháo hoa STEM · Đã mở khóa Hố đen 3D!',
      isEn
        ? 'Find "Black Hole · Event Horizon" inside Syn Meet 3D.'
        : 'Vào Syn Meet (Khung 3D) để chiêm ngưỡng Hố đen Chân trời Sự kiện.',
      isEn ? 'Open Syn Meet' : 'Mở Syn Meet',
      () => navigate({ subject: 'live_meet', tutorOpen: false })
    );
  }, [isEn, navigate, showToast, unlockSecret]);

  // Trigger Boss Key
  const triggerBossKey = useCallback(() => {
    unlockSecret('boss_key');
    window.dispatchEvent(new CustomEvent('synapse:boss-pause-timers'));
    if (!zenMode) {
      setZenMode(true);
      window.dispatchEvent(new CustomEvent('synapse:open-scratchpad-mini'));
      window.dispatchEvent(
        new CustomEvent(MINI_UTILITIES_OPEN_EVENT, { detail: { state: 'open', tab: 'formulas' } })
      );
      showToast(
        isEn ? 'Boss Study Mode Active' : 'Chế độ Học Nhanh (Boss Key)',
        isEn
          ? 'Zen focus + Formula Handbook ready. Double-tap Shift+Space to exit.'
          : 'Đã bật Zen Mode & mở Sổ Công thức. Nhấn đúp Shift+Space lần nữa để quay lại.'
      );
    } else {
      setZenMode(false);
    }
  }, [isEn, setZenMode, showToast, unlockSecret, zenMode]);

  // Global Listeners: Konami, Double-tap Shift+Space, Alt+Z, Custom Events
  useEffect(() => {
    const KONAMI_SEQ = [
      'arrowup',
      'arrowup',
      'arrowdown',
      'arrowdown',
      'arrowleft',
      'arrowright',
      'arrowleft',
      'arrowright',
      'b',
      'a'
    ];

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTypingField =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      // Alt+Z toggles Zen Mode cleanly
      if (e.altKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        setZenMode((v) => !v);
        return;
      }

      // Double-tap Shift+Space -> Boss Key
      if (e.shiftKey && e.code === 'Space' && !isTypingField) {
        const now = performance.now();
        if (now - lastShiftSpaceRef.current < 480) {
          e.preventDefault();
          lastShiftSpaceRef.current = 0;
          triggerBossKey();
        } else {
          lastShiftSpaceRef.current = now;
        }
        return;
      }

      if (isTypingField) return;
      const key = e.key.toLowerCase();
      konamiBufferRef.current = [...konamiBufferRef.current, key].slice(-KONAMI_SEQ.length);
      if (
        konamiBufferRef.current.length === KONAMI_SEQ.length &&
        konamiBufferRef.current.every((k, idx) => k === KONAMI_SEQ[idx])
      ) {
        konamiBufferRef.current = [];
        triggerKonami();
      }
    };

    const onOpenFoxVault = () => {
      unlockSecret('fox_vault');
      playSecretSynth('hit');
      setVaultOpen(true);
    };

    const onToggleGravity = () => {
      unlockSecret('slash_cmds');
      const next = !document.body.classList.contains('synapse-gravity0');
      document.body.classList.toggle('synapse-gravity0', next);
      setGravityActive(next);
      showToast(
        next ? 'Không Trọng Lực (g = 0 m/s²)' : 'Đã khôi phục Trọng lực Trái Đất',
        next ? 'Gõ /gravity0 trong Ctrl+K hoặc bấm nút bên dưới để tắt.' : 'Các phần tử giao diện đã về trạng thái chuẩn.'
      );
    };

    const onOpenSpeedrun = () => {
      unlockSecret('slash_cmds');
      setSpeedrunOpen(true);
      setBlitzActive(true);
      setBlitzSecLeft(60);
      setBlitzIdx(0);
      setBlitzScore(0);
      setBlitzStreak(0);
      setBlitzFeedback(null);
    };

    const onTriggerKonamiEvt = () => triggerKonami();
    const onTriggerBossEvt = () => triggerBossKey();

    const onSecretSnapshot = (e: Event) => {
      const detail = (e as CustomEvent<{ dataUrl?: string; label?: string }>).detail;
      if (!detail?.dataUrl) return;
      playSecretSynth('snap');
      unlockSecret('webcam_snap');
      setSnapshotToast({
        dataUrl: detail.dataUrl,
        label: detail.label || 'Ảnh mô phỏng Synapse'
      });
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('synapse:open-fox-vault', onOpenFoxVault);
    window.addEventListener('synapse:trigger-gravity0', onToggleGravity);
    window.addEventListener('synapse:open-speedrun', onOpenSpeedrun);
    window.addEventListener('synapse:trigger-konami', onTriggerKonamiEvt);
    window.addEventListener('synapse:trigger-boss-key', onTriggerBossEvt);
    window.addEventListener('synapse:secret-snapshot', onSecretSnapshot);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('synapse:open-fox-vault', onOpenFoxVault);
      window.removeEventListener('synapse:trigger-gravity0', onToggleGravity);
      window.removeEventListener('synapse:open-speedrun', onOpenSpeedrun);
      window.removeEventListener('synapse:trigger-konami', onTriggerKonamiEvt);
      window.removeEventListener('synapse:trigger-boss-key', onTriggerBossEvt);
      window.removeEventListener('synapse:secret-snapshot', onSecretSnapshot);
    };
  }, [setZenMode, showToast, triggerBossKey, triggerKonami, unlockSecret]);

  // Speedrun 60s countdown
  useEffect(() => {
    if (!speedrunOpen || !blitzActive) return;
    if (blitzSecLeft <= 0) {
      setBlitzActive(false);
      return;
    }
    const timer = window.setTimeout(() => setBlitzSecLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [speedrunOpen, blitzActive, blitzSecLeft]);

  // STEM Fireworks Canvas Loop
  useEffect(() => {
    if (!fireworksActive) return;
    const canvas = fireworksCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const glyphs = ['E=mc²', 'π', 'ΔG°', 'Oxyz', 'F=ma', '∫f(x)dx', 'H₂O', 'O(log n)', '★'];
    const colors = ['#38bdf8', '#fbbf24', '#34d399', '#f472b6', '#a78bfa'];
    const particles: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      maxLife: number;
      color: string;
      text: string;
      size: number;
    }[] = [];

    const spawnBurst = (bx: number, by: number) => {
      for (let i = 0; i < 26; i++) {
        const ang = (i / 26) * Math.PI * 2 + Math.random() * 0.2;
        const spd = 2.2 + Math.random() * 5.2;
        particles.push({
          x: bx,
          y: by,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1.5,
          life: 0,
          maxLife: 70 + Math.random() * 45,
          color: colors[i % colors.length],
          text: i % 3 === 0 ? glyphs[i % glyphs.length] : '✦',
          size: i % 3 === 0 ? 13 : 11
        });
      }
    };

    spawnBurst(canvas.width * 0.25, canvas.height * 0.35);
    spawnBurst(canvas.width * 0.75, canvas.height * 0.32);
    const t2 = window.setTimeout(() => {
      spawnBurst(canvas.width * 0.5, canvas.height * 0.26);
    }, 550);
    const t3 = window.setTimeout(() => {
      spawnBurst(canvas.width * 0.35, canvas.height * 0.48);
      spawnBurst(canvas.width * 0.65, canvas.height * 0.45);
    }, 1150);
    const endTimer = window.setTimeout(() => setFireworksActive(false), 4200);

    let rafId = 0;
    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life++;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.085;
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.font = `700 ${p.size}px ui-monospace, SFMono-Regular, monospace`;
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(endTimer);
    };
  }, [fireworksActive]);

  const handleBlitzAnswer = (choiceIdx: number) => {
    if (!blitzActive) return;
    const q = shuffledBlitz[blitzIdx % shuffledBlitz.length];
    const isCorrect = choiceIdx === q.answerIdx;
    if (isCorrect) {
      const nextStreak = blitzStreak + 1;
      const mult = Math.min(4, 1 + Math.floor(nextStreak / 3));
      const pts = 15 * mult;
      setBlitzStreak(nextStreak);
      setBlitzBestStreak((b) => Math.max(b, nextStreak));
      setBlitzScore((s) => s + pts);
      setBlitzFeedback('correct');
      playSecretSynth('hit');
      onEarnXP(pts);
      if (nextStreak >= 5) {
        unlockSecret(
          'scientist_streak',
          'Danh hiệu "Nhà Khoa Học Nhí" đã mở khóa!',
          'Chuỗi 5 câu chuẩn xác · Kích hoạt vĩnh viễn +100 XP & Huy hiệu Nhà Khoa Học Nhí!'
        );
      }
    } else {
      setBlitzStreak(0);
      setBlitzFeedback('wrong');
    }
    window.setTimeout(() => {
      setBlitzFeedback(null);
      setBlitzIdx((i) => i + 1);
    }, 260);
  };

  if (typeof document === 'undefined') return null;

  const currentBlitzQ = shuffledBlitz[blitzIdx % shuffledBlitz.length];

  return createPortal(
    <>
      {/* 1. Non-blocking STEM Fireworks Overlay */}
      {fireworksActive && (
        <canvas
          ref={fireworksCanvasRef}
          className="fixed inset-0 z-[410] pointer-events-none"
          aria-hidden="true"
        />
      )}

      {/* 2. Zero-Gravity quick-exit pill */}
      {gravityActive && (
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('synapse:trigger-gravity0'))}
          className="fixed top-20 left-1/2 -translate-x-1/2 z-[320] px-3.5 py-1.5 rounded-full bg-slate-950/95 border border-cyan-400 text-cyan-200 text-xs font-mono font-bold shadow-xl flex items-center gap-2 cursor-pointer"
        >
          <Orbit className="w-3.5 h-3.5 animate-spin text-cyan-400" />
          <span>g = 0 m/s² · Bấm để tắt Không Trọng Lực</span>
        </button>
      )}

      {/* 3. General Secret Toast */}
      {toastInfo && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[350] w-[min(420px,calc(100vw-24px))] rounded-xl border border-amber-400/60 bg-slate-950/95 text-white p-3.5 shadow-2xl flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-400/50 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-amber-300" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-amber-200">{toastInfo.title}</div>
              <div className="text-[11px] text-slate-300 mt-0.5 leading-snug">{toastInfo.subtitle}</div>
              {toastInfo.actionLabel && toastInfo.onAction && (
                <button
                  type="button"
                  onClick={() => {
                    toastInfo.onAction?.();
                    setToastInfo(null);
                  }}
                  className="mt-2 px-2.5 py-1 rounded bg-amber-500 text-slate-950 text-[11px] font-bold cursor-pointer"
                >
                  {toastInfo.actionLabel}
                </button>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setToastInfo(null)}
            className="p-1 text-slate-400 hover:text-white cursor-pointer shrink-0"
            aria-label="Đóng"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 4. WebCam 3-Finger Snapshot Preview Toast */}
      {snapshotToast && (
        <div className="fixed top-20 right-4 z-[355] w-[260px] rounded-xl border border-emerald-400/60 bg-slate-950/95 text-white p-3 shadow-2xl space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-300">
            <span className="flex items-center gap-1.5 truncate">
              <Camera className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{snapshotToast.label}</span>
            </span>
            <button
              type="button"
              onClick={() => setSnapshotToast(null)}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <img
            src={snapshotToast.dataUrl}
            alt="Snapshot"
            className="w-full h-32 object-cover rounded-lg border border-slate-700 bg-slate-900"
          />
          <div className="flex items-center justify-end gap-2">
            <a
              href={snapshotToast.dataUrl}
              download={`synapse-capture-${Date.now()}.png`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-emerald-500 text-slate-950 text-[11px] font-bold"
            >
              <Download className="w-3 h-3" />
              <span>Tải PNG</span>
            </a>
          </div>
        </div>
      )}

      {/* 5. SynFox Secret Vault & Theme Skins Modal */}
      {vaultOpen && (
        <div
          className="fixed inset-0 z-[340] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3"
          onClick={() => setVaultOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[88dvh] overflow-y-auto rounded-2xl border border-amber-400/45 bg-slate-950 text-white shadow-2xl p-5 space-y-5"
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <SynFoxMascot mood="fever" prop="trophy" sizeClass="w-11 h-11" />
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-amber-300">
                    Kho Bí Mật SynFox · {discovered.length}/{SECRET_CATALOG.length} Bí Mật
                  </div>
                  <h2 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
                    <span>Secret Vault &amp; Giao diện Ẩn</span>
                    {doubleXpUnlocked && (
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-[10px] font-mono text-amber-300">
                        ★ NHÀ KHOA HỌC NHÍ · x2 XP
                      </span>
                    )}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setVaultOpen(false)}
                className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Theme Skins */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-cyan-400" />
                <span>Chọn Skin Giao diện Bí mật</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SKIN_OPTIONS.map((opt) => {
                  const active = skin === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSkin(opt.id)}
                      className={`p-3 rounded-xl border text-left flex items-center gap-3 cursor-pointer transition-all ${
                        active
                          ? 'bg-slate-900 border-amber-400 shadow-lg'
                          : 'bg-slate-900/60 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${opt.previewClass} shrink-0`} />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white flex items-center gap-1.5">
                          <span>{isEn ? opt.nameEn : opt.nameVi}</span>
                          {active && <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">{opt.descVi}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Launch Secret Modes */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setVaultOpen(false);
                  window.dispatchEvent(new CustomEvent('synapse:open-speedrun'));
                }}
                className="px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <Timer className="w-3.5 h-3.5" />
                <span>Chơi Speedrun 60s STEM Blitz</span>
              </button>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('synapse:trigger-gravity0'))}
                className="px-3 py-2 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Orbit className="w-3.5 h-3.5" />
                <span>Bật/Tắt Không Trọng Lực</span>
              </button>
              {blackholeUnlocked && (
                <button
                  type="button"
                  onClick={() => {
                    setVaultOpen(false);
                    navigate({ subject: 'live_meet', tutorOpen: false });
                  }}
                  className="px-3 py-2 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/50 text-purple-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Atom className="w-3.5 h-3.5" />
                  <span>Xem Hố đen 3D trong Syn Meet</span>
                </button>
              )}
            </div>

            {/* 6 Secrets Tracker */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                <Award className="w-4 h-4 text-amber-400" />
                <span>Danh sách 6 Tính năng Ẩn ({discovered.length}/6)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SECRET_CATALOG.map((item) => {
                  const found = discovered.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      className={`p-3 rounded-xl border text-xs ${
                        found
                          ? 'bg-emerald-950/35 border-emerald-500/45 text-emerald-100'
                          : 'bg-slate-900/70 border-slate-800 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-bold">
                        <span className="flex items-center gap-1.5">
                          {found ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : (
                            <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          )}
                          <span>{item.titleVi}</span>
                        </span>
                        <span className="font-mono text-[10px] text-amber-300">+{item.xp} XP</span>
                      </div>
                      <p className="mt-1 text-[11px] opacity-85 leading-relaxed">{item.clueVi}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. Speedrun 60s STEM Blitz Mini-Game Modal */}
      {speedrunOpen && (
        <div
          className="fixed inset-0 z-[345] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3"
          onClick={() => setSpeedrunOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-cyan-500/45 bg-slate-950 text-white shadow-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-amber-500/20 border border-amber-400/50 flex items-center justify-center">
                  <Zap className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-300">
                    MINI-GAME ẨN · ĐẠT CHUỖI 5 MỞ KHÓA x2 XP
                  </div>
                  <h3 className="text-sm sm:text-base font-extrabold">Speedrun 60s STEM Blitz</h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSpeedrunOpen(false)}
                className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center font-mono">
              <div className="rounded-lg bg-slate-900 border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400">THỜI GIAN</div>
                <div className={`text-lg font-extrabold tabular-nums ${blitzSecLeft <= 10 ? 'text-rose-400' : 'text-cyan-300'}`}>
                  {blitzSecLeft}s
                </div>
              </div>
              <div className="rounded-lg bg-slate-900 border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400">ĐIỂM / XP</div>
                <div className="text-lg font-extrabold text-amber-300 tabular-nums">{blitzScore}</div>
              </div>
              <div className="rounded-lg bg-slate-900 border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400">CHUỖI STREAK</div>
                <div className="text-lg font-extrabold text-emerald-300 tabular-nums flex items-center justify-center gap-1">
                  <Flame className="w-4 h-4 text-orange-400" />
                  <span>{blitzStreak}</span>
                </div>
              </div>
            </div>

            {blitzActive ? (
              <div className="space-y-3">
                <div
                  className={`rounded-xl border p-4 transition-colors ${
                    blitzFeedback === 'correct'
                      ? 'bg-emerald-950/50 border-emerald-400'
                      : blitzFeedback === 'wrong'
                      ? 'bg-rose-950/50 border-rose-400'
                      : 'bg-slate-900 border-slate-800'
                  }`}
                >
                  <div className="text-[10px] font-mono uppercase tracking-wider text-sky-300 mb-1">
                    {currentBlitzQ.subject}
                  </div>
                  <div className="text-sm font-bold leading-snug text-white">
                    {currentBlitzQ.prompt}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {currentBlitzQ.options.map((opt, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleBlitzAnswer(i)}
                      className="p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-cyan-400 text-left text-xs font-bold text-slate-100 cursor-pointer transition-colors"
                    >
                      <span className="font-mono text-cyan-400 mr-2">{String.fromCharCode(65 + i)}.</span>
                      <span>{opt}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 text-center space-y-3">
                <Trophy className="w-10 h-10 text-amber-400 mx-auto" />
                <div className="text-base font-extrabold">
                  Hết giờ! Tổng điểm: {blitzScore} XP
                </div>
                <div className="text-xs text-slate-300">
                  Chuỗi cao nhất lượt này: <strong>{blitzBestStreak}</strong> câu liên tiếp
                  {doubleXpUnlocked ? ' · Đã mở khóa danh hiệu "Nhà Khoa Học Nhí" (x2 XP)!' : ''}
                </div>
                <div className="flex items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setBlitzSecLeft(60);
                      setBlitzScore(0);
                      setBlitzStreak(0);
                      setBlitzIdx((i) => i + 1);
                      setBlitzActive(true);
                    }}
                    className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Chơi lại 60s</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSpeedrunOpen(false);
                      setVaultOpen(true);
                    }}
                    className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>Xem Kho Bí Mật</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>,
    document.body
  );
};
