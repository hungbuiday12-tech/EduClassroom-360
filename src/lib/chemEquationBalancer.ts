import { PERIODIC_ELEMENTS_118 } from '../data/periodicElements118';

const ATOMIC_MASS_BY_SYMBOL = new Map<string, number>(
  PERIODIC_ELEMENTS_118.map((el) => [el.sym, el.mass])
);

export interface BalancedSpecies {
  rawFormula: string;
  cleanFormula: string;
  displayFormula: string;
  coefficient: number;
  molarMass: number;
  side: 'reactant' | 'product';
  atomCounts: Record<string, number>;
  charge: number;
}

export interface BalancedEquationResult {
  ok: boolean;
  errorVi?: string;
  errorEn?: string;
  reactants: BalancedSpecies[];
  products: BalancedSpecies[];
  formattedEquation: string;
}

export interface ChemEquationPreset {
  id: string;
  labelVi: string;
  labelEn: string;
  equation: string;
}

export const CHEM_EQUATION_PRESETS: ChemEquationPreset[] = [
  {
    id: 'al-hno3',
    labelVi: 'Nhôm + HNO₃ loãng',
    labelEn: 'Al + HNO₃',
    equation: 'Al + HNO3 -> Al(NO3)3 + NO + H2O'
  },
  {
    id: 'kmno4-hcl',
    labelVi: 'Điều chế Cl₂ (KMnO₄)',
    labelEn: 'KMnO₄ + HCl',
    equation: 'KMnO4 + HCl -> KCl + MnCl2 + Cl2 + H2O'
  },
  {
    id: 'fes2-o2',
    labelVi: 'Đốt quặng Pyrit sắt',
    labelEn: 'FeS₂ + O₂',
    equation: 'FeS2 + O2 -> Fe2O3 + SO2'
  },
  {
    id: 'cu-h2so4',
    labelVi: 'Đồng + H₂SO₄ đặc',
    labelEn: 'Cu + H₂SO₄',
    equation: 'Cu + H2SO4 -> CuSO4 + SO2 + H2O'
  },
  {
    id: 'fe3o4-hno3',
    labelVi: 'Fe₃O₄ + HNO₃',
    labelEn: 'Fe₃O₄ + HNO₃',
    equation: 'Fe3O4 + HNO3 -> Fe(NO3)3 + NO + H2O'
  },
  {
    id: 'ethanol-comb',
    labelVi: 'Đốt cháy Etanol',
    labelEn: 'C₂H₅OH + O₂',
    equation: 'C2H5OH + O2 -> CO2 + H2O'
  }
];

const SUBSCRIPT_MAP: Record<string, string> = {
  '0': '₀',
  '1': '₁',
  '2': '₂',
  '3': '₃',
  '4': '₄',
  '5': '₅',
  '6': '₆',
  '7': '₇',
  '8': '₈',
  '9': '₉'
};

export function formatChemicalSubscripts(formula: string): string {
  // Replace numbers directly following element symbols, ')', ']', or hydration dots cleanly
  return formula
    .replace(/([A-Za-z\)\]])([0-9]+)/g, (_m, prefix: string, digits: string) => {
      const sub = digits
        .split('')
        .map((d) => SUBSCRIPT_MAP[d] ?? d)
        .join('');
      return `${prefix}${sub}`;
    })
    .replace(/\*/g, '·');
}

const SUPERSCRIPT_DIGITS: Record<string, string> = {
  '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4',
  '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9'
};

function normalizeRawFormula(raw: string): string {
  let out = raw.trim();
  // Convert Unicode subscripts back to ASCII digits
  out = out.replace(/[₀-₉]/g, (ch) => SUPERSCRIPT_DIGITS[ch] ?? ch);
  // Normalize middle dots
  out = out.replace(/[•∙·]/g, '.');
  // Strip leading stoichiometric digits (e.g. "2H2O" -> "H2O")
  out = out.replace(/^\d+\s*/, '');
  return out.trim();
}

function mergeAtomCounts(
  target: Record<string, number>,
  source: Record<string, number>,
  multiplier: number
) {
  for (const [el, count] of Object.entries(source)) {
    target[el] = (target[el] || 0) + count * multiplier;
  }
}

function parseFormulaSegment(seg: string): Record<string, number> {
  const stack: Record<string, number>[] = [{}];
  let i = 0;

  while (i < seg.length) {
    const ch = seg[i];
    if (ch === '(' || ch === '[' || ch === '{') {
      stack.push({});
      i += 1;
      continue;
    }

    if (ch === ')' || ch === ']' || ch === '}') {
      if (stack.length <= 1) {
        throw new Error(`Dư dấu ngoặc đóng "${ch}" trong "${seg}"`);
      }
      i += 1;
      let numStr = '';
      while (i < seg.length && /[0-9]/.test(seg[i])) {
        numStr += seg[i];
        i += 1;
      }
      const mult = numStr ? Number(numStr) : 1;
      const top = stack.pop()!;
      mergeAtomCounts(stack[stack.length - 1], top, mult);
      continue;
    }

    if (/[A-Z]/.test(ch)) {
      let sym = ch;
      i += 1;
      while (i < seg.length && /[a-z]/.test(seg[i])) {
        sym += seg[i];
        i += 1;
      }
      if (!ATOMIC_MASS_BY_SYMBOL.has(sym)) {
        throw new Error(`Không nhận diện được nguyên tố "${sym}"`);
      }
      let numStr = '';
      while (i < seg.length && /[0-9]/.test(seg[i])) {
        numStr += seg[i];
        i += 1;
      }
      const count = numStr ? Number(numStr) : 1;
      stack[stack.length - 1][sym] = (stack[stack.length - 1][sym] || 0) + count;
      continue;
    }

    throw new Error(`Kí tự không hợp lệ "${ch}" trong công thức "${seg}"`);
  }

  if (stack.length !== 1) {
    throw new Error(`Thiếu dấu đóng ngoặc trong "${seg}"`);
  }
  return stack[0];
}

export function parseChemicalFormula(rawInput: string): {
  cleanFormula: string;
  displayFormula: string;
  atomCounts: Record<string, number>;
  charge: number;
  molarMass: number;
} {
  let clean = normalizeRawFormula(rawInput);
  if (!clean) {
    throw new Error('Công thức hóa học trống');
  }

  // Optional trailing ionic charge like "^2+", "^2-", "^+", "^-"
  let charge = 0;
  const caretMatch = clean.match(/\^(\d*)([+-])$/);
  if (caretMatch) {
    const mag = caretMatch[1] ? Number(caretMatch[1]) : 1;
    charge = caretMatch[2] === '+' ? mag : -mag;
    clean = clean.slice(0, caretMatch.index).trim();
  }

  if (clean === 'e' || clean === 'e-') {
    return {
      cleanFormula: 'e⁻',
      displayFormula: 'e⁻',
      atomCounts: {},
      charge: clean === 'e-' ? -1 : charge || -1,
      molarMass: 0
    };
  }

  // Split hydrate segments on "." or "*"
  const parts = clean.split(/[.*]/).map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) {
    throw new Error('Công thức hóa học không hợp lệ');
  }

  const totalAtoms: Record<string, number> = {};
  for (let idx = 0; idx < parts.length; idx += 1) {
    let part = parts[idx];
    let hydrateMult = 1;
    if (idx > 0) {
      const m = part.match(/^(\d+)(.+)$/);
      if (m) {
        hydrateMult = Number(m[1]);
        part = m[2];
      }
    }
    const counts = parseFormulaSegment(part);
    mergeAtomCounts(totalAtoms, counts, hydrateMult);
  }

  if (Object.keys(totalAtoms).length === 0) {
    throw new Error(`Không tìm thấy nguyên tố trong "${rawInput}"`);
  }

  let molarMass = 0;
  for (const [sym, count] of Object.entries(totalAtoms)) {
    const atomic = ATOMIC_MASS_BY_SYMBOL.get(sym) ?? 0;
    molarMass += atomic * count;
  }

  return {
    cleanFormula: clean,
    displayFormula: formatChemicalSubscripts(rawInput.trim().replace(/^\d+\s*/, '')),
    atomCounts: totalAtoms,
    charge,
    molarMass
  };
}

// ---------- Exact BigInt Fraction Arithmetic ----------

interface Fraction {
  num: bigint;
  den: bigint;
}

function absBigInt(a: bigint): bigint {
  return a < 0n ? -a : a;
}

function gcdBigInt(a: bigint, b: bigint): bigint {
  let x = absBigInt(a);
  let y = absBigInt(b);
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

function lcmBigInt(a: bigint, b: bigint): bigint {
  if (a === 0n || b === 0n) return 0n;
  return absBigInt((a / gcdBigInt(a, b)) * b);
}

function frac(num: bigint, den: bigint = 1n): Fraction {
  if (den === 0n) throw new Error('Division by zero in fraction');
  if (num === 0n) return { num: 0n, den: 1n };
  let n = num;
  let d = den;
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  const g = gcdBigInt(n, d);
  return { num: n / g, den: d / g };
}

function addFrac(a: Fraction, b: Fraction): Fraction {
  return frac(a.num * b.den + b.num * a.den, a.den * b.den);
}

function subFrac(a: Fraction, b: Fraction): Fraction {
  return frac(a.num * b.den - b.num * a.den, a.den * b.den);
}

function mulFrac(a: Fraction, b: Fraction): Fraction {
  return frac(a.num * b.num, a.den * b.den);
}

function divFrac(a: Fraction, b: Fraction): Fraction {
  return frac(a.num * b.den, a.den * b.num);
}

function splitSpeciesSide(sideText: string): string[] {
  // Split on "+" unless it looks like an ionic charge at end of a formula (e.g. Fe^2+)
  const tokens: string[] = [];
  let buf = '';
  for (let i = 0; i < sideText.length; i += 1) {
    const ch = sideText[i];
    if (ch === '+') {
      const prev = sideText[i - 1] ?? '';
      const next = sideText[i + 1] ?? '';
      const isChargePlus = prev === '^' || (/\d/.test(prev) && (next === ' ' || next === '' || next === undefined));
      if (!isChargePlus && buf.trim()) {
        tokens.push(buf.trim());
        buf = '';
        continue;
      }
    }
    buf += ch;
  }
  if (buf.trim()) tokens.push(buf.trim());
  return tokens;
}

export function balanceChemicalEquation(input: string): BalancedEquationResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      ok: false,
      errorVi: 'Nhập phương trình hóa học (vd: Fe + HCl -> FeCl2 + H2)',
      errorEn: 'Enter a chemical equation (e.g. Fe + HCl -> FeCl2 + H2)',
      reactants: [],
      products: [],
      formattedEquation: ''
    };
  }

  // Split reaction arrow (->, -->, =>, ==>, →, ⇌, =)
  const normalizedArrow = trimmed
    .replace(/-->|==>|=>|→|⇌|=/g, '->');
  const arrowParts = normalizedArrow.split('->');
  if (arrowParts.length !== 2 || !arrowParts[0].trim() || !arrowParts[1].trim()) {
    return {
      ok: false,
      errorVi: 'Dùng dấu "->" hoặc "=" để ngăn cách chất tham gia và sản phẩm.',
      errorEn: 'Use "->" or "=" to separate reactants and products.',
      reactants: [],
      products: [],
      formattedEquation: ''
    };
  }

  try {
    const rawReactants = splitSpeciesSide(arrowParts[0]);
    const rawProducts = splitSpeciesSide(arrowParts[1]);
    if (rawReactants.length === 0 || rawProducts.length === 0) {
      return {
        ok: false,
        errorVi: 'Cần ít nhất 1 chất tham gia và 1 sản phẩm.',
        errorEn: 'At least one reactant and one product are required.',
        reactants: [],
        products: [],
        formattedEquation: ''
      };
    }

    const parsedReactants = rawReactants.map((r) => ({ raw: r, ...parseChemicalFormula(r) }));
    const parsedProducts = rawProducts.map((p) => ({ raw: p, ...parseChemicalFormula(p) }));
    const allSpecies = [
      ...parsedReactants.map((s) => ({ ...s, side: 'reactant' as const })),
      ...parsedProducts.map((s) => ({ ...s, side: 'product' as const }))
    ];

    const elementSet = new Set<string>();
    let hasCharge = false;
    for (const sp of allSpecies) {
      for (const el of Object.keys(sp.atomCounts)) elementSet.add(el);
      if (sp.charge !== 0) hasCharge = true;
    }

    const rowsKeys = Array.from(elementSet);
    if (hasCharge) rowsKeys.push('__charge');

    const numRows = rowsKeys.length;
    const numCols = allSpecies.length;

    // Build matrix A (numRows x numCols): reactants +, products -
    const matrix: Fraction[][] = rowsKeys.map((key) =>
      allSpecies.map((sp) => {
        const sign = sp.side === 'reactant' ? 1n : -1n;
        const val =
          key === '__charge'
            ? BigInt(sp.charge)
            : BigInt(sp.atomCounts[key] || 0);
        return frac(sign * val, 1n);
      })
    );

    // Gaussian Elimination to Reduced Row Echelon Form (RREF)
    const pivotCols: number[] = [];
    let r = 0;
    for (let c = 0; c < numCols && r < numRows; c += 1) {
      let pivotRow = -1;
      for (let i = r; i < numRows; i += 1) {
        if (matrix[i][c].num !== 0n) {
          pivotRow = i;
          break;
        }
      }
      if (pivotRow === -1) continue;

      if (pivotRow !== r) {
        const tmp = matrix[r];
        matrix[r] = matrix[pivotRow];
        matrix[pivotRow] = tmp;
      }

      const pivotVal = matrix[r][c];
      for (let j = c; j < numCols; j += 1) {
        matrix[r][j] = divFrac(matrix[r][j], pivotVal);
      }

      for (let i = 0; i < numRows; i += 1) {
        if (i !== r && matrix[i][c].num !== 0n) {
          const factor = matrix[i][c];
          for (let j = c; j < numCols; j += 1) {
            matrix[i][j] = subFrac(matrix[i][j], mulFrac(factor, matrix[r][j]));
          }
        }
      }

      pivotCols.push(c);
      r += 1;
    }

    const pivotSet = new Set(pivotCols);
    const freeCols: number[] = [];
    for (let c = 0; c < numCols; c += 1) {
      if (!pivotSet.has(c)) freeCols.push(c);
    }

    if (freeCols.length === 0) {
      return {
        ok: false,
        errorVi: 'Không thể cân bằng phương trình này (chỉ có nghiệm 0). Kiểm tra công thức hai vế.',
        errorEn: 'Unable to balance this equation (trivial zero solution only). Check both sides.',
        reactants: [],
        products: [],
        formattedEquation: ''
      };
    }

    if (freeCols.length > 1) {
      return {
        ok: false,
        errorVi: 'Phương trình có nhiều hệ số tự do độc lập — hãy tách thành từng phản ứng riêng.',
        errorEn: 'Equation has multiple independent solutions — split into separate reactions.',
        reactants: [],
        products: [],
        formattedEquation: ''
      };
    }

    const freeCol = freeCols[0];
    const vec: Fraction[] = Array.from({ length: numCols }, () => frac(0n, 1n));
    vec[freeCol] = frac(1n, 1n);

    for (let rowIdx = 0; rowIdx < pivotCols.length; rowIdx += 1) {
      const pCol = pivotCols[rowIdx];
      vec[pCol] = frac(-matrix[rowIdx][freeCol].num, matrix[rowIdx][freeCol].den);
    }

    // Make first entry positive if all negative
    if (vec[0].num < 0n) {
      for (let i = 0; i < vec.length; i += 1) {
        vec[i] = frac(-vec[i].num, vec[i].den);
      }
    }

    // Scale by LCM of denominators
    let commonDen = 1n;
    for (const f of vec) {
      commonDen = lcmBigInt(commonDen, f.den);
    }
    let ints = vec.map((f) => (f.num * commonDen) / f.den);

    // Reduce by overall GCD
    let overallGcd = 0n;
    for (const val of ints) {
      overallGcd = overallGcd === 0n ? absBigInt(val) : gcdBigInt(overallGcd, val);
    }
    if (overallGcd > 1n) {
      ints = ints.map((val) => val / overallGcd);
    }

    if (ints.some((v) => v <= 0n)) {
      return {
        ok: false,
        errorVi: 'Không tìm được bộ hệ số nguyên dương hợp lệ. Kiểm tra lại chất tham gia & sản phẩm.',
        errorEn: 'No strictly positive integer coefficients exist. Verify reactants & products.',
        reactants: [],
        products: [],
        formattedEquation: ''
      };
    }

    const balancedAll: BalancedSpecies[] = allSpecies.map((sp, idx) => ({
      rawFormula: sp.raw,
      cleanFormula: sp.cleanFormula,
      displayFormula: sp.displayFormula,
      coefficient: Number(ints[idx]),
      molarMass: sp.molarMass,
      side: sp.side,
      atomCounts: sp.atomCounts,
      charge: sp.charge
    }));

    const reactants = balancedAll.filter((s) => s.side === 'reactant');
    const products = balancedAll.filter((s) => s.side === 'product');

    const fmtSide = (list: BalancedSpecies[]) =>
      list
        .map((s) => (s.coefficient === 1 ? s.displayFormula : `${s.coefficient}${s.displayFormula}`))
        .join(' + ');

    const formattedEquation = `${fmtSide(reactants)} → ${fmtSide(products)}`;

    return {
      ok: true,
      reactants,
      products,
      formattedEquation
    };
  } catch (err) {
    return {
      ok: false,
      errorVi: err instanceof Error ? err.message : 'Lỗi phân tích công thức hóa học',
      errorEn: err instanceof Error ? err.message : 'Chemical formula parsing error',
      reactants: [],
      products: [],
      formattedEquation: ''
    };
  }
}
