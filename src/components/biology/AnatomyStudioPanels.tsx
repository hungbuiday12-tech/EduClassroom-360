import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Crosshair,
  HelpCircle,
  Keyboard,
  Layers,
  RotateCcw,
  Search,
  Sparkles,
  Target,
  X,
  XCircle,
} from 'lucide-react';
import {
  ANATOMY_GUIDED_TOURS,
  ANATOMY_QUIZ_DECK,
  AnatomyGuidedTourSpec,
  AnatomyQuizItem,
  AnatomyStructureSpec,
  ASTRA_QUICK_SYSTEMS,
  AstraQuickSystemId,
  AstraQuickSystemSpec,
  matchAnatomyQuizAnswer,
  searchAnatomyStructures,
} from './engine/humanAnatomyAtlasData';

export type AnatomyCameraView = 'front' | 'back' | 'side' | 'iso' | 'top';

export const AstraQuickSystemsBar: React.FC<{
  activeQuickId: AstraQuickSystemId | null;
  onSelectQuick: (id: AstraQuickSystemId) => void;
  quickSystems?: AstraQuickSystemSpec[];
  layersButtonLabel?: string;
  showAdvancedDrawer?: boolean;
  onToggleAdvancedDrawer?: () => void;
  onOpenSearch?: () => void;
  compact?: boolean;
}> = ({
  activeQuickId,
  onSelectQuick,
  quickSystems = ASTRA_QUICK_SYSTEMS,
  layersButtonLabel = 'Khác (11 Hệ)',
  showAdvancedDrawer,
  onToggleAdvancedDrawer,
  onOpenSearch,
  compact = false,
}) => {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {quickSystems.map((qs) => {
        const isOn = activeQuickId === qs.id;
        return (
          <button
            key={qs.id}
            type="button"
            data-testid={`astra-quick-${qs.id}`}
            onClick={() => onSelectQuick(qs.id)}
            title={qs.shortDescVi}
            className={`inline-flex items-center gap-1.5 ${
              compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
            } rounded-lg border font-bold cursor-pointer transition-colors whitespace-nowrap ${
              isOn
                ? 'bg-teal-600 border-teal-400 text-white'
                : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-teal-400/70 hover:text-white'
            }`}
          >
            <span
              className="w-2 h-2 rounded-sm shrink-0"
              style={{ backgroundColor: qs.accentHex }}
            />
            <span>{qs.labelVi}</span>
          </button>
        );
      })}

      {onToggleAdvancedDrawer && (
        <button
          type="button"
          data-testid="astra-more-layers-btn"
          onClick={onToggleAdvancedDrawer}
          className={`inline-flex items-center gap-1 ${
            compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
          } rounded-lg border font-bold cursor-pointer transition-colors whitespace-nowrap ${
            showAdvancedDrawer
              ? 'bg-amber-600 border-amber-400 text-white'
              : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-amber-400/60 hover:text-white'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>{layersButtonLabel}</span>
        </button>
      )}

      {onOpenSearch && (
        <button
          type="button"
          data-testid="astra-open-search-btn"
          onClick={onOpenSearch}
          className={`inline-flex items-center gap-1.5 ${
            compact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
          } rounded-lg border border-sky-500/60 bg-sky-600/20 hover:bg-sky-600 text-sky-100 font-bold cursor-pointer transition-colors whitespace-nowrap ml-auto`}
        >
          <Search className="w-3.5 h-3.5" />
          <span>Tìm giải phẫu</span>
        </button>
      )}
    </div>
  );
};

export const AnatomySearchModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onSelectStructure: (spec: AnatomyStructureSpec) => void;
  searchFn?: (query: string) => {
    composites: AnatomyStructureSpec[];
    individuals: AnatomyStructureSpec[];
  };
  placeholderText?: string;
}> = ({
  open,
  onClose,
  onSelectStructure,
  searchFn = searchAnatomyStructures,
  placeholderText = 'Tìm Tim, Dạ dày, Lá lách, Tiểu não, Gaster, Pulmo...',
}) => {
  const [query, setQuery] = useState('');
  const { composites, individuals } = useMemo(() => searchFn(query), [query, searchFn]);

  if (!open) return null;

  const renderGroup = (title: string, items: AnatomyStructureSpec[], emptyText: string) => (
    <div className="space-y-1.5">
      <div className="text-[11px] font-extrabold uppercase tracking-wider text-teal-300 px-1 flex items-center justify-between">
        <span>{title}</span>
        <span className="font-mono text-slate-400">{items.length}</span>
      </div>
      {items.length === 0 ? (
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 text-xs text-slate-400">
          {emptyText}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              data-testid={`anatomy-search-item-${item.id}`}
              onClick={() => {
                onSelectStructure(item);
                onClose();
              }}
              className="rounded-xl border border-slate-800 bg-slate-900/90 hover:border-teal-400 hover:bg-slate-800 px-3 py-2 text-left cursor-pointer transition-colors flex items-start gap-2.5"
            >
              <span
                className="w-2.5 h-2.5 rounded-sm mt-1 shrink-0"
                style={{ backgroundColor: item.colorHex }}
              />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-white truncate">{item.nameVi}</div>
                <div className="text-[10px] italic text-sky-300 truncate">{item.latinName}</div>
                <div className="text-[10px] text-slate-400 truncate mt-0.5">{item.regionVi}</div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-[130] bg-slate-950/80 flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        data-testid="anatomy-search-modal"
        className="w-full max-w-2xl max-h-[85vh] rounded-2xl border border-teal-500/45 bg-slate-950 text-white shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-3.5 border-b border-slate-800 flex items-center justify-between gap-2 bg-slate-900">
          <div className="flex items-center gap-2 min-w-0">
            <Search className="w-4 h-4 text-teal-400 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-white truncate">Tìm Kiếm Giải Phẫu 3D</h3>
              <p className="text-[11px] text-slate-400 truncate">
                Nhập tiếng Việt (có/không dấu) hoặc danh pháp Latin (vd: Gaster, Cor, Hepar, Splen)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            aria-label="Đóng tìm kiếm"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 border-b border-slate-800 bg-slate-950">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoFocus
              data-testid="anatomy-search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={placeholderText}
              className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-900 border border-slate-700 focus:border-teal-400 text-xs sm:text-sm text-white placeholder:text-slate-500 outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="p-3.5 overflow-y-auto space-y-4">
          {renderGroup(
            'Cơ quan & nhóm',
            composites,
            'Không có cơ quan hoặc nhóm khớp từ khóa.'
          )}
          {renderGroup(
            'Các cấu trúc riêng lẻ',
            individuals,
            'Không có cấu trúc riêng lẻ khớp từ khóa.'
          )}
        </div>
      </div>
    </div>
  );
};

export const AnatomyOrientationCompass: React.FC<{
  onCameraView: (view: AnatomyCameraView) => void;
}> = ({ onCameraView }) => {
  return (
    <div
      data-testid="anatomy-orientation-compass"
      className="absolute top-3 right-3 z-10 rounded-xl border border-slate-700/80 bg-slate-900/95 px-2.5 py-2 text-[10px] text-slate-200 shadow-lg select-none"
    >
      <div className="flex items-center gap-1.5 text-teal-300 font-bold mb-1">
        <Compass className="w-3 h-3" />
        <span>Định hướng Giải phẫu</span>
      </div>
      <div className="grid grid-cols-3 gap-1 text-center font-mono">
        <button
          type="button"
          onClick={() => onCameraView('top')}
          className="col-span-3 py-0.5 rounded bg-slate-800 hover:bg-teal-600 text-sky-300 hover:text-white font-bold cursor-pointer"
          title="Nhìn từ trên xuống (Superior)"
        >
          S · Trên
        </button>
        <button
          type="button"
          onClick={() => onCameraView('side')}
          className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-teal-600 text-amber-300 hover:text-white font-bold cursor-pointer"
          title="Nhìn mặt bên phải/trái (Lateral)"
        >
          R/L
        </button>
        <button
          type="button"
          onClick={() => onCameraView('front')}
          className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-teal-600 text-emerald-300 hover:text-white font-bold cursor-pointer"
          title="Mặt trước (Anterior)"
        >
          A · Trước
        </button>
        <button
          type="button"
          onClick={() => onCameraView('back')}
          className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-teal-600 text-rose-300 hover:text-white font-bold cursor-pointer"
          title="Mặt sau (Posterior)"
        >
          P · Sau
        </button>
        <button
          type="button"
          onClick={() => onCameraView('iso')}
          className="col-span-3 py-0.5 rounded bg-slate-800 hover:bg-teal-600 text-slate-300 hover:text-white font-semibold cursor-pointer"
          title="Góc nhìn tổng quan 3/4"
        >
          I · Tổng quan 3/4
        </button>
      </div>
    </div>
  );
};

export const AnatomyTypingQuizPanel: React.FC<{
  activeIndex: number;
  onChangeIndex: (nextIdx: number) => void;
  onFocusQuizTarget: (item: AnatomyQuizItem) => void;
  quizDeck?: AnatomyQuizItem[];
}> = ({ activeIndex, onChangeIndex, onFocusQuizTarget, quizDeck = ANATOMY_QUIZ_DECK }) => {
  const [answerText, setAnswerText] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [resultState, setResultState] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [solvedIds, setSolvedIds] = useState<string[]>([]);
  const [attempts, setAttempts] = useState(0);

  const safeDeck = quizDeck.length > 0 ? quizDeck : ANATOMY_QUIZ_DECK;
  const item = safeDeck[activeIndex] || safeDeck[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!answerText.trim()) return;
    setAttempts((a) => a + 1);
    const ok = matchAnatomyQuizAnswer(item, answerText);
    setResultState(ok ? 'correct' : 'wrong');
    if (ok) {
      setSolvedIds((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));
    }
  };

  const goToIndex = (next: number) => {
    const wrapped = (next + safeDeck.length) % safeDeck.length;
    onChangeIndex(wrapped);
    setAnswerText('');
    setShowHint(false);
    setResultState('idle');
    onFocusQuizTarget(safeDeck[wrapped]);
  };

  return (
    <div
      data-testid="anatomy-typing-quiz-panel"
      className="rounded-2xl border border-amber-500/40 bg-slate-950 p-4 text-white space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Keyboard className="w-4 h-4 text-amber-300" />
          <span className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
            Gõ Tên Giải Phẫu ({(activeIndex % safeDeck.length) + 1}/{safeDeck.length})
          </span>
        </div>
        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 tabular-nums">
          Đúng: {solvedIds.length}/{safeDeck.length} · Lượt: {attempts}
        </span>
      </div>

      <div className="rounded-xl bg-slate-900 border border-slate-800 p-3 space-y-2">
        <div className="text-[11px] font-bold text-teal-300">
          Quan sát vùng sáng màu ngọc trên cơ thể 3D và gọi tên cấu trúc:
        </div>
        <p className="text-xs text-slate-100 leading-relaxed">{item.promptVi}</p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onFocusQuizTarget(item)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-teal-600 hover:bg-teal-500 text-white text-[11px] font-bold cursor-pointer"
          >
            <Crosshair className="w-3 h-3" />
            <span>Chiếu tới cấu trúc</span>
          </button>
          <button
            type="button"
            onClick={() => setShowHint((h) => !h)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-200 text-[11px] font-semibold cursor-pointer"
          >
            <HelpCircle className="w-3 h-3" />
            <span>{showHint ? 'Ẩn gợi ý' : 'Gợi ý'}</span>
          </button>
        </div>
        {showHint && (
          <div className="rounded-lg bg-amber-500/10 border border-amber-400/40 px-2.5 py-1.5 text-[11px] text-amber-200">
            {item.hintVi}
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <input
          type="text"
          data-testid="anatomy-quiz-input"
          value={answerText}
          onChange={(e) => {
            setAnswerText(e.target.value);
            if (resultState !== 'idle') setResultState('idle');
          }}
          placeholder="Nhập tiếng Việt (vd: Dạ dày) hoặc Latin (Gaster)..."
          className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 focus:border-amber-400 text-xs text-white placeholder:text-slate-500 outline-none"
        />
        <button
          type="submit"
          data-testid="anatomy-quiz-submit"
          className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer shrink-0"
        >
          Kiểm tra
        </button>
      </form>

      {resultState === 'correct' && (
        <div
          data-testid="anatomy-quiz-feedback-correct"
          className="rounded-xl bg-emerald-500/15 border border-emerald-400/50 px-3 py-2 text-xs text-emerald-200 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <div>
            Chính xác! <strong className="text-white">{item.canonicalVi}</strong>{' '}
            <span className="italic text-emerald-300">({item.canonicalLatin})</span>
          </div>
        </div>
      )}

      {resultState === 'wrong' && (
        <div
          data-testid="anatomy-quiz-feedback-wrong"
          className="rounded-xl bg-rose-500/15 border border-rose-400/50 px-3 py-2 text-xs text-rose-200 flex items-center gap-2"
        >
          <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <div>Chưa khớp — thử dùng gợi ý hoặc nhập tên tiếng Việt / Latin khác nhé!</div>
        </div>
      )}

      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          onClick={() => goToIndex(activeIndex - 1)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" /> Câu trước
        </button>
        <button
          type="button"
          onClick={() => {
            setSolvedIds([]);
            setAttempts(0);
            goToIndex(0);
          }}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] text-slate-400 hover:text-white cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" /> Làm lại
        </button>
        <button
          type="button"
          data-testid="anatomy-quiz-next"
          onClick={() => goToIndex(activeIndex + 1)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-xs font-bold text-white cursor-pointer"
        >
          Câu tiếp <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export const AnatomyGuidedToursPanel: React.FC<{
  activeTourId: string;
  activeStepIndex: number;
  lastClickedOrganId: string | null;
  lastClickedLabelVi?: string;
  tours?: AnatomyGuidedTourSpec[];
  onSelectTour: (tour: AnatomyGuidedTourSpec) => void;
  onStepChange: (nextStepIdx: number) => void;
}> = ({
  activeTourId,
  activeStepIndex,
  lastClickedOrganId,
  lastClickedLabelVi,
  tours = ANATOMY_GUIDED_TOURS,
  onSelectTour,
  onStepChange,
}) => {
  const safeTours = tours.length > 0 ? tours : ANATOMY_GUIDED_TOURS;
  const activeTour = safeTours.find((t) => t.id === activeTourId) || safeTours[0];
  const step = activeTour.steps[activeStepIndex] || activeTour.steps[0];
  const isHunt = activeTour.kind === 'scavenger_hunt';
  const huntMatched =
    isHunt &&
    Boolean(lastClickedOrganId) &&
    lastClickedOrganId === step.targetStructureId;

  return (
    <div
      data-testid="anatomy-guided-tours-panel"
      className="rounded-2xl border border-sky-500/40 bg-slate-950 p-4 text-white space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-sky-300" />
          <span className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
            Hành Trình Giải Phẫu &amp; Săn Tìm 3D
          </span>
        </div>
      </div>

      {/* Tour selector cards */}
      <div className="grid grid-cols-1 gap-1.5">
        {safeTours.map((tour) => {
          const isSel = tour.id === activeTour.id;
          return (
            <button
              key={tour.id}
              type="button"
              data-testid={`anatomy-tour-${tour.id}`}
              onClick={() => onSelectTour(tour)}
              className={`rounded-xl border px-3 py-2 text-left cursor-pointer transition-colors flex items-center justify-between gap-2 ${
                isSel
                  ? 'border-sky-400 bg-sky-500/15 text-white'
                  : 'border-slate-800 bg-slate-900/75 text-slate-300 hover:border-slate-700'
              }`}
            >
              <div className="min-w-0">
                <div className="text-xs font-bold truncate flex items-center gap-1.5">
                  {tour.kind === 'scavenger_hunt' ? (
                    <Target className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  )}
                  <span className="truncate">{tour.titleVi}</span>
                </div>
                <div className="text-[10px] text-slate-400 truncate mt-0.5">{tour.summaryVi}</div>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-sky-200 shrink-0">
                {tour.badgeText}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Step Card */}
      <div className="rounded-xl border border-teal-500/40 bg-slate-900 p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-mono uppercase tracking-wider text-teal-300">
            {isHunt ? 'Thử thách' : 'Bước'} {activeStepIndex + 1} / {activeTour.steps.length}
          </span>
          <span className="text-[10px] italic text-sky-300">{step.subtitleLatin}</span>
        </div>
        <h4 className="text-sm font-extrabold text-white">{step.titleVi}</h4>
        <p className="text-xs text-slate-200 leading-relaxed">{step.explanationVi}</p>

        {isHunt && (
          <div
            data-testid="anatomy-hunt-status"
            className={`rounded-lg border px-2.5 py-2 text-xs flex items-center gap-2 ${
              huntMatched
                ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200'
                : 'border-amber-400/50 bg-amber-500/10 text-amber-200'
            }`}
          >
            {huntMatched ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  Chính xác! Bạn đã tìm đúng <strong>{step.subtitleLatin}</strong>. Bấm Câu tiếp để tiếp tục!
                </span>
              </>
            ) : (
              <>
                <Target className="w-4 h-4 text-amber-300 shrink-0" />
                <span>
                  {lastClickedOrganId && lastClickedOrganId !== step.targetStructureId
                    ? `Bạn vừa chọn "${lastClickedLabelVi || lastClickedOrganId}" — hãy tìm đúng cấu trúc mục tiêu!`
                    : step.actionPromptVi || 'Nhấp trực tiếp lên cấu trúc trong mô hình 3D!'}
                </span>
              </>
            )}
          </div>
        )}

        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            disabled={activeStepIndex <= 0}
            onClick={() => onStepChange(Math.max(0, activeStepIndex - 1))}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Trước
          </button>
          <button
            type="button"
            data-testid="anatomy-tour-next-step"
            onClick={() =>
              onStepChange(
                activeStepIndex + 1 < activeTour.steps.length ? activeStepIndex + 1 : 0
              )
            }
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-xs font-bold text-white cursor-pointer"
          >
            <span>
              {activeStepIndex + 1 < activeTour.steps.length ? 'Bước tiếp theo' : 'Xem lại từ đầu'}
            </span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
