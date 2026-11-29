import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  Layers,
  Loader2,
  Play,
  Plus,
  Shuffle,
  Sparkles,
  Trash2,
  Upload
} from 'lucide-react';
import {
  CodeLanguage,
  CodingProblem,
  ProblemIOMode,
  TestCase,
  TestDifficultyTier
} from '../../types';
import { executeCode } from './codeRunner';
import { FormattedText } from '../common/MathRenderer';

type RandomGeneratorPattern =
  | 'single_int'
  | 'pair_triple'
  | 'array_n'
  | 'permutation_n'
  | 'matrix_rc'
  | 'string_alpha'
  | 'tree_n'
  | 'weighted_graph';

interface SublimeProblemTestBuilderProps {
  problem: CodingProblem;
  onChangeProblem: (next: CodingProblem) => void;
  activeEditorCode: string;
  activeEditorLang: CodeLanguage;
  onLoadIntoInput?: (inputText: string) => void;
  isEn?: boolean;
}

const PATTERN_OPTIONS: Array<{ id: RandomGeneratorPattern; labelVi: string; labelEn: string }> = [
  { id: 'array_n', labelVi: 'Mảng N số nguyên (Dòng 1: N, Dòng 2: a1..aN)', labelEn: 'Array of N integers' },
  { id: 'single_int', labelVi: '1 số nguyên (N)', labelEn: 'Single integer (N)' },
  { id: 'pair_triple', labelVi: 'Cặp / Bộ 3 số (a b [c])', labelEn: 'Pair / Triple integers' },
  { id: 'permutation_n', labelVi: 'Hoán vị 1..N', labelEn: 'Permutation 1..N' },
  { id: 'matrix_rc', labelVi: 'Ma trận R × C số nguyên', labelEn: 'Matrix R × C' },
  { id: 'string_alpha', labelVi: 'Chuỗi ký tự ngẫu nhiên (a-z)', labelEn: 'Random lowercase string' },
  { id: 'tree_n', labelVi: 'Cây (Tree N đỉnh, N-1 cạnh)', labelEn: 'Tree (N nodes, N-1 edges)' },
  { id: 'weighted_graph', labelVi: 'Đồ thị có trọng số (N đỉnh, M cạnh)', labelEn: 'Weighted Graph (N, M)' }
];

function randInt(min: number, max: number): number {
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  return Math.floor(Math.random() * (hi - lo + 1)) + lo;
}

function generatePatternInput(
  pattern: RandomGeneratorPattern,
  minN: number,
  maxN: number,
  minV: number,
  maxV: number
): string {
  const n = Math.max(1, randInt(minN, maxN));
  switch (pattern) {
    case 'single_int':
      return String(randInt(minV, maxV));
    case 'pair_triple': {
      const a = randInt(minV, maxV);
      const b = randInt(minV, maxV);
      const c = randInt(minV, maxV);
      return maxN > 2 ? `${a} ${b} ${c}` : `${a} ${b}`;
    }
    case 'array_n': {
      const arr = Array.from({ length: n }, () => randInt(minV, maxV));
      return `${n}\n${arr.join(' ')}`;
    }
    case 'permutation_n': {
      const arr = Array.from({ length: n }, (_, i) => i + 1);
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return `${n}\n${arr.join(' ')}`;
    }
    case 'matrix_rc': {
      const r = Math.max(1, Math.min(20, n));
      const c = Math.max(1, Math.min(20, randInt(minN, maxN)));
      const rows = Array.from({ length: r }, () =>
        Array.from({ length: c }, () => randInt(minV, maxV)).join(' ')
      );
      return `${r} ${c}\n${rows.join('\n')}`;
    }
    case 'string_alpha': {
      const chars = 'abcdefghijklmnopqrstuvwxyz';
      let s = '';
      for (let i = 0; i < n; i++) s += chars[randInt(0, chars.length - 1)];
      return s;
    }
    case 'tree_n': {
      const nodes = Math.max(2, Math.min(60, n));
      const edges: string[] = [];
      for (let v = 2; v <= nodes; v++) {
        const u = randInt(1, v - 1);
        edges.push(`${u} ${v}`);
      }
      return `${nodes}\n${edges.join('\n')}`;
    }
    case 'weighted_graph': {
      const nodes = Math.max(2, Math.min(40, n));
      const maxEdges = Math.min(80, Math.floor((nodes * (nodes - 1)) / 2));
      const m = randInt(nodes - 1, Math.max(nodes - 1, maxEdges));
      const used = new Set<string>();
      const edges: string[] = [];
      for (let v = 2; v <= nodes; v++) {
        const u = randInt(1, v - 1);
        used.add(`${u}-${v}`);
        edges.push(`${u} ${v} ${randInt(Math.max(1, minV), Math.max(2, maxV))}`);
      }
      let guard = 0;
      while (edges.length < m && guard < 400) {
        guard++;
        const u = randInt(1, nodes);
        const v = randInt(1, nodes);
        if (u === v) continue;
        const key = `${Math.min(u, v)}-${Math.max(u, v)}`;
        if (used.has(key)) continue;
        used.add(key);
        edges.push(`${u} ${v} ${randInt(Math.max(1, minV), Math.max(2, maxV))}`);
      }
      return `${nodes} ${edges.length}\n${edges.join('\n')}`;
    }
  }
}

export const SublimeProblemTestBuilder: React.FC<SublimeProblemTestBuilderProps> = ({
  problem,
  onChangeProblem,
  activeEditorCode,
  activeEditorLang,
  onLoadIntoInput,
  isEn = false
}) => {
  const [subTab, setSubTab] = useState<'statement' | 'tests' | 'generator'>('tests');
  const [showDescPreview, setShowDescPreview] = useState<boolean>(false);

  // Generator state
  const [pattern, setPattern] = useState<RandomGeneratorPattern>('array_n');
  const [genCount, setGenCount] = useState<number>(5);
  const [minN, setMinN] = useState<number>(3);
  const [maxN, setMaxN] = useState<number>(15);
  const [minVal, setMinVal] = useState<number>(-50);
  const [maxVal, setMaxVal] = useState<number>(100);
  const [genTier, setGenTier] = useState<TestDifficultyTier>('Trung bình');
  const [targetBucket, setTargetBucket] = useState<'hidden' | 'sample'>('hidden');
  const [oracleLang, setOracleLang] = useState<CodeLanguage>(activeEditorLang);
  const [oracleCode, setOracleCode] = useState<string>('');
  const [useCurrentEditorAsOracle, setUseCurrentEditorAsOracle] = useState<boolean>(true);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const allCases = [...problem.sampleCases, ...problem.hiddenCases];

  const handleUpdateTest = (testId: number, patch: Partial<TestCase>) => {
    onChangeProblem({
      ...problem,
      sampleCases: problem.sampleCases.map((tc) => (tc.id === testId ? { ...tc, ...patch } : tc)),
      hiddenCases: problem.hiddenCases.map((tc) => (tc.id === testId ? { ...tc, ...patch } : tc))
    });
  };

  const handleCloneTest = (tc: TestCase) => {
    const cloned: TestCase = {
      ...tc,
      id: Date.now() + Math.floor(Math.random() * 1000)
    };
    if (tc.isSample) {
      onChangeProblem({ ...problem, sampleCases: [...problem.sampleCases, cloned] });
    } else {
      onChangeProblem({ ...problem, hiddenCases: [...problem.hiddenCases, cloned] });
    }
  };

  const handleToggleSampleBucket = (tc: TestCase) => {
    if (tc.isSample) {
      onChangeProblem({
        ...problem,
        sampleCases: problem.sampleCases.filter((x) => x.id !== tc.id),
        hiddenCases: [...problem.hiddenCases, { ...tc, isSample: false }]
      });
    } else {
      onChangeProblem({
        ...problem,
        hiddenCases: problem.hiddenCases.filter((x) => x.id !== tc.id),
        sampleCases: [...problem.sampleCases, { ...tc, isSample: true }]
      });
    }
  };

  const handleRemoveTest = (testId: number) => {
    onChangeProblem({
      ...problem,
      sampleCases: problem.sampleCases.filter((x) => x.id !== testId),
      hiddenCases: problem.hiddenCases.filter((x) => x.id !== testId)
    });
  };

  const handleAddEmptyTest = (isSample: boolean) => {
    const tc: TestCase = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      input: '',
      expectedOutput: '',
      isSample,
      difficulty: isSample ? 'Cơ bản' : 'Trung bình'
    };
    if (isSample) {
      onChangeProblem({ ...problem, sampleCases: [...problem.sampleCases, tc] });
    } else {
      onChangeProblem({ ...problem, hiddenCases: [...problem.hiddenCases, tc] });
    }
  };

  const handleBatchGenerate = async () => {
    if (isGenerating) return;
    setIsGenerating(true);
    setStatusMessage(null);

    try {
      const qty = Math.max(1, Math.min(25, Number(genCount) || 5));
      const codeToRun = useCurrentEditorAsOracle ? activeEditorCode : oracleCode;
      const langToRun = useCurrentEditorAsOracle ? activeEditorLang : oracleLang;
      const hasOracle = Boolean(codeToRun.trim());

      const generated: TestCase[] = [];
      let solvedCount = 0;

      for (let i = 0; i < qty; i++) {
        const inp = generatePatternInput(pattern, minN, maxN, minVal, maxVal);
        let expected = '';
        if (hasOracle) {
          const res = await executeCode(problem.id || 'GEN', langToRun, codeToRun, inp, {
            ioMode: problem.ioMode || 'standard',
            inputFileName: problem.inputFileName,
            outputFileName: problem.outputFileName,
            timeLimitEnabled: problem.timeLimitEnabled ?? true,
            timeLimitMs: problem.timeLimitMs ?? 1500
          });
          if (!res.stderr && res.stdout.trim()) {
            expected = res.stdout.trim();
            solvedCount++;
          }
        }
        generated.push({
          id: Date.now() + i * 7 + Math.floor(Math.random() * 999),
          input: inp,
          expectedOutput: expected,
          isSample: targetBucket === 'sample',
          difficulty: genTier
        });
      }

      if (targetBucket === 'sample') {
        onChangeProblem({ ...problem, sampleCases: [...problem.sampleCases, ...generated] });
      } else {
        onChangeProblem({ ...problem, hiddenCases: [...problem.hiddenCases, ...generated] });
      }

      setStatusMessage(
        isEn
          ? `Generated ${generated.length} tests (${solvedCount} auto-computed outputs).`
          : `Đã sinh ${generated.length} test (${solvedCount} test đã tự tính Output chuẩn).`
      );
      setSubTab('tests');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAutoComputeMissingOutputs = async () => {
    const codeToRun = useCurrentEditorAsOracle ? activeEditorCode : oracleCode;
    const langToRun = useCurrentEditorAsOracle ? activeEditorLang : oracleLang;
    if (!codeToRun.trim()) {
      setStatusMessage(
        isEn
          ? 'Write reference AC code in the editor or paste below first.'
          : 'Hãy viết code AC trong Editor hoặc dán code AC mẫu trước.'
      );
      return;
    }
    setIsGenerating(true);
    try {
      let computed = 0;
      const computeList = async (list: TestCase[]) => {
        const out: TestCase[] = [];
        for (const tc of list) {
          const res = await executeCode(problem.id || 'AC', langToRun, codeToRun, tc.input, {
            ioMode: problem.ioMode || 'standard',
            inputFileName: problem.inputFileName,
            outputFileName: problem.outputFileName,
            timeLimitEnabled: problem.timeLimitEnabled ?? true,
            timeLimitMs: problem.timeLimitMs ?? 1500
          });
          if (!res.stderr) {
            computed++;
            out.push({ ...tc, expectedOutput: res.stdout.trim() });
          } else {
            out.push(tc);
          }
        }
        return out;
      };

      const nextSamples = await computeList(problem.sampleCases);
      const nextHidden = await computeList(problem.hiddenCases);
      onChangeProblem({ ...problem, sampleCases: nextSamples, hiddenCases: nextHidden });
      setStatusMessage(
        isEn
          ? `Updated expected output for ${computed}/${allCases.length} tests.`
          : `Đã cập nhật Output chuẩn cho ${computed}/${allCases.length} test cases.`
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleExportJson = () => {
    const payload = JSON.stringify(problem, null, 2);
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = (problem.title || 'synapse_problem')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .slice(0, 36);
    a.href = url;
    a.download = `${safeName || 'synapse_problem'}_suite.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage(isEn ? 'Exported problem & test suite JSON!' : 'Đã xuất file Đề & Bộ Test (.json)!');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (parsed && typeof parsed.title === 'string') {
          onChangeProblem({
            ...problem,
            ...parsed,
            sampleCases: Array.isArray(parsed.sampleCases) ? parsed.sampleCases : problem.sampleCases,
            hiddenCases: Array.isArray(parsed.hiddenCases) ? parsed.hiddenCases : problem.hiddenCases
          });
          setStatusMessage(isEn ? 'Imported problem suite JSON!' : 'Đã nạp Đề & Bộ Test từ file JSON!');
        }
      } catch {
        setStatusMessage(isEn ? 'Invalid JSON file format.' : 'File JSON không đúng định dạng đề bài.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-3 text-xs text-slate-100">
      {/* Sub-navigation & JSON Export/Import */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 pb-2 border-b border-slate-800">
        <div className="flex items-center gap-1">
          {[
            { id: 'statement' as const, label: isEn ? 'Statement & I/O' : '1. Đề bài & I/O', icon: FileText },
            { id: 'tests' as const, label: isEn ? `Tests (${allCases.length})` : `2. Bộ Test (${allCases.length})`, icon: Layers },
            { id: 'generator' as const, label: isEn ? 'Batch Gen' : '3. Sinh Test Loạt', icon: Shuffle }
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`px-2 py-1 rounded-[4px] font-bold text-[10px] flex items-center gap-1 cursor-pointer transition-colors ${
                  subTab === t.id
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                <Icon className="w-3 h-3" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleExportJson}
            title={isEn ? 'Export Problem + Tests (.json)' : 'Xuất Đề & Test (.json)'}
            className="px-2 py-1 rounded-[4px] bg-slate-900 hover:bg-slate-800 border border-slate-800 text-sky-400 text-[10px] font-mono flex items-center gap-1 cursor-pointer"
          >
            <Download className="w-3 h-3" />
            <span>JSON</span>
          </button>
          <label
            title={isEn ? 'Import Problem JSON' : 'Nạp file Đề (.json)'}
            className="px-2 py-1 rounded-[4px] bg-slate-900 hover:bg-slate-800 border border-slate-800 text-amber-300 text-[10px] font-mono flex items-center gap-1 cursor-pointer"
          >
            <Upload className="w-3 h-3" />
            <span>Import</span>
            <input type="file" accept=".json,application/json" onChange={handleImportJson} className="hidden" />
          </label>
        </div>
      </div>

      {statusMessage && (
        <div className="px-2.5 py-1.5 rounded-[4px] bg-emerald-500/15 border border-emerald-500/45 text-emerald-300 text-[11px] font-mono">
          {statusMessage}
        </div>
      )}

      {/* TAB 1: PROBLEM STATEMENT & CONSTRAINTS EDITOR */}
      {subTab === 'statement' && (
        <div className="space-y-2.5">
          <div>
            <label className="block text-[10px] font-mono text-sky-400 mb-1">
              {isEn ? 'Problem Title' : 'Tên bài toán'}
            </label>
            <input
              type="text"
              value={problem.title}
              onChange={(e) => onChangeProblem({ ...problem, title: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-[4px] bg-[#080d1a] border border-slate-800 text-white font-bold text-xs focus:outline-none focus:border-sky-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-mono text-slate-400 mb-1">
                {isEn ? 'Category / Topic' : 'Chuyên đề'}
              </label>
              <input
                type="text"
                value={problem.category}
                onChange={(e) => onChangeProblem({ ...problem, category: e.target.value })}
                className="w-full px-2 py-1 rounded-[4px] bg-[#080d1a] border border-slate-800 text-slate-100 text-[11px]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-slate-400 mb-1">
                {isEn ? 'Difficulty' : 'Độ khó'}
              </label>
              <select
                value={problem.difficulty}
                onChange={(e) =>
                  onChangeProblem({ ...problem, difficulty: e.target.value as CodingProblem['difficulty'] })
                }
                className="w-full px-2 py-1 rounded-[4px] bg-[#080d1a] border border-slate-800 text-amber-300 text-[11px] font-bold"
              >
                <option value="Easy">Easy / Cơ bản</option>
                <option value="Medium">Medium / Khá</option>
                <option value="Hard">Hard / Chuyên</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[10px] font-mono text-sky-400">
                {isEn ? 'Statement (Supports KaTeX $...$)' : 'Đề bài chi tiết (Hỗ trợ KaTeX $...$)'}
              </label>
              <button
                type="button"
                onClick={() => setShowDescPreview((v) => !v)}
                className="text-[10px] font-mono text-emerald-400 hover:underline cursor-pointer"
              >
                {showDescPreview ? (isEn ? 'Edit raw' : 'Sửa text') : (isEn ? 'Preview KaTeX' : 'Xem KaTeX')}
              </button>
            </div>
            {showDescPreview ? (
              <div className="p-2.5 rounded-[4px] bg-[#080d1a] border border-slate-800 text-xs leading-relaxed">
                <FormattedText text={problem.description} />
              </div>
            ) : (
              <textarea
                rows={4}
                value={problem.description}
                onChange={(e) => onChangeProblem({ ...problem, description: e.target.value })}
                className="w-full p-2 rounded-[4px] bg-[#080d1a] border border-slate-800 text-slate-100 text-[11px] leading-relaxed focus:outline-none focus:border-sky-400"
              />
            )}
          </div>

          <div className="grid grid-cols-1 gap-2">
            <div>
              <label className="block text-[10px] font-mono text-sky-400 mb-1">Input Format</label>
              <textarea
                rows={2}
                value={problem.inputFormat}
                onChange={(e) => onChangeProblem({ ...problem, inputFormat: e.target.value })}
                className="w-full p-2 rounded-[4px] bg-[#080d1a] border border-slate-800 font-mono text-[11px] text-slate-100"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-emerald-400 mb-1">Output Format</label>
              <textarea
                rows={2}
                value={problem.outputFormat}
                onChange={(e) => onChangeProblem({ ...problem, outputFormat: e.target.value })}
                className="w-full p-2 rounded-[4px] bg-[#080d1a] border border-slate-800 font-mono text-[11px] text-emerald-300"
              />
            </div>
          </div>

          {/* Memory & I/O Quick Config */}
          <div className="p-2.5 rounded-[4px] bg-slate-900/90 border border-slate-800 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-mono text-slate-400 mb-1">Memory Limit</label>
                <select
                  value={problem.memoryLimit || '256MB'}
                  onChange={(e) => onChangeProblem({ ...problem, memoryLimit: e.target.value })}
                  className="w-full px-2 py-1 rounded-[4px] bg-[#080d1a] border border-slate-800 font-mono text-[11px] text-cyan-300"
                >
                  <option value="128MB">128MB</option>
                  <option value="256MB">256MB</option>
                  <option value="512MB">512MB</option>
                  <option value="1024MB">1024MB</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-mono text-slate-400 mb-1">I/O Mode</label>
                <select
                  value={problem.ioMode || 'standard'}
                  onChange={(e) => {
                    const mode = e.target.value as ProblemIOMode;
                    onChangeProblem({
                      ...problem,
                      ioMode: mode,
                      inputFileName: mode === 'file' ? problem.inputFileName || 'INPUT.INP' : '',
                      outputFileName: mode === 'file' ? problem.outputFileName || 'OUTPUT.OUT' : ''
                    });
                  }}
                  className="w-full px-2 py-1 rounded-[4px] bg-[#080d1a] border border-slate-800 font-mono text-[11px] text-amber-300"
                >
                  <option value="standard">Stdin / Stdout</option>
                  <option value="file">File (.INP / .OUT)</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FULL TEST CASE CRUD */}
      {subTab === 'tests' && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleAddEmptyTest(true)}
              className="px-2 py-1 rounded-[4px] bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/45 text-sky-300 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>{isEn ? 'Sample Test' : 'Test Mẫu'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleAddEmptyTest(false)}
              className="px-2 py-1 rounded-[4px] bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/45 text-emerald-300 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>{isEn ? 'Hidden Test' : 'Test Ẩn'}</span>
            </button>
            <button
              type="button"
              disabled={isGenerating}
              onClick={() => void handleAutoComputeMissingOutputs()}
              className="ml-auto px-2 py-1 rounded-[4px] bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/45 text-amber-300 text-[10px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
              title={isEn ? 'Run current code to fill expected outputs' : 'Chạy Code đang mở để tự tính Output chuẩn cho toàn bộ test'}
            >
              {isGenerating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
              <span>{isEn ? 'Auto-Output' : 'Tự tính Output'}</span>
            </button>
          </div>

          <div className="space-y-2">
            {allCases.map((tc, idx) => (
              <div
                key={tc.id}
                className="p-2.5 rounded-[4px] bg-slate-900/90 border border-slate-800 space-y-2"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5 text-[10px] font-mono">
                    <span className="font-bold text-white">#{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => handleToggleSampleBucket(tc)}
                      className={`px-1.5 py-0.5 rounded-[3px] border cursor-pointer ${
                        tc.isSample
                          ? 'bg-sky-500/15 border-sky-400/40 text-sky-300'
                          : 'bg-cyan-500/15 border-cyan-400/40 text-cyan-300'
                      }`}
                      title="Bấm để chuyển giữa Test Mẫu / Test Ẩn"
                    >
                      {tc.isSample ? 'Mẫu' : 'Ẩn'}
                    </button>
                    <select
                      value={tc.difficulty || 'Trung bình'}
                      onChange={(e) =>
                        handleUpdateTest(tc.id, { difficulty: e.target.value as TestDifficultyTier })
                      }
                      className="px-1 py-0.5 rounded-[3px] bg-[#080d1a] border border-slate-800 text-amber-300 text-[10px]"
                    >
                      <option value="Cơ bản">Cơ bản</option>
                      <option value="Trung bình">Trung bình</option>
                      <option value="Nâng cao">Nâng cao</option>
                      <option value="Thử thách">Thử thách</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-1">
                    {onLoadIntoInput && (
                      <button
                        type="button"
                        onClick={() => onLoadIntoInput(tc.input)}
                        className="px-1.5 py-0.5 rounded-[3px] bg-[#080d1a] hover:bg-slate-800 border border-slate-800 text-sky-400 text-[10px] cursor-pointer"
                        title="Nạp Input vào Stdin"
                      >
                        <Play className="w-2.5 h-2.5 inline mr-0.5" />
                        Nạp
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleCloneTest(tc)}
                      className="p-1 rounded-[3px] text-slate-400 hover:text-amber-300 cursor-pointer"
                      title="Nhân bản test"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveTest(tc.id)}
                      className="p-1 rounded-[3px] text-slate-400 hover:text-rose-400 cursor-pointer"
                      title="Xóa test"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <div className="text-[9px] font-mono text-amber-400 mb-0.5">INPUT</div>
                    <textarea
                      rows={2}
                      value={tc.input}
                      onChange={(e) => handleUpdateTest(tc.id, { input: e.target.value })}
                      className="w-full p-1.5 rounded-[3px] bg-[#080d1a] border border-slate-800 font-mono text-[10px] text-slate-100"
                    />
                  </div>
                  <div>
                    <div className="text-[9px] font-mono text-emerald-400 mb-0.5">EXPECTED OUTPUT</div>
                    <textarea
                      rows={2}
                      value={tc.expectedOutput}
                      onChange={(e) => handleUpdateTest(tc.id, { expectedOutput: e.target.value })}
                      className="w-full p-1.5 rounded-[3px] bg-[#080d1a] border border-slate-800 font-mono text-[10px] text-emerald-300"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: BATCH RANDOM TEST GENERATOR + ORACLE RUNNER */}
      {subTab === 'generator' && (
        <div className="space-y-3 p-2.5 rounded-[4px] bg-slate-900/90 border border-slate-800">
          <div className="text-[11px] font-bold text-emerald-400 flex items-center gap-1.5">
            <Shuffle className="w-3.5 h-3.5" />
            <span>{isEn ? 'Competitive Programming Batch Test Generator' : 'Máy Sinh Bộ Test Ngẫu Nhiên Chuẩn Tin Học'}</span>
          </div>

          <div>
            <label className="block text-[10px] font-mono text-sky-400 mb-1">
              {isEn ? 'Input Pattern' : 'Mẫu cấu trúc dữ liệu Input:'}
            </label>
            <select
              value={pattern}
              onChange={(e) => setPattern(e.target.value as RandomGeneratorPattern)}
              className="w-full px-2.5 py-1.5 rounded-[4px] bg-[#080d1a] border border-slate-800 text-xs font-mono text-slate-100"
            >
              {PATTERN_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {isEn ? opt.labelEn : opt.labelVi}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[10px] font-mono text-slate-400 mb-1">Số lượng test</label>
              <input
                type="number"
                min={1}
                max={25}
                value={genCount}
                onChange={(e) => setGenCount(Number(e.target.value))}
                className="w-full px-2 py-1 rounded-[4px] bg-[#080d1a] border border-slate-800 font-mono text-xs text-amber-300"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-slate-400 mb-1">Min N</label>
              <input
                type="number"
                value={minN}
                onChange={(e) => setMinN(Number(e.target.value))}
                className="w-full px-2 py-1 rounded-[4px] bg-[#080d1a] border border-slate-800 font-mono text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-slate-400 mb-1">Max N</label>
              <input
                type="number"
                value={maxN}
                onChange={(e) => setMaxN(Number(e.target.value))}
                className="w-full px-2 py-1 rounded-[4px] bg-[#080d1a] border border-slate-800 font-mono text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-mono text-slate-400 mb-1">Giá trị nhỏ nhất (Min Val)</label>
              <input
                type="number"
                value={minVal}
                onChange={(e) => setMinVal(Number(e.target.value))}
                className="w-full px-2 py-1 rounded-[4px] bg-[#080d1a] border border-slate-800 font-mono text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-slate-400 mb-1">Giá trị lớn nhất (Max Val)</label>
              <input
                type="number"
                value={maxVal}
                onChange={(e) => setMaxVal(Number(e.target.value))}
                className="w-full px-2 py-1 rounded-[4px] bg-[#080d1a] border border-slate-800 font-mono text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-mono text-slate-400 mb-1">Phân loại Test</label>
              <select
                value={targetBucket}
                onChange={(e) => setTargetBucket(e.target.value as 'hidden' | 'sample')}
                className="w-full px-2 py-1 rounded-[4px] bg-[#080d1a] border border-slate-800 text-xs font-mono text-sky-400"
              >
                <option value="hidden">Test Ẩn (Chấm điểm)</option>
                <option value="sample">Test Mẫu (Hiển thị)</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-mono text-slate-400 mb-1">Cấp độ Test</label>
              <select
                value={genTier}
                onChange={(e) => setGenTier(e.target.value as TestDifficultyTier)}
                className="w-full px-2 py-1 rounded-[4px] bg-[#080d1a] border border-slate-800 text-xs font-mono text-amber-300"
              >
                <option value="Cơ bản">Cơ bản</option>
                <option value="Trung bình">Trung bình</option>
                <option value="Nâng cao">Nâng cao</option>
                <option value="Thử thách">Thử thách</option>
              </select>
            </div>
          </div>

          <div className="pt-1 border-t border-slate-800 space-y-2">
            <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-100 cursor-pointer">
              <input
                type="checkbox"
                checked={useCurrentEditorAsOracle}
                onChange={(e) => setUseCurrentEditorAsOracle(e.target.checked)}
                className="accent-sky-400"
              />
              <span>
                {isEn
                  ? `Use current Editor code (${activeEditorLang.toUpperCase()}) to auto-compute Outputs`
                  : `Dùng code đang mở ở Editor (${activeEditorLang.toUpperCase()}) tự tính Output`}
              </span>
            </label>

            {!useCurrentEditorAsOracle && (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1">
                  {(['cpp', 'python'] as const).map((lg) => (
                    <button
                      key={lg}
                      type="button"
                      onClick={() => setOracleLang(lg)}
                      className={`px-2 py-0.5 rounded-[3px] text-[10px] font-mono border cursor-pointer ${
                        oracleLang === lg
                          ? 'bg-sky-400 text-slate-950 border-sky-400 font-bold'
                          : 'bg-[#080d1a] text-slate-400 border-slate-800'
                      }`}
                    >
                      {lg === 'cpp' ? 'C++' : 'Python'}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={4}
                  value={oracleCode}
                  onChange={(e) => setOracleCode(e.target.value)}
                  placeholder="Dán code AC chuẩn để chạy tính Output cho hàng loạt test sinh ra..."
                  className="w-full p-2 rounded-[4px] bg-[#080d1a] border border-slate-800 font-mono text-[10px] text-slate-100"
                />
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={isGenerating}
            onClick={() => void handleBatchGenerate()}
            className="w-full py-2 px-3 rounded-[4px] bg-gradient-to-r from-sky-500 to-emerald-500 hover:brightness-110 disabled:opacity-50 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {isGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
            <span>
              {isGenerating
                ? isEn ? 'Generating...' : 'Đang sinh test...'
                : isEn ? `Generate ${genCount} Tests` : `Sinh Ngay ${genCount} Test Cases`}
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
