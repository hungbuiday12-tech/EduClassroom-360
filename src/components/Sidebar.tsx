import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { SubjectType } from '../types';
import {
  LayoutDashboard,
  GitBranch,
  Compass,
  Zap,
  Atom,
  Code2,
  FileText,
  Trophy,
  MessageSquare,
  Star,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  ListOrdered,
  X,
  Download,
  Flame,
  Layers,
  Cpu,
  ChevronDown,
  ChevronRight,
  GraduationCap,
  FlaskConical,
  Dna,
  Video,
  HelpCircle,
  Users,
  MessageCircle,
  Calculator,
  LineChart
} from 'lucide-react';
import type { MiniForumDisplayState } from './forum/FloatingMiniForum';
import type { MiniPeriodicDisplayState } from './chemistry/FloatingMiniPeriodicTable';
import type { MiniUtilitiesDisplayState } from './common/FloatingStemUtilities';
import type { SubjectMiniZone } from './common/FloatingSubjectMiniTool';
import { useLanguage } from '../context/LanguageContext';
import { useBackgroundTheme } from '../context/BackgroundContext';
import { CatalogGradeFilter, useNavigation } from '../context/NavigationContext';
import { BrandLogo } from './common/BrandLogo';
import { SynFoxMascot } from './common/SynFoxMascot';

interface SidebarProps {
  currentSubject: SubjectType;
  onSelectSubject: (subject: SubjectType) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenSettings: () => void;
  onOpenInstallApp?: () => void;
  pauseParticles?: boolean;
  miniForumState?: MiniForumDisplayState;
  onRestoreMiniForum?: () => void;
  miniPeriodicState?: MiniPeriodicDisplayState;
  onRestoreMiniPeriodic?: () => void;
  miniUtilitiesState?: MiniUtilitiesDisplayState;
  onRestoreMiniUtilities?: () => void;
  activeSubjectMiniZone?: SubjectMiniZone;
  miniSubjectToolState?: MiniUtilitiesDisplayState;
  onRestoreMiniSubjectTool?: () => void;
}

interface NavItemDef {
  id: SubjectType;
  labelVi: string;
  labelEn: string;
  badge?: string;
  icon: React.ReactNode;
  idleClass: string;
  activeClass: string;
  badgeIdleClass?: string;
  onExtra?: () => void;
}

const MOLECULE_PALETTE = [
  '#38bdf8', // sky
  '#34d399', // emerald
  '#fbbf24', // amber
  '#a78bfa', // violet
  '#2dd4bf', // teal
  '#fb7185'  // rose
];

const SidebarMolecularParticles: React.FC<{ paused?: boolean }> = ({ paused = false }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let w = 272;
    let h = 720;

    const syncSize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = Math.max(72, parent.clientWidth);
      h = Math.max(300, parent.clientHeight);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const atoms = Array.from({ length: 24 }, (_, i) => ({
      x: ((i * 83) % 97) / 97,
      y: ((i * 151) % 99) / 99,
      vx: (((i % 5) - 2) || 1) * 0.14,
      vy: (((i % 7) - 3) || -1) * 0.16,
      r: 2.1 + (i % 3) * 1.15,
      color: MOLECULE_PALETTE[i % MOLECULE_PALETTE.length],
      phase: i * 0.85,
      isRing: i % 4 === 0,
      px: 0,
      py: 0
    }));

    const pointer = { x: -999, y: -999 };
    const parentEl = canvas.parentElement;
    const onMove = (e: MouseEvent) => {
      if (!parentEl) return;
      const rect = parentEl.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
    };
    const onLeave = () => {
      pointer.x = -999;
      pointer.y = -999;
    };
    parentEl?.addEventListener('mousemove', onMove);
    parentEl?.addEventListener('mouseleave', onLeave);

    let last = performance.now();
    const render = (now: number) => {
      if (!reduceMotion) {
        rafId = requestAnimationFrame(render);
      }
      if (pausedRef.current || document.hidden || w < 96 || now - last < 40) return;
      const dt = Math.min(56, now - last) / 16.67;
      last = now;
      const t = now * 0.001;
      const isDark = document.documentElement.classList.contains('dark');

      ctx.clearRect(0, 0, w, h);

      // Update positions in place (zero per-frame array/object allocation)
      for (let i = 0; i < atoms.length; i++) {
        const a = atoms[i];
        if (!reduceMotion) {
          a.x += (a.vx * dt) / w;
          a.y += (a.vy * dt) / h;
          if (a.x < 0.03 || a.x > 0.97) a.vx *= -1;
          if (a.y < 0.02 || a.y > 0.98) a.vy *= -1;
          a.x = Math.max(0.02, Math.min(0.98, a.x));
          a.y = Math.max(0.02, Math.min(0.98, a.y));
        }
        let px = a.x * w;
        let py = a.y * h;
        if (pointer.x > 0) {
          const dx = px - pointer.x;
          const dy = py - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 76 && dist > 1) {
            const push = (1 - dist / 76) * 8;
            px += (dx / dist) * push;
            py += (dy / dist) * push;
          }
        }
        a.px = px;
        a.py = py;
      }

      // Draw molecular covalent bonds
      const maxBondDist = Math.min(92, w * 0.44);
      ctx.lineWidth = 1;
      for (let i = 0; i < atoms.length; i++) {
        const ai = atoms[i];
        for (let j = i + 1; j < atoms.length; j++) {
          const aj = atoms[j];
          const dx = ai.px - aj.px;
          const dy = ai.py - aj.py;
          const d = Math.hypot(dx, dy);
          if (d < maxBondDist) {
            const alpha = (1 - d / maxBondDist) * (isDark ? 0.34 : 0.24);
            ctx.strokeStyle = isDark
              ? `rgba(125, 211, 252, ${alpha.toFixed(3)})`
              : `rgba(2, 132, 199, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(ai.px, ai.py);
            ctx.lineTo(aj.px, aj.py);
            ctx.stroke();
          }
        }
      }

      // Draw molecular atoms & faint valence orbital rings (without save/restore inside loop)
      const prevAlpha = ctx.globalAlpha;
      for (let i = 0; i < atoms.length; i++) {
        const p = atoms[i];
        const pulse = 0.72 + 0.28 * Math.sin(t * 2.1 + p.phase);
        if (p.isRing) {
          ctx.globalAlpha = (isDark ? 0.28 : 0.2) * pulse;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.arc(p.px, p.py, p.r * 2.5, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = (isDark ? 0.68 : 0.48) * pulse;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.px, p.py, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = prevAlpha;
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      parentEl?.removeEventListener('mousemove', onMove);
      parentEl?.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-0"
    />
  );
};

export const Sidebar: React.FC<SidebarProps> = ({
  currentSubject,
  onSelectSubject,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onOpenSettings,
  onOpenInstallApp,
  pauseParticles = false,
  miniForumState,
  onRestoreMiniForum,
  miniPeriodicState,
  onRestoreMiniPeriodic,
  miniUtilitiesState,
  onRestoreMiniUtilities,
  activeSubjectMiniZone,
  miniSubjectToolState,
  onRestoreMiniSubjectTool
}) => {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const { perfMode } = useBackgroundTheme();
  const { location, navigate, requestScrollToReviews, requestScrollToDirectory } = useNavigation();

  const [isGradeFlyoutOpen, setIsGradeFlyoutOpen] = useState<boolean>(false);
  const [flyoutPos, setFlyoutPos] = useState<{ top: number; left: number }>({ top: 180, left: 282 });
  const gradeBtnDesktopRef = useRef<HTMLButtonElement | null>(null);
  const gradeBtnMobileRef = useRef<HTMLButtonElement | null>(null);
  const gradeFlyoutRef = useRef<HTMLDivElement | null>(null);

  const activeGrade: CatalogGradeFilter = location.catalogGrade || 'all';
  const activeGradeBadge =
    activeGrade === 'all' ? '6–12' : activeGrade.replace('Lớp ', 'K');

  const GRADE_OPTIONS: { id: CatalogGradeFilter; labelVi: string; labelEn: string; short: string }[] = [
    { id: 'all', labelVi: 'Tất cả khối', labelEn: 'All Grades', short: '6–12' },
    { id: 'Lớp 6', labelVi: 'Khối 6', labelEn: 'Grade 6', short: 'K6' },
    { id: 'Lớp 7', labelVi: 'Khối 7', labelEn: 'Grade 7', short: 'K7' },
    { id: 'Lớp 8', labelVi: 'Khối 8', labelEn: 'Grade 8', short: 'K8' },
    { id: 'Lớp 9', labelVi: 'Khối 9', labelEn: 'Grade 9', short: 'K9' },
    { id: 'Lớp 10', labelVi: 'Khối 10', labelEn: 'Grade 10', short: 'K10' },
    { id: 'Lớp 11', labelVi: 'Khối 11', labelEn: 'Grade 11', short: 'K11' },
    { id: 'Lớp 12', labelVi: 'Khối 12', labelEn: 'Grade 12', short: 'K12' }
  ];

  const SUBJECT_SHORTCUTS: {
    id: 'math' | 'physics' | 'chemistry' | 'biology' | 'cs';
    labelVi: string;
    labelEn: string;
    icon: React.ReactNode;
    accentClass: string;
  }[] = [
    {
      id: 'math',
      labelVi: 'Toán học',
      labelEn: 'Math',
      icon: <Compass className="w-4 h-4 shrink-0" />,
      accentClass: 'text-sky-600 dark:text-sky-400 border-sky-300/80 dark:border-sky-500/40 bg-sky-50/80 dark:bg-sky-950/40 hover:bg-sky-100 dark:hover:bg-sky-900/55'
    },
    {
      id: 'physics',
      labelVi: 'Vật lí',
      labelEn: 'Physics',
      icon: <Zap className="w-4 h-4 shrink-0" />,
      accentClass: 'text-amber-700 dark:text-amber-300 border-amber-300/80 dark:border-amber-500/40 bg-amber-50/80 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/55'
    },
    {
      id: 'chemistry',
      labelVi: 'Hóa học',
      labelEn: 'Chemistry',
      icon: <FlaskConical className="w-4 h-4 shrink-0" />,
      accentClass: 'text-emerald-700 dark:text-emerald-300 border-emerald-300/80 dark:border-emerald-500/40 bg-emerald-50/80 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/55'
    },
    {
      id: 'biology',
      labelVi: 'Sinh học',
      labelEn: 'Biology',
      icon: <Dna className="w-4 h-4 shrink-0" />,
      accentClass: 'text-teal-700 dark:text-teal-300 border-teal-300/80 dark:border-teal-500/40 bg-teal-50/80 dark:bg-teal-950/40 hover:bg-teal-100 dark:hover:bg-teal-900/55'
    },
    {
      id: 'cs',
      labelVi: 'Tin học & IDE',
      labelEn: 'CS & IDE',
      icon: <Code2 className="w-4 h-4 shrink-0" />,
      accentClass: 'text-indigo-700 dark:text-indigo-300 border-indigo-300/80 dark:border-indigo-500/40 bg-indigo-50/80 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/55'
    }
  ];

  const syncFlyoutPos = (btnEl: HTMLButtonElement | null) => {
    if (!btnEl || typeof window === 'undefined') return;
    const rect = btnEl.getBoundingClientRect();
    const panelWidth = 288;
    const panelHeight = 380;
    const left = Math.min(rect.right + 10, Math.max(12, window.innerWidth - panelWidth - 12));
    const top = Math.max(12, Math.min(rect.top - 8, window.innerHeight - panelHeight - 12));
    setFlyoutPos({ top, left });
  };

  const openSubjectKeepingGrade = (
    subId: 'math' | 'physics' | 'chemistry' | 'biology' | 'cs',
    gradeOverride?: CatalogGradeFilter
  ) => {
    const grade = gradeOverride ?? activeGrade;
    if (subId === 'math') {
      navigate({
        subject: 'math',
        mathTab: 'lectures',
        mathViewMode: 'catalog',
        catalogGrade: grade,
        tutorOpen: false
      });
    } else if (subId === 'physics') {
      navigate({
        subject: 'physics',
        physicsView: 'catalog',
        physicsTab: 'theory',
        catalogGrade: grade,
        tutorOpen: false
      });
    } else if (subId === 'chemistry') {
      navigate({
        subject: 'chemistry',
        chemistryView: 'catalog',
        chemistryTab: 'theory',
        catalogGrade: grade,
        tutorOpen: false
      });
    } else if (subId === 'biology') {
      navigate({
        subject: 'biology',
        biologyView: 'catalog',
        biologyTab: 'theory',
        catalogGrade: grade,
        tutorOpen: false
      });
    } else {
      navigate({
        subject: 'cs',
        csViewMode: 'curriculum',
        csSubView: 'roadmap',
        csLessonTab: 'lecture',
        catalogGrade: grade,
        tutorOpen: false
      });
    }
    onCloseMobile();
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleChooseGrade = (gradeId: CatalogGradeFilter) => {
    if (
      currentSubject === 'math' ||
      currentSubject === 'physics' ||
      currentSubject === 'chemistry' ||
      currentSubject === 'biology'
    ) {
      navigate({
        catalogGrade: gradeId,
        ...(currentSubject === 'math' ? { mathViewMode: 'catalog' } : {}),
        ...(currentSubject === 'physics' ? { physicsView: 'catalog' } : {}),
        ...(currentSubject === 'chemistry' ? { chemistryView: 'catalog' } : {}),
        ...(currentSubject === 'biology' ? { biologyView: 'catalog' } : {})
      });
    } else {
      navigate({ catalogGrade: gradeId });
    }
  };

  const [isSubjectsOpen, setIsSubjectsOpen] = useState<boolean>(
    () =>
      currentSubject === 'math' ||
      currentSubject === 'physics' ||
      currentSubject === 'chemistry' ||
      currentSubject === 'biology' ||
      currentSubject === 'cs'
  );

  useEffect(() => {
    if (!isGradeFlyoutOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsGradeFlyoutOpen(false);
    };
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (
        gradeFlyoutRef.current?.contains(target) ||
        gradeBtnDesktopRef.current?.contains(target) ||
        gradeBtnMobileRef.current?.contains(target)
      ) {
        return;
      }
      setIsGradeFlyoutOpen(false);
    };
    const onResize = () => {
      syncFlyoutPos(mobileOpen ? gradeBtnMobileRef.current : gradeBtnDesktopRef.current);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('resize', onResize);
    };
  }, [isGradeFlyoutOpen, mobileOpen]);

  useEffect(() => {
    if (
      currentSubject === 'math' ||
      currentSubject === 'physics' ||
      currentSubject === 'chemistry' ||
      currentSubject === 'biology' ||
      currentSubject === 'cs'
    ) {
      setIsSubjectsOpen(true);
    }
  }, [currentSubject]);

  const navGroups: { titleVi: string; titleEn: string; items: NavItemDef[] }[] = [
    {
      titleVi: 'Bục giảng & Lộ trình',
      titleEn: 'Classroom & Path',
      items: [
        {
          id: 'overview',
          labelVi: 'Trang chủ lớp học',
          labelEn: 'Classroom Home',
          icon: <LayoutDashboard className="w-4.5 h-4.5 shrink-0" />,
          idleClass:
            'bg-sky-50/75 dark:bg-sky-950/35 border border-sky-200/80 dark:border-sky-800/60 text-sky-800 dark:text-sky-200 [&_svg]:text-sky-500 hover:bg-sky-100/85 dark:hover:bg-sky-900/50 hover:border-sky-300 dark:hover:border-sky-600/60',
          activeClass:
            'bg-sky-600 border border-sky-400 text-white font-semibold shadow-sm [&_svg]:text-white'
        },
        {
          id: 'roadmap',
          labelVi: 'Lộ trình học 6–12',
          labelEn: 'Study Roadmap 6–12',
          icon: <GitBranch className="w-4.5 h-4.5 shrink-0" />,
          idleClass:
            'bg-indigo-50/75 dark:bg-indigo-950/35 border border-indigo-200/80 dark:border-indigo-800/60 text-indigo-800 dark:text-indigo-200 [&_svg]:text-indigo-500 hover:bg-indigo-100/85 dark:hover:bg-indigo-900/50 hover:border-indigo-300 dark:hover:border-indigo-600/60',
          activeClass:
            'bg-indigo-600 border border-indigo-400 text-white font-semibold shadow-sm [&_svg]:text-white'
        },
        {
          id: 'guide',
          labelVi: 'Hướng dẫn sử dụng',
          labelEn: 'Interactive Guide',
          icon: <HelpCircle className="w-4.5 h-4.5 shrink-0" />,
          idleClass:
            'bg-teal-50/75 dark:bg-teal-950/35 border border-teal-200/80 dark:border-teal-800/60 text-teal-800 dark:text-teal-200 [&_svg]:text-teal-500 hover:bg-teal-100/85 dark:hover:bg-teal-900/50 hover:border-teal-300 dark:hover:border-teal-600/60',
          activeClass:
            'bg-teal-600 border border-teal-400 text-white font-semibold shadow-sm [&_svg]:text-white'
        },
        {
          id: 'authors',
          labelVi: 'Nhóm tác giả',
          labelEn: 'Creators',
          icon: <Users className="w-4.5 h-4.5 shrink-0" />,
          idleClass:
            'bg-violet-50/75 dark:bg-violet-950/35 border border-violet-200/80 dark:border-violet-800/60 text-violet-800 dark:text-violet-200 [&_svg]:text-violet-500 hover:bg-violet-100/85 dark:hover:bg-violet-900/50 hover:border-violet-300 dark:hover:border-violet-600/60',
          activeClass:
            'bg-violet-600 border border-violet-400 text-white font-semibold shadow-sm [&_svg]:text-white'
        }
      ]
    },
    {
      titleVi: 'Box Thực hành & Môn học',
      titleEn: 'STEM Boxes & Subjects',
      items: []
    },
    {
      titleVi: 'Kiểm tra & Cộng đồng',
      titleEn: 'Exams & Community',
      items: [
        {
          id: 'exams',
          labelVi: 'Kho Đề Thi & AI',
          labelEn: 'Exam Bank & AI',
          icon: <FileText className="w-4.5 h-4.5 shrink-0" />,
          idleClass:
            'bg-rose-50/75 dark:bg-rose-950/35 border border-rose-200/80 dark:border-rose-800/60 text-rose-800 dark:text-rose-200 [&_svg]:text-rose-500 hover:bg-rose-100/85 dark:hover:bg-rose-900/50 hover:border-rose-300 dark:hover:border-rose-600/60',
          activeClass:
            'bg-rose-600 border border-rose-400 text-white font-semibold shadow-sm [&_svg]:text-white'
        },
        {
          id: 'arena',
          labelVi: 'Thi đấu & BXH',
          labelEn: 'Weekly Arena',
          icon: <Trophy className="w-4.5 h-4.5 shrink-0" />,
          idleClass:
            'bg-amber-50/75 dark:bg-amber-950/35 border border-amber-200/80 dark:border-amber-800/60 text-amber-800 dark:text-amber-200 [&_svg]:text-amber-500 hover:bg-amber-100/85 dark:hover:bg-amber-900/50 hover:border-amber-300 dark:hover:border-amber-600/60',
          activeClass:
            'bg-amber-500 border border-amber-300 text-slate-950 font-bold shadow-sm [&_svg]:text-slate-950'
        },
        {
          id: 'live_meet',
          labelVi: 'Syn Meet',
          labelEn: 'Syn Meet · 3D',
          badge: 'LIVE',
          icon: <Video className="w-4.5 h-4.5 shrink-0" />,
          idleClass:
            'bg-emerald-50/75 dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200 [&_svg]:text-emerald-500 hover:bg-emerald-100/85 dark:hover:bg-emerald-900/50 hover:border-emerald-300 dark:hover:border-emerald-600/60',
          activeClass:
            'bg-emerald-600 border border-emerald-400 text-white font-semibold shadow-sm [&_svg]:text-white',
          badgeIdleClass:
            'bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-500/35'
        },
        {
          id: 'forum',
          labelVi: 'Diễn đàn học tập',
          labelEn: 'Study Forum',
          icon: <MessageSquare className="w-4.5 h-4.5 shrink-0" />,
          idleClass:
            'bg-cyan-50/75 dark:bg-cyan-950/35 border border-cyan-200/80 dark:border-cyan-800/60 text-cyan-800 dark:text-cyan-200 [&_svg]:text-cyan-500 hover:bg-cyan-100/85 dark:hover:bg-cyan-900/50 hover:border-cyan-300 dark:hover:border-cyan-600/60',
          activeClass:
            'bg-cyan-600 border border-cyan-400 text-white font-semibold shadow-sm [&_svg]:text-white'
        },
        {
          id: 'growth_hub',
          labelVi: 'Sổ Lỗi Sai & SM-2',
          labelEn: 'Error Notebook & SM-2',
          icon: <Flame className="w-4.5 h-4.5 shrink-0" />,
          idleClass:
            'bg-orange-50/75 dark:bg-orange-950/35 border border-orange-200/80 dark:border-orange-800/60 text-orange-800 dark:text-orange-200 [&_svg]:text-orange-500 hover:bg-orange-100/85 dark:hover:bg-orange-900/50 hover:border-orange-300 dark:hover:border-orange-600/60',
          activeClass:
            'bg-orange-600 border border-orange-400 text-white font-semibold shadow-sm [&_svg]:text-white'
        },
        {
          id: 'showcase',
          labelVi: 'Thư viện Sáng tạo',
          labelEn: '2D/3D Showcase',
          icon: <Layers className="w-4.5 h-4.5 shrink-0" />,
          idleClass:
            'bg-fuchsia-50/75 dark:bg-fuchsia-950/35 border border-fuchsia-200/80 dark:border-fuchsia-800/60 text-fuchsia-800 dark:text-fuchsia-200 [&_svg]:text-fuchsia-500 hover:bg-fuchsia-100/85 dark:hover:bg-fuchsia-900/50 hover:border-fuchsia-300 dark:hover:border-fuchsia-600/60',
          activeClass:
            'bg-fuchsia-600 border border-fuchsia-400 text-white font-semibold shadow-sm [&_svg]:text-white'
        }
      ]
    }
  ];

  const handleSelect = (item: NavItemDef) => {
    onSelectSubject(item.id);
    item.onExtra?.();
    onCloseMobile();
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const renderSidebarBody = (isMobileDrawer: boolean) => {
    const isRail = !isMobileDrawer && collapsed;
    return (
      <div className="relative overflow-hidden flex flex-col h-full bg-white/95 dark:bg-slate-950/95 border-r border-slate-200/90 dark:border-slate-800/90 select-none">
        {/* Moving Molecular Particles & Covalent Bonds Background (skipped in smooth mode to save CPU) */}
        {perfMode !== 'smooth' && <SidebarMolecularParticles paused={pauseParticles || isRail} />}

        {/* Top Brand + Collapse Row */}
        <div
          className={`relative z-10 h-16 px-4 border-b border-slate-200/80 dark:border-slate-800/80 flex items-center shrink-0 bg-white/85 dark:bg-slate-950/85 ${
            isRail ? 'justify-center' : 'justify-between gap-2'
          }`}
        >
          <button
            type="button"
            data-ripple="true"
            onClick={() => {
              onSelectSubject('overview');
              onCloseMobile();
              window.scrollTo({ top: 0, behavior: 'auto' });
            }}
            className="flex items-center gap-3 min-w-0 cursor-pointer group"
            title="Synapse STEM Studio"
          >
            <BrandLogo sizeClass="w-8 h-8 shrink-0" />
            {!isRail && (
              <div className="text-left min-w-0 flex items-center gap-2">
                <div className="min-w-0">
                  <span className="font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-white block leading-none">
                    Synapse
                  </span>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mt-0.5 truncate">
                    {isEn ? 'STEM Academy 6–12' : 'Học viện STEM 6–12'}
                  </span>
                </div>
                <SynFoxMascot
                  mood="greeting"
                  prop="orb"
                  sizeClass="w-8 h-8"
                  interactive={true}
                  title="Cáo SynFox"
                />
              </div>
            )}
          </button>

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={onCloseMobile}
              className="p-2 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label={isEn ? 'Close menu' : 'Đóng thanh điều hướng'}
            >
              <X className="w-5 h-5" />
            </button>
          ) : !isRail ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="p-2 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title={isEn ? 'Collapse sidebar' : 'Thu gọn thanh bên'}
              aria-label={isEn ? 'Collapse sidebar' : 'Thu gọn thanh bên'}
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          ) : null}
        </div>

        {/* Navigation Groups — Individual Colors, Kinetic Icons & Hover Sweep */}
        <nav
          aria-label={isEn ? 'Primary sidebar navigation' : 'Thanh điều hướng bên trái'}
          className="relative z-10 flex-1 overflow-y-auto overflow-x-hidden px-3 py-4 space-y-5 scrollbar-none"
        >
          {navGroups.map((group) => (
            <div key={group.titleEn} className="space-y-1.5">
              {!isRail ? (
                <div className="px-2.5 pb-1 text-[11px] font-semibold tracking-wide text-slate-500 dark:text-slate-400">
                  {isEn ? group.titleEn : group.titleVi}
                </div>
              ) : (
                <div className="h-px bg-slate-200/70 dark:bg-slate-800 mx-2 my-2" />
              )}

              {group.items.map((item) => {
                const isActive = currentSubject === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-ripple="true"
                    data-guide-id={`nav-${item.id}`}
                    onClick={() => handleSelect(item)}
                    title={isEn ? item.labelEn : item.labelVi}
                    className={`group cs-deck-btn w-full min-h-[46px] flex items-center ${
                      isRail
                        ? 'justify-center px-2.5 py-3'
                        : 'justify-between gap-2.5 px-3 py-2.5'
                    } rounded text-[13.5px] font-medium transition-all duration-150 cursor-pointer whitespace-nowrap ${
                      isActive ? item.activeClass : item.idleClass
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      {item.icon}
                      {!isRail && (
                        <span className="truncate">{isEn ? item.labelEn : item.labelVi}</span>
                      )}
                    </span>
                    {!isRail && item.badge && (
                      <span
                        className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded-sm tabular-nums shrink-0 ${
                          isActive
                            ? 'bg-white/25 text-current'
                            : item.badgeIdleClass ||
                              'bg-white/90 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}

              {/* Box KHTN & Box KHVT Integrated Shortcuts */}
              {group.titleEn === 'STEM Boxes & Subjects' && (
                <div className="space-y-1.5 pt-0.5">
                  <button
                    type="button"
                    data-ripple="true"
                    data-guide-id="nav-khtn_box"
                    onClick={() => {
                      navigate({ subject: 'khtn_box', khtnSubject: 'physics', khtnPhysicsMode: 'domains', tutorOpen: false });
                      onCloseMobile();
                      window.scrollTo({ top: 0, behavior: 'auto' });
                    }}
                    title={isEn ? 'Box KHTN (Physics · Chemistry · Biology)' : 'Box KHTN (Vật lí · Hóa học · Sinh học)'}
                    className={`group cs-deck-btn w-full min-h-[42px] flex items-center ${
                      isRail
                        ? 'justify-center px-2.5 py-2'
                        : 'justify-between gap-2.5 px-3 py-2'
                    } rounded text-[13px] font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap ${
                      currentSubject === 'khtn_box'
                        ? 'bg-emerald-600 border border-emerald-400/70 text-white shadow-sm'
                        : 'bg-emerald-50/75 dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200 hover:border-emerald-400/70 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/50'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Atom className={`w-4.5 h-4.5 shrink-0 ${currentSubject === 'khtn_box' ? 'text-white' : 'text-emerald-500'}`} />
                      {!isRail && <span className="truncate">Box KHTN</span>}
                    </span>
                    {!isRail && (
                      <span className={`text-[10.5px] font-mono shrink-0 ${currentSubject === 'khtn_box' ? 'text-emerald-100' : 'text-emerald-600/80 dark:text-emerald-300/80'}`}>
                        Lí·Hóa·Sinh
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    data-ripple="true"
                    data-guide-id="nav-khvt_box"
                    onClick={() => {
                      navigate({ subject: 'khvt_box', khvtZone: 'cs_sims', csSimTab: 'viz3d', tutorOpen: false });
                      onCloseMobile();
                      window.scrollTo({ top: 0, behavior: 'auto' });
                    }}
                    title={isEn ? 'Box KHVT (Math · Computing Science)' : 'Box KHVT (Toán · Khoa học Vi tính)'}
                    className={`group cs-deck-btn w-full min-h-[42px] flex items-center ${
                      isRail
                        ? 'justify-center px-2.5 py-2'
                        : 'justify-between gap-2.5 px-3 py-2'
                    } rounded text-[13px] font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap ${
                      currentSubject === 'khvt_box'
                        ? 'bg-sky-600 border border-sky-400/70 text-white shadow-sm'
                        : 'bg-sky-50/75 dark:bg-sky-950/35 border border-sky-200/80 dark:border-sky-800/60 text-sky-800 dark:text-sky-200 hover:border-sky-400/70 hover:bg-sky-100/80 dark:hover:bg-sky-900/50'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Cpu className={`w-4.5 h-4.5 shrink-0 ${currentSubject === 'khvt_box' ? 'text-white' : 'text-sky-500'}`} />
                      {!isRail && <span className="truncate">Box KHVT</span>}
                    </span>
                    {!isRail && (
                      <span className={`text-[10.5px] font-mono shrink-0 ${currentSubject === 'khvt_box' ? 'text-sky-100' : 'text-sky-600/80 dark:text-sky-300/80'}`}>
                        Toán·Tin
                      </span>
                    )}
                  </button>
                </div>
              )}

              {/* "Chọn khối" Button + Right-Side Grade Selector Popover inside STEM Boxes & Subjects */}
              {group.titleEn === 'STEM Boxes & Subjects' && (
                <div className="space-y-1.5 pt-0.5">
                  <button
                    ref={isMobileDrawer ? gradeBtnMobileRef : gradeBtnDesktopRef}
                    type="button"
                    data-ripple="true"
                    data-guide-id="nav-grade-select"
                    aria-expanded={isGradeFlyoutOpen}
                    onClick={(e) => {
                      syncFlyoutPos(e.currentTarget);
                      setIsGradeFlyoutOpen((v) => !v);
                      if (!isRail) setIsSubjectsOpen(true);
                    }}
                    title={
                      isEn
                        ? 'Choose Grade (Grades 6–12) & Subjects'
                        : 'Chọn khối lớp (Khối 6–12) & Môn học'
                    }
                    className={`group cs-deck-btn w-full min-h-[42px] flex items-center ${
                      isRail
                        ? 'justify-center px-2.5 py-2'
                        : 'justify-between gap-2.5 px-3 py-2'
                    } rounded text-[13px] font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap ${
                      isGradeFlyoutOpen ||
                      activeGrade !== 'all' ||
                      currentSubject === 'math' ||
                      currentSubject === 'physics' ||
                      currentSubject === 'chemistry' ||
                      currentSubject === 'biology' ||
                      currentSubject === 'cs'
                        ? 'bg-blue-600 border border-blue-400/70 text-white shadow-sm'
                        : 'bg-blue-50/75 dark:bg-blue-950/35 border border-blue-200/80 dark:border-blue-800/60 text-blue-800 dark:text-blue-200 hover:border-blue-400/70 hover:bg-blue-100/80 dark:hover:bg-blue-900/50'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <GraduationCap className={`w-4.5 h-4.5 shrink-0 ${
                        isGradeFlyoutOpen || activeGrade !== 'all' || ['math', 'physics', 'chemistry', 'biology', 'cs'].includes(currentSubject)
                          ? 'text-white'
                          : 'text-blue-500'
                      }`} />
                      {!isRail && (
                        <span className="truncate">{isEn ? 'Select Grade' : 'Chọn khối'}</span>
                      )}
                    </span>
                    {!isRail && (
                      <span className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[11px] font-mono opacity-90">{activeGradeBadge}</span>
                        <ChevronRight
                          className={`w-4 h-4 transition-transform duration-150 ${
                            isGradeFlyoutOpen ? 'translate-x-0.5 text-sky-200' : ''
                          }`}
                        />
                      </span>
                    )}
                  </button>

                  {!isRail && isSubjectsOpen && (
                    <div className="pl-3 space-y-1 border-l border-slate-200 dark:border-slate-800 ml-3">
                      {(
                        [
                          {
                            id: 'math',
                            labelVi: 'Toán học (Bài giảng)',
                            labelEn: 'Math Lessons',
                            icon: <Compass className="w-4 h-4 shrink-0" />,
                            idleClass:
                              'bg-sky-50/65 dark:bg-sky-950/25 border border-sky-200/70 dark:border-sky-800/50 text-sky-800 dark:text-sky-200 [&_svg]:text-sky-500 hover:bg-sky-100/80 dark:hover:bg-sky-900/45',
                            activeClass:
                              'bg-sky-600 border border-sky-400 text-white font-semibold [&_svg]:text-white shadow-xs'
                          },
                          {
                            id: 'physics',
                            labelVi: 'Vật lí (Bài giảng)',
                            labelEn: 'Physics Lessons',
                            icon: <Zap className="w-4 h-4 shrink-0" />,
                            idleClass:
                              'bg-amber-50/65 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-800/50 text-amber-800 dark:text-amber-200 [&_svg]:text-amber-500 hover:bg-amber-100/80 dark:hover:bg-amber-900/45',
                            activeClass:
                              'bg-amber-500 border border-amber-300 text-slate-950 font-bold [&_svg]:text-slate-950 shadow-xs'
                          },
                          {
                            id: 'chemistry',
                            labelVi: 'Hóa học (Bài giảng & Lab)',
                            labelEn: 'Chemistry Lessons & Lab',
                            icon: <FlaskConical className="w-4 h-4 shrink-0" />,
                            idleClass:
                              'bg-emerald-50/65 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-800/50 text-emerald-800 dark:text-emerald-200 [&_svg]:text-emerald-500 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/45',
                            activeClass:
                              'bg-emerald-600 border border-emerald-400 text-white font-semibold [&_svg]:text-white shadow-xs'
                          },
                          {
                            id: 'biology',
                            labelVi: 'Sinh học (Bài giảng & Lab)',
                            labelEn: 'Biology Lessons & Lab',
                            icon: <Dna className="w-4 h-4 shrink-0" />,
                            idleClass:
                              'bg-teal-50/65 dark:bg-teal-950/25 border border-teal-200/70 dark:border-teal-800/50 text-teal-800 dark:text-teal-200 [&_svg]:text-teal-500 hover:bg-teal-100/80 dark:hover:bg-teal-900/45',
                            activeClass:
                              'bg-teal-600 border border-teal-400 text-white font-semibold [&_svg]:text-white shadow-xs'
                          },
                          {
                            id: 'cs',
                            labelVi: 'Tin học & IDE Code',
                            labelEn: 'CS & Code IDE',
                            icon: <Code2 className="w-4 h-4 shrink-0" />,
                            idleClass:
                              'bg-indigo-50/65 dark:bg-indigo-950/25 border border-indigo-200/70 dark:border-indigo-800/50 text-indigo-800 dark:text-indigo-200 [&_svg]:text-indigo-500 hover:bg-indigo-100/80 dark:hover:bg-indigo-900/45',
                            activeClass:
                              'bg-indigo-600 border border-indigo-400 text-white font-semibold [&_svg]:text-white shadow-xs'
                          }
                        ] as NavItemDef[]
                      ).map((subItem) => {
                        const subActive = currentSubject === subItem.id;
                        return (
                          <button
                            key={subItem.id}
                            type="button"
                            data-ripple="true"
                            data-guide-id={`nav-${subItem.id}`}
                            onClick={() =>
                              openSubjectKeepingGrade(
                                subItem.id as 'math' | 'physics' | 'chemistry' | 'biology' | 'cs'
                              )
                            }
                            className={`group cs-deck-btn w-full min-h-[38px] flex items-center gap-2.5 px-3 py-1.5 rounded text-[13px] font-medium transition-all cursor-pointer whitespace-nowrap ${
                              subActive ? subItem.activeClass : subItem.idleClass
                            }`}
                          >
                            {subItem.icon}
                            <span className="truncate">
                              {isEn ? subItem.labelEn : subItem.labelVi}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}

          {/* Quick Jump Actions */}
          <div className="space-y-1.5 pt-1 border-t border-slate-200/80 dark:border-slate-800/80">
            {!isRail && (
              <div className="px-2.5 pt-2 pb-1 text-[11px] font-semibold tracking-wide text-slate-500 dark:text-slate-400">
                {isEn ? 'Quick Jump' : 'Truy cập nhanh'}
              </div>
            )}

            <button
              type="button"
              data-ripple="true"
              data-guide-id="nav-directory"
              onClick={() => {
                onCloseMobile();
                requestScrollToDirectory('all');
              }}
              title={isEn ? 'Table of Contents (All Lectures)' : 'Mục lục bài giảng'}
              className={`group cs-deck-btn w-full min-h-[40px] flex items-center ${
                isRail ? 'justify-center px-2.5 py-2' : 'gap-2.5 px-3 py-2'
              } rounded text-[13px] font-medium bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-800/50 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100/80 dark:hover:bg-indigo-900/45 transition-all cursor-pointer whitespace-nowrap`}
            >
              <ListOrdered className="w-4.5 h-4.5 shrink-0 text-indigo-500" />
              {!isRail && (
                <span className="truncate">{isEn ? 'Lecture Directory' : 'Mục lục bài giảng'}</span>
              )}
            </button>

            <button
              type="button"
              data-ripple="true"
              data-guide-id="nav-reviews"
              onClick={() => {
                onCloseMobile();
                requestScrollToReviews();
              }}
              title={isEn ? 'Ratings & Community Votes' : 'Đánh giá & Bình chọn'}
              className={`group cs-deck-btn w-full min-h-[40px] flex items-center ${
                isRail ? 'justify-center px-2.5 py-2' : 'gap-2.5 px-3 py-2'
              } rounded text-[13px] font-medium bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50 text-amber-800 dark:text-amber-200 hover:bg-amber-100/80 dark:hover:bg-amber-900/45 transition-all cursor-pointer whitespace-nowrap`}
            >
              <Star className="w-4.5 h-4.5 text-amber-500 shrink-0" />
              {!isRail && (
                <span className="truncate">{isEn ? 'Ratings & Votes' : 'Đánh giá & Bình chọn'}</span>
              )}
            </button>
          </div>
        </nav>

        {/* Bottom Utility Actions */}
        <div className="relative z-10 p-3 border-t border-slate-200/80 dark:border-slate-800/80 space-y-1.5 shrink-0 bg-white/60 dark:bg-slate-950/55 backdrop-blur-sm">
          {onOpenInstallApp && (
            <button
              type="button"
              data-ripple="true"
              onClick={() => {
                onCloseMobile();
                onOpenInstallApp();
              }}
              title={isEn ? 'Install App (Laptop / Android / iPhone)' : 'Tải App (Laptop / Android / iPhone)'}
              className={`group cs-deck-btn w-full min-h-[40px] flex items-center ${
                isRail ? 'justify-center px-2.5 py-2' : 'gap-2.5 px-3 py-2'
              } rounded text-[13px] font-medium bg-sky-50/75 dark:bg-sky-950/30 border border-sky-200/75 dark:border-sky-800/50 text-sky-800 dark:text-sky-200 hover:bg-sky-100/85 dark:hover:bg-sky-900/45 transition-colors cursor-pointer whitespace-nowrap`}
            >
              <Download className="w-4 h-4 text-sky-500 shrink-0" />
              {!isRail && (
                <span className="truncate">{isEn ? 'Install App (PC/Mobile)' : 'Tải App (PC / Mobile)'}</span>
              )}
            </button>
          )}

          <button
            type="button"
            data-ripple="true"
            onClick={() => {
              onCloseMobile();
              onOpenSettings();
            }}
            title={isEn ? 'Settings & PC Background' : 'Cài đặt & Giao diện nền'}
            className={`group cs-deck-btn w-full min-h-[40px] flex items-center ${
              isRail ? 'justify-center px-2.5 py-2' : 'gap-2.5 px-3 py-2'
            } rounded text-[13px] font-medium bg-cyan-50/75 dark:bg-cyan-950/30 border border-cyan-200/75 dark:border-cyan-800/50 text-cyan-800 dark:text-cyan-200 hover:bg-cyan-100/85 dark:hover:bg-cyan-900/45 transition-colors cursor-pointer whitespace-nowrap`}
          >
            <Settings className="w-4 h-4 text-cyan-500 shrink-0" />
            {!isRail && <span className="truncate">{isEn ? 'Settings' : 'Cài đặt hệ thống'}</span>}
          </button>

          {!isMobileDrawer && isRail && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title={isEn ? 'Expand sidebar' : 'Mở rộng thanh bên'}
              className="w-full min-h-[44px] flex items-center justify-center px-2 py-2.5 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <PanelLeftOpen className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Fixed Left Vertical Sidebar */}
      <aside
        className={`hidden lg:block fixed inset-y-0 left-0 z-40 transition-[width] duration-200 ${
          collapsed ? 'w-[78px]' : 'w-[272px]'
        }`}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-[130] flex">
          <div
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[284px] max-w-[85vw] h-full shadow-2xl">
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}

      {/* Right-Side Grade Selector Flyout Portal (appears directly to the right of "Chọn khối") */}
      {isGradeFlyoutOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={gradeFlyoutRef}
            style={{ top: flyoutPos.top, left: flyoutPos.left }}
            role="dialog"
            aria-label={isEn ? 'Select Grade & Subject' : 'Chọn khối lớp và môn học'}
            className="fixed z-[160] w-[288px] rounded-xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 shadow-2xl shadow-slate-900/20 p-3.5 text-slate-900 dark:text-slate-100"
          >
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2 min-w-0">
                <GraduationCap className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                <span className="text-[13px] font-bold truncate">
                  {isEn ? 'Choose Grade (6–12)' : 'Chọn khối lớp (6–12)'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsGradeFlyoutOpen(false)}
                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                aria-label={isEn ? 'Close grade selector' : 'Đóng bảng chọn khối'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 pt-2.5">
              {GRADE_OPTIONS.map((g) => {
                const isSelected = activeGrade === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      handleChooseGrade(g.id);
                      if (
                        currentSubject !== 'math' &&
                        currentSubject !== 'physics' &&
                        currentSubject !== 'chemistry' &&
                        currentSubject !== 'biology'
                      ) {
                        setIsSubjectsOpen(true);
                      }
                    }}
                    className={`px-2.5 py-2 rounded-lg text-[12.5px] font-semibold border transition-all cursor-pointer flex items-center justify-between gap-1 whitespace-nowrap ${
                      isSelected
                        ? 'bg-sky-600 border-sky-500 text-white shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/40'
                    }`}
                  >
                    <span className="truncate">{isEn ? g.labelEn : g.labelVi}</span>
                    <span className={`text-[10.5px] font-mono shrink-0 ${isSelected ? 'text-sky-100' : 'text-slate-400'}`}>
                      {g.short}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-800">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                {isEn ? 'Open Subject with Selected Grade' : 'Mở nhanh môn học theo khối'}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {SUBJECT_SHORTCUTS.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => {
                      openSubjectKeepingGrade(sub.id);
                      setIsGradeFlyoutOpen(false);
                    }}
                    className={`px-2.5 py-2 rounded-lg border text-[12px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${sub.accentClass}`}
                  >
                    {sub.icon}
                    <span className="truncate">{isEn ? sub.labelEn : sub.labelVi}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
