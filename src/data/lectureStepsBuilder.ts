import {
  CSLesson,
  CSLevel,
  CurriculumTrack,
  LectureStep,
  LectureStepFormulaSection,
  LectureStepMCQ,
  LectureStepMiniEssay,
  MathLecture,
  PhysicsLesson,
  SpecializedTier
} from '../types';
import { PHYSICS_CUSTOM_LECTURE_STEPS } from './physicsLectureSteps';
import { PHYSICS_CUSTOM_LECTURE_STEPS_9_10 } from './physicsLectureSteps9_10';
import { PHYSICS_CUSTOM_LECTURE_STEPS_11 } from './physicsLectureSteps11';
import { PHYSICS_CUSTOM_LECTURE_STEPS_12 } from './physicsLectureSteps12';
import { PHYSICS_CUSTOM_LECTURE_STEPS_PRO } from './physicsLectureStepsPro';
import { CS_CUSTOM_LECTURE_STEPS } from './csLectureSteps';
import { MATH_CUSTOM_LECTURE_STEPS_CORE } from './mathLectureStepsCore';
import { MATH_CUSTOM_LECTURE_STEPS_CORE2 } from './mathLectureStepsCore2';
import { MATH_CUSTOM_LECTURE_STEPS_CORE3 } from './mathLectureStepsCore3';
import { MATH_CUSTOM_LECTURE_STEPS_9A } from './mathLectureSteps9A';
import { MATH_CUSTOM_LECTURE_STEPS_9B } from './mathLectureSteps9B';
import { MATH_CUSTOM_LECTURE_STEPS_10 } from './mathLectureSteps10';
import { MATH_CUSTOM_LECTURE_STEPS_11A } from './mathLectureSteps11A';
import { MATH_CUSTOM_LECTURE_STEPS_11B } from './mathLectureSteps11B';
import { MATH_CUSTOM_LECTURE_STEPS_12 } from './mathLectureSteps12';
import { MATH_CUSTOM_LECTURE_STEPS_PRO } from './mathLectureStepsPro';
import { MATH_CUSTOM_LECTURE_STEPS_MIDDLE_6_ALL } from './mathLectureStepsMiddle6';
import { MATH_CUSTOM_LECTURE_STEPS_MIDDLE_7_ALL } from './mathLectureStepsMiddle7';
import { MATH_CUSTOM_LECTURE_STEPS_MIDDLE_8_ALL } from './mathLectureStepsMiddle8';
import { enrichLectureStepWithConceptsAndAnnotations } from './lectureConceptAnnotations';

const ALL_PHYSICS_CUSTOM_STEPS: Record<string, LectureStep[]> = {
  ...PHYSICS_CUSTOM_LECTURE_STEPS,
  ...PHYSICS_CUSTOM_LECTURE_STEPS_9_10,
  ...PHYSICS_CUSTOM_LECTURE_STEPS_11,
  ...PHYSICS_CUSTOM_LECTURE_STEPS_12,
  ...PHYSICS_CUSTOM_LECTURE_STEPS_PRO
};

const ALL_MATH_CUSTOM_STEPS: Record<string, LectureStep[]> = {
  ...MATH_CUSTOM_LECTURE_STEPS_MIDDLE_6_ALL,
  ...MATH_CUSTOM_LECTURE_STEPS_MIDDLE_7_ALL,
  ...MATH_CUSTOM_LECTURE_STEPS_MIDDLE_8_ALL,
  ...MATH_CUSTOM_LECTURE_STEPS_CORE,
  ...MATH_CUSTOM_LECTURE_STEPS_CORE2,
  ...MATH_CUSTOM_LECTURE_STEPS_CORE3,
  ...MATH_CUSTOM_LECTURE_STEPS_9A,
  ...MATH_CUSTOM_LECTURE_STEPS_9B,
  ...MATH_CUSTOM_LECTURE_STEPS_10,
  ...MATH_CUSTOM_LECTURE_STEPS_11A,
  ...MATH_CUSTOM_LECTURE_STEPS_11B,
  ...MATH_CUSTOM_LECTURE_STEPS_12,
  ...MATH_CUSTOM_LECTURE_STEPS_PRO
};

interface PedagogicalContext {
  track?: CurriculumTrack;
  tier?: SpecializedTier;
  grade?: string;
  csLevel?: CSLevel;
}

// ============================================================================
// SHARED HELPERS FOR EXTRACTING FORMULAS, CONCEPTS & BUILDING STEP QUIZZES
// ============================================================================

function isTrivialConventionOrLabel(tex: string): boolean {
  const cleaned = tex.replace(/\s+/g, ' ').trim();
  const hasRelation = /(=|\\neq|\\ne|\\approx|\\equiv|<|>|\\le|\\ge|\\iff|\\implies|\\Leftrightarrow|\\Rightarrow|\\perp|\\parallel)/.test(cleaned);

  // Comma-separated segment/variable naming conventions like "AC = b, AB = c" or "AH = h" or "BH = c', CH = b'"
  const assignParts = cleaned.split(/\s*,\s*/);
  if (
    assignParts.length > 0 &&
    assignParts.every((p) => /^[A-Z]{1,3}'?(?:_[A-Za-z0-9]+)?\s*=\s*[a-zA-Z0-9']+(?:'|_[a-zA-Z0-9{}]+)?$/.test(p))
  ) {
    return true;
  }

  // Simple numeric assignments like "N = 0", "x = 1", "k = 0"
  if (/^[a-zA-Z]'?(?:_[a-zA-Z0-9]+)?\s*=\s*-?\d+(?:[.,]\d+)?$/.test(cleaned)) return true;

  // Simple domain bounds like "x > 0", "a \neq 0", "n \ge 2", "B > 0"
  if (/^[a-zA-Z]'?(?:_[a-zA-Z0-9]+)?\s*(?:<|>|\\le|\\ge|\\neq|\\ne)\s*-?\d+(?:[.,]\d+)?$/.test(cleaned)) return true;

  // Pure set notation / membership without an equation, e.g., "D = R", "k \in \mathbb{N}^*", "a, b \in R", "c \in [0, N-1]"
  if (/^[A-Za-z0-9',\s.\\]*(?:=|\\in)\s*(?:(\\mathbb\{)?[RNZQ](\})?(\^\*)?|\[[^\]]+\]|\([^)]+\))$/.test(cleaned)) return true;

  if (!hasRelation) {
    // Pure geometric/point/tuple/interval notation: \triangle ABC, \angle AOB, M(x_0; y_0), (O_1; R_1), [a; b), (-\infty; -d/c), (u_n), (\alpha), S[l_1..r_1]
    if (/^\\?(triangle|Delta|angle|widehat|square|overrightarrow|vec|overset)\b/.test(cleaned)) return true;
    if (/^[A-Za-z][A-Za-z0-9'_]*(?:\([^)]+\)|\[[^\]]+\])$/.test(cleaned) && !cleaned.includes('O(')) return true;
    if (/^[\[(][^)\]]+[)\]]$/.test(cleaned)) return true;
    if (/^(\[[a-z0-9_]+;\s*[a-z0-9_]+\)\s*,?\s*)+(\\dots)?$/i.test(cleaned)) return true;

    // Standalone numbers, powers, or angles like "180^\circ", "2\pi", "10^9", "10^{12}", "\frac{0}{0}", "9 \cdot 10^{18}"
    if (/^-?(?:\d+(?:[.,]\d+)?(?:\s*\\cdot\s*)?)*\d*(?:\^\{?[-+]?\d+\}?|\\circ|\\pi|\\frac\{[01]\}\{[02]\})+(?:\^\\circ)?$/.test(cleaned)) return true;
    if (/^\\frac\{\\lambda\}\{\d+\}$/.test(cleaned)) return true;

    // Single symbols, Greek letters, subscripts, simple powers, or comma lists of variables/indices
    const listParts = cleaned.split(/\s*,\s*/);
    if (
      listParts.every((p) =>
        /^(?:\\(?:alpha|beta|gamma|delta|Delta|varepsilon|epsilon|zeta|eta|theta|iota|kappa|lambda|mu|nu|xi|pi|rho|sigma|tau|phi|varphi|chi|psi|omega|Omega|dots|ldots)|[A-Za-z0-9]+)(?:'|_(?:\{[^{}]+\}|[A-Za-z0-9]+)|\^(?:\{[^{}]+\}|[A-Za-z0-9]+))*$/.test(
          p
        )
      )
    ) {
      return true;
    }

    // Bare SI units like "\text{kg}\cdot\text{m/s}", "\text{N}\cdot\text{m}"
    if (/^(?:\\text\{[^}]+\}|\\cdot|\/|\s)+$/.test(cleaned)) return true;

    // Bare single radical/fraction/exponent placeholders like "\sqrt{A}", "\frac{1}{\sqrt{A}}", "{}^A_Z X", "M \in (P)"
    if (/^\\(sqrt|frac)\{[A-Z0-9\\{}]+\}$/.test(cleaned) || /^(\{\})?\^[A-Z]_[A-Z]\s+[A-Z]$/.test(cleaned)) return true;
    if (/\\(in|notin|subset|not\\subset)\b/.test(cleaned)) return true;
  }

  return false;
}

function extractInlineFormulas(text: string): string[] {
  const found: string[] = [];
  const regex = /\$([^$]+)\$/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const candidate = match[1].trim();
    if (
      candidate.length >= 4 &&
      candidate.length <= 140 &&
      (/[=<>+\-*/]|\\(frac|sqrt|sum|prod|int|lim|sin|cos|tan|cot|log|ln|vec|widehat|perp|parallel|approx|equiv|neq|ne|le|ge|iff|implies|Rightarrow|Leftrightarrow)/.test(candidate) ||
        candidate.includes('O(')) &&
      !isTrivialConventionOrLabel(candidate) &&
      !found.includes(candidate)
    ) {
      found.push(candidate);
    }
  }
  return found;
}

function stripLeadingNumber(title: string): string {
  return title.replace(/^\d+[\.\)]\s*/, '').trim();
}

function safeTruncateOutsideMath(text: string, maxLen: number): string {
  if (!text || text.length <= maxLen) return text;
  let inInlineMath = false;
  let inDisplayMath = false;
  let lastOpeningDollar = -1;
  let lastSafeCut = -1;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '$' && text[i - 1] !== '\\') {
      if (text[i + 1] === '$') {
        if (!inDisplayMath && !inInlineMath) {
          inDisplayMath = true;
          lastOpeningDollar = i;
        } else if (inDisplayMath) {
          inDisplayMath = false;
          lastOpeningDollar = -1;
        }
        i++;
        continue;
      }
      if (!inDisplayMath) {
        if (!inInlineMath) {
          inInlineMath = true;
          lastOpeningDollar = i;
        } else {
          inInlineMath = false;
          lastOpeningDollar = -1;
        }
      }
    }
    const inMath = inInlineMath || inDisplayMath;
    if (!inMath && (ch === ' ' || ch === '\n' || ch === ',' || ch === ';')) {
      if (i <= maxLen) {
        lastSafeCut = i;
      }
    }
    if (i >= maxLen && !inMath) {
      return text.slice(0, lastSafeCut > 12 ? lastSafeCut : i).trim();
    }
  }

  let out = '';
  if (lastOpeningDollar >= 0 && lastOpeningDollar <= maxLen) {
    out = text.slice(0, lastOpeningDollar).trim().replace(/[:,\s]+$/, '');
  } else {
    out = text.slice(0, lastSafeCut > 12 ? lastSafeCut : maxLen).trim();
  }
  // Final safety guard: ensure no unbalanced $ remains
  let count = 0;
  let lastDollar = -1;
  for (let i = 0; i < out.length; i++) {
    if (out[i] === '$' && out[i - 1] !== '\\') {
      count++;
      lastDollar = i;
    }
  }
  if (count % 2 === 1 && lastDollar >= 0) {
    out = out.slice(0, lastDollar).trim().replace(/[:,\s]+$/, '');
  }
  return out;
}

function extractFirstSentenceOutsideMath(text: string, maxLen = 95): string {
  if (!text) return '';
  let inInlineMath = false;
  let inDisplayMath = false;
  let endIdx = text.length;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '$' && text[i - 1] !== '\\') {
      if (text[i + 1] === '$') {
        if (!inInlineMath) inDisplayMath = !inDisplayMath;
        i++;
        continue;
      }
      if (!inDisplayMath) inInlineMath = !inInlineMath;
      continue;
    }
    if (!inInlineMath && !inDisplayMath) {
      if (ch === '\n' || ch === '!' || ch === '?') {
        endIdx = i;
        break;
      }
      if (ch === '.' && i > 4) {
        const next = text[i + 1];
        if (!next || /\s/.test(next)) {
          endIdx = i;
          break;
        }
      }
    }
  }

  return safeTruncateOutsideMath(text.slice(0, endIdx).trim(), maxLen);
}

function splitHeaderBeforeColonOutsideMath(text: string): string | null {
  let inMath = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '$' && text[i - 1] !== '\\') {
      inMath = !inMath;
      continue;
    }
    if (!inMath && ch === ':') {
      const header = text.slice(0, i).replace(/\*\*/g, '').trim();
      let dollarCount = 0;
      for (let j = 0; j < header.length; j++) {
        if (header[j] === '$' && header[j - 1] !== '\\') dollarCount++;
      }
      return dollarCount % 2 === 0 ? header : null;
    }
  }
  return null;
}

function buildVariablesNote(
  subject: 'math' | 'physics' | 'chemistry' | 'biology' | 'cs',
  formula: string | undefined,
  extraContext: string,
  commonTrap?: string,
  ctx?: PedagogicalContext
): string {
  const lines: string[] = [];
  const isChuyen = ctx?.track === 'chuyen';
  const gradeText = ctx?.grade || '';

  if (subject === 'math') {
    if (isChuyen) {
      lines.push(
        '• Thiết lập chặt chẽ miền xác định, điều kiện đẳng thức hoặc giả thiết tham số ngay từ đầu; kiểm tra biến đổi có tương đương hoàn toàn hay chỉ là hệ quả.'
      );
      if (formula && /[a-zA-Z]/.test(formula)) {
        lines.push(
          '• Biện luận đầy đủ các trường hợp suy biến (hệ số bậc cao bằng $0$, trường hợp biên) và kiểm tra dấu bằng khi đánh giá cực trị.'
        );
      }
    } else if (gradeText.includes('6') || gradeText.includes('7') || gradeText.includes('8')) {
      lines.push('• Đọc kỹ đề bài xem bài cho đại lượng nào, hỏi đại lượng nào; gạch chân các từ khóa quan trọng (như "nhiều nhất", "chia đều", "tỉ lệ thuận/nghịch", "song song", "vuông tại...").');
      if (formula && /[a-zA-Z]/.test(formula)) {
        lines.push('• Thử thay một con số nhỏ thật dễ (ví dụ $x = 1, 2$) để hiểu ngay ý nghĩa công thức trước khi tính toán với số lớn hoặc phân số.');
      }
    } else if (gradeText.includes('9')) {
      lines.push('• Nhớ đặt điều kiện có nghĩa trước khi giải (mẫu thức $\\ne 0$, biểu thức trong căn bậc hai $\\ge 0$, ẩn biểu diễn độ dài/số lượng $> 0$).');
      if (formula && /[a-zA-Z]/.test(formula)) {
        lines.push('• Phân biệt rõ ẩn cần tìm ($x, y$) và hệ số đã cho; thử thay lại nghiệm vào phương trình ban đầu để chắc chắn không sai dấu.');
      }
    } else {
      lines.push('• Đặt điều kiện xác định rõ ràng (mẫu số $\\ne 0$, trong căn $\\ge 0$, biểu thức logarit $> 0$) trước khi biến đổi công thức.');
      if (formula && /[a-zA-Z]/.test(formula)) {
        lines.push('• Phân biệt biến số ($x, t$) với tham số ($m, a$); nếu tham số đi cùng bậc cao nhất nhớ xét riêng trường hợp hệ số đó bằng $0$.');
      }
    }
  } else if (subject === 'physics') {
    if (isChuyen) {
      lines.push('• Quy đổi đồng nhất toàn bộ đại lượng về hệ SI; xác định rõ hệ quy chiếu (quán tính hay phi quán tính) và phương trình liên kết trước khi chiếu vectơ.');
      lines.push('• Kiểm tra thứ nguyên của biểu thức kết quả và xét các trường hợp giới hạn đặc biệt để tự kiểm chứng đáp án.');
    } else if (gradeText.includes('6') || gradeText.includes('7') || gradeText.includes('8')) {
      lines.push('• Bước đầu tiên khi làm bài Lí THCS: Tóm tắt đề bài ra nháp và đổi về đơn vị quen thuộc ($\\text{km/h} \\div 3{,}6 \\to \\text{m/s}$, $\\text{cm} \\div 100 \\to \\text{m}$, $\\text{g} \\div 1000 \\to \\text{kg}$, $\\text{phút} \\times 60 \\to \\text{s}$).');
      lines.push('• Hình dung hiện tượng bằng ví dụ ngoài đời thật (đẩy cánh cửa, bập bênh, soi gương, thuyền nổi trên nước) rồi mới bấm máy tính.');
    } else {
      lines.push('• Đổi các số liệu đề bài về đơn vị chuẩn trước khi thay số (ví dụ: $\\text{cm} \\to \\text{m}$, $\\text{g} \\to \\text{kg}$, $\\text{phút/giờ} \\to \\text{s}$, $\\text{km/h} \\div 3{,}6 \\to \\text{m/s}$).');
      lines.push('• Chú ý dấu cộng/trừ theo chiều dương đã chọn: vật đi ngược chiều dương thì vận tốc mang dấu âm, vật tỏa nhiệt hoặc sinh công cần xét đúng quy ước.');
    }
  } else if (subject === 'chemistry') {
    lines.push('• Kiểm tra cân bằng phương trình hóa học, điều kiện nhiệt độ/xúc tác và bảo toàn electron / bảo toàn nguyên tố trước khi thế mol.');
    lines.push('• Chú ý điều kiện đo thể tích khí ($24{,}79\\text{ L/mol}$ ở đkc CT 2018 hoặc $22{,}4\\text{ L/mol}$ ở đktc CT 2006) và chất dư – chất hết.');
  } else if (subject === 'biology') {
    lines.push('• Đọc kỹ đối tượng (tế bào $2n$, giao tử $n$, gen/mRNA chiều $3\'\\to 5\'$ hay $5\'\\to 3\'$, quần thể ngẫu phối hay tự thụ) trước khi áp dụng công thức.');
    lines.push('• Đổi đồng nhất đơn vị chiều dài DNA ($1\\text{ }\\mu\\text{m} = 10^4\\text{ \\AA} = 10^3\\text{ nm}$) và kiểm tra điều kiện cân bằng Hardy–Weinberg.');
  } else {
    if (ctx?.csLevel === 'Cơ bản') {
      lines.push('• Đọc kỹ kiểu dữ liệu và giới hạn đầu vào: nếu tích hoặc tổng có thể vượt $2\\cdot 10^9$ hãy dùng `long long` (C++) hoặc số nguyên chuẩn trong Python.');
      lines.push('• Thử chạy tay với các bộ test nhỏ nhất ($N = 0$, $N = 1$, mảng toàn số bằng nhau) để chắc chắn vòng lặp không bị tràn chỉ số.');
    } else {
      lines.push('• Đánh giá giới hạn $N$ và giá trị lớn nhất của biến trung gian (dùng `long long` trong C++ nếu vượt $2\\cdot 10^9$ hoặc lấy modulo đúng bước).');
      lines.push('• Kiểm tra các trường hợp biên: $N = 0$, $N = 1$, mảng toàn số âm, phần tử trùng nhau hoặc đồ thị không liên thông.');
    }
  }

  if (commonTrap) {
    lines.push(`• Lưu ý hay sai: ${commonTrap}`);
  } else if (extraContext && extraContext.length < 180) {
    lines.push(`• Trọng tâm cần nhớ: ${extraContext}`);
  }

  return lines.join('\n');
}

function createFlashcardMCQ(
  id: string,
  card: { front: string; back: string; tip?: string },
  otherCards: { front: string; back: string }[],
  subject: 'math' | 'physics' | 'chemistry' | 'biology' | 'cs'
): LectureStepMCQ {
  const distractorPool: string[] = [];
  for (const oc of otherCards) {
    if (oc.back !== card.back && oc.back.length <= 160) {
      distractorPool.push(oc.back);
    }
  }
  const genericPool =
    subject === 'math'
      ? [
          'Chỉ đúng khi hàm số là hằng số trên toàn tập xác định $\\mathbb{R}$.',
          'Không thể xác định nếu chưa biết giá trị cụ thể của mọi tham số tự do.',
          'Luôn đổi dấu khi lấy đạo hàm cấp hai tại mọi điểm thuộc miền xác định.'
        ]
      : subject === 'physics'
      ? [
          'Chỉ áp dụng khi hệ đứng yên hoàn toàn trong chân không tuyệt đối.',
          'Đại lượng này luôn tỉ lệ nghịch với thời gian và không phụ thuộc vào môi trường.',
          'Giá trị luôn bằng $0$ tại mọi thời điểm trong suốt quá trình biến đổi.'
        ]
      : subject === 'chemistry'
      ? [
          'Chỉ xảy ra ở nhiệt độ $0\\text{ K}$ và không phụ thuộc nồng độ chất tham gia.',
          'Tổng khối lượng sản phẩm luôn lớn hơn gấp đôi tổng khối lượng chất ban đầu.',
          'Xúc tác làm thay đổi hằng số cân bằng $K_C$ theo chiều thuận vô hạn.'
        ]
      : subject === 'biology'
      ? [
          'Chỉ xuất hiện ở sinh vật nhân sơ và không có mặt ở tế bào nhân thực.',
          'Quá trình diễn ra hoàn toàn ngẫu nhiên không tuân theo nguyên tắc bổ sung.',
          'Bộ nhiễm sắc thể sau nguyên phân luôn giảm một nửa so với tế bào mẹ.'
        ]
      : [
          'Thuật toán luôn chạy với độ phức tạp $O(N^3)$ nên không dùng được cho $N > 100$.',
          'Chỉ hoạt động đúng khi dữ liệu đầu vào đã được sắp xếp giảm dần nghiêm ngặt.',
          'Bắt buộc phải cấp phát bộ nhớ $O(N^2)$ nên sẽ bị tràn bộ nhớ.'
        ];

  const optionsRaw = [card.back];
  for (const d of [...distractorPool, ...genericPool]) {
    if (optionsRaw.length >= 4) break;
    if (!optionsRaw.includes(d)) optionsRaw.push(d);
  }

  // Deterministic rotation so correctIndex isn't always 0
  const shift = id.split('').reduce((s, ch) => s + ch.charCodeAt(0), 0) % 4;
  const labels = ['A.', 'B.', 'C.', 'D.'];
  const rotated = optionsRaw.map((_, i) => optionsRaw[(i + (4 - shift)) % 4]);
  const correctIndex = rotated.indexOf(card.back);

  return {
    id,
    question: `Kiểm tra khái niệm: ${card.front}`,
    options: rotated.map((txt, idx) => `${labels[idx]} ${txt}`),
    correctIndex: correctIndex >= 0 ? correctIndex : 0,
    explanation: `${card.back}${card.tip ? ` (Mẹo ghi nhớ: ${card.tip})` : ''}`
  };
}

function buildFormulaCheckMCQ(
  id: string,
  stepTitle: string,
  formula: string | undefined,
  otherFormulas: string[],
  subject: 'math' | 'physics' | 'chemistry' | 'biology' | 'cs',
  keyTakeaway?: string
): LectureStepMCQ {
  const cleanTitle = stripLeadingNumber(stepTitle);
  const seed = id.split('').reduce((s, c) => s + c.charCodeAt(0), 0);

  if (formula && formula.trim().length > 0 && !formula.includes('\\text{')) {
    const wrappedTrue = `$${formula}$`;
    const candidates: string[] = [];
    for (const f of otherFormulas) {
      const wrapped = `$${f}$`;
      if (wrapped !== wrappedTrue && !candidates.includes(wrapped)) {
        candidates.push(wrapped);
      }
    }

    // Add realistic domain variations as fallback distractors
    const variations = [
      formula.includes('+') ? `$${formula.replace('+', '-')}$` : `$${formula} + 1$`,
      formula.includes('\\frac')
        ? `$${formula.replace('\\frac', '\\frac{1}{2}\\cdot\\frac')}$`
        : `$${formula.replace('=', '\\neq ')}$`,
      subject === 'physics'
        ? 'Hệ thức không tồn tại trong hệ đơn vị chuẩn SI'
        : subject === 'chemistry'
        ? 'Không tuân theo định luật bảo toàn khối lượng và bảo toàn electron'
        : subject === 'biology'
        ? 'Không tuân theo nguyên tắc bổ sung sinh học'
        : subject === 'cs'
        ? '$\\mathcal{O}(N^3)$ (Vét cạn 3 vòng lặp lồng nhau)'
        : 'Không có hệ thức liên hệ xác định trong miền thực'
    ];

    const opts = [wrappedTrue];
    for (const c of [...candidates, ...variations]) {
      if (opts.length >= 4) break;
      if (!opts.includes(c)) opts.push(c);
    }
    while (opts.length < 4) {
      opts.push(`Phương án khác (${opts.length + 1})`);
    }

    const correctPos = seed % 4;
    const arranged = [...opts];
    [arranged[0], arranged[correctPos]] = [arranged[correctPos], arranged[0]];
    const labels = ['A.', 'B.', 'C.', 'D.'];

    return {
      id,
      question: `Hệ thức / công thức trọng tâm nào sau đây mô tả đúng nội dung "${cleanTitle}"?`,
      options: arranged.map((o, i) => `${labels[i]} ${o}`),
      correctIndex: correctPos,
      explanation: `Hệ thức chuẩn cho phần "${cleanTitle}" là $${formula}$.${
        keyTakeaway ? ` Lưu ý: ${keyTakeaway}` : ''
      }`
    };
  }

  // Fallback conceptual accuracy MCQ when no symbolic formula is isolated
  const trueStmt =
    keyTakeaway ||
    `Phải kiểm tra đầy đủ điều kiện xác định, đơn vị và các trường hợp biên trước khi kết luận ở phần "${cleanTitle}".`;

  const falseStmts =
    subject === 'math'
      ? [
          'Có thể bỏ qua điều kiện xác định của ẩn và tham số vì kết quả cuối luôn tự triệt tiêu.',
          'Mọi hàm số hoặc phương trình đều có cùng công thức nghiệm bất kể hệ số bậc cao bằng $0$.',
          'Không cần đối chiếu dấu của biểu thức hoặc đạo hàm khi tìm cực trị và tính đơn điệu.'
        ]
      : subject === 'physics'
      ? [
          'Có thể thay trực tiếp mọi đơn vị như $\\text{cm}$, $\\text{g}$, $\\text{phút}$ vào công thức SI mà không cần quy đổi.',
          'Các đại lượng vector như vận tốc, gia tốc, lực luôn luôn cộng đại số bỏ qua phương chiều.',
          'Mọi định luật bảo toàn vẫn giữ nguyên giá trị số ngay cả khi có lực ma sát lớn làm tỏa nhiệt.'
        ]
      : subject === 'chemistry'
      ? [
          'Không cần cân bằng phương trình hóa học hay xét chất dư vì số mol chất đầu luôn bằng nhau.',
          'Chất xúc tác làm dịch chuyển cân bằng hóa học và làm tăng hằng số cân bằng $K_C$.',
          'Mọi chất khí ở mọi nhiệt độ áp suất đều có thể tích mol đúng bằng $22{,}4\\text{ lít}$.'
        ]
      : subject === 'biology'
      ? [
          'Không cần xét chiều mạch khuôn $3\'\\to 5\'$ hay nguyên tắc bổ sung khi phiên mã và dịch mã.',
          'Quần thể tự thụ phấn qua nhiều thế hệ luôn giữ nguyên tỉ lệ dị hợp $Aa$ như ban đầu.',
          'Năng lượng truyền qua các bậc dinh dưỡng trong hệ sinh thái đạt hiệu suất $100\\%$.'
        ]
      : [
          'Không cần ước lượng giới hạn $N$ và giá trị lớn nhất của biến, luôn dùng kiểu `int` và `endl`.',
          'Thuật toán có độ phức tạp $O(N^2)$ luôn chạy dưới $1\\text{ giây}$ với $N = 10^6$.',
          'Không cần kiểm tra các trường hợp biên như $N = 0$, $N = 1$ hay mảng rỗng.'
        ];

  const correctPos = seed % 4;
  const arranged = [falseStmts[0], falseStmts[1], falseStmts[2]];
  arranged.splice(correctPos, 0, trueStmt);
  const labels = ['A.', 'B.', 'C.', 'D.'];

  return {
    id,
    question: `Nhận định nào sau đây là ĐÚNG và quan trọng nhất khi vận dụng nội dung "${cleanTitle}"?`,
    options: arranged.map((o, i) => `${labels[i]} ${o}`),
    correctIndex: correctPos,
    explanation: `Đáp án đúng là ${labels[correctPos].replace('.', '')}: ${trueStmt}`
  };
}

function buildConditionCheckMCQ(
  id: string,
  stepTitle: string,
  conceptText: string,
  subject: 'math' | 'physics' | 'chemistry' | 'biology' | 'cs',
  trap?: string
): LectureStepMCQ {
  const cleanTitle = stripLeadingNumber(stepTitle);
  const seed = id.split('').reduce((s, c) => s + c.charCodeAt(0), 0);
  const correctPos = (seed + 1) % 4;

  const trueAnswer =
    trap ||
    (subject === 'math'
      ? `Luôn rà soát điều kiện xác định, điều kiện tham số ($a \\ne 0$, $\\Delta$) và đối chiếu nghiệm sau khi biến đổi trong "${cleanTitle}".`
      : subject === 'physics'
      ? `Xác định rõ hệ quy chiếu, điều kiện áp dụng định luật và quy đổi chuẩn đơn vị SI trước khi thay số ở phần "${cleanTitle}".`
      : subject === 'chemistry'
      ? `Cân bằng đúng phương trình, kiểm tra điều kiện chuẩn/chất dư và áp dụng bảo toàn electron – nguyên tố cho "${cleanTitle}".`
      : subject === 'biology'
      ? `Kiểm tra đúng chiều mạch khuôn, trạng thái NST ($2n/n$) và điều kiện di truyền học quần thể cho "${cleanTitle}".`
      : `Phân tích kỹ độ phức tạp Big-O theo giới hạn $N$, chọn kiểu dữ liệu tránh tràn số và xử lý test biên cho "${cleanTitle}".`);

  const distractors =
    subject === 'math'
      ? [
          'Thay ngay giá trị gần đúng bằng cảm tính mà không cần đặt điều kiện hay kiểm tra dấu.',
          'Áp dụng công thức cho trường hợp tổng quát ngay cả khi mẫu thức bằng $0$.',
          'Chỉ xét chiều biến thiên tăng dần và bỏ qua các điểm không xác định.'
        ]
      : subject === 'physics'
      ? [
          'Chỉ cần nhớ tên đại lượng mà không cần quan tâm điều kiện lý tưởng hay hệ quy chiếu.',
          'Cộng trực tiếp độ lớn các đại lượng mà không xét góc hợp hay chiều chuyển động.',
          'Luôn giả sử ma sát và lực cản bằng $0$ ngay cả khi đề bài cho hệ số ma sát $\\mu > 0$.'
        ]
      : subject === 'chemistry'
      ? [
          'Bỏ qua bước cân bằng phương trình hóa học và tính thẳng theo khối lượng thô.',
          'Luôn giả sử mọi phản ứng đều đạt hiệu suất $100\\%$ ngay cả với phản ứng thuận nghịch.',
          'Đưa trực tiếp nồng độ chất rắn nguyên chất vào biểu thức tính $K_C$.'
        ]
      : subject === 'biology'
      ? [
          'Cộng trực tiếp số nuclêôtit của một mạch rồi nhân ngẫu nhiên mà không xét $A=T, G=C$.',
          'Luôn dùng công thức quần thể ngẫu phối cho cả quần thể tự thụ phấn.',
          'Bỏ qua giai đoạn nhân đôi DNA ở kì trung gian trước khi phân bào.'
        ]
      : [
          'Viết vòng lặp lồng nhau bất chấp $N = 10^5$ vì máy tính hiện đại luôn chạy kịp $1\\text{ giây}$.',
          'Bỏ qua `ios_base::sync_with_stdio(false)` và dùng `endl` trong vòng lặp $10^5$ lần.',
          'Luôn dùng `int` cho phép nhân $10^9 \\times 10^9$ vì kết quả sẽ tự động mở rộng.'
        ];

  const arranged = [...distractors];
  arranged.splice(correctPos, 0, trueAnswer);
  const labels = ['A.', 'B.', 'C.', 'D.'];

  const shortExcerpt = extractFirstSentenceOutsideMath(conceptText, 95) || cleanTitle;

  return {
    id,
    question: `Khi học và làm bài tập thuộc phần "${cleanTitle}" (${shortExcerpt}...), nguyên tắc bắt buộc nào giúp tránh mất điểm oan?`,
    options: arranged.map((o, i) => `${labels[i]} ${o}`),
    correctIndex: correctPos,
    explanation: `${trueAnswer}`
  };
}

function buildSectionMiniEssay(
  id: string,
  stepTitle: string,
  conceptText: string,
  formula: string | undefined,
  deepDiveText: string,
  subject: 'math' | 'physics' | 'chemistry' | 'biology' | 'cs',
  keyTakeaway?: string
): LectureStepMiniEssay {
  const cleanTitle = stripLeadingNumber(stepTitle);
  const formulaSnippet = formula ? ` và công thức $${formula}$` : '';

  if (subject === 'cs') {
    return {
      id,
      question: `Trong phần "${cleanTitle}", hãy trình bày ngắn gọn (3–5 dòng): (1) Ý tưởng cốt lõi của thuật toán/kỹ thuật này là gì? (2) Độ phức tạp thời gian & bộ nhớ đạt được, và một cạm bẫy cần tránh khi cài đặt?`,
      hint: keyTakeaway || 'Nêu rõ ý tưởng chính, độ phức tạp Big-O và lưu ý tràn số / trường hợp biên.',
      rubricChecklist: [
        'Nêu đúng bản chất tư duy hoặc cơ chế hoạt động của kỹ thuật trong bài.',
        'Chỉ ra được độ phức tạp / giới hạn dữ liệu phù hợp.',
        'Nhắc được ít nhất 1 lưu ý quan trọng khi cài đặt (tràn số, Fast I/O, test biên).'
      ],
      sampleAnswer: `${safeTruncateOutsideMath(conceptText, 260)}\n\nLưu ý cài đặt: ${keyTakeaway || safeTruncateOutsideMath(deepDiveText, 200)}`
    };
  }

  return {
    id,
    question: `Dựa vào kiến thức phần "${cleanTitle}", hãy nêu ngắn gọn (3–5 dòng): (1) Bản chất khái niệm${formulaSnippet}; (2) Điều kiện áp dụng hoặc lỗi sai thường gặp nhất khi làm bài?`,
    hint: keyTakeaway || 'Trình bày ngắn gọn định nghĩa, ý nghĩa các đại lượng và điều kiện áp dụng.',
    rubricChecklist: [
      `Trình bày đúng khái niệm / hệ thức cốt lõi${formula ? ` ($${formula}$)` : ''}.`,
      'Giải thích rõ ý nghĩa các đại lượng hoặc biến số trong công thức.',
      'Nêu đúng điều kiện áp dụng hoặc cạm bẫy cần tránh.'
    ],
    sampleAnswer: `${safeTruncateOutsideMath(conceptText, 260)}${formula ? `\nCông thức trọng tâm: $${formula}$.` : ''}\nLưu ý quan trọng: ${keyTakeaway || safeTruncateOutsideMath(deepDiveText, 200)}`
  };
}

// ============================================================================
// 1. PHYSICS LECTURE STEPS BUILDER
// ============================================================================

export function buildPhysicsLectureSteps(lesson: PhysicsLesson): LectureStep[] {
  const custom = ALL_PHYSICS_CUSTOM_STEPS[lesson.id];
  if (custom && custom.length > 0) {
    return custom.map((st, idx) => {
      const primaryFormula = st.formulaSection?.primaryFormula || st.formulaHighlight || lesson.keyFormulas[idx];
      const conceptSection = st.conceptSection || st.teacherExplanation;
      const deepDiveSection =
        st.deepDiveSection ||
        `${st.teacherExplanation}${st.keyTakeaway ? `\n\n• **Điểm mấu chốt**: ${st.keyTakeaway}` : ''}`;

      const mcqs: LectureStepMCQ[] =
        st.miniQuiz && st.miniQuiz.length >= 2
          ? st.miniQuiz.slice(0, 2)
          : [
              buildFormulaCheckMCQ(
                `${lesson.id}-s${idx}-q1`,
                st.stepTitle,
                primaryFormula,
                lesson.keyFormulas,
                'physics',
                st.keyTakeaway
              ),
              buildConditionCheckMCQ(
                `${lesson.id}-s${idx}-q2`,
                st.stepTitle,
                conceptSection,
                'physics',
                st.keyTakeaway
              )
            ];

      const miniEssay: LectureStepMiniEssay =
        st.miniEssay ||
        buildSectionMiniEssay(
          `${lesson.id}-s${idx}-e1`,
          st.stepTitle,
          conceptSection,
          primaryFormula,
          deepDiveSection,
          'physics',
          st.keyTakeaway
        );

      const isStandardPhys = lesson.track !== 'chuyen';
      const cleanSecTitle = stripLeadingNumber(st.stepTitle);
      const quickIntuition =
        st.quickIntuition ||
        (isStandardPhys
          ? `Hiểu đơn giản phần "${cleanSecTitle}": tập trung xem đại lượng nào thay đổi kéo theo đại lượng nào tăng/giảm, rồi kéo thanh trượt ở mô phỏng 2D/3D bên dưới để thấy tận mắt.`
          : undefined);
      const stepByStepNotes =
        st.stepByStepNotes && st.stepByStepNotes.length > 0
          ? st.stepByStepNotes
          : isStandardPhys
          ? [
              `Bước 1 — Đọc & Đổi đơn vị: Liệt kê các số đề cho và đổi thống nhất về đơn vị chuẩn (m, kg, s, N, V, A).`,
              `Bước 2 — Hình dung & Chọn công thức: Kéo thử mô phỏng 2D/3D để xem hiện tượng, chọn công thức ${primaryFormula ? `$${primaryFormula}$` : 'cốt lõi của phần này'}.`,
              `Bước 3 — Tính & Kiểm tra: Thay số cẩn thận và kiểm tra xem đơn vị, độ lớn kết quả có hợp lý ngoài thực tế không.`
            ]
          : undefined;

      return enrichLectureStepWithConceptsAndAnnotations(
        {
          ...st,
          quickIntuition,
          stepByStepNotes,
          conceptSection,
          formulaSection: st.formulaSection || (primaryFormula ? {
            primaryFormula,
            secondaryFormulas: lesson.keyFormulas.filter((f) => f !== primaryFormula).slice(0, 2),
            variablesNote: buildVariablesNote('physics', primaryFormula, lesson.subtitle, st.keyTakeaway, {
              track: lesson.track,
              tier: lesson.tier,
              grade: lesson.grade
            })
          } : undefined),
          deepDiveSection,
          miniQuiz: mcqs,
          miniEssay
        },
        {
          subject: 'physics',
          lessonTitle: lesson.title,
          grade: lesson.grade,
          keyFormulas: lesson.keyFormulas
        },
        idx
      );
    });
  }

  // Dynamic structured multi-part builder for all other Physics lessons
  const rawSteps: LectureStep[] = [];
  const mcqsPool = lesson.practiceExercises || [];
  const essaysPool = lesson.essayExercises || [];
  let mcqCursor = 0;
  let essayCursor = 0;
  const pedCtx: PedagogicalContext = {
    track: lesson.track,
    tier: lesson.tier,
    grade: lesson.grade
  };

  const takeNextPracticeMCQ = (stepIdx: number, slot: number): LectureStepMCQ | null => {
    if (mcqCursor >= mcqsPool.length) return null;
    const item = mcqsPool[mcqCursor++];
    return {
      id: `${lesson.id}-s${stepIdx}-prac-${slot}`,
      question: item.question,
      options: item.options,
      correctIndex: item.correctIndex,
      explanation: item.explanation
    };
  };

  const takeNextEssay = (stepIdx: number): LectureStepMiniEssay | null => {
    if (essayCursor >= essaysPool.length) return null;
    const item = essaysPool[essayCursor++];
    return {
      id: `${lesson.id}-s${stepIdx}-essay`,
      question: item.question,
      hint: item.hints?.[0],
      rubricChecklist: item.solutionSteps.slice(0, 3),
      sampleAnswer: `${item.solutionSteps.join('\n')}\n→ Kết quả: ${item.finalAnswer}`
    };
  };

  const tierGuidance =
    lesson.tier === 'Cơ bản'
      ? 'Bậc Cơ bản Chuyên (cầu nối từ SGK lên tư duy phân tích hệ nhiều vật / mạch điện)'
      : lesson.tier === 'Chuyên / HSG'
      ? 'Bậc Chuyên / HSG (bài toán tổng hợp nhiều giai đoạn, cực trị vật lí & biện luận chặt)'
      : 'Bậc Nâng cao Chuyên (kỹ thuật biến đổi mô hình và phương trình liên kết)';

  // Part 1..K from theorySections (each section is a dedicated Concept + Formula + Deep Dive part)
  lesson.theorySections.forEach((sec, idx) => {
    const inlineFormulas = extractInlineFormulas(sec.content);
    const primaryFormula = lesson.keyFormulas[idx] || inlineFormulas[0] || lesson.keyFormulas[0];
    const secondaryFormulas = [
      ...inlineFormulas.filter((f) => f !== primaryFormula),
      ...lesson.keyFormulas.filter((f) => f !== primaryFormula && !inlineFormulas.includes(f))
    ].slice(0, 2);

    const sentences = sec.content.split('\n').map((s) => s.trim()).filter(Boolean);
    const cleanHeading = stripLeadingNumber(sec.heading);
    const conceptSection =
      sentences.length > 0
        ? `${sentences.join('\n')}\n\n• **Tóm gọn dễ hiểu (${lesson.grade})**: ${
            lesson.track === 'chuyen'
              ? `Khu Chuyên Lí · ${tierGuidance} (${lesson.grade}).`
              : `Hãy hình dung hiện tượng "${cleanHeading}" bằng ví dụ gần gũi quanh em (trên mô phỏng 2D & 3D ngay dưới đây) trước khi nhớ công thức.`
          }`
        : sec.content;

    const deepDiveSection =
      lesson.track === 'chuyen'
        ? `${sec.content}\n\n**Phân tích Chuyên sâu & Phương pháp giải bài Chuyên**:\n• Xây dựng mô hình vật lí đầy đủ (chọn hệ quy chiếu, phân tích điều kiện biên/ràng buộc hình học hoặc nút mạch) trước khi lập phương trình.\n• Kiểm tra thứ nguyên công thức kết quả và xét trường hợp giới hạn đặc biệt để tự kiểm chứng.`
        : `**Giải thích đơn giản & Cách làm bài ${lesson.grade} từng bước**:\n• **Hiểu bằng trực giác**: ${lesson.description}\n• **Mẹo nhớ đơn vị**: Luôn đổi về đơn vị chuẩn ($\\text{m}, \\text{kg}, \\text{s}, \\text{N}, \\text{V}, \\text{A}$) ngay dòng đầu tiên của bài giải.\n• **Tự kiểm chứng**: Bật mô phỏng 2D/3D ở bên dưới, kéo thử tham số tăng lên hoặc giảm đi để chắc chắn mình hiểu đúng chiều tăng – giảm.`;

    const keyTakeaway =
      lesson.track === 'chuyen'
        ? `Nắm chắc điều kiện giới hạn và cách lập phương trình tổng quát cho mục "${cleanHeading}".`
        : `Hiểu rõ ý nghĩa thực tế từng đại lượng, đổi đúng đơn vị rồi mới thay số vào phần "${cleanHeading}".`;

    const quickIntuition =
      lesson.track !== 'chuyen'
        ? `Trong mục "${cleanHeading}", bạn chỉ cần nắm quy luật tăng/giảm cốt lõi${primaryFormula ? ` qua công thức $${primaryFormula}$` : ''} và thử thay đổi thông số trực tiếp ở khung thí nghiệm 2D/3D ngay dưới.`
        : undefined;

    const stepByStepNotes =
      lesson.track !== 'chuyen'
        ? [
            `Bước 1 — Đọc đề & Tóm tắt: Viết rõ các số liệu đã cho và đổi về cùng hệ đơn vị chuẩn.`,
            `Bước 2 — Nhìn mô phỏng & Chọn công thức: Đối chiếu hiện tượng trên thí nghiệm 2D/3D, viết công thức${primaryFormula ? ` $${primaryFormula}$` : ''}.`,
            `Bước 3 — Thay số & Kết luận: Tính giá trị kèm đơn vị đúng, kiểm tra xem con số có hợp lí thực tế không.`
          ]
        : undefined;

    const q1 =
      takeNextPracticeMCQ(idx, 1) ||
      buildFormulaCheckMCQ(
        `${lesson.id}-s${idx}-q1`,
        sec.heading,
        primaryFormula,
        lesson.keyFormulas,
        'physics',
        keyTakeaway
      );
    const q2 =
      takeNextPracticeMCQ(idx, 2) ||
      buildConditionCheckMCQ(
        `${lesson.id}-s${idx}-q2`,
        sec.heading,
        sec.content,
        'physics'
      );

    const essay =
      takeNextEssay(idx) ||
      buildSectionMiniEssay(
        `${lesson.id}-s${idx}-e1`,
        sec.heading,
        sec.content,
        primaryFormula,
        deepDiveSection,
        'physics',
        keyTakeaway
      );

    rawSteps.push({
      stepTitle: sec.heading,
      stepType: idx === 0 ? 'concept' : 'derivation',
      quickIntuition,
      stepByStepNotes,
      conceptSection,
      formulaSection: {
        primaryFormula,
        secondaryFormulas,
        variablesNote: buildVariablesNote('physics', primaryFormula, lesson.subtitle, undefined, pedCtx)
      },
      deepDiveSection,
      teacherExplanation: sec.content,
      formulaHighlight: primaryFormula,
      workedExample:
        idx === lesson.theorySections.length - 1 && essaysPool[0]
          ? {
              problem: essaysPool[0].question,
              steps: essaysPool[0].solutionSteps,
              answer: essaysPool[0].finalAnswer
            }
          : undefined,
      keyTakeaway,
      miniQuiz: [q1, q2],
      miniEssay: essay
    });
  });

  // Final Part: Experiment & Simulation Verification
  const paramNames = Object.values(lesson.paramBounds)
    .map((b) => `${b.label} (${b.unit})`)
    .join(', ');
  const expIdx = rawSteps.length;
  const expFormula = lesson.keyFormulas[0];
  const safeLessonName = splitHeaderBeforeColonOutsideMath(lesson.title) || lesson.title;
  const expConcept =
    lesson.track === 'chuyen'
      ? `Thí nghiệm mô phỏng 2D & 3D giúp kiểm chứng định lượng các hệ thức và điểm giới hạn trong "${safeLessonName}" bằng cách thay đổi: ${paramNames}.`
      : `Thực hành trên mô phỏng 2D & 3D giúp em trực tiếp nhìn thấy sự thay đổi của bài "${safeLessonName}" khi kéo chỉnh: ${paramNames}.`;
  const expDeepDive =
    lesson.track === 'chuyen'
      ? `• Áp dụng phương pháp **biến kiểm soát**: thay đổi từng tham số một (giữ nguyên các biến còn lại) và bấm **Ghi mẫu đo** để lập bảng đối chiếu với công thức lý thuyết.\n• Bật **Vector**, **Dấu vết quỹ đạo** hoặc **Đồ thị thời gian thực** để kiểm tra dấu hiệu cực trị và giới hạn mô hình.`
      : `• Thử thay đổi **từng thanh trượt một** (giữ nguyên các thông số còn lại) rồi bấm **Ghi mẫu đo** để quan sát trực quan đại lượng tăng hay giảm.\n• Bật **Vector** hoặc **Đồ thị** ngay trên màn hình thí nghiệm để hiểu vì sao công thức lại có dạng như vậy.`;

  rawSteps.push({
    stepTitle: `${expIdx + 1}. Thực hành Kiểm chứng trên Thí nghiệm 2D & Mô hình 3D`,
    stepType: 'experiment',
    conceptSection: expConcept,
    formulaSection: expFormula
      ? {
          primaryFormula: expFormula,
          secondaryFormulas: lesson.keyFormulas.slice(1, 3),
          variablesNote: `Các thông số điều chỉnh được trong phòng thí nghiệm ảo: ${paramNames}.`
        }
      : undefined,
    deepDiveSection: expDeepDive,
    teacherExplanation: expDeepDive,
    keyTakeaway:
      lesson.track === 'chuyen'
        ? 'Ghi lại ít nhất 3 mẫu đo để đối chiếu sai số và kiểm chứng quy luật hàm số trong công thức.'
        : 'Ghi lại ít nhất 3 mẫu đo khác nhau để tự thấy mối liên hệ tăng – giảm giữa các đại lượng trong bài.',
    miniQuiz: [
      takeNextPracticeMCQ(expIdx, 1) ||
        buildFormulaCheckMCQ(
          `${lesson.id}-s${expIdx}-q1`,
          'Kiểm chứng thí nghiệm 2D',
          expFormula,
          lesson.keyFormulas,
          'physics',
          'Khi khảo sát thí nghiệm, chỉ thay đổi từng thông số một để nhận ra đúng quy luật phụ thuộc.'
        ),
      takeNextPracticeMCQ(expIdx, 2) ||
        buildConditionCheckMCQ(
          `${lesson.id}-s${expIdx}-q2`,
          'Kiểm chứng thí nghiệm 2D',
          expConcept,
          'physics',
          'Luôn giữ cố định các thông số còn lại khi khảo sát sự thay đổi của một đại lượng.'
        )
    ],
    miniEssay:
      takeNextEssay(expIdx) ||
      buildSectionMiniEssay(
        `${lesson.id}-s${expIdx}-e1`,
        'Thực hành Kiểm chứng Thí nghiệm',
        expConcept,
        expFormula,
        expDeepDive,
        'physics',
        'Thay đổi từng tham số và so sánh số liệu đo được với giá trị tính từ công thức lý thuyết.'
      )
  });

  return rawSteps.map((st, idx) =>
    enrichLectureStepWithConceptsAndAnnotations(
      st,
      {
        subject: 'physics',
        lessonTitle: lesson.title,
        grade: lesson.grade,
        keyFormulas: lesson.keyFormulas
      },
      idx
    )
  );
}

// ============================================================================
// 2. MATH LECTURE STEPS BUILDER
// ============================================================================

export function buildMathLectureSteps(lecture: MathLecture): LectureStep[] {
  const pedCtx: PedagogicalContext = {
    track: lecture.track || 'khong_chuyen',
    tier: lecture.tier,
    grade: lecture.gradeGroup || lecture.grade
  };
  const isChuyenMath = pedCtx.track === 'chuyen';

  const customMathSteps = ALL_MATH_CUSTOM_STEPS[lecture.id];
  const resolvedLectureSteps =
    customMathSteps && customMathSteps.length > 0 ? customMathSteps : lecture.lectureSteps;

  if (resolvedLectureSteps && resolvedLectureSteps.length > 0) {
    return resolvedLectureSteps.map((st, idx) => {
      const primaryFormula = st.formulaSection?.primaryFormula || st.formulaHighlight || lecture.keyFormulas[idx];
      const conceptSection = st.conceptSection || st.teacherExplanation;
      const deepDiveSection =
        st.deepDiveSection ||
        `${st.teacherExplanation}${st.keyTakeaway ? `\n\n• **Bí kíp nhớ nhanh**: ${st.keyTakeaway}` : ''}`;

      const cleanStepName = stripLeadingNumber(st.stepTitle);
      const quickIntuition =
        st.quickIntuition ||
        (!isChuyenMath
          ? `Hiểu nhanh phần "${cleanStepName}": nhìn mô hình 2D/3D ngay bên dưới để thấy trực giác hình học hoặc đồ thị trước khi biến đổi phép tính.`
          : undefined);
      const stepByStepNotes =
        st.stepByStepNotes && st.stepByStepNotes.length > 0
          ? st.stepByStepNotes
          : !isChuyenMath
          ? [
              `Bước 1 — Đọc kỹ & Đặt điều kiện: Xác định rõ đề cho gì, hỏi gì và ghi điều kiện xác định (mẫu $\\ne 0$, trong căn $\\ge 0$).`,
              `Bước 2 — Liên hệ công thức & Đồ thị 2D/3D: Dùng${primaryFormula ? ` $${primaryFormula}$` : ' quy tắc trọng tâm'} kết hợp quan sát mô phỏng để biến đổi.`,
              `Bước 3 — Kiểm tra lại đáp số: Thay thử kết quả ngược lại vào đề bài để chắc chắn đúng dấu và thỏa điều kiện.`
            ]
          : undefined;

      return enrichLectureStepWithConceptsAndAnnotations(
        {
          ...st,
          quickIntuition,
          stepByStepNotes,
          conceptSection,
          formulaSection: st.formulaSection || (primaryFormula ? {
            primaryFormula,
            secondaryFormulas: lecture.keyFormulas.filter((f) => f !== primaryFormula).slice(0, 2),
            variablesNote: buildVariablesNote('math', primaryFormula, lecture.description, lecture.commonTraps?.[idx], pedCtx)
          } : undefined),
          deepDiveSection,
          miniQuiz:
            st.miniQuiz && st.miniQuiz.length >= 2
              ? st.miniQuiz.slice(0, 2)
              : [
                  buildFormulaCheckMCQ(`${lecture.id}-s${idx}-q1`, st.stepTitle, primaryFormula, lecture.keyFormulas, 'math', st.keyTakeaway),
                  buildConditionCheckMCQ(`${lecture.id}-s${idx}-q2`, st.stepTitle, conceptSection, 'math', lecture.commonTraps?.[idx])
                ],
          miniEssay:
            st.miniEssay ||
            buildSectionMiniEssay(`${lecture.id}-s${idx}-e1`, st.stepTitle, conceptSection, primaryFormula, deepDiveSection, 'math', st.keyTakeaway)
        },
        {
          subject: 'math',
          lessonTitle: lecture.title,
          grade: lecture.grade,
          keyFormulas: lecture.keyFormulas
        },
        idx
      );
    });
  }

  const steps: LectureStep[] = [];
  const mcqsPool = lecture.sampleProblems || [];
  const flashcardsPool = lecture.flashcards || [];
  const essaysPool = lecture.essayProblems || [];
  let mcqCursor = 0;
  let flashCursor = 0;
  let essayCursor = 0;

  const takeMCQ = (stepIdx: number, slot: number): LectureStepMCQ | null => {
    if (mcqCursor < mcqsPool.length) {
      const p = mcqsPool[mcqCursor++];
      return {
        id: `${lecture.id}-s${stepIdx}-mcq-${slot}`,
        question: p.question,
        options: p.options,
        correctIndex: p.correctIndex,
        explanation: p.explanation
      };
    }
    if (flashCursor < flashcardsPool.length) {
      const card = flashcardsPool[flashCursor++];
      return createFlashcardMCQ(`${lecture.id}-s${stepIdx}-fc-${slot}`, card, flashcardsPool, 'math');
    }
    return null;
  };

  const takeEssay = (stepIdx: number): LectureStepMiniEssay | null => {
    if (essayCursor < essaysPool.length) {
      const e = essaysPool[essayCursor++];
      return {
        id: `${lecture.id}-s${stepIdx}-essay`,
        question: e.question,
        hint: e.hints?.[0],
        rubricChecklist: e.solutionSteps.slice(0, 3),
        sampleAnswer: `${e.solutionSteps.join('\n')}\n→ Kết luận: ${e.finalAnswer}`
      };
    }
    return null;
  };

  // Group or expand theory points into well-paced content/formula sections (minimum 3 parts)
  const theoryItems = lecture.theory && lecture.theory.length > 0 ? lecture.theory : [lecture.description];
  const partCount = Math.max(3, theoryItems.length, Math.min(4, lecture.keyFormulas.length));

  for (let idx = 0; idx < partCount; idx++) {
    const hasTheoryItem = idx < theoryItems.length;
    const rawTheory = hasTheoryItem
      ? theoryItems[idx]
      : lecture.mnemonics?.[0]
      ? `${lecture.description}\n• ${lecture.mnemonics[0]}`
      : lecture.description;
    const inlineFormulas = extractInlineFormulas(rawTheory);
    const primaryFormula =
      lecture.keyFormulas[idx] || inlineFormulas[0] || lecture.keyFormulas[0];
    const secondaryFormulas = [
      ...inlineFormulas.filter((f) => f !== primaryFormula),
      ...lecture.keyFormulas.filter((f) => f !== primaryFormula && !inlineFormulas.includes(f))
    ].slice(0, 2);

    const parsedHeader = hasTheoryItem ? splitHeaderBeforeColonOutsideMath(rawTheory) : null;
    const rawTitle = !hasTheoryItem
      ? `${idx + 1}. Tổng hợp Vận dụng & Ghi nhớ trọng tâm`
      : parsedHeader || `Nội dung trọng tâm ${idx + 1}`;
    const stepTitle =
      rawTitle.length > 65
        ? `${idx + 1}. Kiến thức & Công thức phần ${idx + 1}`
        : /^\d+\./.test(rawTitle)
        ? rawTitle
        : `${idx + 1}. ${rawTitle}`;

    const mnemonic = lecture.mnemonics?.[idx % Math.max(1, lecture.mnemonics?.length || 1)];
    const trap = lecture.commonTraps?.[idx % Math.max(1, lecture.commonTraps?.length || 1)];

    const mathTierLabel =
      lecture.tier === 'Cơ bản'
        ? 'Chuyên Toán · Bậc Cơ bản (luyện nền tảng chứng minh & biến đổi chuẩn)'
        : lecture.tier === 'Chuyên / HSG'
        ? 'Chuyên Toán · Bậc Chuyên / HSG (biện luận sâu, cực trị & bất biến Olympiad)'
        : 'Chuyên Toán · Bậc Nâng cao (kỹ thuật biến đổi & tách ghép đa bước)';

    const conceptSection = isChuyenMath
      ? `${rawTheory}\n\n• **Định hướng ${mathTierLabel}**: Nắm vững giả thiết cần và đủ, cấu trúc chứng minh và điều kiện xảy ra dấu bằng trước khi biến đổi.`
      : `${rawTheory}\n\n• **Hiểu đơn giản nhất (${lecture.grade})**: Không cần học vẹt công thức — hãy đọc kỹ ý nghĩa từng kí hiệu và thử kéo thanh trượt trên đồ thị 2D / hình khối 3D ngay dưới để thấy quy luật tự động hiện ra.`;

    const deepDiveSection = isChuyenMath
      ? [
          `**Phân tích Chuyên sâu & Chiến thuật giải đề Chuyên / HSG**:`,
          mnemonic ? `• **Ý tưởng then chốt**: ${mnemonic}` : `• Tìm đại lượng bất biến, đánh giá điểm rơi hoặc liên hệ hình học để rút gọn phép biến đổi.`,
          trap ? `• **Lỗi mất điểm thường gặp**: ${trap}` : `• Kiểm tra kỹ điều kiện áp dụng bất đẳng thức/đồng dư và biện luận mọi trường hợp suy biến.`,
          idx === 0 && lecture.description ? `• **Tổng quan chuyên đề**: ${lecture.description}` : ''
        ]
          .filter(Boolean)
          .join('\n')
      : [
          `**Giải thích chi tiết, dễ hiểu & Tránh bẫy (${lecture.grade})**:`,
          idx === 0 && lecture.description ? `• **Bức tranh tổng quát**: ${lecture.description}` : '',
          mnemonic ? `• **Mẹo nhớ cực nhanh**: ${mnemonic}` : `• Thử thay một vài giá trị số cụ thể dễ nhẩm (như $x = 0, 1, 2$) để kiểm tra quy luật trước khi làm bài tập.`,
          trap ? `• **Bẫy rất dễ mất điểm**: ${trap}` : `• Luôn kiểm tra điều kiện xác định (mẫu khác $0$, căn không âm) và đối chiếu lại đề trước khi chốt đáp án.`
        ]
          .filter(Boolean)
          .join('\n');

    const quickIntuition = !isChuyenMath
      ? `Tóm gọn phần "${stripLeadingNumber(stepTitle)}": ${
          mnemonic || extractFirstSentenceOutsideMath(rawTheory, 110) || lecture.description
        }`
      : undefined;

    const stepByStepNotes = !isChuyenMath
      ? [
          `Bước 1 — Đọc rõ yêu cầu & Đặt điều kiện: Gạch chân giả thiết đề bài, kiểm tra điều kiện có nghĩa (nếu có mẫu thức, căn bậc hai hay logarit).`,
          `Bước 2 — Chọn công thức & Thử trên 2D/3D: Áp dụng${primaryFormula ? ` $${primaryFormula}$` : ' quy tắc chính'} và đối chiếu trực tiếp trên mô phỏng 2D/3D ngay dưới đây.`,
          `Bước 3 — Kiểm tra ngược đáp số: Thay thử lại kết quả vào đề bài ban đầu để loại nghiệm sai hoặc lỗi dấu.`
        ]
      : undefined;

    const keyTakeaway =
      mnemonic ||
      trap ||
      (isChuyenMath
        ? 'Kiểm tra chặt chẽ điều kiện tương đương, trường hợp suy biến và dấu đẳng thức ở mỗi bước.'
        : 'Viết điều kiện xác định ngay dòng đầu tiên và kiểm tra lại kết quả trước khi chọn đáp án.');

    const workedExample =
      idx === partCount - 1 && essaysPool[0]
        ? {
            problem: essaysPool[0].question,
            steps: essaysPool[0].solutionSteps,
            answer: essaysPool[0].finalAnswer
          }
        : undefined;

    const q1 =
      takeMCQ(idx, 1) ||
      buildFormulaCheckMCQ(
        `${lecture.id}-s${idx}-q1`,
        stepTitle,
        primaryFormula,
        lecture.keyFormulas,
        'math',
        keyTakeaway
      );
    const q2 =
      takeMCQ(idx, 2) ||
      buildConditionCheckMCQ(
        `${lecture.id}-s${idx}-q2`,
        stepTitle,
        rawTheory,
        'math',
        trap
      );

    const essay =
      takeEssay(idx) ||
      buildSectionMiniEssay(
        `${lecture.id}-s${idx}-e1`,
        stepTitle,
        rawTheory,
        primaryFormula,
        deepDiveSection,
        'math',
        keyTakeaway
      );

    steps.push({
      stepTitle,
      stepType: idx === 0 ? 'concept' : idx === partCount - 1 ? 'example' : 'derivation',
      quickIntuition,
      stepByStepNotes,
      conceptSection,
      formulaSection: primaryFormula
        ? {
            primaryFormula,
            secondaryFormulas,
            variablesNote: buildVariablesNote('math', primaryFormula, lecture.description, trap, pedCtx)
          }
        : undefined,
      deepDiveSection,
      teacherExplanation: rawTheory,
      formulaHighlight: primaryFormula,
      workedExample,
      keyTakeaway,
      miniQuiz: [q1, q2],
      miniEssay: essay
    });
  }

  return steps.map((st, idx) =>
    enrichLectureStepWithConceptsAndAnnotations(
      st,
      {
        subject: 'math',
        lessonTitle: lecture.title,
        grade: lecture.grade,
        keyFormulas: lecture.keyFormulas
      },
      idx
    )
  );
}

// ============================================================================
// 3. COMPUTER SCIENCE LECTURE STEPS BUILDER (BEGINNER-FRIENDLY INTUITION + TRACE)
// ============================================================================

interface CSEasyGuide {
  quickIntuition: string;
  dryRunTrace: NonNullable<LectureStep['dryRunTrace']>;
  commonMistakes: string[];
}

const CS_LESSON_EASY_GUIDE: Record<string, CSEasyGuide> = {
  'cs-1': {
    quickIntuition:
      'Hãy tưởng tượng `int` như một chiếc ly nhỏ chỉ chứa tối đa khoảng 2 tỷ giọt nước ($2\\cdot 10^9$), còn `long long` là chiếc thùng lớn chứa tới 9 tỷ tỷ giọt ($9\\cdot 10^{18}$). Nếu rót tích của hai số $10^5 \\times 10^5 = 10^{10}$ vào chiếc ly `int`, nước sẽ tràn ra ngoài và biến thành số âm sai bét! Còn Fast I/O giống như mở đường cao tốc riêng cho `cin/cout` thay vì dừng đèn đỏ sau mỗi số.',
    dryRunTrace: {
      title: 'Chạy tay phép nhân tránh tràn số với a = 100000, b = 100000',
      sampleInput: '100000 100000',
      traceRows: [
        'Đọc a = 100000 (kiểu int), b = 100000 (kiểu int)',
        'Cách SAI: a * b tính bằng int 32-bit → tràn số, ra kết quả rác ≈ 1410065408 (hoặc âm)',
        'Cách ĐÚNG: 1LL * a * b ép 1LL (64-bit) nhân với a trước → thành kiểu long long (100000LL)',
        'Tiếp tục nhân 100000LL * 100000 = 10000000000LL (vừa khít trong long long ≤ 9·10^18)'
      ],
      finalOutput: 'Tong = 200000, Tich = 10000000000'
    },
    commonMistakes: [
      'Ghi `long long res = a * b;` khi `a, b` là `int`: máy tính nhân `a * b` bị tràn TRƯỚC khi lưu vào `res`. Sửa: viết `1LL * a * b` hoặc khai báo `a, b` là `long long` ngay từ đầu.',
      'Dùng `endl` trong vòng lặp in $10^5$ dòng làm bài chạy quá giờ (TLE). Sửa: luôn dùng `\'\\n\'` thay cho `endl`.',
      'Đã tắt đồng bộ `ios::sync_with_stdio(false)` nhưng lại dùng lẫn `cin` với `scanf`/`printf` khiến thứ tự đọc xuất bị loạn.'
    ]
  },
  'cs-2': {
    quickIntuition:
      'Muốn biết số $N$ (ví dụ $N = 36$) có phải số nguyên tố không, bạn không cần thử chia cho cả 35 số nhỏ hơn nó! Các ước của $36$ luôn đi thành từng cặp đối xứng qua $\\sqrt{36} = 6$: $(2, 18), (3, 12), (4, 9), (6, 6)$. Chỉ cần kiểm tra tới $\\sqrt{N}$ mà không thấy ước nào từ $2$ trở lên thì chắc chắn nửa bên kia cũng không có!',
    dryRunTrace: {
      title: 'Chạy tay kiểm tra N = 29 có phải số nguyên tố không (chỉ lặp i·i ≤ 29)',
      sampleInput: 'N = 29',
      traceRows: [
        'N = 29 ≥ 2 → không loại ngay; bắt đầu thử i = 2',
        'i = 2 (2×2 = 4 ≤ 29): 29 % 2 = 1 ≠ 0 → chưa có ước',
        'i = 3 (3×3 = 9 ≤ 29): 29 % 3 = 2 ≠ 0 → chưa có ước',
        'i = 4 (4×4 = 16 ≤ 29): 29 % 4 = 1 ≠ 0 → chưa có ước',
        'i = 5 (5×5 = 25 ≤ 29): 29 % 5 = 4 ≠ 0 → chưa có ước',
        'i = 6 (6×6 = 36 > 29): DỪNG vòng lặp! Không tìm thấy ước nào'
      ],
      finalOutput: '29 là SỐ NGUYÊN TỐ (chỉ mất 4 bước thử thay vì 27 bước!)'
    },
    commonMistakes: [
      'Quên xử lý trường hợp biên $N \\le 1$: số $0$ và số $1$ KHÔNG phải số nguyên tố! Phải kiểm tra `if (n < 2) return false;` ngay dòng đầu.',
      'Viết `i <= sqrt(n)` trong điều kiện `for` khiến hàm `sqrt` bị gọi lại mỗi vòng (chậm và dễ sai số thực). Sửa: viết `for (long long i = 2; i * i <= n; ++i)`.',
      'Nếu `i` là `int` mà $N \\approx 2\\cdot 10^9$, phép tính `i * i` có thể tràn `int`. Sửa: dùng `long long i` hoặc `i <= n / i`.'
    ]
  },
  'cs-3': {
    quickIntuition:
      'Mảng đếm tần số giống như chiếc hòm chia sẵn các ngăn đánh số $0, 1, 2, \\dots$: hễ thấy số $x$ đi qua, bạn bỏ thêm 1 viên bi vào ngăn số $x$ (`cnt[x]++`). Sau 1 lượt đi bộ hết mảng là biết ngay ngăn nào nhiều bi nhất mà không cần so sánh lặp đi lặp lại! Còn xâu đối xứng Palindrome giống như từ "RADAR" — đọc từ trái sang hay phải sang đều giống hệt nhau.',
    dryRunTrace: {
      title: 'Chạy tay đếm tần số trên mảng A = [4, 2, 4, 7, 2, 4]',
      sampleInput: 'N = 6, A = [4, 2, 4, 7, 2, 4]',
      traceRows: [
        'Khởi tạo mảng đếm cnt toàn số 0',
        'Đọc 4 → cnt[4] = 1',
        'Đọc 2 → cnt[2] = 1',
        'Đọc 4 → cnt[4] = 2',
        'Đọc 7 → cnt[7] = 1',
        'Đọc 2 → cnt[2] = 2',
        'Đọc 4 → cnt[4] = 3 (lớn nhất!)'
      ],
      finalOutput: 'Số xuất hiện nhiều nhất là 4 (3 lần)'
    },
    commonMistakes: [
      'Truy cập ngoài kích thước mảng (ví dụ mảng khai báo `a[100]` nhưng dùng chỉ số `a[100]` hoặc số $x$ âm/quá $10^6$). Sửa: khai báo dư vài phần tử (`MAXN + 5`) hoặc dùng `map`/`unordered_map` khi giá trị $x$ lên tới $10^9$.',
      'Quên dùng `cin.ignore()` trước `getline(cin, s)` sau khi đọc số `N`, dẫn tới đọc nhầm ký tự xuống dòng rỗng.',
      'Đếm mảng tần số trực tiếp cho số âm `cnt[-5]` gây lỗi bộ nhớ (Runtime Error).'
    ]
  },
  'cs-4': {
    quickIntuition:
      'Đệ quy + Quay lui (Backtracking) giống hệt cách bạn đi trong mê cung: tại mỗi ngã rẽ, bạn thử bước sang một hướng và đánh dấu đã đi; nếu đâm vào ngõ cụt thì **lùi lại 1 bước**, xóa dấu cũ để thử hướng khác cho tới khi duyệt đủ mọi con đường hợp lệ.',
    dryRunTrace: {
      title: 'Chạy tay sinh các hoán vị của {1, 2} bằng Quay lui',
      sampleInput: 'N = 2',
      traceRows: [
        'Try(1): thử x[1] = 1, đánh dấu used[1] = true → gọi Try(2)',
        '  Try(2): thử x[2] = 2 (vì 1 đã dùng), đánh dấu used[2] = true → đủ 2 số, in [1, 2]',
        '  Quay lui: bỏ đánh dấu used[2] = false',
        'Quay lui về Try(1): bỏ đánh dấu used[1] = false, thử x[1] = 2, used[2] = true → gọi Try(2)',
        '  Try(2): chọn x[2] = 1 → đủ 2 số, in [2, 1]'
      ],
      finalOutput: '1 2  và  2 1'
    },
    commonMistakes: [
      'Quên trả lại trạng thái (unmark `used[v] = false`) sau khi gọi đệ quy quay lui, khiến các nhánh sau không chọn được giá trị `v` nữa.',
      'Thiếu điều kiện dừng (Base Case) làm hàm gọi chính nó vô tận dẫn tới tràn ngăn xếp (Stack Overflow / Runtime Error).',
      'Dùng Quay lui $O(N!)$ cho $N > 12$ mà không cắt nhánh (pruning) dẫn tới chạy quá thời gian (TLE).'
    ]
  },
  'cs-5': {
    quickIntuition:
      'Tìm kiếm nhị phân giống cách bạn tra một từ trong cuốn từ điển dày 1000 trang: bạn không lật từng trang 1, 2, 3... mà mở ngay trang 500 ở giữa! Nếu từ cần tìm đứng sau trang 500, bạn vứt hẳn nửa đầu đi — chỉ khoảng 10 lần lật là tìm ra giữa 1000 trang, và chỉ 20 lần cho 1 triệu phần tử!',
    dryRunTrace: {
      title: 'Chạy tay tìm X = 11 trong mảng đã sắp xếp [2, 5, 8, 11, 15, 19]',
      sampleInput: 'A = [2, 5, 8, 11, 15, 19], X = 11',
      traceRows: [
        'Khởi tạo L = 0, R = 5 → mid = (0 + 5) / 2 = 2 → A[2] = 8 < 11 → bỏ nửa trái, đặt L = 3',
        'Giờ L = 3, R = 5 → mid = (3 + 5) / 2 = 4 → A[4] = 15 > 11 → bỏ nửa phải, đặt R = 3',
        'Giờ L = 3, R = 3 → mid = 3 → A[3] = 11 == X → TÌM THẤY ở vị trí 3!'
      ],
      finalOutput: 'Tìm thấy 11 tại chỉ số 3 (chỉ mất 3 bước so sánh)'
    },
    commonMistakes: [
      'Quên SẮP XẾP mảng tăng dần trước khi chạy Tìm kiếm nhị phân — thuật toán chỉ đúng khi dữ liệu có tính đơn điệu.',
      'Vòng lặp `while (L <= R)` bị lặp vô tận khi cập nhật sai `L = mid` hoặc `R = mid` thay vì `mid + 1` / `mid - 1`.',
      'Viết `mid = (L + R) / 2` có thể bị tràn `int` nếu `L, R` gần $2\\cdot 10^9$. Sửa: viết `mid = L + (R - L) / 2`.'
    ]
  },
  'cs-6': {
    quickIntuition:
      'Mảng cộng dồn (Prefix Sum) giống việc bạn ghi sẵn tổng số bước chân từ đầu ngày đến cuối mỗi giờ: muốn biết từ giờ thứ 3 đến giờ thứ 7 đi bao nhiêu bước, chỉ cần lấy `Tổng(đến giờ 7) - Tổng(trước giờ 3)` trong đúng 1 phép trừ! Còn Hai con trỏ (Two Pointers) giống hai người đi bộ từ hai đầu cầu tiến vào nhau, mỗi người chỉ đi một chiều nên tổng bước đi tối đa là $N$.',
    dryRunTrace: {
      title: 'Chạy tay tính tổng đoạn [2..4] (chỉ số 1-based) trên A = [3, 5, 2, 6]',
      sampleInput: 'A = [3, 5, 2, 6], hỏi tổng từ vị trí 2 đến 4',
      traceRows: [
        'Xây mảng cộng dồn P: P[0] = 0, P[1] = 3, P[2] = 8, P[3] = 10, P[4] = 16',
        'Nhờ đã tính sẵn P, muốn biết tổng A[2] + A[3] + A[4] chỉ cần 1 phép trừ:',
        'Sum(2..4) = P[4] - P[2 - 1] = P[4] - P[1] = 16 - 3 = 13',
        'Kiểm chứng: 5 + 2 + 6 = 13 (chính xác tuyệt đối chỉ trong O(1)!)'
      ],
      finalOutput: '13'
    },
    commonMistakes: [
      'Tính tổng bằng công thức `P[R] - P[L]` thay vì `P[R] - P[L - 1]` làm bị sót mất phần tử `A[L]`.',
      'Khai báo mảng cộng dồn `P[]` kiểu `int`: dù từng số $A[i] \\le 10^9$ nhưng tổng nhiều phần tử vượt xa $2\\cdot 10^9$. Sửa: luôn dùng `long long P[]`.',
      'Áp dụng Hai con trỏ thu hẹp cửa sổ khi mảng có số ÂM — khi có số âm, tổng đoạn không còn đơn điệu tăng khi mở rộng.'
    ]
  },
  'cs-7': {
    quickIntuition:
      'Quy hoạch động (DP) thực ra là **"Nhớ lại việc đã làm để khỏi tính lại"**: giống như khi bạn tính $1+1+1+1+1 = 5$, rồi hỏi thêm $+ 1$ nữa bằng mấy — bạn trả lời ngay $6$ dựa vào kết quả $5$ vừa nhớ chứ không đếm lại từ $1$. Bài toán Cái túi là chọn đồ cho vào balo sức chứa $W$ sao cho tổng giá trị lớn nhất mà không bị rách túi.',
    dryRunTrace: {
      title: 'Chạy tay Cái túi 0/1: Sức chứa W = 5, 3 món (nặng, giá trị): (2, 3), (3, 4), (4, 5)',
      sampleInput: 'W = 5; Món 1:(w=2,v=3), Món 2:(w=3,v=4), Món 3:(w=4,v=5)',
      traceRows: [
        'Ban đầu balo trống: dp = [0, 0, 0, 0, 0, 0] (cho sức chứa 0..5)',
        'Xét Món 1 (w=2, v=3), duyệt ngược j từ 5 về 2: dp[2..5] đều nâng lên thành 3',
        'Xét Món 2 (w=3, v=4), duyệt ngược j từ 5 về 3: tại j=5 → max(dp[5]=3, dp[2]+4 = 3+4 = 7) → dp[5] = 7!',
        'Xét Món 3 (w=4, v=5), duyệt ngược j từ 5 về 4: dp[5] = max(7, dp[1]+5=5) = 7'
      ],
      finalOutput: 'Giá trị lớn nhất mang được = 7 (chọn Món 1 + Món 2, nặng 2+3=5)'
    },
    commonMistakes: [
      'Trong Cái túi 0/1 tối ưu 1 chiều `dp[j]`, nếu bạn duyệt `j` XUÔI từ `w[i]` đến `W`, 1 món đồ sẽ bị lấy nhiều lần thành Cái túi vô hạn! Sửa: bắt buộc duyệt NGƯỢC `for (int j = W; j >= w[i]; --j)`.',
      'Quên khởi tạo giá trị nền (`dp[0] = 0`, hoặc `INF` khi tìm Min).',
      'Đáp án tổng giá trị có thể vượt `int` — nên dùng `long long` cho mảng `dp`.'
    ]
  },
  'cs-8': {
    quickIntuition:
      'BFS giống như thả một giọt mực lên giấy thấm: mực loang đều ra từng vòng tròn khoảng cách 1 bước, 2 bước, 3 bước nên luôn tìm ra đường đi ÍT CẠNH NHẤT trước tiên. Còn DFS giống người thám hiểm đi sâu hết một nhánh hành lang rồi mới quay lại ngã rẽ. Khi các con đường có độ dài (trọng số) khác nhau, Dijkstra luôn ưu tiên bước tiếp từ thành phố gần điểm xuất phát nhất hiện tại.',
    dryRunTrace: {
      title: 'Chạy tay BFS tìm đường ngắn nhất từ đỉnh 1 trên đồ thị: 1-2, 1-3, 2-4, 3-4',
      sampleInput: 'Đỉnh bắt đầu = 1; cạnh: (1,2), (1,3), (2,4), (3,4)',
      traceRows: [
        'Khởi tạo dist[1] = 0, hàng đợi Q = [1], đánh dấu visited[1] = true',
        'Lấy 1 ra khỏi Q → thăm hàng xóm 2, 3: dist[2]=1, dist[3]=1 → Q = [2, 3]',
        'Lấy 2 ra khỏi Q → thăm 4: dist[4] = dist[2] + 1 = 2 → Q = [3, 4]',
        'Lấy 3 ra khỏi Q → 4 đã thăm nên bỏ qua; lấy 4 ra → Q rỗng, DỪNG!'
      ],
      finalOutput: 'Khoảng cách ngắn nhất từ 1: dist = [1→0, 2→1, 3→1, 4→2]'
    },
    commonMistakes: [
      'Quên đánh dấu `visited[v] = true` NGAY LÚC đẩy `v` vào `queue` trong BFS (để tới lúc lấy ra mới đánh dấu sẽ bị đẩy trùng rất nhiều lần gây TLE/MLE).',
      'Dùng Dijkstra khi đồ thị có CẠNH ÂM — Dijkstra không đảm bảo đúng với trọng số âm.',
      'Khởi tạo `INF` quá nhỏ (ví dụ `1e9`) trong khi tổng đường đi dài có thể lên tới $10^{14}$. Sửa: dùng `const long long INF = 1e18;`.'
    ]
  },
  'cs-9': {
    quickIntuition:
      'Segment Tree (Cây phân đoạn) giống bảng xếp hạng chia cặp giải đấu: mỗi ô ở tầng trên ghi sẵn kết quả gộp (tổng hoặc lớn nhất) của 2 nửa bên dưới. Nhờ chia đôi liên tục, khi sửa 1 phần tử bạn chỉ cần cập nhật đúng đường đi từ lá lên gốc ($\\approx 20$ ô với 1 triệu số), và hỏi tổng cả một đoạn dài cũng chỉ cần ghép vài nút đã tính sẵn!',
    dryRunTrace: {
      title: 'Chạy tay Cây phân đoạn tính tổng trên mảng A = [2, 4, 1, 5]',
      sampleInput: 'A = [2, 4, 1, 5] (chỉ số 1..4)',
      traceRows: [
        'Nút lá: [1..1]=2, [2..2]=4, [3..3]=1, [4..4]=5',
        'Tầng giữa gộp đôi: [1..2] = 2+4 = 6; [3..4] = 1+5 = 6',
        'Gốc: [1..4] = 6 + 6 = 12',
        'Cập nhật A[3] = 10: chỉ sửa lá [3..3]→10, cha [3..4]→15, gốc [1..4]→21 (chỉ 3 phép cộng!)'
      ],
      finalOutput: 'Tổng đoạn [1..4] sau cập nhật = 21'
    },
    commonMistakes: [
      'Khai báo kích thước mảng cây `tree[]` chỉ bằng `2 * N`: với $N$ không phải lũy thừa của 2, chỉ số nút có thể vọt quá $2N$ gây lỗi bộ nhớ! Sửa: luôn khai báo `4 * MAXN`.',
      'Quên gọi hàm đẩy giá trị cũ lên (`tree[id] = tree[2*id] + tree[2*id+1]`) sau khi đệ quy cập nhật nhánh con.',
      'Nhầm lẫn giá trị trả về ngoài vùng giao nhau (trả `0` cho Tổng, nhưng phải trả `-INF` nếu tìm Max và `+INF` nếu tìm Min).'
    ]
  },
  'cs-10': {
    quickIntuition:
      'Thuật toán Euclid tìm ƯCLN giống việc cắt một tấm vải hình chữ nhật $a \\times b$ thành các hình vuông lớn nhất có thể: bạn cắt bớt phần hình vuông đi cho tới khi cạnh dư bằng $0$! Còn Lũy thừa nhị phân $a^b$ giúp bạn không phải nhân $b$ lần: muốn tính $a^{13}$, bạn tách $13 = 8 + 4 + 1$ rồi chỉ việc bình phương liên tiếp $a \\to a^2 \\to a^4 \\to a^8$!',
    dryRunTrace: {
      title: 'Chạy tay tính 3^13 mod 1000 bằng Lũy thừa nhị phân (13 = 1101₂)',
      sampleInput: 'a = 3, b = 13, MOD = 1000',
      traceRows: [
        'Khởi tạo res = 1, base = 3',
        'b = 13 (lẻ): nhân vào res → res = 1×3 = 3; base = 3² = 9; b = 6',
        'b = 6 (chẵn): không nhân res; base = 9² = 81; b = 3',
        'b = 3 (lẻ): res = (3×81) % 1000 = 243; base = 81² % 1000 = 561; b = 1',
        'b = 1 (lẻ): res = (243×561) % 1000 = 323; b = 0 → DỪNG'
      ],
      finalOutput: '3^13 mod 1000 = 323 (chỉ mất 4 vòng lặp!)'
    },
    commonMistakes: [
      'Nhân `(res * base) % MOD` khi `res, base` kiểu `int` và `MOD = 1e9 + 7`: tích có thể lên tới $10^{18}$, tràn `int` trước khi chia lấy dư! Sửa: luôn dùng `long long` cho mọi biến modulo.',
      'Quên lấy `% MOD` ở phép tính `base = (base * base) % MOD` hoặc quên trường hợp `b = 0` ($a^0 \\pmod{1} = 0$, với $M > 1$ thì $a^0 = 1$).',
      'Áp dụng chia modulo `(a / b) % M` như phép chia thường — bắt buộc phải nhân với nghịch đảo modulo $b^{M-2} \\pmod M$ khi $M$ nguyên tố.'
    ]
  },
  'cs-11': {
    quickIntuition:
      'Stack (Ngăn xếp) giống chồng đĩa trong bếp: đĩa nào đặt vào sau cùng thì lấy ra đầu tiên (LIFO) — cực kỳ hợp để kiểm tra ngoặc đóng `)` khớp với ngoặc mở `(` gần nhất! Còn Deque trượt cửa sổ $K$ giống việc giữ danh sách ứng cử viên vô địch: hễ có người mới mạnh hơn (hoặc nhỏ hơn nếu tìm Min) xuất hiện sau, những người yếu hơn đứng trước đó chắc chắn hết cơ hội nên bị loại thẳng tay.',
    dryRunTrace: {
      title: 'Chạy tay kiểm tra dãy ngoặc s = "(()())" bằng Stack',
      sampleInput: 's = "(()())"',
      traceRows: [
        'Gặp `(` → đẩy vào stack: st = ["("]',
        'Gặp `(` → đẩy vào stack: st = ["(", "("]',
        'Gặp `)` → khớp với `(` ở đỉnh → lấy ra: st = ["("]',
        'Gặp `(` → đẩy vào: st = ["(", "("] → gặp `)` → lấy ra: st = ["("]',
        'Gặp `)` cuối → lấy ra: st = [] (ngăn xếp rỗng hoàn toàn → HỢP LỆ!)'
      ],
      finalOutput: 'YES (Dãy ngoặc hợp lệ)'
    },
    commonMistakes: [
      'Gọi `st.top()` hoặc `st.pop()` khi `st.empty()` đang là `true` gây lỗi sập chương trình (Runtime Error). Sửa: luôn kiểm tra `if (st.empty())` trước.',
      'Duyệt xong chuỗi ngoặc mà quên kiểm tra `st.empty()` ở cuối — ví dụ chuỗi `"((("` không gặp ngoặc đóng sai nhưng vẫn dư ngoặc mở trong stack!',
      'Trong Deque lưu *giá trị* thay vì *chỉ số*, dẫn đến không biết phần tử ở đầu Deque đã trôi ra ngoài cửa sổ độ dài $K$ hay chưa.'
    ]
  },
  'cs-12': {
    quickIntuition:
      'Thuật toán KMP giống như đọc sách có đánh dấu bookmark thông minh: khi so khớp mẫu $P$ với văn bản $T$ mà bị lệch ở chữ thứ 5, thay vì lùi lại từ đầu mẫu một cách ngây thơ, bảng tiền tố $\\pi$ cho biết mẫu đã có phần đầu trùng với phần vừa đọc, nên ta nhảy vọt tiếp luôn trong $O(N+M)$! Còn Hashing biến cả đoạn chữ dài thành một con số duy nhất để so sánh hai đoạn xâu trong đúng 1 phép `==`.',
    dryRunTrace: {
      title: 'Chạy tay tính mảng tiền tố KMP (lps/pi) cho mẫu P = "ABABC"',
      sampleInput: 'P = "ABABC"',
      traceRows: [
        'i = 0 ("A"): pi[0] = 0',
        'i = 1 ("AB"): tiền tố "A" ≠ hậu tố "B" → pi[1] = 0',
        'i = 2 ("ABA"): "A" trùng "A" → pi[2] = 1',
        'i = 3 ("ABAB"): "AB" trùng "AB" → pi[3] = 2',
        'i = 4 ("ABABC"): chữ thứ 3 ("A") ≠ "C", lùi về pi[1]=0 → pi[4] = 0'
      ],
      finalOutput: 'pi = [0, 0, 1, 2, 0]'
    },
    commonMistakes: [
      'Dùng Rolling Hash chỉ có 1 Modulo với dữ liệu lớn ($10^5$ xâu con) có thể bị đụng độ Hash (Collision) dẫn tới WA. Sửa: dùng 2 Modulo nguyên tố khác nhau (Double Hash).',
      'Trong KMP dùng `if` thay vì `while (j > 0 && p[i] != p[j]) j = pi[j - 1];` khiến không lùi đủ bước về tiền tố khớp dài nhất.',
      'Trong LCA Binary Lifting quên bước cân bằng độ sâu hai đỉnh `u, v` trước khi cùng nhảy lên $2^k$.'
    ]
  }
};

function buildDefaultCSGuide(lesson: CSLesson): CSEasyGuide {
  const sample = lesson.practiceProblem?.sampleCases?.[0];
  return {
    quickIntuition: `Bài "${lesson.title}" giúp giải quyết bài toán ${lesson.topic} một cách tối ưu thay vì thử mọi trường hợp chậm chạp, nhắm tới tốc độ ${lesson.complexity.time}. Hãy đọc phần Khái niệm ngắn bên dưới rồi theo dõi ngay bảng Chạy tay từng bước để thấy thuật toán biến đổi dữ liệu ra sao.`,
    dryRunTrace: {
      title: `Chạy tay theo test mẫu (${lesson.practiceProblem?.title || lesson.title})`,
      sampleInput: sample?.input || 'Dữ liệu mẫu nhỏ',
      traceRows: [
        `Đọc dữ liệu đầu vào theo định dạng: ${lesson.practiceProblem?.inputFormat || 'Input chuẩn'}`,
        `Áp dụng cốt lõi "${lesson.topic}" — giữ độ phức tạp ${lesson.complexity.time}`,
        sample?.explanation || lesson.practiceProblem?.solutionAnalysis || 'Cập nhật biến kết quả sau từng bước duyệt'
      ],
      finalOutput: sample?.output || 'Kết quả đúng theo Output Format'
    },
    commonMistakes: [
      `Kiểm tra kiểu dữ liệu \`long long\` nếu kết quả hoặc phép nhân vượt $2\\cdot 10^9$.`,
      `Luôn test các trường hợp biên ($N = 0, N = 1$, phần tử âm hoặc trùng nhau) trước khi nộp.`
    ]
  };
}

export function buildCSLectureSteps(lesson: CSLesson): LectureStep[] {
  const customCSSteps = CS_CUSTOM_LECTURE_STEPS[lesson.id];
  const hasCustomCS = Boolean(customCSSteps && customCSSteps.length > 0);
  const easyGuide = CS_LESSON_EASY_GUIDE[lesson.id] || buildDefaultCSGuide(lesson);
  const cppEx = lesson.codeExamples?.find((e) => e.language === 'cpp') || lesson.codeExamples?.[0];
  const pyEx = lesson.codeExamples?.find((e) => e.language === 'python');

  const buildDualSnippetFromExample = (codeEx: NonNullable<CSLesson['codeExamples']>[number]) => {
    const counterpartPy = codeEx.language === 'cpp' ? pyEx : undefined;
    const counterpartCpp = codeEx.language === 'python' ? cppEx : undefined;
    return {
      language: codeEx.language,
      title: codeEx.title,
      code: codeEx.advancedCode || codeEx.code,
      basicTitle: codeEx.basicTitle || `Cơ bản (Tối giản): ${codeEx.title}`,
      basicCode: codeEx.basicCode,
      basicExplanation:
        codeEx.basicExplanation ||
        'Thuật toán tối giản viết tuần tự, dễ theo dõi từng bước và hạn chế tách nhiều hàm phức tạp.',
      advancedTitle: codeEx.advancedTitle || `Nâng cao / Chuyên: ${codeEx.title}`,
      advancedCode: codeEx.advancedCode || codeEx.code,
      advancedExplanation: codeEx.advancedExplanation || codeEx.explanation,
      pythonBasicCode:
        codeEx.language === 'python' ? codeEx.basicCode : counterpartPy?.basicCode,
      pythonAdvancedCode:
        codeEx.language === 'python'
          ? codeEx.advancedCode || codeEx.code
          : counterpartPy?.advancedCode || counterpartPy?.code
    };
  };

  const baseSteps: LectureStep[] = hasCustomCS
    ? customCSSteps
    : lesson.lectureSteps && lesson.lectureSteps.length > 0
    ? lesson.lectureSteps
    : lesson.theory.map((tItem, idx) => {
        const csHeader = splitHeaderBeforeColonOutsideMath(tItem);
        const cleanTitle = csHeader
          ? csHeader.replace(/^\d+\.\s*/, '').trim()
          : `Kiến thức cốt lõi ${idx + 1}`;
        const codeEx = lesson.codeExamples[idx % Math.max(1, lesson.codeExamples.length)];

        return {
          stepTitle: `${idx + 1}. ${cleanTitle.length > 62 ? `Nội dung phần ${idx + 1}` : cleanTitle}`,
          stepType: idx === 0 ? 'concept' : 'derivation',
          teacherExplanation: tItem,
          codeSnippet: codeEx ? buildDualSnippetFromExample(codeEx) : undefined,
          keyTakeaway:
            codeEx?.explanation ||
            `Độ phức tạp mục tiêu: Time ${lesson.complexity.time}, Space ${lesson.complexity.space}.`
        };
      });

  // Attach workedExample & dual-tier reference code cleanly to every step
  const enrichedInput: LectureStep[] = baseSteps.map((st, idx) => {
    const codeEx = lesson.codeExamples?.[idx % Math.max(1, lesson.codeExamples?.length || 1)];
    if (!st.codeSnippet && codeEx) {
      return {
        ...st,
        codeSnippet: buildDualSnippetFromExample(codeEx)
      };
    }
    if (st.codeSnippet && !st.codeSnippet.basicCode && codeEx) {
      return {
        ...st,
        codeSnippet: {
          ...buildDualSnippetFromExample(codeEx),
          ...st.codeSnippet,
          basicCode: st.codeSnippet.basicCode || codeEx.basicCode,
          basicTitle: st.codeSnippet.basicTitle || codeEx.basicTitle,
          basicExplanation: st.codeSnippet.basicExplanation || codeEx.basicExplanation,
          advancedCode: st.codeSnippet.advancedCode || st.codeSnippet.code || codeEx.advancedCode || codeEx.code,
          advancedTitle: st.codeSnippet.advancedTitle || codeEx.advancedTitle || st.codeSnippet.title,
          advancedExplanation: st.codeSnippet.advancedExplanation || codeEx.explanation,
          pythonBasicCode: st.codeSnippet.pythonBasicCode || pyEx?.basicCode,
          pythonAdvancedCode: st.codeSnippet.pythonAdvancedCode || pyEx?.advancedCode || pyEx?.code
        }
      };
    }
    return st;
  });

  if (!enrichedInput.some((s) => s.workedExample) && lesson.practiceProblem) {
    const sample = lesson.practiceProblem.sampleCases?.[0];
    const worked = {
      problem: lesson.practiceProblem.description,
      steps: [
        `Bước 1 (Đọc hiểu I/O): Input: ${lesson.practiceProblem.inputFormat} | Output: ${lesson.practiceProblem.outputFormat}`,
        ...(sample
          ? [
              `Bước 2 (Chạy tay test mẫu): Input "${sample.input}" → Output "${sample.output}"${
                sample.explanation ? ` (${sample.explanation})` : ''
              }`
            ]
          : []),
        `Bước 3 (Phân tích & Tối ưu): ${lesson.practiceProblem.solutionAnalysis}`
      ],
      answer: `Time Complexity: ${lesson.complexity.time} · Space Complexity: ${lesson.complexity.space}`
    };

    const practiceDualSnippet = {
      language: 'cpp' as const,
      title: `Code Mẫu 2 Cấp Độ (${lesson.practiceProblem.title})`,
      code: lesson.practiceProblem.fullSolutionCpp,
      basicTitle: `Cơ bản (Tối giản): ${lesson.practiceProblem.title}`,
      basicCode: lesson.practiceProblem.basicSolutionCpp || cppEx?.basicCode,
      basicExplanation:
        lesson.practiceProblem.basicAnalysis ||
        'Cài đặt tối giản viết thẳng trong main(), hạn chế tách hàm phụ và kỹ thuật nâng cao.',
      advancedTitle: `Nâng cao / Chuyên: ${lesson.practiceProblem.title}`,
      advancedCode: lesson.practiceProblem.fullSolutionCpp,
      advancedExplanation: lesson.practiceProblem.solutionAnalysis,
      pythonBasicCode: lesson.practiceProblem.basicSolutionPython || pyEx?.basicCode,
      pythonAdvancedCode: lesson.practiceProblem.fullSolutionPython || pyEx?.code
    };

    if (hasCustomCS && enrichedInput.length > 0) {
      const lastIdx = enrichedInput.length - 1;
      enrichedInput[lastIdx] = {
        ...enrichedInput[lastIdx],
        workedExample: worked,
        codeSnippet: enrichedInput[lastIdx].codeSnippet || practiceDualSnippet
      };
    } else {
      enrichedInput.push({
        stepTitle: `${enrichedInput.length + 1}. Phân tích Bài toán Áp dụng: ${lesson.practiceProblem.title}`,
        stepType: 'example',
        teacherExplanation: `${lesson.practiceProblem.description}\n\n**Phân tích thuật toán chuẩn**: ${lesson.practiceProblem.solutionAnalysis}`,
        workedExample: worked,
        codeSnippet: practiceDualSnippet,
        keyTakeaway: `Luôn tự chạy tay trên test mẫu và kiểm tra giới hạn ${lesson.complexity.time} trước khi nhấn Nộp bài.`
      });
    }
  }

  return enrichedInput.map((st, idx) => {
    const inlineFormulas = extractInlineFormulas(st.teacherExplanation);
    const complexityFormula = `\\text{Time: } ${lesson.complexity.time.replace(/O\(/g, '\\mathcal{O}(')}, \\quad \\text{Space: } ${lesson.complexity.space.replace(/O\(/g, '\\mathcal{O}(')}`;
    const primaryFormula =
      st.formulaSection?.primaryFormula ||
      st.formulaHighlight ||
      inlineFormulas[0] ||
      complexityFormula;

    const conceptSection = st.conceptSection || st.teacherExplanation;
    const csDeepDiveHint =
      lesson.level === 'Cơ bản'
        ? `**Hướng dẫn cài đặt & Lưu ý nhập môn (${lesson.level})**:\n• Chạy tay từng bước thuật toán với 1 bộ dữ liệu nhỏ để hiểu rõ biến chạy thay đổi thế nào.\n• Chú ý kiểu dữ liệu (\`long long\` nếu số vượt $2\\cdot 10^9$) và trường hợp biên ($N = 0, N = 1$).`
        : lesson.level === 'Trung cấp'
        ? `**Tối ưu thuật toán & Lưu ý thực hành (${lesson.level})**:\n• Đối chiếu độ phức tạp \`${lesson.complexity.time}\` với giới hạn $N$ của đề bài để chọn thuật toán đủ nhanh dưới $1\\text{ giây}$.\n• Kiểm tra khởi tạo mảng/giá trị ban đầu và các trường hợp biên ($N = 1$, phần tử trùng lặp, số âm).`
        : `**Phân tích chuyên sâu & Bẫy thi HSG Tin học (${lesson.level})**:\n• Kiểm soát chặt độ phức tạp \`${lesson.complexity.time}\` (ngưỡng $\\approx 10^8$ phép tính/giây), bộ nhớ \`${lesson.complexity.space}\` và phép nhân/cộng cần \`long long\` hoặc modulo.\n• Kiểm tra mọi test biên: đồ thị không liên thông, chu trình âm, $N = 0/1$ và dùng Fast I/O tránh TLE.`;

    const deepDiveSection = st.deepDiveSection || `${st.teacherExplanation}\n\n${csDeepDiveHint}`;

    const mcqs: LectureStepMCQ[] =
      st.miniQuiz && st.miniQuiz.length >= 2
        ? st.miniQuiz.slice(0, 2)
        : [
            {
              id: `${lesson.id}-s${idx}-q1`,
              question: `Với bài học "${lesson.title}", độ phức tạp thời gian và không gian chuẩn cần đạt ở phần "${stripLeadingNumber(st.stepTitle)}" là:`,
              options: [
                `A. Time: ${lesson.complexity.time} | Space: ${lesson.complexity.space}`,
                'B. Time: O(N^3) | Space: O(N^2)',
                'C. Time: O(2^N) | Space: O(N!)',
                'D. Không thể đánh giá được bằng ký hiệu Big-O'
              ],
              correctIndex: 0,
              explanation: `Thiết kế chuẩn của bài "${lesson.title}" đạt Time ${lesson.complexity.time} và Space ${lesson.complexity.space}.`
            },
            buildConditionCheckMCQ(
              `${lesson.id}-s${idx}-q2`,
              st.stepTitle,
              conceptSection,
              'cs',
              st.keyTakeaway
            )
          ];

    const miniEssay: LectureStepMiniEssay =
      st.miniEssay ||
      buildSectionMiniEssay(
        `${lesson.id}-s${idx}-e1`,
        st.stepTitle,
        conceptSection,
        primaryFormula,
        deepDiveSection,
        'cs',
        st.keyTakeaway
      );

    // Attach beginner-friendly quick intuition, dry-run trace, and common mistakes cleanly
    const stepQuickIntuition =
      st.quickIntuition ||
      (idx === 0
        ? easyGuide.quickIntuition
        : `Trọng tâm bước ${idx + 1} (${stripLeadingNumber(st.stepTitle)}): ${st.keyTakeaway || lesson.topic}`);

    const stepDryRun =
      st.dryRunTrace ||
      (idx === 0 || idx === enrichedInput.length - 1 || Boolean(st.codeSnippet)
        ? easyGuide.dryRunTrace
        : undefined);

    const stepMistakes =
      st.commonMistakes && st.commonMistakes.length > 0
        ? st.commonMistakes
        : easyGuide.commonMistakes;

    return enrichLectureStepWithConceptsAndAnnotations(
      {
        ...st,
        quickIntuition: stepQuickIntuition,
        dryRunTrace: stepDryRun,
        commonMistakes: stepMistakes,
        conceptSection,
        formulaSection: st.formulaSection || {
          primaryFormula,
          secondaryFormulas: inlineFormulas.filter((f) => f !== primaryFormula).slice(0, 2),
          variablesNote: buildVariablesNote('cs', primaryFormula, lesson.topic, st.keyTakeaway, {
            csLevel: lesson.level
          })
        },
        deepDiveSection,
        miniQuiz: mcqs,
        miniEssay
      },
      {
        subject: 'cs',
        lessonTitle: lesson.title,
        grade: lesson.level,
        keyFormulas: [complexityFormula]
      },
      idx
    );
  });
}
