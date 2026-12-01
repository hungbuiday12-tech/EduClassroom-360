export type AngleMode = 'DEG' | 'RAD';

export interface CalcEvaluationResult {
  ok: boolean;
  value?: number;
  formatted: string;
  error?: string;
}

export interface StemConstantItem {
  id: string;
  symbol: string;
  insertValue: string;
  displayValue: string;
  unit: string;
  nameVi: string;
  nameEn: string;
}

export interface UnitDefinition {
  id: string;
  label: string;
  nameVi: string;
  nameEn: string;
  toBase: (val: number) => number;
  fromBase: (base: number) => number;
}

export interface UnitCategory {
  id: string;
  labelVi: string;
  labelEn: string;
  units: UnitDefinition[];
}

export const STEM_CONSTANTS: StemConstantItem[] = [
  {
    id: 'g',
    symbol: 'g',
    insertValue: '9.81',
    displayValue: '9.81',
    unit: 'm/s²',
    nameVi: 'Gia tốc trọng trường chuẩn',
    nameEn: 'Standard gravity'
  },
  {
    id: 'vm',
    symbol: 'Vₘ',
    insertValue: '24.79',
    displayValue: '24.79',
    unit: 'L/mol',
    nameVi: 'Thể tích mol khí ở ĐKC (25°C, 1 bar)',
    nameEn: 'Molar gas volume at STP (25°C, 1 bar)'
  },
  {
    id: 'na',
    symbol: 'Nₐ',
    insertValue: '6.02214076e23',
    displayValue: '6.022 × 10²³',
    unit: 'mol⁻¹',
    nameVi: 'Hằng số Avogadro',
    nameEn: 'Avogadro constant'
  },
  {
    id: 'r_gas',
    symbol: 'R',
    insertValue: '8.31446',
    displayValue: '8.314',
    unit: 'J/(mol·K)',
    nameVi: 'Hằng số khí lí tưởng',
    nameEn: 'Ideal gas constant'
  },
  {
    id: 'c_light',
    symbol: 'c',
    insertValue: '299792458',
    displayValue: '2.998 × 10⁸',
    unit: 'm/s',
    nameVi: 'Tốc độ ánh sáng trong chân không',
    nameEn: 'Speed of light in vacuum'
  },
  {
    id: 'h_planck',
    symbol: 'h',
    insertValue: '6.62607e-34',
    displayValue: '6.626 × 10⁻³⁴',
    unit: 'J·s',
    nameVi: 'Hằng số Planck',
    nameEn: 'Planck constant'
  },
  {
    id: 'e_charge',
    symbol: 'e⁻',
    insertValue: '1.602176e-19',
    displayValue: '1.602 × 10⁻¹⁹',
    unit: 'C',
    nameVi: 'Điện tích nguyên tố',
    nameEn: 'Elementary charge'
  },
  {
    id: 'k_boltz',
    symbol: 'k_B',
    insertValue: '1.380649e-23',
    displayValue: '1.381 × 10⁻²³',
    unit: 'J/K',
    nameVi: 'Hằng số Boltzmann',
    nameEn: 'Boltzmann constant'
  }
];

const linearUnit = (
  id: string,
  label: string,
  nameVi: string,
  nameEn: string,
  factorToBase: number
): UnitDefinition => ({
  id,
  label,
  nameVi,
  nameEn,
  toBase: (v) => v * factorToBase,
  fromBase: (b) => b / factorToBase
});

export const STEM_UNIT_CATEGORIES: UnitCategory[] = [
  {
    id: 'length',
    labelVi: 'Độ dài',
    labelEn: 'Length',
    units: [
      linearUnit('nm', 'nm', 'Nanomét', 'Nanometer', 1e-9),
      linearUnit('um', 'µm', 'Micromét', 'Micrometer', 1e-6),
      linearUnit('mm', 'mm', 'Milimét', 'Millimeter', 1e-3),
      linearUnit('cm', 'cm', 'Xentimét', 'Centimeter', 1e-2),
      linearUnit('dm', 'dm', 'Đềximét', 'Decimeter', 1e-1),
      linearUnit('m', 'm', 'Mét', 'Meter', 1),
      linearUnit('km', 'km', 'Kilômét', 'Kilometer', 1e3),
      linearUnit('inch', 'in', 'Inch', 'Inch', 0.0254),
      linearUnit('ft', 'ft', 'Foot', 'Foot', 0.3048)
    ]
  },
  {
    id: 'mass',
    labelVi: 'Khối lượng',
    labelEn: 'Mass',
    units: [
      linearUnit('ug', 'µg', 'Microgam', 'Microgram', 1e-9),
      linearUnit('mg', 'mg', 'Miligam', 'Milligram', 1e-6),
      linearUnit('g', 'g', 'Gam', 'Gram', 1e-3),
      linearUnit('kg', 'kg', 'Kilôgam', 'Kilogram', 1),
      linearUnit('ton', 'tấn', 'Tấn', 'Metric ton', 1e3),
      linearUnit('lb', 'lb', 'Pound', 'Pound', 0.45359237),
      linearUnit('amu', 'u (amu)', 'Đơn vị khối lượng nguyên tử', 'Atomic mass unit', 1.6605390666e-27)
    ]
  },
  {
    id: 'volume',
    labelVi: 'Thể tích',
    labelEn: 'Volume',
    units: [
      linearUnit('uL', 'µL', 'Microlít', 'Microliter', 1e-6),
      linearUnit('mL', 'mL (cm³)', 'Mililít / cm³', 'Milliliter / cm³', 1e-3),
      linearUnit('L', 'L (dm³)', 'Lít / dm³', 'Liter / dm³', 1),
      linearUnit('m3', 'm³', 'Mét khối', 'Cubic meter', 1e3)
    ]
  },
  {
    id: 'temperature',
    labelVi: 'Nhiệt độ',
    labelEn: 'Temperature',
    units: [
      {
        id: 'C',
        label: '°C',
        nameVi: 'Độ Celsius',
        nameEn: 'Celsius',
        toBase: (v) => v + 273.15,
        fromBase: (b) => b - 273.15
      },
      {
        id: 'K',
        label: 'K',
        nameVi: 'Kelvin',
        nameEn: 'Kelvin',
        toBase: (v) => v,
        fromBase: (b) => b
      },
      {
        id: 'F',
        label: '°F',
        nameVi: 'Độ Fahrenheit',
        nameEn: 'Fahrenheit',
        toBase: (v) => ((v - 32) * 5) / 9 + 273.15,
        fromBase: (b) => ((b - 273.15) * 9) / 5 + 32
      }
    ]
  },
  {
    id: 'pressure',
    labelVi: 'Áp suất',
    labelEn: 'Pressure',
    units: [
      linearUnit('Pa', 'Pa', 'Pascal', 'Pascal', 1),
      linearUnit('hPa', 'hPa', 'Hectopascal', 'Hectopascal', 100),
      linearUnit('kPa', 'kPa', 'Kilopascal', 'Kilopascal', 1000),
      linearUnit('bar', 'bar', 'Bar (ĐKC 1 bar)', 'Bar', 100000),
      linearUnit('atm', 'atm', 'Atmosphere', 'Atmosphere', 101325),
      linearUnit('mmHg', 'mmHg', 'Milimét thủy ngân', 'mmHg (Torr)', 133.3223874)
    ]
  },
  {
    id: 'energy',
    labelVi: 'Năng lượng',
    labelEn: 'Energy',
    units: [
      linearUnit('J', 'J', 'Joule', 'Joule', 1),
      linearUnit('kJ', 'kJ', 'Kilojoule', 'Kilojoule', 1000),
      linearUnit('cal', 'cal', 'Calorie', 'Calorie', 4.184),
      linearUnit('kcal', 'kcal', 'Kilocalorie', 'Kilocalorie', 4184),
      linearUnit('Wh', 'Wh', 'Oát giờ', 'Watt-hour', 3600),
      linearUnit('kWh', 'kWh', 'Kilôoát giờ', 'Kilowatt-hour', 3.6e6),
      linearUnit('eV', 'eV', 'Electronvolt', 'Electronvolt', 1.602176634e-19)
    ]
  },
  {
    id: 'speed',
    labelVi: 'Vận tốc',
    labelEn: 'Speed',
    units: [
      linearUnit('ms', 'm/s', 'Mét/giây', 'Meters per second', 1),
      linearUnit('kmh', 'km/h', 'Kilômét/giờ', 'Kilometers per hour', 1 / 3.6),
      linearUnit('cms', 'cm/s', 'Xentimét/giờ → cm/s', 'Centimeters per second', 0.01),
      linearUnit('knot', 'knot', 'Hải lí/giờ', 'Knot', 0.514444444)
    ]
  },
  {
    id: 'concentration',
    labelVi: 'Nồng độ',
    labelEn: 'Concentration',
    units: [
      linearUnit('M', 'mol/L (M)', 'Nồng độ mol/L', 'Molarity (M)', 1),
      linearUnit('mM', 'mmol/L (mM)', 'Milimol/L', 'Millimolar (mM)', 1e-3),
      linearUnit('uM', 'µmol/L (µM)', 'Micromol/L', 'Micromolar (µM)', 1e-6)
    ]
  }
];

export function convertStemUnit(
  value: number,
  fromUnitId: string,
  toUnitId: string,
  categoryId: string
): number | null {
  if (!Number.isFinite(value)) return null;
  const cat = STEM_UNIT_CATEGORIES.find((c) => c.id === categoryId);
  if (!cat) return null;
  const fromU = cat.units.find((u) => u.id === fromUnitId);
  const toU = cat.units.find((u) => u.id === toUnitId);
  if (!fromU || !toU) return null;
  const base = fromU.toBase(value);
  const out = toU.fromBase(base);
  if (!Number.isFinite(out)) return null;
  return out;
}

export function formatNumericReadout(num: number): string {
  if (!Number.isFinite(num)) return 'NaN';
  if (Object.is(num, -0) || Math.abs(num) < 1e-14) {
    return num === 0 ? '0' : num.toExponential(6).replace(/\.?0+e/, 'e');
  }
  const abs = Math.abs(num);
  if (abs >= 1e10 || (abs > 0 && abs < 1e-5)) {
    return num.toExponential(6).replace(/\.?0+e/, 'e');
  }
  const rounded = Number(num.toPrecision(12));
  if (Math.abs(rounded - Math.round(rounded)) < 1e-12 && Math.abs(rounded) < 1e12) {
    return String(Math.round(rounded));
  }
  return String(rounded);
}

// ---------- Safe Recursive-Descent Math Expression Parser ----------

type Token =
  | { type: 'number'; value: number }
  | { type: 'ident'; name: string }
  | { type: 'op'; op: string }
  | { type: 'lparen' }
  | { type: 'rparen' };

function tokenizeExpression(raw: string): Token[] {
  const normalized = raw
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

    // Numbers including scientific notation (e.g. 6.022e23, 1.6e-19, .5)
    if (/[0-9]/.test(ch) || (ch === '.' && i + 1 < normalized.length && /[0-9]/.test(normalized[i + 1]))) {
      let start = i;
      while (i < normalized.length && /[0-9.]/.test(normalized[i])) {
        i += 1;
      }
      if (i < normalized.length && (normalized[i] === 'e' || normalized[i] === 'E')) {
        const expNext = normalized[i + 1];
        const expAfter = normalized[i + 2];
        if (
          (expNext && /[0-9]/.test(expNext)) ||
          ((expNext === '+' || expNext === '-') && expAfter && /[0-9]/.test(expAfter))
        ) {
          i += 1; // 'e'
          if (normalized[i] === '+' || normalized[i] === '-') i += 1;
          while (i < normalized.length && /[0-9]/.test(normalized[i])) i += 1;
        }
      }
      const numVal = Number(normalized.slice(start, i));
      if (!Number.isFinite(numVal)) {
        throw new Error('Số không hợp lệ');
      }
      tokens.push({ type: 'number', value: numVal });
      continue;
    }

    // Identifiers (functions & constants)
    if (/[a-zA-Z_]/.test(ch)) {
      const start = i;
      while (i < normalized.length && /[a-zA-Z0-9_]/.test(normalized[i])) {
        i += 1;
      }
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

    if ('+-*/%^!'.includes(ch)) {
      tokens.push({ type: 'op', op: ch });
      i += 1;
      continue;
    }

    throw new Error(`Kí tự không hỗ trợ: "${ch}"`);
  }

  // Insert implicit multiplication where mathematically unambiguous:
  // number|rparen|const_ident|! followed by lparen|ident|number
  const CONST_NAMES = new Set(['pi', 'e', 'ans']);
  const withImplicit: Token[] = [];
  for (let idx = 0; idx < tokens.length; idx += 1) {
    const cur = tokens[idx];
    const prev = withImplicit[withImplicit.length - 1];
    if (prev) {
      const prevEndsValue =
        prev.type === 'number' ||
        prev.type === 'rparen' ||
        (prev.type === 'op' && prev.op === '!') ||
        (prev.type === 'ident' && CONST_NAMES.has(prev.name));
      const curStartsFactor =
        cur.type === 'lparen' || cur.type === 'ident' || cur.type === 'number';
      if (prevEndsValue && curStartsFactor) {
        withImplicit.push({ type: 'op', op: '*' });
      }
    }
    withImplicit.push(cur);
  }

  return withImplicit;
}

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0 || n > 170) {
    throw new Error('Giai thừa chỉ nhận số nguyên 0–170');
  }
  let res = 1;
  for (let k = 2; k <= n; k += 1) res *= k;
  return res;
}

export function evaluateStemExpression(
  expression: string,
  options?: { angleMode?: AngleMode; ans?: number }
): CalcEvaluationResult {
  const trimmed = expression.trim();
  if (!trimmed) {
    return { ok: false, formatted: '', error: '' };
  }

  const angleMode = options?.angleMode ?? 'DEG';
  const ansValue = options?.ans ?? 0;

  try {
    const tokens = tokenizeExpression(trimmed);
    if (tokens.length === 0) {
      return { ok: false, formatted: '', error: '' };
    }

    let pos = 0;
    const peek = (): Token | undefined => tokens[pos];
    const consume = (): Token => tokens[pos++];

    const toRad = (x: number) => (angleMode === 'DEG' ? (x * Math.PI) / 180 : x);
    const fromRad = (x: number) => (angleMode === 'DEG' ? (x * 180) / Math.PI : x);

    const callFunction = (name: string, arg: number): number => {
      switch (name) {
        case 'sin': {
          const val = Math.sin(toRad(arg));
          return Math.abs(val) < 1e-15 ? 0 : val;
        }
        case 'cos': {
          const val = Math.cos(toRad(arg));
          return Math.abs(val) < 1e-15 ? 0 : val;
        }
        case 'tan': {
          const c = Math.cos(toRad(arg));
          if (Math.abs(c) < 1e-15) throw new Error('tan không xác định');
          const val = Math.tan(toRad(arg));
          return Math.abs(val) < 1e-15 ? 0 : val;
        }
        case 'asin':
          if (arg < -1 || arg > 1) throw new Error('asin ngoài miền [-1, 1]');
          return fromRad(Math.asin(arg));
        case 'acos':
          if (arg < -1 || arg > 1) throw new Error('acos ngoài miền [-1, 1]');
          return fromRad(Math.acos(arg));
        case 'atan':
          return fromRad(Math.atan(arg));
        case 'sinh':
          return Math.sinh(arg);
        case 'cosh':
          return Math.cosh(arg);
        case 'tanh':
          return Math.tanh(arg);
        case 'sqrt':
          if (arg < 0) throw new Error('Căn bậc hai số âm');
          return Math.sqrt(arg);
        case 'cbrt':
          return Math.cbrt(arg);
        case 'abs':
          return Math.abs(arg);
        case 'ln':
          if (arg <= 0) throw new Error('ln(x) cần x > 0');
          return Math.log(arg);
        case 'log':
        case 'log10':
          if (arg <= 0) throw new Error('log(x) cần x > 0');
          return Math.log10(arg);
        case 'log2':
          if (arg <= 0) throw new Error('log₂(x) cần x > 0');
          return Math.log2(arg);
        case 'exp':
          return Math.exp(arg);
        case 'floor':
          return Math.floor(arg);
        case 'ceil':
          return Math.ceil(arg);
        case 'round':
          return Math.round(arg);
        case 'fact':
          return factorial(arg);
        default:
          throw new Error(`Hàm "${name}" chưa hỗ trợ`);
      }
    };

    const parseExpression = (): number => parseAdditive();

    const parseAdditive = (): number => {
      let left = parseMultiplicative();
      while (true) {
        const tok = peek();
        if (tok?.type === 'op' && (tok.op === '+' || tok.op === '-')) {
          consume();
          const right = parseMultiplicative();
          left = tok.op === '+' ? left + right : left - right;
        } else {
          break;
        }
      }
      return left;
    };

    const parseMultiplicative = (): number => {
      let left = parseUnary();
      while (true) {
        const tok = peek();
        if (tok?.type === 'op' && (tok.op === '*' || tok.op === '/' || tok.op === '%')) {
          consume();
          const right = parseUnary();
          if (tok.op === '*') {
            left *= right;
          } else if (tok.op === '/') {
            if (right === 0) throw new Error('Không thể chia cho 0');
            left /= right;
          } else {
            if (right === 0) throw new Error('Không thể chia lấy dư cho 0');
            left %= right;
          }
        } else {
          break;
        }
      }
      return left;
    };

    const parseUnary = (): number => {
      const tok = peek();
      if (tok?.type === 'op' && (tok.op === '+' || tok.op === '-')) {
        consume();
        const val = parseUnary();
        return tok.op === '-' ? -val : val;
      }
      return parsePower();
    };

    const parsePower = (): number => {
      const base = parsePostfix();
      const tok = peek();
      if (tok?.type === 'op' && tok.op === '^') {
        consume();
        const exponent = parseUnary(); // right-associative
        const res = Math.pow(base, exponent);
        if (!Number.isFinite(res)) throw new Error('Giá trị lũy thừa vượt giới hạn');
        return res;
      }
      return base;
    };

    const parsePostfix = (): number => {
      let val = parsePrimary();
      while (true) {
        const tok = peek();
        if (tok?.type === 'op' && tok.op === '!') {
          consume();
          val = factorial(val);
        } else {
          break;
        }
      }
      return val;
    };

    const parsePrimary = (): number => {
      const tok = peek();
      if (!tok) throw new Error('Biểu thức chưa hoàn chỉnh');

      if (tok.type === 'number') {
        consume();
        return tok.value;
      }

      if (tok.type === 'lparen') {
        consume();
        const val = parseExpression();
        const closing = peek();
        if (!closing || closing.type !== 'rparen') {
          throw new Error('Thiếu dấu đóng ngoặc ")"');
        }
        consume();
        return val;
      }

      if (tok.type === 'ident') {
        consume();
        if (tok.name === 'pi') return Math.PI;
        if (tok.name === 'e') return Math.E;
        if (tok.name === 'ans') return ansValue;

        const nextTok = peek();
        if (nextTok?.type === 'lparen') {
          consume();
          const arg = parseExpression();
          const closing = peek();
          if (!closing || closing.type !== 'rparen') {
            throw new Error(`Thiếu ")" sau ${tok.name}(...`);
          }
          consume();
          return callFunction(tok.name, arg);
        }
        // Allow unary-style function application like sin 30 or √9 -> sqrt 9
        const arg = parseUnary();
        return callFunction(tok.name, arg);
      }

      throw new Error('Cú pháp biểu thức không hợp lệ');
    };

    const result = parseExpression();
    if (pos < tokens.length) {
      throw new Error('Dư toán hạng hoặc dấu ngoặc');
    }
    if (!Number.isFinite(result)) {
      throw new Error('Kết quả không xác định');
    }

    return {
      ok: true,
      value: result,
      formatted: formatNumericReadout(result)
    };
  } catch (err) {
    return {
      ok: false,
      formatted: '',
      error: err instanceof Error ? err.message : 'Lỗi biểu thức'
    };
  }
}
