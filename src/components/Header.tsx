import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { SubjectType } from '../types';
import {
  Sun,
  Moon,
  Award,
  LogOut,
  LogIn,
  ChevronDown,
  Globe,
  Check,
  ArrowLeft,
  Settings,
  Volume2,
  VolumeX,
  Gauge,
  Menu,
  Sparkles,
  Download,
  Mic,
  SlidersHorizontal,
  QrCode,
  MessageCircle,
  Atom,
  Calculator,
  FlaskConical,
  LineChart,
  Search,
  EyeOff,
  Eye,
  Hand,
  Layers,
  MousePointerClick
} from 'lucide-react';
import type { MiniForumDisplayState } from './forum/FloatingMiniForum';
import type { MiniPeriodicDisplayState } from './chemistry/FloatingMiniPeriodicTable';
import type { MiniUtilitiesDisplayState } from './common/FloatingStemUtilities';
import type { SubjectMiniZone } from './common/FloatingSubjectMiniTool';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  useBackgroundTheme,
  BACKGROUND_STYLE_OPTIONS,
  CREATURE_THEME_OPTIONS,
  PERFORMANCE_MODE_OPTIONS
} from '../context/BackgroundContext';
import { useNavigation, getLocationLabel } from '../context/NavigationContext';
import { useAudio } from '../context/AudioContext';
import { useRemoteController } from '../context/RemoteControllerContext';
import { useLiveGuide } from '../context/LiveGuideContext';
import { BrandLogo } from './common/BrandLogo';
import { SynFoxMascot } from './common/SynFoxMascot';

interface HeaderProps {
  currentSubject: SubjectType;
  onSelectSubject: (subject: SubjectType) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  xp: number;
  onReturnToLanding?: () => void;
  onOpenSettings: () => void;
  onOpenMobileMenu: () => void;
  onOpenInstallApp?: () => void;
  onOpenPortfolio?: () => void;
  onOpenVoiceOS?: () => void;
  onOpenCommandPalette?: () => void;
  isWebcamControlOpen?: boolean;
  onToggleWebcamControl?: () => void;
  zenMode?: boolean;
  onToggleZenMode?: () => void;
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

export const Header: React.FC<HeaderProps> = ({
  isDark,
  onToggleTheme,
  xp,
  onReturnToLanding,
  onOpenSettings,
  onOpenMobileMenu,
  onOpenInstallApp,
  onOpenPortfolio,
  onOpenVoiceOS,
  onOpenCommandPalette,
  isWebcamControlOpen = false,
  onToggleWebcamControl,
  zenMode = false,
  onToggleZenMode,
  onRestoreMiniForum,
  onRestoreMiniPeriodic,
  onRestoreMiniUtilities,
  activeSubjectMiniZone,
  onRestoreMiniSubjectTool
}) => {
  const { user, openAuthModal, logout } = useAuth();
  const { language, toggleLanguage, t } = useLanguage();
  const isEn = language === 'en';
  const { bgStyle, setBgStyle, creatureTheme, setCreatureTheme, perfMode, openGraphicsModal } =
    useBackgroundTheme();
  const { location, canGoBack, previousLocation, goBack, goClassroom } = useNavigation();
  const { isBgPlaying, toggleBgPlaying, bgSound } = useAudio();
  const { openModal: openRemoteModal, controllerCount, roomCode: remoteRoomCode } = useRemoteController();
  const { isLiveGuideActive, toggleLiveGuide } = useLiveGuide();

  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isToolsOpen, setIsToolsOpen] = useState(false);
  const [isBgMenuOpen, setIsBgMenuOpen] = useState(false);

  const userMenuRef = useRef<HTMLDivElement | null>(null);
  const toolsRef = useRef<HTMLDivElement | null>(null);
  const bgMenuRef = useRef<HTMLDivElement | null>(null);

  const userPanelRef = useRef<HTMLDivElement | null>(null);
  const toolsPanelRef = useRef<HTMLDivElement | null>(null);
  const bgPanelRef = useRef<HTMLDivElement | null>(null);

  const [userCoords, setUserCoords] = useState<{ top: number; right: number }>({ top: 56, right: 16 });
  const [toolsCoords, setToolsCoords] = useState<{ top: number; right: number }>({ top: 56, right: 12 });
  const [bgCoords, setBgCoords] = useState<{ top: number; right: number }>({ top: 56, right: 120 });

  const syncMenuCoords = useCallback(() => {
    if (userMenuRef.current) {
      const r = userMenuRef.current.getBoundingClientRect();
      setUserCoords({ top: r.bottom + 8, right: Math.max(12, window.innerWidth - r.right) });
    }
    if (toolsRef.current) {
      const r = toolsRef.current.getBoundingClientRect();
      setToolsCoords({ top: r.bottom + 8, right: Math.max(12, window.innerWidth - r.right) });
    }
    if (bgMenuRef.current) {
      const r = bgMenuRef.current.getBoundingClientRect();
      setBgCoords({ top: r.bottom + 8, right: Math.max(12, window.innerWidth - r.right) });
    }
  }, []);

  useEffect(() => {
    if (!isUserMenuOpen && !isToolsOpen && !isBgMenuOpen) return;
    syncMenuCoords();
    window.addEventListener('resize', syncMenuCoords);
    window.addEventListener('scroll', syncMenuCoords, true);

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        isUserMenuOpen &&
        userMenuRef.current &&
        !userMenuRef.current.contains(target) &&
        !(userPanelRef.current && userPanelRef.current.contains(target))
      ) {
        setIsUserMenuOpen(false);
      }
      if (
        isToolsOpen &&
        toolsRef.current &&
        !toolsRef.current.contains(target) &&
        !(toolsPanelRef.current && toolsPanelRef.current.contains(target))
      ) {
        setIsToolsOpen(false);
      }
      if (
        isBgMenuOpen &&
        bgMenuRef.current &&
        !bgMenuRef.current.contains(target) &&
        !(bgPanelRef.current && bgPanelRef.current.contains(target))
      ) {
        setIsBgMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('resize', syncMenuCoords);
      window.removeEventListener('scroll', syncMenuCoords, true);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isUserMenuOpen, isToolsOpen, isBgMenuOpen, syncMenuCoords]);

  const currentLabel = getLocationLabel(location, language);
  const prevLabel = previousLocation
    ? getLocationLabel(previousLocation, language)
    : t('nav.classroom', 'Lớp học', 'Classroom');

  const activePerf =
    PERFORMANCE_MODE_OPTIONS.find((p) => p.id === perfMode) || PERFORMANCE_MODE_OPTIONS[0];
  const activeBg =
    BACKGROUND_STYLE_OPTIONS.find((b) => b.id === bgStyle) || BACKGROUND_STYLE_OPTIONS[0];

  const supportsCreatures = ['ecosystem', 'ocean', 'sky', 'constellations', 'cosmic_galaxy'].includes(
    bgStyle
  );

  return (
    <header className="sticky top-0 z-30 w-full h-14 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md border-b border-slate-200/85 dark:border-slate-800/90 overflow-x-clip">
      <div className="w-full h-full px-2.5 sm:px-4 lg:px-5 flex items-center justify-between gap-2 flex-nowrap">
        {/* Left Cluster: Mobile Menu + Logo + Back + Breadcrumb */}
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1 flex-nowrap overflow-hidden">
          {!zenMode && (
            <button
              type="button"
              onClick={onOpenMobileMenu}
              className="lg:hidden min-w-[36px] min-h-[36px] flex items-center justify-center rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
              aria-label={isEn ? 'Open navigation sidebar' : 'Mở thanh điều hướng'}
            >
              <Menu className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={goClassroom}
            className={`${zenMode ? 'flex' : 'lg:hidden flex'} items-center gap-1.5 font-display font-extrabold text-sm text-slate-900 dark:text-white shrink-0 cursor-pointer p-1`}
            aria-label="Synapse"
          >
            <BrandLogo sizeClass="w-6 h-6" />
          </button>

          {canGoBack && (
            <button
              type="button"
              data-guide-id="header-back"
              onClick={goBack}
              className="flex items-center gap-1.5 px-2.5 h-8.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200/90 dark:border-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-800 shrink-0 whitespace-nowrap cursor-pointer transition-colors"
              title={`${isEn ? 'Back to' : 'Quay lại'}: ${prevLabel}`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isEn ? 'Back' : 'Quay lại'}</span>
            </button>
          )}

          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 pl-0.5 sm:pl-1">
            <SynFoxMascot
              mood="happy"
              prop="orb"
              sizeClass="w-7 h-7"
              interactive={true}
              title="Cáo SynFox"
            />
            <span className="hidden sm:inline text-[11px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500 shrink-0">
              Synapse
            </span>
            <span className="hidden sm:inline text-slate-300 dark:text-slate-700 shrink-0">/</span>
            <span className="font-display text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
              {currentLabel}
            </span>
          </div>
        </div>

        {/* Right Cluster: Classic Quick Action Buttons + Live Guide + Hand Cam + Search + Tools + Account */}
        <div className="flex items-center gap-1.5 flex-nowrap shrink-0">
          {/* Background Preset Quick Dropdown (2xl+) */}
          <div className="relative hidden 2xl:block shrink-0" ref={bgMenuRef}>
            <button
              type="button"
              data-guide-id="header-bg-presets"
              onClick={() => {
                syncMenuCoords();
                setIsBgMenuOpen((v) => !v);
                setIsToolsOpen(false);
                setIsUserMenuOpen(false);
              }}
              className="h-8.5 flex items-center gap-1.5 px-2.5 rounded-lg border border-slate-200/90 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
              title={isEn ? 'Background & Creatures' : 'Đổi nền & sinh vật chuyển động'}
            >
              <Layers className="w-3.5 h-3.5 text-sky-500 shrink-0" />
              <span className="max-w-[110px] truncate">{isEn ? activeBg.labelEn : activeBg.labelVi}</span>
              <ChevronDown className="w-3 h-3 opacity-60 shrink-0" />
            </button>

            {isBgMenuOpen &&
              typeof document !== 'undefined' &&
              createPortal(
                <div
                  ref={bgPanelRef}
                  style={{ top: bgCoords.top, right: bgCoords.right }}
                  className="fixed w-64 bg-white/98 dark:bg-slate-900/98 backdrop-blur-xl border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl p-2.5 z-[220] text-xs space-y-2"
                >
                  <div className="text-[10px] font-mono font-semibold uppercase tracking-wider text-slate-400 px-1">
                    {isEn ? 'Background Presets' : 'Chọn nền không gian'}
                  </div>
                  <div className="grid grid-cols-1 gap-1">
                    {BACKGROUND_STYLE_OPTIONS.map((opt) => {
                      const selected = opt.id === bgStyle;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setBgStyle(opt.id, true);
                            setIsBgMenuOpen(false);
                          }}
                          className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left text-xs font-semibold cursor-pointer border ${
                            selected
                              ? 'bg-sky-600 border-sky-400 text-white'
                              : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <span className="truncate">{isEn ? opt.labelEn : opt.labelVi}</span>
                          {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                  {supportsCreatures && (
                    <div className="pt-1.5 border-t border-slate-200 dark:border-slate-800 space-y-1">
                      <div className="text-[10px] font-mono font-semibold uppercase tracking-wider text-slate-400 px-1">
                        {isEn ? 'Interactive Creatures' : 'Sinh vật chuyển động'}
                      </div>
                      <div className="grid grid-cols-2 gap-1">
                        {CREATURE_THEME_OPTIONS.map((c) => {
                          const selected = c.id === creatureTheme;
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => setCreatureTheme(c.id)}
                              className={`px-2 py-1 rounded text-left text-[11px] truncate cursor-pointer border ${
                                selected
                                  ? 'bg-slate-900 dark:bg-sky-600 border-sky-400 text-white font-semibold'
                                  : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {isEn ? c.labelEn : c.labelVi}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>,
                document.body
              )}
          </div>

          {/* Graphics Mode Quick Button (2xl+) */}
          <button
            type="button"
            data-guide-id="header-graphics"
            onClick={openGraphicsModal}
            className="hidden 2xl:flex h-8.5 items-center gap-1.5 px-2.5 rounded-lg border border-slate-200/90 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
            title={isEn ? 'Graphics tier' : 'Cấp độ đồ họa'}
          >
            <Gauge className="w-3.5 h-3.5 text-sky-500 shrink-0" />
            <span>{isEn ? activePerf.shortEn : activePerf.shortVi}</span>
          </button>

          {/* Language Toggle Quick Button (xl+) */}
          <button
            type="button"
            data-guide-id="header-language"
            onClick={toggleLanguage}
            className="hidden xl:flex h-8.5 items-center gap-1.5 px-2 rounded-lg border border-slate-200/90 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
            title={isEn ? 'Switch language (VI / EN)' : 'Đổi ngôn ngữ (VI / EN)'}
          >
            <Globe className="w-3.5 h-3.5 text-sky-500 shrink-0" />
            <span>{language === 'vi' ? 'VI / EN' : 'EN / VI'}</span>
          </button>

          {/* Voice OS Quick Button (xl+) */}
          {onOpenVoiceOS && (
            <button
              type="button"
              data-guide-id="header-voice-os"
              onClick={onOpenVoiceOS}
              className="hidden xl:flex h-8.5 items-center gap-1.5 px-2.5 rounded-lg border border-cyan-500/45 bg-cyan-50/90 dark:bg-cyan-950/60 hover:border-cyan-400 text-cyan-700 dark:text-cyan-300 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              title="Synapse Voice OS (Alt+Space)"
            >
              <Mic className="w-3.5 h-3.5 shrink-0" />
              <span>Voice OS</span>
            </button>
          )}

          {/* Ambient Sound Toggle (xl+) */}
          <button
            type="button"
            data-guide-id="header-sound"
            onClick={toggleBgPlaying}
            className={`hidden xl:flex w-8.5 h-8.5 items-center justify-center rounded-lg border transition-colors cursor-pointer shrink-0 ${
              isBgPlaying && bgSound !== 'off'
                ? 'border-emerald-500/50 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300'
                : 'border-slate-200/90 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
            title={isEn ? 'Ambient Sound' : 'Âm thanh nền'}
          >
            {isBgPlaying && bgSound !== 'off' ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>

          {/* QR Remote Quick Button (xl+) */}
          <button
            type="button"
            data-guide-id="header-qr-remote"
            onClick={openRemoteModal}
            className="hidden xl:flex h-8.5 items-center gap-1.5 px-2.5 rounded-lg border border-indigo-500/45 bg-indigo-50/90 dark:bg-indigo-950/60 hover:border-indigo-400 text-indigo-700 dark:text-indigo-200 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            title={isEn ? 'QR 3D & Slide Remote' : 'QR Điều khiển 3D từ điện thoại'}
          >
            <QrCode className="w-3.5 h-3.5 shrink-0" />
            <span>{isEn ? 'QR Remote' : 'QR Điều khiển'}</span>
            {controllerCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-[3px] bg-emerald-600 text-white text-[10px] font-mono font-bold tabular-nums">
                {controllerCount}
              </span>
            )}
          </button>

          {/* Live Interactive Hover Guide Toggle */}
          <button
            type="button"
            data-guide-id="header-live-guide"
            data-testid="header-live-guide-btn"
            onClick={toggleLiveGuide}
            className={`h-8.5 flex items-center gap-1.5 px-2.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isLiveGuideActive
                ? 'border-amber-400 bg-amber-500 text-slate-950 shadow-sm'
                : 'border-teal-500/50 bg-teal-50/90 dark:bg-teal-950/60 hover:border-teal-400 text-teal-700 dark:text-teal-200'
            }`}
            title={
              isEn
                ? 'Live Guide Mode: Hover over any button to view feature intro'
                : 'Hướng dẫn trực tiếp: Di chuột vào bất kỳ nút nào để xem giới thiệu tính năng'
            }
          >
            <MousePointerClick className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">
              {isLiveGuideActive
                ? isEn
                  ? 'Guide ON'
                  : 'Đang hướng dẫn'
                : isEn
                ? 'Live Guide'
                : 'Hướng dẫn trực tiếp'}
            </span>
          </button>

          {/* Quick Jump / Search */}
          {onOpenCommandPalette && (
            <button
              type="button"
              data-guide-id="header-search"
              onClick={onOpenCommandPalette}
              className="h-8.5 flex items-center gap-1.5 px-2 rounded-lg border border-slate-200/90 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title={isEn ? 'Quick Jump (Ctrl+K)' : 'Tìm nhanh phòng học & lệnh / (Ctrl+K)'}
            >
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="hidden 2xl:inline">{isEn ? 'Search' : 'Tìm'}</span>
            </button>
          )}

          {/* Webcam Hand Control */}
          {onToggleWebcamControl && (
            <button
              type="button"
              data-guide-id="header-webcam"
              onClick={onToggleWebcamControl}
              className={`h-8.5 flex items-center gap-1.5 px-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isWebcamControlOpen
                  ? 'border-sky-400/60 bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300'
                  : 'border-slate-200/90 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
              title={
                isEn
                  ? 'Control web with hand gestures (Webcam)'
                  : 'Điều khiển web bằng bàn tay (Webcam)'
              }
            >
              <Hand className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden lg:inline">
                {isWebcamControlOpen
                  ? isEn
                    ? 'Hand ON'
                    : 'Đang bật Tay'
                  : isEn
                  ? 'Hand Cam'
                  : 'Tay Webcam'}
              </span>
            </button>
          )}

          {/* Light / Dark Toggle */}
          <button
            type="button"
            data-guide-id="header-theme"
            onClick={onToggleTheme}
            className="w-8.5 h-8.5 flex items-center justify-center text-slate-600 dark:text-slate-200 bg-slate-50/90 dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer shrink-0"
            title={isDark ? (isEn ? 'Light Mode' : 'Chế độ Sáng') : isEn ? 'Dark Mode' : 'Chế độ Tối'}
            aria-label={isDark ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối'}
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
          </button>

          {/* Mini Study Forum Quick Button (xl+) */}
          {onRestoreMiniForum && (
            <button
              type="button"
              data-guide-id="header-mini-forum"
              onClick={onRestoreMiniForum}
              className="hidden xl:flex h-8.5 items-center gap-1.5 px-2.5 rounded-lg border border-emerald-500/45 bg-emerald-50/90 dark:bg-emerald-950/60 hover:border-emerald-400 text-emerald-700 dark:text-emerald-300 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              title={isEn ? 'Mini Study Forum' : 'Diễn đàn Mini'}
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{isEn ? 'Mini Forum' : 'Diễn đàn Mini'}</span>
            </button>
          )}

          {/* Install App Quick Button (2xl+) */}
          {onOpenInstallApp && (
            <button
              type="button"
              data-guide-id="header-install-app"
              onClick={onOpenInstallApp}
              className="hidden 2xl:flex h-8.5 items-center gap-1.5 px-2.5 rounded-lg border border-sky-500/45 bg-sky-50/90 dark:bg-sky-950/60 hover:border-sky-400 text-sky-700 dark:text-sky-300 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              title={isEn ? 'Install App (PWA)' : 'Tải App (PWA)'}
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>{isEn ? 'Get App' : 'Tải App'}</span>
            </button>
          )}

          {/* Focus Mode */}
          {onToggleZenMode && (
            <button
              type="button"
              data-guide-id="header-zen"
              onClick={onToggleZenMode}
              className={`h-8.5 flex items-center gap-1 px-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                zenMode
                  ? 'border-sky-400/60 bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300'
                  : 'border-slate-200/90 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
              title={
                zenMode
                  ? isEn
                    ? 'Exit Focus Mode'
                    : 'Thoát chế độ Tập trung'
                  : isEn
                  ? 'Focus Mode (Alt+Z)'
                  : 'Chế độ Tập trung (Alt+Z)'
              }
            >
              {zenMode ? <Eye className="w-3.5 h-3.5 shrink-0" /> : <EyeOff className="w-3.5 h-3.5 shrink-0" />}
              {zenMode && <span className="hidden sm:inline">{isEn ? 'Exit Focus' : 'Thoát'}</span>}
            </button>
          )}

          {/* Settings Quick Icon (xl+) */}
          <button
            type="button"
            data-guide-id="header-settings"
            onClick={onOpenSettings}
            className="hidden xl:flex w-8.5 h-8.5 items-center justify-center rounded-lg border border-slate-200/90 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer shrink-0 transition-colors"
            title={isEn ? 'Settings' : 'Cài đặt hệ thống'}
          >
            <Settings className="w-3.5 h-3.5" />
          </button>

          {/* Unified Tools & Floating Widgets Popover */}
          <div className="relative shrink-0" ref={toolsRef}>
            <button
              type="button"
              data-guide-id="header-tools"
              onClick={() => {
                syncMenuCoords();
                setIsToolsOpen((v) => !v);
                setIsUserMenuOpen(false);
                setIsBgMenuOpen(false);
              }}
              data-testid="header-tools-btn"
              className={`h-8.5 flex items-center gap-1.5 px-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                isToolsOpen
                  ? 'border-sky-500/60 bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                  : 'border-slate-200/90 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
              aria-label={isEn ? 'Tools & Preferences' : 'Tiện ích & Tùy chọn'}
              title={isEn ? 'Tools, Widgets & Display Preferences' : 'Tiện ích, Công cụ nổi & Hiển thị'}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
              <span className="hidden sm:inline xl:hidden">{isEn ? 'Tools' : 'Tiện ích'}</span>
              <ChevronDown className="w-3 h-3 opacity-60 shrink-0 hidden sm:inline xl:hidden" />
            </button>

            {isToolsOpen &&
              typeof document !== 'undefined' &&
              createPortal(
                <div
                  ref={toolsPanelRef}
                  style={{ top: toolsCoords.top, right: toolsCoords.right }}
                  className="fixed w-[min(336px,calc(100vw-24px))] bg-white/98 dark:bg-slate-900/98 backdrop-blur-xl border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl p-3 z-[220] text-xs max-h-[82dvh] overflow-y-auto space-y-3"
                >
                  {/* Portfolio / XP */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsToolsOpen(false);
                      onOpenPortfolio?.();
                    }}
                    className="w-full min-h-[38px] flex items-center justify-between gap-2 px-3 py-2 bg-slate-50 dark:bg-slate-950 hover:bg-sky-50/80 dark:hover:bg-sky-950/40 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <Award className="w-4 h-4 text-amber-500 shrink-0" />
                      <span>{isEn ? 'Learner Portfolio' : 'Hồ sơ Năng lực'}</span>
                    </span>
                    <span className="font-mono font-bold text-amber-600 dark:text-amber-300 tabular-nums">
                      {user ? user.xp : xp} XP
                    </span>
                  </button>

                  {/* Quick System Preferences 2x2 */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={toggleLanguage}
                      className="min-h-[36px] flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      <Globe className="w-3.5 h-3.5 text-sky-500" />
                      <span>{language === 'vi' ? 'VI / EN' : 'EN / VI'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={toggleBgPlaying}
                      className={`min-h-[36px] flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded border font-semibold cursor-pointer ${
                        isBgPlaying && bgSound !== 'off'
                          ? 'border-emerald-500/60 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {isBgPlaying && bgSound !== 'off' ? (
                        <Volume2 className="w-3.5 h-3.5" />
                      ) : (
                        <VolumeX className="w-3.5 h-3.5" />
                      )}
                      <span>{isEn ? 'Sound' : 'Âm thanh'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsToolsOpen(false);
                        openGraphicsModal();
                      }}
                      className="min-h-[36px] flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      <Gauge className="w-3.5 h-3.5 text-sky-500" />
                      <span>{isEn ? activePerf.shortEn : activePerf.shortVi}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsToolsOpen(false);
                        onOpenSettings();
                      }}
                      className="min-h-[36px] flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      <Settings className="w-3.5 h-3.5 text-slate-500" />
                      <span>{isEn ? 'Settings' : 'Cài đặt'}</span>
                    </button>
                  </div>

                  {/* Floating Mini-Widgets Section (Opened On-Demand) */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <div className="text-[10px] font-mono font-semibold uppercase tracking-wider text-slate-400">
                      {isEn ? 'Floating Study Tools' : 'Công cụ học tập nổi (Mở khi cần)'}
                    </div>

                    {onRestoreMiniUtilities && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsToolsOpen(false);
                          onRestoreMiniUtilities();
                        }}
                        className="w-full min-h-[36px] flex items-center justify-between px-3 py-1.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-sky-400/60 text-slate-800 dark:text-slate-100 font-semibold cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <Calculator className="w-3.5 h-3.5 text-amber-500" />
                          <span>{isEn ? 'STEM Calculator & Formulas' : 'Máy tính, Đổi đơn vị & Công thức'}</span>
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">fx</span>
                      </button>
                    )}

                    {onRestoreMiniForum && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsToolsOpen(false);
                          onRestoreMiniForum();
                        }}
                        className="w-full min-h-[36px] flex items-center justify-between px-3 py-1.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-sky-400/60 text-slate-800 dark:text-slate-100 font-semibold cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <MessageCircle className="w-3.5 h-3.5 text-emerald-500" />
                          <span>{isEn ? 'Mini Study Forum' : 'Diễn đàn Mini'}</span>
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">CHAT</span>
                      </button>
                    )}

                    {activeSubjectMiniZone === 'chemistry' && onRestoreMiniPeriodic && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsToolsOpen(false);
                          onRestoreMiniPeriodic();
                        }}
                        className="w-full min-h-[36px] flex items-center justify-between px-3 py-1.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-sky-400/60 text-slate-800 dark:text-slate-100 font-semibold cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <Atom className="w-3.5 h-3.5 text-teal-500" />
                          <span>{isEn ? 'Mini Periodic Table (118)' : 'Bảng Tuần Hoàn Mini (118)'}</span>
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">118</span>
                      </button>
                    )}

                    {activeSubjectMiniZone && onRestoreMiniSubjectTool && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsToolsOpen(false);
                          onRestoreMiniSubjectTool();
                        }}
                        className="w-full min-h-[36px] flex items-center justify-between px-3 py-1.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-sky-400/60 text-slate-800 dark:text-slate-100 font-semibold cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          {activeSubjectMiniZone === 'chemistry' ? (
                            <FlaskConical className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <LineChart className="w-3.5 h-3.5 text-sky-500" />
                          )}
                          <span>
                            {activeSubjectMiniZone === 'chemistry'
                              ? isEn
                                ? 'Chem Eq. Balancer'
                                : 'Cân bằng PTHH nhanh'
                              : isEn
                              ? 'Quick Function Grapher'
                              : 'Đồ thị Hàm số f(x)'}
                          </span>
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {activeSubjectMiniZone === 'chemistry' ? '→' : 'f(x)'}
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Remote, Voice OS & PWA */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <div className="text-[10px] font-mono font-semibold uppercase tracking-wider text-slate-400">
                      {isEn ? 'Devices & Voice' : 'Thiết bị & Điều khiển'}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsToolsOpen(false);
                        openRemoteModal();
                      }}
                      data-testid="header-qr-remote-btn"
                      className="w-full min-h-[36px] flex items-center justify-between px-3 py-1.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-sky-400/60 text-slate-800 dark:text-slate-100 font-semibold cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <QrCode className="w-3.5 h-3.5 text-indigo-500" />
                        <span>{isEn ? 'QR 3D & Slide Remote' : 'Điều khiển 3D qua QR'}</span>
                      </span>
                      <span className="text-[10px] font-mono tabular-nums text-slate-400">
                        {controllerCount > 0 ? `${controllerCount} ON` : remoteRoomCode}
                      </span>
                    </button>

                    {onToggleWebcamControl && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsToolsOpen(false);
                          onToggleWebcamControl();
                        }}
                        className={`w-full min-h-[36px] flex items-center justify-between px-3 py-1.5 rounded border font-semibold cursor-pointer ${
                          isWebcamControlOpen
                            ? 'border-sky-400/60 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-sky-400/60 text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <Hand className="w-3.5 h-3.5 text-sky-500" />
                          <span>{isEn ? 'Webcam Hand Control' : 'Điều khiển Web bằng Tay'}</span>
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {isWebcamControlOpen ? 'ON' : 'CAM'}
                        </span>
                      </button>
                    )}

                    {onOpenVoiceOS && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsToolsOpen(false);
                          onOpenVoiceOS();
                        }}
                        className="w-full min-h-[36px] flex items-center justify-between px-3 py-1.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-sky-400/60 text-slate-800 dark:text-slate-100 font-semibold cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <Mic className="w-3.5 h-3.5 text-cyan-500" />
                          <span>Synapse Voice OS</span>
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">Alt+Space</span>
                      </button>
                    )}

                    {onOpenInstallApp && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsToolsOpen(false);
                          onOpenInstallApp();
                        }}
                        className="w-full min-h-[36px] flex items-center justify-between px-3 py-1.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-sky-400/60 text-slate-800 dark:text-slate-100 font-semibold cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <Download className="w-3.5 h-3.5 text-sky-500" />
                          <span>{isEn ? 'Install App (PWA)' : 'Cài App trên Máy / Điện thoại'}</span>
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">PWA</span>
                      </button>
                    )}
                  </div>

                  {/* Background Presets */}
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                    <div className="text-[10px] font-mono font-semibold uppercase tracking-wider text-slate-400">
                      {isEn ? 'Background by PC Spec' : 'Nền theo cấu hình máy'}
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      {BACKGROUND_STYLE_OPTIONS.map((opt) => {
                        const selected = opt.id === bgStyle;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setBgStyle(opt.id, true)}
                            className={`min-h-[32px] px-2 py-1 rounded text-left text-[11px] truncate cursor-pointer border ${
                              selected
                                ? 'bg-sky-600 border-sky-400 text-white font-semibold'
                                : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {isEn ? opt.labelEn : opt.labelVi}
                          </button>
                        );
                      })}
                    </div>

                    {supportsCreatures && (
                      <div className="pt-1.5 space-y-1">
                        <div className="text-[10px] font-mono font-semibold uppercase tracking-wider text-slate-400">
                          {isEn ? 'Interactive Creatures' : 'Sinh vật chuyển động'}
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                          {CREATURE_THEME_OPTIONS.map((c) => {
                            const selected = c.id === creatureTheme;
                            return (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => setCreatureTheme(c.id)}
                                className={`min-h-[30px] flex items-center justify-between px-2 py-1 rounded text-left text-[11px] truncate cursor-pointer border ${
                                  selected
                                    ? 'bg-slate-900 dark:bg-sky-600 border-sky-400 text-white font-semibold'
                                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                                }`}
                              >
                                <span className="truncate">{isEn ? c.labelEn : c.labelVi}</span>
                                {selected && <Check className="w-3 h-3 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>,
                document.body
              )}
          </div>

          {/* User Menu / Sign In */}
          {user ? (
            <div className="relative shrink-0" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => {
                  syncMenuCoords();
                  setIsUserMenuOpen((v) => !v);
                  setIsToolsOpen(false);
                }}
                className="h-9 flex items-center gap-1.5 sm:gap-2 pl-1.5 pr-2 sm:pr-2.5 py-1 rounded bg-slate-100 dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors text-xs cursor-pointer whitespace-nowrap"
              >
                {user.role === 'admin' ? (
                  <BrandLogo sizeClass="w-6 h-6 rounded" />
                ) : user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.displayName}
                    className="w-6 h-6 rounded object-cover"
                  />
                ) : (
                  <div className="w-6 h-6 rounded bg-blue-600 text-white font-bold text-[11px] flex items-center justify-center">
                    {user.displayName.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="font-semibold text-slate-800 dark:text-slate-100 hidden md:inline max-w-[100px] truncate">
                  {user.displayName}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {isUserMenuOpen &&
                typeof document !== 'undefined' &&
                createPortal(
                  <div
                    ref={userPanelRef}
                    style={{ top: userCoords.top, right: userCoords.right }}
                    className="fixed w-64 bg-white/98 dark:bg-slate-900/98 backdrop-blur-xl border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl py-2 z-[220] text-xs"
                  >
                    <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800">
                      <p className="font-bold text-slate-900 dark:text-slate-100 truncate">
                        {user.displayName}
                      </p>
                      <p className="text-[11px] font-mono text-slate-400 truncate">@{user.username}</p>
                      <p className="text-[11px] text-sky-600 dark:text-sky-400 font-medium mt-0.5 truncate">
                        {user.email}
                      </p>
                    </div>
                    <div className="px-2 pt-1.5 space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          onOpenSettings();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold transition-colors cursor-pointer"
                      >
                        <Settings className="w-4 h-4 text-sky-600" />
                        <span>{isEn ? 'Account & Preferences' : 'Cài đặt tài khoản'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          logout();
                          if (onReturnToLanding) onReturnToLanding();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-semibold transition-colors cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>{t('nav.logout', 'Đăng xuất', 'Sign Out')}</span>
                      </button>
                    </div>
                  </div>,
                  document.body
                )}
            </div>
          ) : (
            <div className="flex items-center gap-1.5 shrink-0">
              {onReturnToLanding && (
                <button
                  type="button"
                  onClick={onReturnToLanding}
                  className="hidden xl:flex items-center gap-1 px-2.5 h-9 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>{t('nav.landing', 'Chào mừng', 'Welcome')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="h-9 flex items-center gap-1.5 px-3 rounded bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-blue-700 dark:hover:bg-sky-100 font-bold text-xs transition-colors whitespace-nowrap cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">{t('nav.login', 'Đăng Nhập', 'Sign In')}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
