import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Atom,
  Calculator,
  Code2,
  Compass,
  Cpu,
  Dna,
  EyeOff,
  FileText,
  FlaskConical,
  GitBranch,
  Hand,
  Infinity as InfinityIcon,
  LayoutDashboard,
  MessageCircle,
  QrCode,
  Search,
  Terminal,
  Trophy,
  X,
  Zap
} from 'lucide-react';
import { PRE_STUDIOS } from '../../data/preLabsData';
import { useLanguage } from '../../context/LanguageContext';
import { useNavigation } from '../../context/NavigationContext';
import {
  MINI_FORUM_OPEN_EVENT,
  MINI_UTILITIES_OPEN_EVENT
} from '../../lib/miniWidgetEvents';
import { useRemoteController } from '../../context/RemoteControllerContext';

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  zenMode: boolean;
  onToggleZenMode: () => void;
}

interface QuickEntry {
  id: string;
  groupVi: string;
  groupEn: string;
  titleVi: string;
  titleEn: string;
  metaVi: string;
  metaEn: string;
  keywords: string;
  icon: React.ReactNode;
  run: () => void;
}

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  onClose,
  zenMode,
  onToggleZenMode
}) => {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const { navigate, selectSubject } = useNavigation();
  const { openModal: openRemoteModal } = useRemoteController();

  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setSelectedIdx(0);
    const t = window.setTimeout(() => inputRef.current?.focus(), 30);
    return () => window.clearTimeout(t);
  }, [isOpen]);

  const entries: QuickEntry[] = useMemo(() => {
    const core: QuickEntry[] = [
      {
        id: 'nav-overview',
        groupVi: 'Khu vực chính',
        groupEn: 'Core Areas',
        titleVi: 'Trang chủ Lớp học',
        titleEn: 'Classroom Home',
        metaVi: 'Tổng quan tiến độ & phím tắt môn học',
        metaEn: 'Overview & subject shortcuts',
        keywords: 'trang chu classroom home overview',
        icon: <LayoutDashboard className="w-4 h-4 text-sky-500" />,
        run: () => selectSubject('overview')
      },
      {
        id: 'nav-khtn',
        groupVi: 'Khu vực chính',
        groupEn: 'Core Areas',
        titleVi: 'Box KHTN (Vật lí · Hóa học · Sinh học)',
        titleEn: 'Box KHTN (Physics · Chemistry · Biology)',
        metaVi: 'Mô phỏng 2D/3D, Studio giải phẫu & thí nghiệm ảo',
        metaEn: '2D/3D simulations, anatomy & virtual labs',
        keywords: 'box khtn vat li hoa hoc sinh hoc mo phong',
        icon: <Atom className="w-4 h-4 text-emerald-500" />,
        run: () =>
          navigate({
            subject: 'khtn_box',
            khtnSubject: 'physics',
            khtnPhysicsMode: 'domains',
            tutorOpen: false
          })
      },
      {
        id: 'nav-khvt',
        groupVi: 'Khu vực chính',
        groupEn: 'Core Areas',
        titleVi: 'Box KHVT (Toán 2D/3D/4D · Tin học · AI & Robotics)',
        titleEn: 'Box KHVT (Math 2D/3D/4D · CS · AI & Robotics)',
        metaVi: 'Toán, thuật toán, LiDAR, bầy đàn AI & WebCam 3D',
        metaEn: 'Math, algorithms, LiDAR, swarm AI & WebCam 3D',
        keywords: 'box khvt toan tin hoc ai robot lidar swarm webcam',
        icon: <Cpu className="w-4 h-4 text-sky-500" />,
        run: () =>
          navigate({
            subject: 'khvt_box',
            khvtZone: 'cs_sims',
            csSimTab: 'viz3d',
            tutorOpen: false
          })
      },
      {
        id: 'nav-canvas-khtn',
        groupVi: 'Bảng Vô Cực',
        groupEn: 'Infinite Canvas',
        titleVi: 'Bảng Vô Cực KHTN (Công thức · Phản ứng · Đồ thị)',
        titleEn: 'Infinite KHTN Canvas',
        metaVi: 'Không gian kéo thả sơ đồ tư duy Vật lí, Hóa, Sinh',
        metaEn: 'Drag-and-drop Physics, Chemistry & Biology canvas',
        keywords: 'bang vo cuc infinite canvas khtn vat li hoa sinh',
        icon: <InfinityIcon className="w-4 h-4 text-emerald-500" />,
        run: () =>
          navigate({
            subject: 'khtn_box',
            khtnSubject: 'canvas',
            tutorOpen: false
          })
      },
      {
        id: 'nav-canvas-khvt',
        groupVi: 'Bảng Vô Cực',
        groupEn: 'Infinite Canvas',
        titleVi: 'Bảng Vô Cực KHVT (Oxyz 3D · Mạch Logic · Code JS)',
        titleEn: 'Infinite KHVT Canvas',
        metaVi: 'Chạy code trực tiếp, đồ thị tiếp tuyến & khối 3D',
        metaEn: 'Live JS runner, tangent grapher & 3D geometry',
        keywords: 'bang vo cuc infinite canvas khvt toan tin code logic',
        icon: <InfinityIcon className="w-4 h-4 text-sky-500" />,
        run: () =>
          navigate({
            subject: 'khvt_box',
            khvtZone: 'ai_tools',
            futureTab: 'infinite_canvas',
            tutorOpen: false
          })
      },
      {
        id: 'nav-judge',
        groupVi: 'Lập trình & Đề thi',
        groupEn: 'Coding & Exams',
        titleVi: 'Online Judge (Toàn màn hình)',
        titleEn: 'Online Judge (Fullscreen)',
        metaVi: 'Chấm bài tự động C++, Python, JS',
        metaEn: 'Automated C++, Python & JS coding judge',
        keywords: 'online judge code c++ python cham bai ide',
        icon: <Code2 className="w-4 h-4 text-emerald-500" />,
        run: () => navigate({ subject: 'cs', csViewMode: 'judge', tutorOpen: false })
      },
      {
        id: 'nav-sublime',
        groupVi: 'Lập trình & Đề thi',
        groupEn: 'Coding & Exams',
        titleVi: 'Sublime Studio Monokai (IDE Code tự do)',
        titleEn: 'Sublime Studio Monokai',
        metaVi: 'Trình soạn thảo đa file & terminal tương tác',
        metaEn: 'Multi-file editor & interactive runner',
        keywords: 'sublime monokai studio code editor ide',
        icon: <Terminal className="w-4 h-4 text-amber-500" />,
        run: () => navigate({ subject: 'cs', csViewMode: 'custom', tutorOpen: false })
      },
      {
        id: 'nav-math',
        groupVi: 'Môn học',
        groupEn: 'Subjects',
        titleVi: 'Toán học · Bài giảng 6–12',
        titleEn: 'Mathematics Lessons 6–12',
        metaVi: 'Bài giảng, bài tập & công cụ đồ thị',
        metaEn: 'Lessons, practice & graphing tools',
        keywords: 'toan hoc math bai giang',
        icon: <Compass className="w-4 h-4 text-sky-500" />,
        run: () => selectSubject('math')
      },
      {
        id: 'nav-physics',
        groupVi: 'Môn học',
        groupEn: 'Subjects',
        titleVi: 'Vật lí · Bài giảng 6–12',
        titleEn: 'Physics Lessons 6–12',
        metaVi: 'Lý thuyết, công thức & phòng thí nghiệm',
        metaEn: 'Theory, formulas & interactive labs',
        keywords: 'vat li physics bai giang',
        icon: <Zap className="w-4 h-4 text-amber-500" />,
        run: () => selectSubject('physics')
      },
      {
        id: 'nav-chemistry',
        groupVi: 'Môn học',
        groupEn: 'Subjects',
        titleVi: 'Hóa học · Bài giảng & Lab',
        titleEn: 'Chemistry Lessons & Lab',
        metaVi: 'Phương trình, bảng tuần hoàn & cân bằng',
        metaEn: 'Reactions, periodic table & stoichiometry',
        keywords: 'hoa hoc chemistry bai giang',
        icon: <FlaskConical className="w-4 h-4 text-emerald-500" />,
        run: () => selectSubject('chemistry')
      },
      {
        id: 'nav-biology',
        groupVi: 'Môn học',
        groupEn: 'Subjects',
        titleVi: 'Sinh học · Bài giảng & Giải phẫu',
        titleEn: 'Biology Lessons & Anatomy',
        metaVi: 'Di truyền, tế bào & giải phẫu 3D',
        metaEn: 'Genetics, cell biology & 3D anatomy',
        keywords: 'sinh hoc biology bai giang',
        icon: <Dna className="w-4 h-4 text-teal-500" />,
        run: () => selectSubject('biology')
      },
      {
        id: 'nav-exams',
        groupVi: 'Lập trình & Đề thi',
        groupEn: 'Coding & Exams',
        titleVi: 'Kho Đề Thi & Luyện tập AI',
        titleEn: 'Exam Bank & AI Practice',
        metaVi: 'Thi thử trắc nghiệm & tự luận',
        metaEn: 'Mock tests & interactive grading',
        keywords: 'de thi exam test luyen tap',
        icon: <FileText className="w-4 h-4 text-rose-500" />,
        run: () => selectSubject('exams')
      },
      {
        id: 'nav-arena',
        groupVi: 'Lập trình & Đề thi',
        groupEn: 'Coding & Exams',
        titleVi: 'Đấu trường Tuần & BXH',
        titleEn: 'Weekly Arena & Leaderboard',
        metaVi: 'Thi đấu tốc độ cùng bạn học',
        metaEn: 'Competitive STEM speed challenges',
        keywords: 'dau truong arena bxh xep hang',
        icon: <Trophy className="w-4 h-4 text-amber-500" />,
        run: () => selectSubject('arena')
      },
      {
        id: 'nav-roadmap',
        groupVi: 'Khu vực chính',
        groupEn: 'Core Areas',
        titleVi: 'Lộ trình học 6–12',
        titleEn: 'Study Roadmap 6–12',
        metaVi: 'Theo dõi mục tiêu từng chương theo khối',
        metaEn: 'Grade-by-grade curriculum roadmap',
        keywords: 'lo trinh roadmap ke hoach',
        icon: <GitBranch className="w-4 h-4 text-indigo-500" />,
        run: () => selectSubject('roadmap')
      },
      {
        id: 'tool-zen',
        groupVi: 'Tiện ích & Chế độ',
        groupEn: 'Tools & Modes',
        titleVi: zenMode ? 'Thoát Chế độ Tập trung (Zen Mode)' : 'Bật Chế độ Tập trung (Ẩn thanh bên & widget)',
        titleEn: zenMode ? 'Exit Focus / Zen Mode' : 'Enter Focus / Zen Mode',
        metaVi: 'Mở rộng tối đa khung mô phỏng cho học tập hoặc trình chiếu',
        metaEn: 'Hide sidebars & floating chrome for distraction-free study',
        keywords: 'zen focus che do tap trung toan man hinh an sidebar',
        icon: <EyeOff className="w-4 h-4 text-sky-500" />,
        run: () => onToggleZenMode()
      },
      {
        id: 'tool-utilities',
        groupVi: 'Tiện ích & Chế độ',
        groupEn: 'Tools & Modes',
        titleVi: 'Mở Máy tính Khoa học, Đổi đơn vị & Công thức',
        titleEn: 'Open Calculator, Unit Converter & Formulas',
        metaVi: 'Bộ công cụ tính toán nhanh mọi lúc',
        metaEn: 'Floating STEM calculator & formula handbook',
        keywords: 'may tinh calculator doi don vi cong thuc tien ich',
        icon: <Calculator className="w-4 h-4 text-amber-500" />,
        run: () => window.dispatchEvent(new CustomEvent(MINI_UTILITIES_OPEN_EVENT, { detail: { state: 'open' } }))
      },
      {
        id: 'tool-forum',
        groupVi: 'Tiện ích & Chế độ',
        groupEn: 'Tools & Modes',
        titleVi: 'Mở Diễn đàn Mini',
        titleEn: 'Open Mini Study Forum',
        metaVi: 'Trao đổi nhanh & thông báo lớp học',
        metaEn: 'Quick chat & announcements drawer',
        keywords: 'dien dan forum mini chat trao doi',
        icon: <MessageCircle className="w-4 h-4 text-emerald-500" />,
        run: () => window.dispatchEvent(new CustomEvent(MINI_FORUM_OPEN_EVENT, { detail: { state: 'open' } }))
      },
      {
        id: 'tool-webcam-hand',
        groupVi: 'Tiện ích & Chế độ',
        groupEn: 'Tools & Modes',
        titleVi: 'Bật / Tắt Điều khiển Web bằng Tay (Webcam)',
        titleEn: 'Toggle Webcam Hand Gesture Control',
        metaVi: '4 cử chỉ tối giản: Mở tay di chuyển, Chụm chạm/kéo, Nắm cuộn, 2 ngón quay lại',
        metaEn: '4 minimal gestures: Open move, Pinch click/drag, Fist scroll, 2-finger back',
        keywords: 'webcam ban tay hand gesture cu chi dieu khien camera',
        icon: <Hand className="w-4 h-4 text-sky-500" />,
        run: () => window.dispatchEvent(new CustomEvent('synapse:toggle-webcam-control'))
      },
      {
        id: 'tool-qr',
        groupVi: 'Tiện ích & Chế độ',
        groupEn: 'Tools & Modes',
        titleVi: 'Điều khiển 3D từ xa qua QR Điện thoại',
        titleEn: 'QR 3D & Slide Phone Controller',
        metaVi: 'Quét QR để xoay mô hình 3D bằng điện thoại',
        metaEn: 'Pair your phone as a 3D classroom controller',
        keywords: 'qr remote dien thoai dieu khien 3d',
        icon: <QrCode className="w-4 h-4 text-indigo-500" />,
        run: () => openRemoteModal()
      }
    ];

    const studios: QuickEntry[] = PRE_STUDIOS.map((st) => {
      const Icon = st.icon;
      const isKhvt = st.subjectZone === 'math' || st.subjectZone === 'cs';
      return {
        id: `studio-${st.id}`,
        groupVi: isKhvt ? 'Studio 3D · Box KHVT' : 'Studio 3D · Box KHTN',
        groupEn: isKhvt ? '3D Studios · KHVT' : '3D Studios · KHTN',
        titleVi: st.titleVi,
        titleEn: st.titleEn,
        metaVi: st.metaVi,
        metaEn: st.metaEn,
        keywords: `${st.titleVi} ${st.titleEn} ${st.shortVi} ${st.keywords}`,
        icon: <Icon className={`w-4 h-4 ${st.accentTextClass}`} />,
        run: () => {
          if (st.subjectZone === 'cs') {
            navigate({ subject: 'khvt_box', khvtZone: 'cs_sims', csSimTab: 'labs3d', futureTab: st.id, tutorOpen: false });
          } else if (st.subjectZone === 'math') {
            navigate({ subject: 'khvt_box', khvtZone: 'math_sims', mathTab: 'labs4d', futureTab: st.id, tutorOpen: false });
          } else if (st.subjectZone === 'physics') {
            navigate({
              subject: 'khtn_box',
              khtnSubject: 'physics',
              khtnPhysicsMode: 'pro_labs',
              physicsView: 'pro_labs',
              futureTab: st.id,
              tutorOpen: false
            });
          } else if (st.subjectZone === 'chemistry') {
            navigate({
              subject: 'khtn_box',
              khtnSubject: 'chemistry',
              khtnChemMode: 'pro_labs',
              futureTab: st.id,
              tutorOpen: false
            });
          } else {
            navigate({
              subject: 'khtn_box',
              khtnSubject: 'biology',
              khtnBioMode: 'pro_labs',
              futureTab: st.id,
              tutorOpen: false
            });
          }
        }
      };
    });

    const slashCommands: QuickEntry[] = [
      {
        id: 'slash-zen',
        groupVi: 'Lệnh Ẩn (/)',
        groupEn: 'Secret Command',
        titleVi: '/zen — Bật/Tắt Chế độ Tập trung',
        titleEn: '/zen — Toggle Focus / Zen Mode',
        metaVi: 'Ẩn thanh bên và tiện ích nổi để tập trung tối đa',
        metaEn: 'Hide sidebars & floating chrome',
        keywords: '/zen focus tap trung',
        icon: <EyeOff className="w-4 h-4 text-sky-400" />,
        run: () => onToggleZenMode()
      },
      {
        id: 'slash-gravity0',
        groupVi: 'Lệnh Ẩn (/)',
        groupEn: 'Secret Command',
        titleVi: '/gravity0 — Chế độ Không Trọng Lực (g = 0 m/s²)',
        titleEn: '/gravity0 — Zero-Gravity Easter Egg',
        metaVi: 'Làm các khối giao diện trôi nhẹ trong môi trường không trọng lực',
        metaEn: 'Float UI panels gently in zero gravity',
        keywords: '/gravity0 khong trong luc egg',
        icon: <Atom className="w-4 h-4 text-cyan-400" />,
        run: () => window.dispatchEvent(new CustomEvent('synapse:trigger-gravity0'))
      },
      {
        id: 'slash-speedrun',
        groupVi: 'Lệnh Ẩn (/)',
        groupEn: 'Secret Command',
        titleVi: '/speedrun — Mini-game 60s STEM Blitz (Mở khóa x2 XP)',
        titleEn: '/speedrun — 60s STEM Blitz Mini-Game',
        metaVi: 'Đạt chuỗi 5 câu đúng để nhận danh hiệu Nhà Khoa Học Nhí',
        metaEn: 'Reach a 5-streak to unlock Double XP badge',
        keywords: '/speedrun blitz mini game xp',
        icon: <Zap className="w-4 h-4 text-amber-400" />,
        run: () => window.dispatchEvent(new CustomEvent('synapse:open-speedrun'))
      },
      {
        id: 'slash-fox',
        groupVi: 'Lệnh Ẩn (/)',
        groupEn: 'Secret Command',
        titleVi: '/fox — Mở Kho Báu & Skin Bí Mật SynFox',
        titleEn: '/fox — Open SynFox Secret Vault & Skins',
        metaVi: 'Chọn giao diện Cyber Neon, Golden Fox, Giấy Vở Ô Ly',
        metaEn: 'Pick secret skins & view 6 easter eggs',
        keywords: '/fox vault skin bi mat',
        icon: <Trophy className="w-4 h-4 text-amber-500" />,
        run: () => window.dispatchEvent(new CustomEvent('synapse:open-fox-vault'))
      },
      {
        id: 'slash-boss',
        groupVi: 'Lệnh Ẩn (/)',
        groupEn: 'Secret Command',
        titleVi: '/boss — Chế độ Học Nhanh (Zen + Công thức + Nháp)',
        titleEn: '/boss — Boss Study Key Mode',
        metaVi: 'Hoặc nhấn đúp Shift + Space bất kỳ lúc nào',
        metaEn: 'Or double-tap Shift + Space anytime',
        keywords: '/boss key zen cong thuc nhap',
        icon: <EyeOff className="w-4 h-4 text-emerald-400" />,
        run: () => window.dispatchEvent(new CustomEvent('synapse:trigger-boss-key'))
      },
      {
        id: 'slash-blackhole',
        groupVi: 'Lệnh Ẩn (/)',
        groupEn: 'Secret Command',
        titleVi: '/blackhole — Kích hoạt Pháo hoa Konami & Hố đen 3D',
        titleEn: '/blackhole — Unlock Event Horizon 3D in Syn Meet',
        metaVi: 'Mở khóa mô hình Hố đen Chân trời Sự kiện trong Syn Meet',
        metaEn: 'Unlocks secret Black Hole 3D model in Syn Meet',
        keywords: '/blackhole ho den konami meet 3d',
        icon: <Atom className="w-4 h-4 text-purple-400" />,
        run: () => window.dispatchEvent(new CustomEvent('synapse:trigger-konami'))
      }
    ];

    return [...core, ...studios, ...slashCommands];
  }, [isEn, navigate, onToggleZenMode, openRemoteModal, selectSubject, zenMode]);

  const filtered = useMemo(() => {
    const raw = query.trim();
    if (raw.startsWith('/')) {
      const qSlash = norm(raw);
      return entries
        .filter((e) => e.id.startsWith('slash-') && (qSlash === '/' || norm(`${e.titleVi} ${e.keywords}`).includes(qSlash)))
        .slice(0, 10);
    }
    const q = norm(raw);
    if (!q) return entries.filter((e) => !e.id.startsWith('slash-')).slice(0, 14);
    const terms = q.split(/\s+/).filter(Boolean);
    return entries
      .filter((e) => {
        if (e.id.startsWith('slash-')) return false;
        const hay = norm(`${e.titleVi} ${e.titleEn} ${e.metaVi} ${e.metaEn} ${e.keywords}`);
        return terms.every((t) => hay.includes(t));
      })
      .slice(0, 18);
  }, [entries, query]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIdx((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === 'Enter' && filtered[selectedIdx]) {
        e.preventDefault();
        filtered[selectedIdx].run();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [filtered, isOpen, onClose, selectedIdx]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[290] bg-slate-950/60 backdrop-blur-xs flex items-start justify-center pt-[10vh] px-3"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Quick Jump Palette' : 'Tìm nhanh phòng học & mô phỏng'}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-sky-500 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isEn
                ? 'Jump to any lab, 3D simulation, subject, or tool...'
                : 'Tìm nhanh: LiDAR 3D, Bảng Vô Cực, Online Judge, Giải phẫu, Box KHTN...'
            }
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
            aria-label={isEn ? 'Close' : 'Đóng'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[58vh] overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              {isEn ? 'No matching workspace found.' : 'Không tìm thấy phòng học hoặc mô phỏng phù hợp.'}
            </div>
          ) : (
            filtered.map((item, idx) => {
              const active = idx === selectedIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={() => {
                    item.run();
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-sky-50 dark:bg-sky-950/60 text-slate-900 dark:text-white'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-center shrink-0">
                      {item.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">
                        {isEn ? item.titleEn : item.titleVi}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {isEn ? item.metaEn : item.metaVi}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 shrink-0 hidden sm:inline">
                    {isEn ? item.groupEn : item.groupVi}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex items-center justify-between text-[11px] text-slate-500">
          <span>↑↓ {isEn ? 'Navigate' : 'Chọn'} · Enter {isEn ? 'Open' : 'Mở'}</span>
          <span>Esc {isEn ? 'Close' : 'Đóng'}</span>
        </div>
      </div>
    </div>,
    document.body
  );
};
