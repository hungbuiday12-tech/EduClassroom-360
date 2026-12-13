import React from 'react';
import { ArrowLeft, BookOpen, Box, Code2, Cpu, Home, Layers } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useNavigation } from '../../context/NavigationContext';
import { AlgorithmVisualizer } from './AlgorithmVisualizer';
import { CS3DVisualizer, CS3DSimMode } from './CS3DVisualizer';
import { AlgoId } from './visualizer/types';
import { SubjectProLabsPanel } from '../future/SubjectProLabsPanel';

interface CodeSimulationsPageProps {
  onBack?: () => void;
  onEarnXP?: (xp: number) => void;
}

const VALID_CS3D_MODES: CS3DSimMode[] = [
  'sort_3d',
  'bst_3d',
  'graph_3d',
  'maze_3d',
  'stack_queue_3d',
  'segtree_3d',
  'trie_3d',
  'dp_table_3d',
  'flow_network_3d',
  'spatial_octree_3d'
];

export const CodeSimulationsPage: React.FC<CodeSimulationsPageProps> = ({ onBack, onEarnXP }) => {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const { location, navigate, goBack, goClassroom } = useNavigation();

  const activeTab: 'viz2d' | 'viz3d' | 'labs3d' =
    location.csSimTab === 'viz3d' || location.csSimTab === 'labs3d'
      ? location.csSimTab
      : 'viz2d';
  const initial3DMode =
    location.csAlgoId && VALID_CS3D_MODES.includes(location.csAlgoId as CS3DSimMode)
      ? (location.csAlgoId as CS3DSimMode)
      : undefined;

  const setActiveTab = (tab: 'viz2d' | 'viz3d' | 'labs3d') => {
    if (location.subject === 'khvt_box') {
      navigate({ csSimTab: tab });
    } else {
      navigate({ subject: 'cs_sims', csSimTab: tab });
    }
  };

  const isEmbedded = location.subject === 'khvt_box' || location.subject === 'khtn_box';

  return (
    <div className={isEmbedded ? 'space-y-3 pb-6' : 'space-y-5 pb-10'}>
      {isEmbedded ? (
        <div className="flex items-center gap-1.5 p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveTab('viz2d')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === 'viz2d'
                ? 'bg-sky-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>{isEn ? '2D Algos (16)' : 'Thuật toán 2D (16)'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('viz3d')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === 'viz3d'
                ? 'bg-sky-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Box className="w-3.5 h-3.5 shrink-0" />
            <span>{isEn ? '3D Data & Code (10)' : 'Mô phỏng Code 3D (10)'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('labs3d')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === 'labs3d'
                ? 'bg-sky-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Cpu className="w-3.5 h-3.5 shrink-0" />
            <span>{isEn ? 'Hardware, Robot & AI Labs' : 'Lab Phần Cứng, Robot & AI'}</span>
          </button>
        </div>
      ) : (
        <section className="sci-frame rounded-[4px] bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onBack || goBack}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Back' : 'Quay lại'}</span>
                </button>
                <button
                  type="button"
                  onClick={goClassroom}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-[3px] text-xs font-medium bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border border-slate-300/80 dark:border-slate-700/80 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                >
                  <Home className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Classroom' : 'Lớp học'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    navigate({
                      subject: 'cs',
                      csViewMode: 'curriculum',
                      csSubView: 'roadmap'
                    })
                  }
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-[3px] text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 hover:bg-emerald-100 dark:hover:bg-emerald-900/70 cursor-pointer whitespace-nowrap"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Open CS Lessons & IDE' : 'Mở Kho Bài giảng & IDE Code'}</span>
                </button>
              </div>

              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                <Code2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>
                  {isEn
                    ? 'Code, Algorithm & Hardware 2D/3D Studio'
                    : 'Phòng Mô Phỏng Code, Thuật Toán & Phần Cứng 2D/3D'}
                </span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
                {isEn
                  ? 'Interactive 2D trace canvases (16 algorithms), 10 real-time 3D WebGL data structure visualizations, and Hardware, Robotics 6-DOF, Neural Silicon & Typing Sandboxes.'
                  : 'Không gian chuyên biệt gồm 16 mô phỏng thuật toán 2D, 10 sân khấu WebGL 3D cấu trúc dữ liệu, cùng phòng Lab Phần cứng, Cánh tay Robot 6-DOF, Chip Neural & Đấu trường Gõ phím.'}
              </p>
            </div>

            <div className="flex flex-nowrap overflow-x-auto lg:overflow-visible items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/90 border border-slate-300/80 dark:border-slate-700 rounded-[4px] w-full lg:w-auto scrollbar-none">
              <button
                type="button"
                onClick={() => setActiveTab('viz2d')}
                className={`min-h-[40px] flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-[3px] border whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'viz2d'
                    ? 'bg-emerald-600 border-emerald-300/70 text-white shadow-sm'
                    : 'border-transparent text-slate-700 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-slate-700'
                }`}
              >
                <Layers className="w-4 h-4 shrink-0" />
                <span>{isEn ? '2D Algorithm Sims (16)' : 'Mô phỏng Code 2D (16)'}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('viz3d')}
                className={`min-h-[40px] flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-[3px] border whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'viz3d'
                    ? 'bg-teal-600 border-teal-300/70 text-white shadow-sm'
                    : 'border-transparent text-slate-700 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-slate-700'
                }`}
              >
                <Box className="w-4 h-4 shrink-0" />
                <span>{isEn ? '3D Data & Code Hologram (10)' : 'Mô phỏng Code 3D (10)'}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('labs3d')}
                className={`min-h-[40px] flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-[3px] border whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'labs3d'
                    ? 'bg-indigo-600 border-indigo-300/70 text-white shadow-sm'
                    : 'border-transparent text-slate-700 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-slate-700'
                }`}
              >
                <Cpu className="w-4 h-4 shrink-0" />
                <span>{isEn ? 'Hardware, Robot & AI Labs' : 'Lab Phần Cứng, Robot & AI'}</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {activeTab === 'viz2d' && (
        <AlgorithmVisualizer
          initialAlgoId={location.csAlgoId as AlgoId | undefined}
          onBack={onBack || goBack}
        />
      )}
      {activeTab === 'viz3d' && (
        <CS3DVisualizer
          initialMode={initial3DMode}
          onBack={onBack || goBack}
        />
      )}
      {activeTab === 'labs3d' && (
        <SubjectProLabsPanel
          subjectZone="cs"
          onEarnXP={onEarnXP}
          titleVi="Phòng Lab Phần Cứng 3D, Robot 6-DOF, Neural Chip & Sandbox Tin Học"
          titleEn="CS 3D Hardware, 6-DOF Robotics, Neural Silicon & Sandboxes"
        />
      )}
    </div>
  );
};
