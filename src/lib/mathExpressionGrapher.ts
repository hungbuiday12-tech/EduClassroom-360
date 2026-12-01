export type MathAngleMode = 'RAD' | 'DEG';

type Token =
  | { type: 'number'; value: number }
  | { type: 'ident'; name: string }
  | { type: 'op'; op: string }
  | { type: 'lparen' }
  | { type: 'rparen' };

type AstNode =
  | { kind: 'num'; value: number }
  | { kind: 'const'; name: 'pi' | 'e' }
  | { kind: 'varX' }
  | { kind: 'unary'; op: '+' | '-'; arg: AstNode }
  | { kind: 'binary'; op: '+' | '-' | '*' | '/' | '^'; left: AstNode; right: AstNode }
  | { kind: 'call'; name: string; arg: AstNode };

export interface CompiledMathFunction {
  ok: boolean;
  error?: string;
  evaluate: (x: number) => number;
}

const CONST_OR_VAR_NAMES = new Set(['x', 'pi', 'e']);

function tokenizeMathExpr(raw: string): Token[] {
  const normalized = raw
    .replace(/y\s*=\s*/i, '')
    .replace(/f\s*\(\s*x\s*\)\s*=\s*/i, '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, 'pi')
    .replace(/√/g, 'sqrt')
    .replace(/,/g, '.')
    .trim();

  const tokens: Token[] = [];
  let i = 0;

  while (i < normalized.length) {
    const ch = normalized[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    if (/[0-9]/.test(ch) || (ch === '.' && i + 1 < normalized.length && /[0-9]/.test(normalized[i + 1]))) {
      const start = i;
      while (i < normalized.length && /[0-9.]/.test(normalized[i])) i += 1;
      if (i < normalized.length && (normalized[i] === 'e' || normalized[i] === 'E')) {
        const next1 = normalized[i + 1];
        const next2 = normalized[i + 2];
        if (
          (next1 && /[0-9]/.test(next1)) ||
          ((next1 === '+' || next1 === '-') && next2 && /[0-9]/.test(next2))
        ) {
          i += 1;
          if (normalized[i] === '+' || normalized[i] === '-') i += 1;
          while (i < normalized.length && /[0-9]/.test(normalized[i])) i += 1;
        }
      }
      const val = Number(normalized.slice(start, i));
      if (!Number.isFinite(val)) throw new Error('Số không hợp lệ');
      tokens.push({ type: 'number', value: val });
      continue;
    }

    if (/[a-zA-Z_]/.test(ch)) {
      const start = i;
      while (i < normalized.length && /[a-zA-Z0-9_]/.test(normalized[i])) i += 1;
      tokens.push({ type: 'ident', name: normalized.slice(start, i).toLowerCase() });
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i += 1;
      continue;
    }

    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i += 1;
      continue;
    }

    if ('+-*/^'.includes(ch)) {
      tokens.push({ type: 'op', op: ch });
      i += 1;
      continue;
    }

    throw new Error(`Kí tự không hỗ trợ: "${ch}"`);
  }

  // Insert implicit multiplication (e.g., 2x, 3sin(x), (x+1)(x-1), xpi)
  const withImplicit: Token[] = [];
  for (const cur of tokens) {
    const prev = withImplicit[withImplicit.length - 1];
    if (prev) {
      const prevEndsFactor =
        prev.type === 'number' ||
        prev.type === 'rparen' ||
        (prev.type === 'ident' && CONST_OR_VAR_NAMES.has(prev.name));
      const curStartsFactor =
        cur.type === 'lparen' || cur.type === 'ident' || cur.type === 'number';
      if (prevEndsFactor && curStartsFactor) {
        withImplicit.push({ type: 'op', op: '*' });
      }
    }
    withImplicit.push(cur);
  }
  return withImplicit;
}

const SUPPORTED_FUNCTIONS = new Set([
  'sin', 'cos', 'tan', 'asin', 'acos', 'atan',
  'sinh', 'cosh', 'tanh',
  'sqrt', 'cbrt', 'abs', 'ln', 'log', 'log10', 'log2', 'exp',
  'floor', 'ceil', 'round', 'sign'
]);

export function compileMathExpression(
  expr: string,
  angleMode: MathAngleMode = 'RAD'
): CompiledMathFunction {
  const trimmed = expr.trim();
  if (!trimmed) {
    return { ok: false, error: 'Biểu thức trống', evaluate: () => NaN };
  }

  try {
    const tokens = tokenizeMathExpr(trimmed);
    if (tokens.length === 0) {
      return { ok: false, error: 'Biểu thức trống', evaluate: () => NaN };
    }

    let pos = 0;
    const peek = (): Token | undefined => tokens[pos];
    const consume = (): Token => tokens[pos++];

    const parseAdd = (): AstNode => {
      let left = parseMul();
      while (true) {
        const tok = peek();
        if (tok?.type === 'op' && (tok.op === '+' || tok.op === '-')) {
          consume();
          const right = parseMul();
          left = { kind: 'binary', op: tok.op, left, right };
        } else {
          break;
        }
      }
      return left;
    };

    const parseMul = (): AstNode => {
      let left = parseUnary();
      while (true) {
        const tok = peek();
        if (tok?.type === 'op' && (tok.op === '*' || tok.op === '/')) {
          consume();
          const right = parseUnary();
          left = { kind: 'binary', op: tok.op, left, right };
        } else {
          break;
        }
      }
      return left;
    };

    const parseUnary = (): AstNode => {
      const tok = peek();
      if (tok?.type === 'op' && (tok.op === '+' || tok.op === '-')) {
        consume();
        return { kind: 'unary', op: tok.op, arg: parseUnary() };
      }
      return parsePower();
    };

    const parsePower = (): AstNode => {
      const base = parsePrimary();
      const tok = peek();
      if (tok?.type === 'op' && tok.op === '^') {
        consume();
        return { kind: 'binary', op: '^', left: base, right: parseUnary() };
      }
      return base;
    };

    const parsePrimary = (): AstNode => {
      const tok = peek();
      if (!tok) throw new Error('Biểu thức chưa hoàn chỉnh');

      if (tok.type === 'number') {
        consume();
        return { kind: 'num', value: tok.value };
      }

      if (tok.type === 'lparen') {
        consume();
        const inner = parseAdd();
        const closing = peek();
        if (!closing || closing.type !== 'rparen') {
          throw new Error('Thiếu dấu đóng ngoặc ")"');
        }
        consume();
        return inner;
      }

      if (tok.type === 'ident') {
        consume();
        if (tok.name === 'x') return { kind: 'varX' };
        if (tok.name === 'pi') return { kind: 'const', name: 'pi' };
        if (tok.name === 'e') return { kind: 'const', name: 'e' };

        if (!SUPPORTED_FUNCTIONS.has(tok.name)) {
          throw new Error(`Hàm "${tok.name}" chưa hỗ trợ`);
        }
        const nextTok = peek();
        if (nextTok?.type === 'lparen') {
          consume();
          const arg = parseAdd();
          const closing = peek();
          if (!closing || closing.type !== 'rparen') {
            throw new Error(`Thiếu ")" sau ${tok.name}(...)`);
          }
          consume();
          return { kind: 'call', name: tok.name, arg };
        }
        return { kind: 'call', name: tok.name, arg: parseUnary() };
      }

      throw new Error('Cú pháp không hợp lệ');
    };

    const root = parseAdd();
    if (pos < tokens.length) {
      throw new Error('Dư toán hạng hoặc ngoặc');
    }

    const toRad = (v: number) => (angleMode === 'DEG' ? (v * Math.PI) / 180 : v);
    const fromRad = (v: number) => (angleMode === 'DEG' ? (v * 180) / Math.PI : v);

    const evalNode = (node: AstNode, x: number): number => {
      switch (node.kind) {
        case 'num':
          return node.value;
        case 'const':
          return node.name === 'pi' ? Math.PI : Math.E;
        case 'varX':
          return x;
        case 'unary': {
          const v = evalNode(node.arg, x);
          return node.op === '-' ? -v : v;
        }
        case 'binary': {
          const l = evalNode(node.left, x);
          const r = evalNode(node.right, x);
          switch (node.op) {
            case '+':
              return l + r;
            case '-':
              return l - r;
            case '*':
              return l * r;
            case '/':
              return r === 0 ? NaN : l / r;
            case '^':
              return Math.pow(l, r);
          }
        }
        case 'call': {
          const v = evalNode(node.arg, x);
          if (!Number.isFinite(v)) return NaN;
          switch (node.name) {
            case 'sin':
              return Math.sin(toRad(v));
            case 'cos':
              return Math.cos(toRad(v));
            case 'tan': {
              const c = Math.cos(toRad(v));
              return Math.abs(c) < 1e-12 ? NaN : Math.tan(toRad(v));
            }
            case 'asin':
              return v < -1 || v > 1 ? NaN : fromRad(Math.asin(v));
            case 'acos':
              return v < -1 || v > 1 ? NaN : fromRad(Math.acos(v));
            case 'atan':
              return fromRad(Math.atan(v));
            case 'sinh':
              return Math.sinh(v);
            case 'cosh':
              return Math.cosh(v);
            case 'tanh':
              return Math.tanh(v);
            case 'sqrt':
              return v < 0 ? NaN : Math.sqrt(v);
            case 'cbrt':
              return Math.cbrt(v);
            case 'abs':
              return Math.abs(v);
            case 'ln':
              return v <= 0 ? NaN : Math.log(v);
            case 'log':
            case 'log10':
              return v <= 0 ? NaN : Math.log10(v);
            case 'log2':
              return v <= 0 ? NaN : Math.log2(v);
            case 'exp':
              return Math.exp(v);
            case 'floor':
              return Math.floor(v);
            case 'ceil':
              return Math.ceil(v);
            case 'round':
              return Math.round(v);
            case 'sign':
              return Math.sign(v);
            default:
              return NaN;
          }
        }
      }
    };

    return {
      ok: true,
      evaluate: (x: number) => evalNode(root, x)
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Lỗi biểu thức',
      evaluate: () => NaN
    };
  }
}

export interface DetectedGraphFeature {
  kind: 'root' | 'extrema';
  x: number;
  y: number;
}

export function analyzeVisibleFeatures(
  evaluate: (x: number) => number,
  xMin: number,
  xMax: number
): DetectedGraphFeature[] {
  const features: DetectedGraphFeature[] = [];
  const steps = 160;
  const dx = (xMax - xMin) / steps;
  if (!(dx > 0)) return features;

  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const x = xMin + i * dx;
    xs.push(x);
    ys.push(evaluate(x));
  }

  const pushUnique = (item: DetectedGraphFeature) => {
    const tooClose = features.some(
      (f) => f.kind === item.kind && Math.abs(f.x - item.x) < dx * 1.5
    );
    if (!tooClose && features.length < 8) {
      features.push(item);
    }
  };

  for (let i = 1; i < steps; i += 1) {
    const yPrev = ys[i - 1];
    const yCur = ys[i];
    const yNext = ys[i + 1];

    // Zero crossing detection with bisection refinement
    if (Number.isFinite(yPrev) && Number.isFinite(yCur)) {
      if (Math.abs(yCur) < 1e-6) {
        pushUnique({ kind: 'root', x: xs[i], y: 0 });
      } else if ((yPrev < 0 && yCur > 0) || (yPrev > 0 && yCur < 0)) {
        // Avoid asymptotes where jump is huge
        if (Math.abs(yCur - yPrev) < Math.max(10, (xMax - xMin) * 4)) {
          let lo = xs[i - 1];
          let hi = xs[i];
          let fLo = yPrev;
          for (let iter = 0; iter < 14; iter += 1) {
            const mid = (lo + hi) * 0.5;
            const fMid = evaluate(mid);
            if (!Number.isFinite(fMid)) break;
            if ((fLo < 0 && fMid > 0) || (fLo > 0 && fMid < 0)) {
              hi = mid;
            } else {
              lo = mid;
              fLo = fMid;
            }
          }
          const rx = (lo + hi) * 0.5;
          const ry = evaluate(rx);
          if (Number.isFinite(ry) && Math.abs(ry) < 0.25) {
            pushUnique({ kind: 'root', x: rx, y: 0 });
          }
        }
      }
    }

    // Local extrema (minima/maxima)
    if (Number.isFinite(yPrev) && Number.isFinite(yCur) && Number.isFinite(yNext)) {
      const isMax = yCur > yPrev && yCur >= yNext;
      const isMin = yCur < yPrev && yCur <= yNext;
      if ((isMax || isMin) && Math.abs(yCur - yPrev) < 20 && Math.abs(yCur - yNext) < 20) {
        // Golden-section / ternary refinement around [xs[i-1], xs[i+1]]
        let a = xs[i - 1];
        let b = xs[i + 1];
        for (let iter = 0; iter < 14; iter += 1) {
          const m1 = a + (b - a) / 3;
          const m2 = b - (b - a) / 3;
          const v1 = evaluate(m1);
          const v2 = evaluate(m2);
          if (!Number.isFinite(v1) || !Number.isFinite(v2)) break;
          if (isMax ? v1 < v2 : v1 > v2) {
            a = m1;
          } else {
            b = m2;
          }
        }
        const ex = (a + b) * 0.5;
        const ey = evaluate(ex);
        if (Number.isFinite(ey)) {
          pushUnique({ kind: 'extrema', x: ex, y: ey });
        }
      }
    }
  }

  return features;
}
