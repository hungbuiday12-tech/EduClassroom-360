export type SolubilityCode = 'T' | 'I' | 'K' | '-';

export interface SolubilityEntry {
  code: SolubilityCode;
  formula: string;
  noteVi?: string;
  noteEn?: string;
}

export interface MetalReactivityItem {
  symbol: string;
  nameVi: string;
  mnemonicVi: string;
  isHydrogen?: boolean;
  group: 'alkali_water' | 'acid_reactive' | 'hydrogen' | 'noble';
}

export type FormulaSubjectId = 'physics' | 'chemistry' | 'math' | 'biology';

export interface StemFormulaCard {
  id: string;
  subject: FormulaSubjectId;
  topicVi: string;
  topicEn: string;
  titleVi: string;
  titleEn: string;
  formula: string;
  variablesVi: string;
  variablesEn: string;
  keywords: string;
}

export const SOLUBILITY_ANIONS = [
  'OH⁻',
  'Cl⁻',
  'Br⁻',
  'NO₃⁻',
  'SO₄²⁻',
  'SO₃²⁻',
  'CO₃²⁻',
  'PO₄³⁻',
  'S²⁻'
] as const;

export const SOLUBILITY_CATIONS = [
  'K⁺',
  'Na⁺',
  'NH₄⁺',
  'Ba²⁺',
  'Ca²⁺',
  'Mg²⁺',
  'Al³⁺',
  'Zn²⁺',
  'Fe²⁺',
  'Fe³⁺',
  'Cu²⁺',
  'Pb²⁺',
  'Ag⁺'
] as const;

type AnionKey = (typeof SOLUBILITY_ANIONS)[number];
type CationKey = (typeof SOLUBILITY_CATIONS)[number];

const FORMULA_OVERRIDE: Record<string, string> = {
  'K⁺|OH⁻': 'KOH',
  'K⁺|Cl⁻': 'KCl',
  'K⁺|Br⁻': 'KBr',
  'K⁺|NO₃⁻': 'KNO₃',
  'K⁺|SO₄²⁻': 'K₂SO₄',
  'K⁺|SO₃²⁻': 'K₂SO₃',
  'K⁺|CO₃²⁻': 'K₂CO₃',
  'K⁺|PO₄³⁻': 'K₃PO₄',
  'K⁺|S²⁻': 'K₂S',

  'Na⁺|OH⁻': 'NaOH',
  'Na⁺|Cl⁻': 'NaCl',
  'Na⁺|Br⁻': 'NaBr',
  'Na⁺|NO₃⁻': 'NaNO₃',
  'Na⁺|SO₄²⁻': 'Na₂SO₄',
  'Na⁺|SO₃²⁻': 'Na₂SO₃',
  'Na⁺|CO₃²⁻': 'Na₂CO₃',
  'Na⁺|PO₄³⁻': 'Na₃PO₄',
  'Na⁺|S²⁻': 'Na₂S',

  'NH₄⁺|OH⁻': 'NH₃·H₂O',
  'NH₄⁺|Cl⁻': 'NH₄Cl',
  'NH₄⁺|Br⁻': 'NH₄Br',
  'NH₄⁺|NO₃⁻': 'NH₄NO₃',
  'NH₄⁺|SO₄²⁻': '(NH₄)₂SO₄',
  'NH₄⁺|SO₃²⁻': '(NH₄)₂SO₃',
  'NH₄⁺|CO₃²⁻': '(NH₄)₂CO₃',
  'NH₄⁺|PO₄³⁻': '(NH₄)₃PO₄',
  'NH₄⁺|S²⁻': '(NH₄)₂S',

  'Ba²⁺|OH⁻': 'Ba(OH)₂',
  'Ba²⁺|Cl⁻': 'BaCl₂',
  'Ba²⁺|Br⁻': 'BaBr₂',
  'Ba²⁺|NO₃⁻': 'Ba(NO₃)₂',
  'Ba²⁺|SO₄²⁻': 'BaSO₄',
  'Ba²⁺|SO₃²⁻': 'BaSO₃',
  'Ba²⁺|CO₃²⁻': 'BaCO₃',
  'Ba²⁺|PO₄³⁻': 'Ba₃(PO₄)₂',
  'Ba²⁺|S²⁻': 'BaS',

  'Ca²⁺|OH⁻': 'Ca(OH)₂',
  'Ca²⁺|Cl⁻': 'CaCl₂',
  'Ca²⁺|Br⁻': 'CaBr₂',
  'Ca²⁺|NO₃⁻': 'Ca(NO₃)₂',
  'Ca²⁺|SO₄²⁻': 'CaSO₄',
  'Ca²⁺|SO₃²⁻': 'CaSO₃',
  'Ca²⁺|CO₃²⁻': 'CaCO₃',
  'Ca²⁺|PO₄³⁻': 'Ca₃(PO₄)₂',
  'Ca²⁺|S²⁻': 'CaS',

  'Mg²⁺|OH⁻': 'Mg(OH)₂',
  'Mg²⁺|Cl⁻': 'MgCl₂',
  'Mg²⁺|Br⁻': 'MgBr₂',
  'Mg²⁺|NO₃⁻': 'Mg(NO₃)₂',
  'Mg²⁺|SO₄²⁻': 'MgSO₄',
  'Mg²⁺|SO₃²⁻': 'MgSO₃',
  'Mg²⁺|CO₃²⁻': 'MgCO₃',
  'Mg²⁺|PO₄³⁻': 'Mg₃(PO₄)₂',
  'Mg²⁺|S²⁻': 'MgS',

  'Al³⁺|OH⁻': 'Al(OH)₃',
  'Al³⁺|Cl⁻': 'AlCl₃',
  'Al³⁺|Br⁻': 'AlBr₃',
  'Al³⁺|NO₃⁻': 'Al(NO₃)₃',
  'Al³⁺|SO₄²⁻': 'Al₂(SO₄)₃',
  'Al³⁺|SO₃²⁻': 'Al₂(SO₃)₃',
  'Al³⁺|CO₃²⁻': 'Al₂(CO₃)₃',
  'Al³⁺|PO₄³⁻': 'AlPO₄',
  'Al³⁺|S²⁻': 'Al₂S₃',

  'Zn²⁺|OH⁻': 'Zn(OH)₂',
  'Zn²⁺|Cl⁻': 'ZnCl₂',
  'Zn²⁺|Br⁻': 'ZnBr₂',
  'Zn²⁺|NO₃⁻': 'Zn(NO₃)₂',
  'Zn²⁺|SO₄²⁻': 'ZnSO₄',
  'Zn²⁺|SO₃²⁻': 'ZnSO₃',
  'Zn²⁺|CO₃²⁻': 'ZnCO₃',
  'Zn²⁺|PO₄³⁻': 'Zn₃(PO₄)₂',
  'Zn²⁺|S²⁻': 'ZnS',

  'Fe²⁺|OH⁻': 'Fe(OH)₂',
  'Fe²⁺|Cl⁻': 'FeCl₂',
  'Fe²⁺|Br⁻': 'FeBr₂',
  'Fe²⁺|NO₃⁻': 'Fe(NO₃)₂',
  'Fe²⁺|SO₄²⁻': 'FeSO₄',
  'Fe²⁺|SO₃²⁻': 'FeSO₃',
  'Fe²⁺|CO₃²⁻': 'FeCO₃',
  'Fe²⁺|PO₄³⁻': 'Fe₃(PO₄)₂',
  'Fe²⁺|S²⁻': 'FeS',

  'Fe³⁺|OH⁻': 'Fe(OH)₃',
  'Fe³⁺|Cl⁻': 'FeCl₃',
  'Fe³⁺|Br⁻': 'FeBr₃',
  'Fe³⁺|NO₃⁻': 'Fe(NO₃)₃',
  'Fe³⁺|SO₄²⁻': 'Fe₂(SO₄)₃',
  'Fe³⁺|SO₃²⁻': 'Fe₂(SO₃)₃',
  'Fe³⁺|CO₃²⁻': 'Fe₂(CO₃)₃',
  'Fe³⁺|PO₄³⁻': 'FePO₄',
  'Fe³⁺|S²⁻': 'Fe₂S₃',

  'Cu²⁺|OH⁻': 'Cu(OH)₂',
  'Cu²⁺|Cl⁻': 'CuCl₂',
  'Cu²⁺|Br⁻': 'CuBr₂',
  'Cu²⁺|NO₃⁻': 'Cu(NO₃)₂',
  'Cu²⁺|SO₄²⁻': 'CuSO₄',
  'Cu²⁺|SO₃²⁻': 'CuSO₃',
  'Cu²⁺|CO₃²⁻': 'CuCO₃',
  'Cu²⁺|PO₄³⁻': 'Cu₃(PO₄)₂',
  'Cu²⁺|S²⁻': 'CuS',

  'Pb²⁺|OH⁻': 'Pb(OH)₂',
  'Pb²⁺|Cl⁻': 'PbCl₂',
  'Pb²⁺|Br⁻': 'PbBr₂',
  'Pb²⁺|NO₃⁻': 'Pb(NO₃)₂',
  'Pb²⁺|SO₄²⁻': 'PbSO₄',
  'Pb²⁺|SO₃²⁻': 'PbSO₃',
  'Pb²⁺|CO₃²⁻': 'PbCO₃',
  'Pb²⁺|PO₄³⁻': 'Pb₃(PO₄)₂',
  'Pb²⁺|S²⁻': 'PbS',

  'Ag⁺|OH⁻': 'AgOH',
  'Ag⁺|Cl⁻': 'AgCl',
  'Ag⁺|Br⁻': 'AgBr',
  'Ag⁺|NO₃⁻': 'AgNO₃',
  'Ag⁺|SO₄²⁻': 'Ag₂SO₄',
  'Ag⁺|SO₃²⁻': 'Ag₂SO₃',
  'Ag⁺|CO₃²⁻': 'Ag₂CO₃',
  'Ag⁺|PO₄³⁻': 'Ag₃PO₄',
  'Ag⁺|S²⁻': 'Ag₂S'
};

// Rows correspond to SOLUBILITY_CATIONS, columns to SOLUBILITY_ANIONS
const SOLUBILITY_CODES: Record<CationKey, Record<AnionKey, SolubilityCode>> = {
  'K⁺':   { 'OH⁻': 'T', 'Cl⁻': 'T', 'Br⁻': 'T', 'NO₃⁻': 'T', 'SO₄²⁻': 'T', 'SO₃²⁻': 'T', 'CO₃²⁻': 'T', 'PO₄³⁻': 'T', 'S²⁻': 'T' },
  'Na⁺':  { 'OH⁻': 'T', 'Cl⁻': 'T', 'Br⁻': 'T', 'NO₃⁻': 'T', 'SO₄²⁻': 'T', 'SO₃²⁻': 'T', 'CO₃²⁻': 'T', 'PO₄³⁻': 'T', 'S²⁻': 'T' },
  'NH₄⁺': { 'OH⁻': 'T', 'Cl⁻': 'T', 'Br⁻': 'T', 'NO₃⁻': 'T', 'SO₄²⁻': 'T', 'SO₃²⁻': 'T', 'CO₃²⁻': 'T', 'PO₄³⁻': 'T', 'S²⁻': 'T' },
  'Ba²⁺': { 'OH⁻': 'T', 'Cl⁻': 'T', 'Br⁻': 'T', 'NO₃⁻': 'T', 'SO₄²⁻': 'K', 'SO₃²⁻': 'K', 'CO₃²⁻': 'K', 'PO₄³⁻': 'K', 'S²⁻': 'T' },
  'Ca²⁺': { 'OH⁻': 'I', 'Cl⁻': 'T', 'Br⁻': 'T', 'NO₃⁻': 'T', 'SO₄²⁻': 'I', 'SO₃²⁻': 'K', 'CO₃²⁻': 'K', 'PO₄³⁻': 'K', 'S²⁻': 'I' },
  'Mg²⁺': { 'OH⁻': 'K', 'Cl⁻': 'T', 'Br⁻': 'T', 'NO₃⁻': 'T', 'SO₄²⁻': 'T', 'SO₃²⁻': 'I', 'CO₃²⁻': 'K', 'PO₄³⁻': 'K', 'S²⁻': '-' },
  'Al³⁺': { 'OH⁻': 'K', 'Cl⁻': 'T', 'Br⁻': 'T', 'NO₃⁻': 'T', 'SO₄²⁻': 'T', 'SO₃²⁻': '-', 'CO₃²⁻': '-', 'PO₄³⁻': 'K', 'S²⁻': '-' },
  'Zn²⁺': { 'OH⁻': 'K', 'Cl⁻': 'T', 'Br⁻': 'T', 'NO₃⁻': 'T', 'SO₄²⁻': 'T', 'SO₃²⁻': 'I', 'CO₃²⁻': 'K', 'PO₄³⁻': 'K', 'S²⁻': 'K' },
  'Fe²⁺': { 'OH⁻': 'K', 'Cl⁻': 'T', 'Br⁻': 'T', 'NO₃⁻': 'T', 'SO₄²⁻': 'T', 'SO₃²⁻': 'K', 'CO₃²⁻': 'K', 'PO₄³⁻': 'K', 'S²⁻': 'K' },
  'Fe³⁺': { 'OH⁻': 'K', 'Cl⁻': 'T', 'Br⁻': 'T', 'NO₃⁻': 'T', 'SO₄²⁻': 'T', 'SO₃²⁻': '-', 'CO₃²⁻': '-', 'PO₄³⁻': 'K', 'S²⁻': '-' },
  'Cu²⁺': { 'OH⁻': 'K', 'Cl⁻': 'T', 'Br⁻': 'T', 'NO₃⁻': 'T', 'SO₄²⁻': 'T', 'SO₃²⁻': 'K', 'CO₃²⁻': '-', 'PO₄³⁻': 'K', 'S²⁻': 'K' },
  'Pb²⁺': { 'OH⁻': 'K', 'Cl⁻': 'I', 'Br⁻': 'I', 'NO₃⁻': 'T', 'SO₄²⁻': 'K', 'SO₃²⁻': 'K', 'CO₃²⁻': 'K', 'PO₄³⁻': 'K', 'S²⁻': 'K' },
  'Ag⁺':  { 'OH⁻': '-', 'Cl⁻': 'K', 'Br⁻': 'K', 'NO₃⁻': 'T', 'SO₄²⁻': 'I', 'SO₃²⁻': 'K', 'CO₃²⁻': 'K', 'PO₄³⁻': 'K', 'S²⁻': 'K' }
};

const SPECIAL_PRECIPITATE_NOTES: Record<string, { vi: string; en: string }> = {
  'Ba²⁺|SO₄²⁻': { vi: 'Kết tủa trắng rất bền, không tan trong axit mạnh', en: 'White precipitate, insoluble in strong acids' },
  'Ca²⁺|CO₃²⁻': { vi: 'Kết tủa trắng (đá vôi), tan trong axit giải phóng CO₂', en: 'White precipitate (limestone), dissolves in acid' },
  'Mg²⁺|OH⁻': { vi: 'Kết tủa trắng dạng keo', en: 'White gelatinous precipitate' },
  'Al³⁺|OH⁻': { vi: 'Kết tủa keo trắng, lưỡng tính (tan trong kiềm dư)', en: 'White amphoteric gelatinous precipitate' },
  'Zn²⁺|OH⁻': { vi: 'Kết tủa keo trắng, lưỡng tính', en: 'White amphoteric precipitate' },
  'Fe²⁺|OH⁻': { vi: 'Kết tủa trắng xanh, hóa nâu đỏ ngoài không khí', en: 'Pale green precipitate, turns reddish-brown in air' },
  'Fe³⁺|OH⁻': { vi: 'Kết tủa nâu đỏ đặc trưng', en: 'Characteristic reddish-brown precipitate' },
  'Cu²⁺|OH⁻': { vi: 'Kết tủa xanh lam đặc trưng', en: 'Characteristic sky-blue precipitate' },
  'Ag⁺|Cl⁻': { vi: 'Kết tủa trắng (hóa đen ngoài ánh sáng)', en: 'White curdy precipitate' },
  'Ag⁺|Br⁻': { vi: 'Kết tủa vàng nhạt', en: 'Pale yellow precipitate' },
  'Ag⁺|PO₄³⁻': { vi: 'Kết tủa vàng tươi', en: 'Bright yellow precipitate' },
  'Ag⁺|S²⁻': { vi: 'Kết tủa đen', en: 'Black precipitate' },
  'Cu²⁺|S²⁻': { vi: 'Kết tủa đen, không tan trong HCl loãng', en: 'Black precipitate, insoluble in dilute HCl' },
  'Pb²⁺|S²⁻': { vi: 'Kết tủa đen', en: 'Black precipitate' },
  'Ag⁺|OH⁻': { vi: 'Không bền, phân hủy ngay thành Ag₂O (nâu đen) + H₂O', en: 'Unstable, decomposes immediately into dark brown Ag₂O' }
};

export function getSolubilityEntry(cation: CationKey, anion: AnionKey): SolubilityEntry {
  const key = `${cation}|${anion}`;
  const code = SOLUBILITY_CODES[cation][anion];
  const formula = FORMULA_OVERRIDE[key] || `${cation}${anion}`;
  const special = SPECIAL_PRECIPITATE_NOTES[key];
  if (special) {
    return { code, formula, noteVi: special.vi, noteEn: special.en };
  }
  const defaultVi =
    code === 'T'
      ? 'Tan tốt trong nước (25°C)'
      : code === 'I'
      ? 'Ít tan trong nước'
      : code === 'K'
      ? 'Không tan / Tạo kết tủa'
      : 'Không tồn tại hoặc bị thủy phân hoàn toàn trong nước';
  const defaultEn =
    code === 'T'
      ? 'Soluble in water (25°C)'
      : code === 'I'
      ? 'Slightly soluble'
      : code === 'K'
      ? 'Insoluble / Precipitate'
      : 'Does not exist or hydrolyzes completely';
  return { code, formula, noteVi: defaultVi, noteEn: defaultEn };
}

export const METAL_REACTIVITY_SERIES: MetalReactivityItem[] = [
  { symbol: 'K', nameVi: 'Kali', mnemonicVi: 'Khi', group: 'alkali_water' },
  { symbol: 'Na', nameVi: 'Natri', mnemonicVi: 'Nào', group: 'alkali_water' },
  { symbol: 'Ba', nameVi: 'Bari', mnemonicVi: 'Bạn', group: 'alkali_water' },
  { symbol: 'Ca', nameVi: 'Canxi', mnemonicVi: 'Cần', group: 'alkali_water' },
  { symbol: 'Mg', nameVi: 'Magie', mnemonicVi: 'May', group: 'acid_reactive' },
  { symbol: 'Al', nameVi: 'Nhôm', mnemonicVi: 'Áo', group: 'acid_reactive' },
  { symbol: 'Zn', nameVi: 'Kẽm', mnemonicVi: 'Giáp', group: 'acid_reactive' },
  { symbol: 'Fe', nameVi: 'Sắt', mnemonicVi: 'Sắt', group: 'acid_reactive' },
  { symbol: 'Ni', nameVi: 'Niken', mnemonicVi: 'Nhớ', group: 'acid_reactive' },
  { symbol: 'Sn', nameVi: 'Thiếc', mnemonicVi: 'Sang', group: 'acid_reactive' },
  { symbol: 'Pb', nameVi: 'Chì', mnemonicVi: 'Phố', group: 'acid_reactive' },
  { symbol: 'H', nameVi: 'Hiđro', mnemonicVi: 'Hỏi', isHydrogen: true, group: 'hydrogen' },
  { symbol: 'Cu', nameVi: 'Đồng', mnemonicVi: 'Cửa', group: 'noble' },
  { symbol: 'Hg', nameVi: 'Thủy ngân', mnemonicVi: 'Hàng', group: 'noble' },
  { symbol: 'Ag', nameVi: 'Bạc', mnemonicVi: 'Á', group: 'noble' },
  { symbol: 'Pt', nameVi: 'Bạch kim', mnemonicVi: 'Phi', group: 'noble' },
  { symbol: 'Au', nameVi: 'Vàng', mnemonicVi: 'Âu', group: 'noble' }
];

export const STEM_FORMULAS: StemFormulaCard[] = [
  // --- VẬT LÍ ---
  {
    id: 'phy-motion-uniform',
    subject: 'physics',
    topicVi: 'Cơ học',
    topicEn: 'Mechanics',
    titleVi: 'Vận tốc & Quãng đường thẳng đều',
    titleEn: 'Uniform Linear Motion',
    formula: 'v = s / t   |   s = v · t',
    variablesVi: 'v: vận tốc (m/s), s: quãng đường (m), t: thời gian (s)',
    variablesEn: 'v: speed (m/s), s: distance (m), t: time (s)',
    keywords: 'van toc quang duong chuyen dong deu co hoc'
  },
  {
    id: 'phy-accel',
    subject: 'physics',
    topicVi: 'Động học',
    topicEn: 'Kinematics',
    titleVi: 'Chuyển động thẳng biến đổi đều',
    titleEn: 'Uniformly Accelerated Motion',
    formula: 'v = v₀ + a·t  |  s = v₀t + ½a·t²  |  v² − v₀² = 2a·s',
    variablesVi: 'a: gia tốc (m/s²), v₀: vận tốc ban đầu (m/s)',
    variablesEn: 'a: acceleration (m/s²), v₀: initial velocity (m/s)',
    keywords: 'gia toc chuyen dong nhanh dan deu cham dan deu'
  },
  {
    id: 'phy-newton2',
    subject: 'physics',
    topicVi: 'Động lực học',
    topicEn: 'Dynamics',
    titleVi: 'Định luật II Newton & Trọng lực',
    titleEn: "Newton's Second Law & Weight",
    formula: 'F = m · a   |   P = m · g',
    variablesVi: 'F: hợp lực (N), m: khối lượng (kg), g ≈ 9.81 m/s²',
    variablesEn: 'F: net force (N), m: mass (kg), g ≈ 9.81 m/s²',
    keywords: 'newton luc trong luc khoi luong gia toc'
  },
  {
    id: 'phy-energy',
    subject: 'physics',
    topicVi: 'Năng lượng',
    topicEn: 'Energy & Work',
    titleVi: 'Công, Công suất & Cơ năng',
    titleEn: 'Work, Power & Mechanical Energy',
    formula: 'A = F·s·cosα  |  P = A/t  |  W_đ = ½mv²  |  W_t = mgh',
    variablesVi: 'A: công (J), P: công suất (W), W_đ: động năng (J), W_t: thế năng (J)',
    variablesEn: 'A: work (J), P: power (W), kinetic & potential energy (J)',
    keywords: 'cong suat dong nang the nang co nang'
  },
  {
    id: 'phy-ohm',
    subject: 'physics',
    topicVi: 'Điện học',
    topicEn: 'Electricity',
    titleVi: 'Định luật Ôm & Công suất điện',
    titleEn: "Ohm's Law & Electric Power",
    formula: 'I = U / R   |   P = U · I = I²R = U² / R   |   Q = I²Rt',
    variablesVi: 'I: cường độ (A), U: hiệu điện thế (V), R: điện trở (Ω), Q: nhiệt lượng (J)',
    variablesEn: 'I: current (A), U: voltage (V), R: resistance (Ω), Q: heat (J)',
    keywords: 'ohm dien tro cong suat dien jun len xo'
  },
  {
    id: 'phy-heat',
    subject: 'physics',
    topicVi: 'Nhiệt học',
    topicEn: 'Thermodynamics',
    titleVi: 'Phương trình cân bằng nhiệt',
    titleEn: 'Specific Heat Capacity',
    formula: 'Q = m · c · Δt   (Q_tỏa = Q_thu)',
    variablesVi: 'Q: nhiệt lượng (J), m: khối lượng (kg), c: nhiệt dung riêng (J/kg·K)',
    variablesEn: 'Q: heat energy (J), m: mass (kg), c: specific heat (J/kg·K)',
    keywords: 'nhiet luong nhiet dung rieng can bang nhiet'
  },
  {
    id: 'phy-optics',
    subject: 'physics',
    topicVi: 'Quang học',
    topicEn: 'Optics',
    titleVi: 'Công thức thấu kính mỏng & Khúc xạ',
    titleEn: 'Thin Lens & Snell Law',
    formula: '1/f = 1/d + 1/d′  |  k = −d′/d  |  n₁sin(i) = n₂sin(r)',
    variablesVi: 'f: tiêu cự, d: khoảng cách vật, d′: khoảng cách ảnh, k: độ phóng đại',
    variablesEn: 'f: focal length, d: object dist, d′: image dist, n: refractive index',
    keywords: 'thau kinh hoi tu phan ky khuc xa anh sang tieu cu'
  },
  {
    id: 'phy-pressure',
    subject: 'physics',
    topicVi: 'Chất lưu',
    topicEn: 'Fluid Statics',
    titleVi: 'Áp suất chất lỏng & Lực đẩy Ác-si-mét',
    titleEn: 'Hydrostatic Pressure & Buoyancy',
    formula: 'p = d · h = ρ·g·h   |   F_A = d · V_chìm',
    variablesVi: 'd: trọng lượng riêng (N/m³), ρ: khối lượng riêng (kg/m³), h: độ sâu (m)',
    variablesEn: 'd: specific weight, ρ: density (kg/m³), V: submerged volume (m³)',
    keywords: 'ap suat chat long luc day ac si met trong luong rieng'
  },

  // --- HÓA HỌC ---
  {
    id: 'chem-mol',
    subject: 'chemistry',
    topicVi: 'Tính toán hóa học',
    topicEn: 'Stoichiometry',
    titleVi: 'Số mol theo khối lượng, khí ĐKC & số hạt',
    titleEn: 'Moles from Mass, Gas & Particles',
    formula: 'n = m / M  |  n = V_đkc / 24.79  |  n = N / N_A',
    variablesVi: 'm: khối lượng (g), M: khối lượng mol (g/mol), ĐKC: 25°C, 1 bar',
    variablesEn: 'm: mass (g), M: molar mass (g/mol), V_stp = 24.79 L/mol',
    keywords: 'so mol khoi luong mol the tich khi dkc 24.79 avogadro'
  },
  {
    id: 'chem-conc',
    subject: 'chemistry',
    topicVi: 'Dung dịch',
    topicEn: 'Solutions',
    titleVi: 'Nồng độ Mol (C_M) & Nồng độ Phần trăm (C%)',
    titleEn: 'Molarity & Mass Percent',
    formula: 'C_M = n / V_dd   |   C% = (m_ct / m_dd) · 100%   |   C_M = (10·D·C%) / M',
    variablesVi: 'V_dd: thể tích dung dịch (L), m_ct: khối lượng chất tan, D: khối lượng riêng (g/mL)',
    variablesEn: 'V: solution volume (L), m_solute, D: solution density (g/mL)',
    keywords: 'nong do mol cm c% phan tram dung dich khoi luong rieng'
  },
  {
    id: 'chem-gas-ratio',
    subject: 'chemistry',
    topicVi: 'Chất khí',
    topicEn: 'Gases',
    titleVi: 'Tỉ khối chất khí & Khí lí tưởng',
    titleEn: 'Gas Vapor Density & Ideal Gas Law',
    formula: 'd_A/B = M_A / M_B  |  d_A/kk = M_A / 29  |  P·V = n·R·T',
    variablesVi: 'M_kk ≈ 29 g/mol, R = 8.314 J/(mol·K) hoặc 0.082 L·atm/(mol·K)',
    variablesEn: 'M_air ≈ 29 g/mol, T in Kelvin (K = °C + 273.15)',
    keywords: 'ti khoi khi khong khi 29 pvnrt ly tuong'
  },
  {
    id: 'chem-ph',
    subject: 'chemistry',
    topicVi: 'Điện li & Axit-Bazơ',
    topicEn: 'Acid-Base & pH',
    titleVi: 'Thang pH & Tích số ion của nước',
    titleEn: 'pH Scale & Water Ion Product',
    formula: 'pH = −log[H⁺]   |   [H⁺]·[OH⁻] = 10⁻¹⁴   |   pH + pOH = 14',
    variablesVi: 'pH < 7: môi trường axit, pH = 7: trung tính, pH > 7: kiềm (25°C)',
    variablesEn: 'pH < 7 acidic, pH = 7 neutral, pH > 7 basic at 25°C',
    keywords: 'ph poh axit bazo kiem nong do h+ oh-'
  },
  {
    id: 'chem-yield',
    subject: 'chemistry',
    topicVi: 'Phản ứng hóa học',
    topicEn: 'Reaction Yield',
    titleVi: 'Hiệu suất phản ứng & Độ tan',
    titleEn: 'Percent Yield & Solubility',
    formula: 'H% = (m_tt / m_lt) · 100%   |   S = (m_ct / m_nước) · 100',
    variablesVi: 'm_tt: lượng thu thực tế, m_lt: lượng theo lí thuyết, S: độ tan (g/100g H₂O)',
    variablesEn: 'actual vs theoretical yield, S: grams solute per 100g water',
    keywords: 'hieu suat phan ung do tan bao hoa'
  },

  // --- TOÁN HỌC ---
  {
    id: 'math-identities',
    subject: 'math',
    topicVi: 'Đại số',
    topicEn: 'Algebra',
    titleVi: '7 Hằng đẳng thức đáng nhớ',
    titleEn: 'Notable Algebraic Identities',
    formula: '(a±b)² = a² ± 2ab + b²  |  a²−b² = (a−b)(a+b)  |  a³±b³ = (a±b)(a² ∓ ab + b²)',
    variablesVi: '(a±b)³ = a³ ± 3a²b + 3ab² ± b³',
    variablesEn: 'Binomial squares, difference of squares & cubes',
    keywords: 'hang dang thuc dai so khai trien bac 2 bac 3'
  },
  {
    id: 'math-quadratic',
    subject: 'math',
    topicVi: 'Phương trình',
    topicEn: 'Quadratic Equations',
    titleVi: 'Nghiệm PT bậc hai & Định lí Vi-ét',
    titleEn: "Quadratic Formula & Vieta's Formulas",
    formula: 'Δ = b² − 4ac  |  x = (−b ± √Δ)/(2a)  |  x₁+x₂ = −b/a ; x₁x₂ = c/a',
    variablesVi: 'Áp dụng cho ax² + bx + c = 0 (a ≠ 0). Δ > 0: 2 nghiệm phân biệt',
    variablesEn: 'For ax² + bx + c = 0 (a ≠ 0)',
    keywords: 'phuong trinh bac 2 delta nghiem viet'
  },
  {
    id: 'math-right-tri',
    subject: 'math',
    topicVi: 'Hình học phẳng',
    topicEn: 'Right Triangle',
    titleVi: 'Pytago & Hệ thức lượng tam giác vuông',
    titleEn: 'Pythagorean & Right Triangle Relations',
    formula: 'a² = b² + c²  |  b² = a·b′  |  h² = b′·c′  |  1/h² = 1/b² + 1/c²',
    variablesVi: 'a: cạnh huyền, b & c: cạnh góc vuông, h: đường cao, b′ & c′: hình chiếu',
    variablesEn: 'a: hypotenuse, h: altitude to hypotenuse, b′, c′: projections',
    keywords: 'pytago he thuc luong tam giac vuong duong cao'
  },
  {
    id: 'math-trig',
    subject: 'math',
    topicVi: 'Lượng giác',
    topicEn: 'Trigonometry',
    titleVi: 'Hằng đẳng thức lượng giác & Định lí Cosin',
    titleEn: 'Trig Identities & Law of Cosines',
    formula: 'sin²α + cos²α = 1  |  a² = b² + c² − 2bc·cosA  |  S_Δ = ½bc·sinA',
    variablesVi: 'tanα = sinα/cosα,  1 + tan²α = 1/cos²α,  a/sinA = b/sinB = c/sinC = 2R',
    variablesEn: 'Fundamental trig identity, Law of Cosines & Law of Sines',
    keywords: 'luong giac sin cos tan cosin dien tich tam giac'
  },
  {
    id: 'math-3d-geo',
    subject: 'math',
    topicVi: 'Hình học không gian',
    topicEn: '3D Geometry',
    titleVi: 'Thể tích & Diện tích Hình trụ, Nón, Cầu',
    titleEn: 'Cylinder, Cone & Sphere Volumes',
    formula: 'V_trụ = πr²h  |  V_nón = ⅓πr²h  |  V_cầu = ⁴⁄₃πr³  |  S_cầu = 4πr²',
    variablesVi: 'r: bán kính đáy/cầu, h: chiều cao, l: đường sinh (S_xq nón = πrl)',
    variablesEn: 'r: radius, h: height, l: slant height',
    keywords: 'the tich dien tich hinh tru hinh non hinh cau khong gian'
  },

  // --- SINH HỌC ---
  {
    id: 'bio-dna',
    subject: 'biology',
    topicVi: 'Di truyền học phân tử',
    topicEn: 'Molecular Genetics',
    titleVi: 'Cấu trúc ADN & Nguyên tắc bổ sung',
    titleEn: 'DNA Structure & Base Pairing',
    formula: 'N = 2(A + G)  |  A = T ; G = C  |  L = (N/2)·3.4 Å  |  H = 2A + 3G',
    variablesVi: 'N: tổng số nuclêôtit, L: chiều dài ADN (1 nm = 10 Å), H: liên kết hiđrô',
    variablesEn: 'N: total nucleotides, L: length (Å), H: hydrogen bonds',
    keywords: 'adn dna nucleotit a t g x c chieu dai lien ket hidro'
  },
  {
    id: 'bio-mitosis',
    subject: 'biology',
    topicVi: 'Sinh học tế bào',
    topicEn: 'Cell Division',
    titleVi: 'Nguyên phân & Giảm phân tạo giao tử',
    titleEn: 'Mitosis & Meiosis',
    formula: 'Số TB con sau k lần NP = a · 2ᵏ   |   Số loại giao tử = 2ⁿ',
    variablesVi: 'a: số tế bào ban đầu, k: số lần nguyên phân, n: số cặp NST dị hợp',
    variablesEn: 'a: initial cells, k: mitotic divisions, n: heterozygous chromosome pairs',
    keywords: 'nguyen phan giam phan te bao giao tu nst'
  },
  {
    id: 'bio-mendel',
    subject: 'biology',
    topicVi: 'Quy luật di truyền',
    topicEn: 'Mendelian Genetics',
    titleVi: 'Tỉ lệ phân li kiểu gen & kiểu hình Mendel',
    titleEn: 'Mendelian Inheritance Ratios',
    formula: 'F₁ dị hợp (Aa × Aa) → KG: 1 AA : 2 Aa : 1 aa  |  KH: 3 trội : 1 lặn',
    variablesVi: 'Lai 2 cặp tính trạng độc lập (AaBb × AaBb) → F₂ kiểu hình 9 : 3 : 3 : 1',
    variablesEn: 'Monohybrid 3:1 phenotype, dihybrid 9:3:3:1 phenotype ratio',
    keywords: 'mendel quy luat phan li kieu gen kieu hinh di hop'
  },
  {
    id: 'bio-circulatory',
    subject: 'biology',
    topicVi: 'Giải phẫu Động vật',
    topicEn: 'Vertebrate Evolution',
    titleVi: 'Tiến hóa Tim & Tuần hoàn 5 lớp Động vật',
    titleEn: 'Heart Evolution Across 5 Vertebrate Classes',
    formula: 'Cá (2 ngăn, đơn) → Lưỡng cư (3 ngăn) → Bò sát (3 ngăn vách hụt) → Chim & Thú (4 ngăn)',
    variablesVi: 'Cá sấu (Bò sát) có tim 4 ngăn; Chim & Thú tách hoàn toàn máu giàu O₂ và CO₂',
    variablesEn: 'Fish 2-chamber → Amphibian 3 → Reptile partial septum → Bird & Mammal 4-chamber',
    keywords: 'tim tuan hoan ca luong cu bo sat chim thu dong vat'
  }
];
