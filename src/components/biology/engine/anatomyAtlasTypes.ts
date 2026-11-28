export type AtlasSex = 'male' | 'female';

export type AtlasLayerKey =
  | 'skeletal'
  | 'muscular'
  | 'circulatory'
  | 'respiratory'
  | 'digestive'
  | 'nervous'
  | 'urinary'
  | 'endocrine'
  | 'lymphatic'
  | 'reproductive'
  | 'sensory'
  | 'integumentary';

export type AtlasRawSystem =
  | 'skeletal'
  | 'muscular'
  | 'cardiac'
  | 'arterial'
  | 'venous'
  | 'respiratory'
  | 'digestive'
  | 'nervous'
  | 'brain'
  | 'urinary'
  | 'endocrine'
  | 'lymphatic'
  | 'reproductive'
  | 'sensory'
  | 'integumentary'
  | 'connective'
  | 'pregnancy'
  | 'borrowed'
  | 'donor-muscle';

export interface AtlasRawPart {
  id: string;
  name: string;
  conceptId: string;
  system: AtlasRawSystem;
  chunk: number;
  positions: number;
  normals: number;
  indices: number;
  vertexCount: number;
  indexCount: number;
  bounds: [[number, number, number], [number, number, number]];
}

export interface AtlasRawConcept {
  id: string;
  name: string;
  elements: string[];
}

export interface AtlasChunkSpec {
  url: string;
  bytes: number;
  gzip?: string;
  gzipBytes?: number;
}

export interface AtlasManifestJson {
  version: string;
  parts: AtlasRawPart[];
  chunks: AtlasChunkSpec[];
  triangles: number;
  concepts: AtlasRawConcept[];
  sourceTriangles?: number;
  optimized?: string;
  sex: AtlasSex;
  source: string;
  scope?: string;
}

export type AtlasCameraPreset =
  | 'front'
  | 'back'
  | 'left'
  | 'right'
  | 'top'
  | 'bottom'
  | 'iso'
  | 'reset';

export type ClippingPlaneAxis = 'none' | 'sagittal' | 'coronal' | 'transverse';

export interface AtlasStructureRecord {
  id: string;
  fmaId: string;
  nameVi: string;
  nameEn: string;
  latinName: string;
  meshIds: string[];
  meshCount: number;
  layerKey: AtlasLayerKey;
  rawSystem: AtlasRawSystem;
  parentId: string | null;
  parentNameVi: string | null;
  relatedIds: string[];
  functionVi: string;
  locationVi: string;
  source: string;
  verifiedStatus: 'verified_fma' | 'verified_hubmap' | 'custom_gltf';
  bounds: [[number, number, number], [number, number, number]];
  triangleCount: number;
  isCompoundConcept: boolean;
}

export interface AtlasLayerDefinition {
  key: AtlasLayerKey;
  labelVi: string;
  labelEn: string;
  colorHex: string;
  defaultVisible: boolean;
  descriptionVi: string;
  rawSystems: AtlasRawSystem[];
}

export const ATLAS_LAYER_DEFINITIONS: AtlasLayerDefinition[] = [
  {
    key: 'skeletal',
    labelVi: 'Hệ Xương',
    labelEn: 'Skeletal System',
    colorHex: '#e2d9ba',
    defaultVisible: true,
    descriptionVi: 'Hộp sọ, cột sống, xương sườn, xương ức, khung chậu, chi trên, chi dưới và răng.',
    rawSystems: ['skeletal', 'borrowed']
  },
  {
    key: 'muscular',
    labelVi: 'Hệ Cơ & Gân',
    labelEn: 'Muscular System',
    colorHex: '#b4564c',
    defaultVisible: true,
    descriptionVi: 'Các nhóm cơ vân đầu–cổ, ngực–bụng, lưng, vai–tay, hông–chân cùng gân và dây chằng.',
    rawSystems: ['muscular', 'connective', 'donor-muscle']
  },
  {
    key: 'circulatory',
    labelVi: 'Hệ Tuần hoàn',
    labelEn: 'Cardiovascular System',
    colorHex: '#c84a42',
    defaultVisible: true,
    descriptionVi: 'Tim, van tim, động mạch chủ, cây động mạch và hệ tĩnh mạch toàn thân.',
    rawSystems: ['cardiac', 'arterial', 'venous']
  },
  {
    key: 'respiratory',
    labelVi: 'Hệ Hô hấp',
    labelEn: 'Respiratory System',
    colorHex: '#d48695',
    defaultVisible: true,
    descriptionVi: 'Thanh quản, khí quản, cây phế quản phân nhánh và hai lá phổi.',
    rawSystems: ['respiratory']
  },
  {
    key: 'digestive',
    labelVi: 'Hệ Tiêu hóa',
    labelEn: 'Digestive System',
    colorHex: '#cc9768',
    defaultVisible: true,
    descriptionVi: 'Thực quản, dạ dày, ruột non, ruột già, gan, đường mật và tuyến tụy.',
    rawSystems: ['digestive']
  },
  {
    key: 'nervous',
    labelVi: 'Hệ Thần kinh',
    labelEn: 'Nervous System',
    colorHex: '#e0ba58',
    defaultVisible: true,
    descriptionVi: 'Não bộ, thân não, tủy sống, dây thần kinh sọ và mạng thần kinh ngoại biên.',
    rawSystems: ['nervous', 'brain']
  },
  {
    key: 'urinary',
    labelVi: 'Hệ Bài tiết',
    labelEn: 'Urinary System',
    colorHex: '#b9735d',
    defaultVisible: true,
    descriptionVi: 'Hai quả thận, bể thận, niệu quản, bàng quang và niệu đạo.',
    rawSystems: ['urinary']
  },
  {
    key: 'endocrine',
    labelVi: 'Hệ Nội tiết',
    labelEn: 'Endocrine System',
    colorHex: '#34d399',
    defaultVisible: true,
    descriptionVi: 'Tuyến yên, tuyến tùng và đôi tuyến thượng thận điều hòa nội môi.',
    rawSystems: ['endocrine']
  },
  {
    key: 'lymphatic',
    labelVi: 'Hệ Bạch huyết',
    labelEn: 'Lymphatic & Immune',
    colorHex: '#7da878',
    defaultVisible: true,
    descriptionVi: 'Lá lách, tuyến ức và các cấu trúc miễn dịch–bạch huyết.',
    rawSystems: ['lymphatic']
  },
  {
    key: 'reproductive',
    labelVi: 'Hệ Sinh sản',
    labelEn: 'Reproductive System',
    colorHex: '#c988a5',
    defaultVisible: false,
    descriptionVi: 'Các cơ quan sinh sản vùng chậu (bật riêng theo giới tính giải phẫu).',
    rawSystems: ['reproductive', 'pregnancy']
  },
  {
    key: 'sensory',
    labelVi: 'Hệ Giác quan',
    labelEn: 'Sensory Organs',
    colorHex: '#6cb4c8',
    defaultVisible: true,
    descriptionVi: 'Nhãn cầu, giác mạc, thủy tinh thể, võng mạc, tuyến lệ và cấu trúc thính giác.',
    rawSystems: ['sensory']
  },
  {
    key: 'integumentary',
    labelVi: 'Da & Bề mặt cơ thể',
    labelEn: 'Integumentary (Skin)',
    colorHex: '#c4a487',
    defaultVisible: false,
    descriptionVi: 'Lớp da bao phủ ngoài, môi và cấu trúc phụ thuộc da (mờ bán trong suốt khi bật).',
    rawSystems: ['integumentary']
  }
];

export const RAW_SYSTEM_COLORS: Record<AtlasRawSystem, string> = {
  skeletal: '#e2d9ba',
  muscular: '#b4564c',
  cardiac: '#c94c54',
  arterial: '#cc453b',
  venous: '#4576a8',
  respiratory: '#d48695',
  digestive: '#cc9768',
  nervous: '#e0ba58',
  brain: '#c9b3e0',
  urinary: '#b9735d',
  endocrine: '#4dbd8e',
  lymphatic: '#7da878',
  reproductive: '#c988a5',
  sensory: '#6cb4c8',
  integumentary: '#c4a487',
  connective: '#c8bfb0',
  pregnancy: '#d4a3b5',
  borrowed: '#a4b2bc',
  'donor-muscle': '#a65e54'
};

export function mapRawSystemToLayerKey(raw: AtlasRawSystem): AtlasLayerKey {
  switch (raw) {
    case 'skeletal':
    case 'borrowed':
      return 'skeletal';
    case 'muscular':
    case 'connective':
    case 'donor-muscle':
      return 'muscular';
    case 'cardiac':
    case 'arterial':
    case 'venous':
      return 'circulatory';
    case 'respiratory':
      return 'respiratory';
    case 'digestive':
      return 'digestive';
    case 'nervous':
    case 'brain':
      return 'nervous';
    case 'urinary':
      return 'urinary';
    case 'endocrine':
      return 'endocrine';
    case 'lymphatic':
      return 'lymphatic';
    case 'reproductive':
    case 'pregnancy':
      return 'reproductive';
    case 'sensory':
      return 'sensory';
    case 'integumentary':
      return 'integumentary';
    default:
      return 'skeletal';
  }
}

export function createDefaultAtlasLayerVisibility(): Record<AtlasLayerKey, boolean> {
  const out = {} as Record<AtlasLayerKey, boolean>;
  for (const def of ATLAS_LAYER_DEFINITIONS) {
    out[def.key] = def.defaultVisible;
  }
  return out;
}

const EXACT_ANATOMY_TERMS_VI_LATIN: Record<string, { vi: string; latin: string; fn?: string }> = {
  skin: { vi: 'Da (Hệ bì)', latin: 'Cutis / Integumentum commune', fn: 'Hàng rào bảo vệ cơ thể khỏi vi sinh vật, tia UV, mất nước và điều hòa thân nhiệt.' },
  stomach: { vi: 'Dạ dày', latin: 'Gaster', fn: 'Chứa và nghiền trộn thức ăn với axit HCl và enzyme pepsin để tiêu hóa sơ bộ protein.' },
  esophagus: { vi: 'Thực quản', latin: 'Oesophagus', fn: 'Ống cơ vận chuyển viên thức ăn từ hầu xuống dạ dày bằng sóng nhu động.' },
  pancreas: { vi: 'Tuyến tụy', latin: 'Pancreas', fn: 'Vừa tiết enzyme tiêu hóa đổ vào tá tràng, vừa tiết Insulin & Glucagon điều hòa đường huyết.' },
  spleen: { vi: 'Lá lách (Tỳ)', latin: 'Splen / Lien', fn: 'Lọc máu, tiêu hủy hồng cầu già, dự trữ tiểu cầu và sản sinh đáp ứng miễn dịch lympho.' },
  trachea: { vi: 'Khí quản', latin: 'Trachea', fn: 'Ống dẫn khí có vòng sụn chữ C giúp đường thở luôn thông thoáng giữa thanh quản và phế quản.' },
  'left kidney': { vi: 'Thận trái', latin: 'Ren sinister', fn: 'Lọc huyết tương qua ~1 triệu nephron để thải urê, cân bằng nước, điện giải và huyết áp.' },
  'right kidney': { vi: 'Thận phải', latin: 'Ren dexter', fn: 'Lọc huyết tương qua ~1 triệu nephron (nằm thấp hơn nhẹ so với thận trái do gan đè).' },
  'urinary bladder': { vi: 'Bàng quang', latin: 'Vesica urinaria', fn: 'Túi cơ chứa nước tiểu từ hai niệu quản trước khi bài xuất qua niệu đạo.' },
  urethra: { vi: 'Niệu đạo', latin: 'Urethra', fn: 'Ống dẫn nước tiểu từ bàng quang ra ngoài cơ thể.' },
  'left ureter': { vi: 'Niệu quản trái', latin: 'Ureter sinister', fn: 'Ống cơ trơn dẫn nước tiểu theo nhu động từ bể thận trái xuống bàng quang.' },
  'right ureter': { vi: 'Niệu quản phải', latin: 'Ureter dexter', fn: 'Ống cơ trơn dẫn nước tiểu theo nhu động từ bể thận phải xuống bàng quang.' },
  'pituitary gland': { vi: 'Tuyến yên', latin: 'Hypophysis', fn: 'Tuyến nội tiết chủ chốt ở nền sọ tiết hormone điều phối tăng trưởng, tuyến giáp và thượng thận.' },
  'pineal body': { vi: 'Tuyến tùng', latin: 'Corpus pineale', fn: 'Tiết hormone melatonin điều hòa chu kỳ thức – ngủ và nhịp sinh học.' },
  'left adrenal gland': { vi: 'Tuyến thượng thận trái', latin: 'Glandula suprarenalis sinistra', fn: 'Tiết adrenaline, cortisol và aldosterone điều hòa huyết áp, chuyển hóa và stress.' },
  'right adrenal gland': { vi: 'Tuyến thượng thận phải', latin: 'Glandula suprarenalis dextra', fn: 'Tiết adrenaline, cortisol và aldosterone nằm trên cực trên thận phải.' },
  'arch of aorta': { vi: 'Cung động mạch chủ', latin: 'Arcus aortae', fn: 'Đoạn cong của động mạch chủ chia 3 nhánh lớn cấp máu giàu O₂ lên đầu, cổ và hai tay.' },
  'descending thoracic aorta': { vi: 'Động mạch chủ ngực xuống', latin: 'Aorta thoracica descendens', fn: 'Đoạn động mạch chủ đi qua trung thất sau cấp máu cho thành ngực và các tạng ngực.' },
  'abdominal aorta': { vi: 'Động mạch chủ bụng', latin: 'Aorta abdominalis', fn: 'Trục động mạch chính ổ bụng chia nhánh cấp máu cho gan, dạ dày, ruột, thận và chi dưới.' },
  'left femur': { vi: 'Xương đùi trái', latin: 'Femur sinistrum', fn: 'Xương dài và chịu lực lớn nhất cơ thể nối khớp háng với khớp gối.' },
  'right femur': { vi: 'Xương đùi phải', latin: 'Femur dextrum', fn: 'Xương dài và chịu lực lớn nhất cơ thể nối khớp háng với khớp gối.' },
  mandible: { vi: 'Xương hàm dưới', latin: 'Mandibula', fn: 'Xương duy nhất ở sọ mặt có khớp động giúp nhai, cắn và phát âm.' },
  cranium: { vi: 'Hộp sọ', latin: 'Cranium', fn: 'Khung xương bảo vệ não bộ, các giác quan đầu mặt và nâng đỡ hàm.' },
  skull: { vi: 'Xương sọ toàn phần', latin: 'Cranium', fn: 'Hợp thể sọ thần kinh và sọ mặt bảo vệ não bộ, mắt, tai trong và đường hô hấp trên.' },
  heart: { vi: 'Tim', latin: 'Cor', fn: 'Khối cơ rỗng 4 buồng co bóp nhịp nhàng bơm máu đi hai vòng tuần hoàn.' },
  'right lung': { vi: 'Phổi phải', latin: 'Pulmo dexter', fn: 'Thực hiện trao đổi khí O₂–CO₂ tại hàng trăm triệu phế nang (3 thùy).' },
  'left lung': { vi: 'Phổi trái', latin: 'Pulmo sinister', fn: 'Thực hiện trao đổi khí O₂–CO₂ tại phế nang (2 thùy, có khuyết tim).' },
  liver: { vi: 'Gan', latin: 'Hepar', fn: 'Giải độc, dự trữ glycogen, tổng hợp protein huyết tương và tiết dịch mật.' },
  gallbladder: { vi: 'Túi mật', latin: 'Vesica biliaris', fn: 'Lưu trữ và cô đặc dịch mật hỗ trợ tiêu hóa chất béo ở tá tràng.' },
  duodenum: { vi: 'Tá tràng', latin: 'Duodenum', fn: 'Đoạn đầu ruột non hình chữ C nhận dịch mật và dịch tụy để tiêu hóa thức ăn.' },
  rectum: { vi: 'Trực tràng', latin: 'Rectum', fn: 'Đoạn cuối đại tràng lưu giữ chất thải trước khi thải ra ngoài.' },
  appendix: { vi: 'Ruột thừa', latin: 'Appendix vermiformis', fn: 'Cấu trúc hình giun gắn manh tràng chứa mô lympho hỗ trợ miễn dịch ruột.' },
  'ascending colon': { vi: 'Đại tràng lên', latin: 'Colon ascendens', fn: 'Đoạn đại tràng bên phải hấp thu nước và điện giải từ nhũ trấp.' },
  'transverse colon': { vi: 'Đại tràng ngang', latin: 'Colon transversum', fn: 'Đoạn đại tràng vắt ngang ổ bụng tiếp tục hấp thu nước và muối khoáng.' },
  'descending colon': { vi: 'Đại tràng xuống', latin: 'Colon descendens', fn: 'Đoạn đại tràng bên trái đưa phân xuống đại tràng sigma.' },
  prostate: { vi: 'Tuyến tiền liệt', latin: 'Prostata', fn: 'Tuyến ngoại tiết nam giới bao quanh niệu đạo sau, tiết dịch nuôi dưỡng tinh trùng.' },
  uterus: { vi: 'Tử cung', latin: 'Uterus', fn: 'Cơ quan cơ trơn vùng chậu nữ giới làm tổ và nuôi dưỡng thai nhi.' }
};

const WORD_REPLACEMENTS_VI: Array<[RegExp, string]> = [
  [/\bleft\b/gi, 'trái'],
  [/\bright\b/gi, 'phải'],
  [/\bupper\b/gi, 'trên'],
  [/\blower\b/gi, 'dưới'],
  [/\bsuperior\b/gi, 'trên'],
  [/\binferior\b/gi, 'dưới'],
  [/\banterior\b/gi, 'trước'],
  [/\bposterior\b/gi, 'sau'],
  [/\blateral\b/gi, 'bên ngoài'],
  [/\bmedial\b/gi, 'giữa trong'],
  [/\bdeep\b/gi, 'sâu'],
  [/\bsuperficial\b/gi, 'nông'],
  [/\bproximal\b/gi, 'đoạn gần'],
  [/\bdistal\b/gi, 'đoạn xa'],
  [/\bcentral\b/gi, 'trung tâm'],
  [/\bartery\b/gi, 'Động mạch'],
  [/\barteries\b/gi, 'Các động mạch'],
  [/\bvein\b/gi, 'Tĩnh mạch'],
  [/\bveins\b/gi, 'Các tĩnh mạch'],
  [/\bnerve\b/gi, 'Dây thần kinh'],
  [/\bnerves\b/gi, 'Các dây thần kinh'],
  [/\bganglion\b/gi, 'Hạch thần kinh'],
  [/\bmuscle\b/gi, 'Cơ'],
  [/\bligament\b/gi, 'Dây chằng'],
  [/\btendon\b/gi, 'Gân'],
  [/\bbone\b/gi, 'Xương'],
  [/\bvertebra\b/gi, 'Đốt sống'],
  [/\brib\b/gi, 'Xương sườn'],
  [/\bcartilage\b/gi, 'Sụn'],
  [/\btooth\b/gi, 'Răng'],
  [/\bmolar\b/gi, 'răng hàm'],
  [/\bpremolar\b/gi, 'răng tiền hàm'],
  [/\bincisor\b/gi, 'răng cửa'],
  [/\bcanine\b/gi, 'răng nanh'],
  [/\bbronchial tree\b/gi, 'Cây phế quản'],
  [/\bbronchus\b/gi, 'Phế quản'],
  [/\bventricle\b/gi, 'Tâm thất / Não thất'],
  [/\batrium\b/gi, 'Tâm nhĩ'],
  [/\bvalve\b/gi, 'Van'],
  [/\bcusp\b/gi, 'Lá van'],
  [/\bleaflet\b/gi, 'Lá van'],
  [/\blob[e]?\b/gi, 'Thùy'],
  [/\bbranch of\b/gi, 'Nhánh của'],
  [/\btributary of\b/gi, 'Nhánh đổ của'],
  [/\bof\b/gi, '']
];

export function translateAnatomyNameToVi(nameEn: string, layerKey: AtlasLayerKey): {
  nameVi: string;
  latinName: string;
  customFn?: string;
} {
  const trimmed = (nameEn || '').trim();
  const key = trimmed.toLowerCase();
  const exact = EXACT_ANATOMY_TERMS_VI_LATIN[key];
  if (exact) {
    return { nameVi: exact.vi, latinName: exact.latin, customFn: exact.fn };
  }

  let sideSuffix = '';
  let baseEn = trimmed;
  if (/^left\s+/i.test(baseEn)) {
    baseEn = baseEn.replace(/^left\s+/i, '');
    sideSuffix = ' bên trái';
  } else if (/^right\s+/i.test(baseEn)) {
    baseEn = baseEn.replace(/^right\s+/i, '');
    sideSuffix = ' bên phải';
  }

  let vi = baseEn;
  for (const [pattern, rep] of WORD_REPLACEMENTS_VI) {
    vi = vi.replace(pattern, rep);
  }
  vi = `${vi.replace(/\s+/g, ' ').trim()}${sideSuffix}`.trim();
  if (vi.length > 0) {
    vi = vi.charAt(0).toUpperCase() + vi.slice(1);
  }
  const finalVi = vi && vi.toLowerCase() !== key ? `${vi} (${trimmed})` : trimmed;

  const fallbackLatinByLayer: Record<AtlasLayerKey, string> = {
    skeletal: 'Systema skeletale (FMA)',
    muscular: 'Systema musculare (FMA)',
    circulatory: 'Systema cardiovasculare (FMA)',
    respiratory: 'Systema respiratorium (FMA)',
    digestive: 'Systema digestorium (FMA)',
    nervous: 'Systema nervosum (FMA)',
    urinary: 'Systema urinarium (FMA)',
    endocrine: 'Systema endocrinum (FMA)',
    lymphatic: 'Systema lymphoideum (FMA)',
    reproductive: 'Systema genitale (FMA)',
    sensory: 'Organa sensuum (FMA)',
    integumentary: 'Integumentum commune (FMA)'
  };

  return {
    nameVi: finalVi,
    latinName: fallbackLatinByLayer[layerKey]
  };
}

export function describeAnatomicalRegionFromBounds(
  bounds: [[number, number, number], [number, number, number]]
): string {
  const cy = (bounds[0][1] + bounds[1][1]) * 0.5;
  const cx = (bounds[0][0] + bounds[1][0]) * 0.5;
  const cz = (bounds[0][2] + bounds[1][2]) * 0.5;

  let vertical = 'Thân mình';
  if (cy >= 1.48) vertical = 'Vùng Đầu – Mặt';
  else if (cy >= 1.33) vertical = 'Vùng Cổ';
  else if (cy >= 1.08) vertical = 'Khoang Ngực / Vai';
  else if (cy >= 0.88) vertical = 'Ổ Bụng trên – Thắt lưng';
  else if (cy >= 0.72) vertical = 'Vùng Chậu / Hạ vị';
  else if (cy >= 0.44) vertical = 'Vùng Đùi';
  else if (cy >= 0.12) vertical = 'Vùng Cẳng chân';
  else vertical = 'Bàn chân / Tận chi dưới';

  if (Math.abs(cx) > 0.16 && cy >= 0.72 && cy <= 1.38) {
    vertical = cx > 0 ? 'Chi trên bên trái' : 'Chi trên bên phải';
  }

  const side = Math.abs(cx) < 0.025 ? 'Đường giữa' : cx > 0 ? 'Bên trái' : 'Bên phải';
  const depth = cz > 0.03 ? 'Phía trước' : cz < -0.04 ? 'Phía sau' : 'Trung tâm sâu';
  return `${vertical} · ${side} · ${depth}`;
}

export function defaultFunctionDescriptionForSystem(layerKey: AtlasLayerKey, nameEn: string): string {
  switch (layerKey) {
    case 'skeletal':
      return `Thành phần khung xương thuộc cấu trúc "${nameEn}" tham gia nâng đỡ cơ thể, bảo vệ nội tạng và làm điểm bám cơ.`;
    case 'muscular':
      return `Cấu trúc cơ vân/liên kết "${nameEn}" tạo lực co kéo qua điểm bám gân xương để vận động và giữ tư thế.`;
    case 'circulatory':
      return `Cấu trúc tim mạch "${nameEn}" dẫn truyền và điều phối dòng máu lưu thông giữa tim và các mô cơ quan.`;
    case 'respiratory':
      return `Cấu trúc hô hấp "${nameEn}" dẫn khí và tham gia trao đổi khí O₂ – CO₂ giữa phế nang và máu.`;
    case 'digestive':
      return `Cơ quan tiêu hóa "${nameEn}" tham gia vận chuyển, phân giải cơ học–hóa học thức ăn hoặc chuyển hóa dinh dưỡng.`;
    case 'nervous':
      return `Cấu trúc thần kinh "${nameEn}" tiếp nhận, xử lý và dẫn truyền xung điện sinh học điều khiển cảm giác – vận động.`;
    case 'urinary':
      return `Cơ quan bài tiết "${nameEn}" tham gia lọc máu, giữ cân bằng dịch nội môi và dẫn xuất nước tiểu.`;
    case 'endocrine':
      return `Tuyến nội tiết "${nameEn}" tiết hormone trực tiếp vào máu để điều hòa chuyển hóa và hoạt động sinh lý.`;
    case 'lymphatic':
      return `Cấu trúc miễn dịch–bạch huyết "${nameEn}" lọc dịch bạch huyết và hỗ trợ tế bào miễn dịch bảo vệ cơ thể.`;
    case 'reproductive':
      return `Cấu trúc sinh sản "${nameEn}" đảm nhiệm chức năng nội tiết sinh dục và duy trì nòi giống.`;
    case 'sensory':
      return `Cơ quan giác quan "${nameEn}" tiếp nhận kích thích vật lý (ánh sáng/âm thanh/thăng bằng) truyền về não bộ.`;
    case 'integumentary':
      return `Cấu trúc bề mặt cơ thể "${nameEn}" bao bọc bảo vệ mô sâu bên trong và tham gia điều nhiệt.`;
  }
}

export function buildAtlasIndex(manifest: AtlasManifestJson): {
  structures: AtlasStructureRecord[];
  partToRecord: Map<string, AtlasStructureRecord>;
  fmaToRecord: Map<string, AtlasStructureRecord>;
  realMeshCount: number;
  namedConceptCount: number;
  layerStats: Record<AtlasLayerKey, { meshCount: number; conceptCount: number }>;
} {
  const sourceLabel =
    manifest.sex === 'female'
      ? 'HuBMAP Human Reference Atlas v1.10 + Visible Human / BodyParts3D (CC BY 4.0)'
      : 'BodyParts3D 4.0 — DBCLS / FMA Ontology (CC BY 4.0)';
  const verifiedStatus: AtlasStructureRecord['verifiedStatus'] =
    manifest.sex === 'female' ? 'verified_hubmap' : 'verified_fma';

  const partMap = new Map<string, AtlasRawPart>();
  for (const p of manifest.parts) {
    partMap.set(p.id, p);
  }

  // Build concept parent map: if concept A's elements are a strict superset of part p, choose smallest parent concept
  const conceptById = new Map<string, AtlasRawConcept>();
  const conceptElementSets = new Map<string, Set<string>>();
  for (const c of manifest.concepts) {
    conceptById.set(c.id, c);
    conceptElementSets.set(c.id, new Set(c.elements));
  }

  const partToConcepts = new Map<string, AtlasRawConcept[]>();
  for (const c of manifest.concepts) {
    for (const pid of c.elements) {
      if (!partMap.has(pid)) continue;
      let arr = partToConcepts.get(pid);
      if (!arr) {
        arr = [];
        partToConcepts.set(pid, arr);
      }
      arr.push(c);
    }
  }

  const structures: AtlasStructureRecord[] = [];
  const partToRecord = new Map<string, AtlasStructureRecord>();
  const fmaToRecord = new Map<string, AtlasStructureRecord>();

  const layerStats = {} as Record<AtlasLayerKey, { meshCount: number; conceptCount: number }>;
  for (const def of ATLAS_LAYER_DEFINITIONS) {
    layerStats[def.key] = { meshCount: 0, conceptCount: 0 };
  }

  // 1. Index every individual real mesh part first (ensures 1:1 exact clickable part coverage)
  for (const p of manifest.parts) {
    const layerKey = mapRawSystemToLayerKey(p.system);
    layerStats[layerKey].meshCount += 1;
    const translated = translateAnatomyNameToVi(p.name, layerKey);
    const candidates = (partToConcepts.get(p.id) || [])
      .filter((c) => c.id !== p.conceptId && c.elements.length > 1)
      .sort((a, b) => a.elements.length - b.elements.length);
    const directParent = candidates[0] || null;
    const siblingIds = directParent
      ? directParent.elements.filter((el) => el !== p.id && partMap.has(el)).slice(0, 8)
      : [];

    const record: AtlasStructureRecord = {
      id: p.id,
      fmaId: p.conceptId || p.id,
      nameVi: translated.nameVi,
      nameEn: p.name,
      latinName: translated.latinName,
      meshIds: [p.id],
      meshCount: 1,
      layerKey,
      rawSystem: p.system,
      parentId: directParent ? directParent.id : null,
      parentNameVi: directParent
        ? translateAnatomyNameToVi(directParent.name, layerKey).nameVi
        : null,
      relatedIds: siblingIds,
      functionVi: translated.customFn || defaultFunctionDescriptionForSystem(layerKey, p.name),
      locationVi: describeAnatomicalRegionFromBounds(p.bounds),
      source: sourceLabel,
      verifiedStatus,
      bounds: p.bounds,
      triangleCount: Math.round(p.indexCount / 3),
      isCompoundConcept: false
    };

    structures.push(record);
    partToRecord.set(p.id, record);
    if (p.conceptId && !fmaToRecord.has(p.conceptId)) {
      fmaToRecord.set(p.conceptId, record);
    }
  }

  // 2. Index compound FMA anatomical concepts that aggregate multiple meshes (e.g. Heart, Skull, Right Lung, Liver)
  for (const c of manifest.concepts) {
    const validMeshes = c.elements.filter((el) => partMap.has(el));
    if (validMeshes.length === 0) continue;
    if (fmaToRecord.has(c.id)) {
      layerStats[fmaToRecord.get(c.id)!.layerKey].conceptCount += 1;
      continue;
    }

    // Assign compound concept to the dominant anatomical layer across its member meshes
    const layerCounts = new Map<AtlasLayerKey, number>();
    for (const mid of validMeshes) {
      const mp = partMap.get(mid)!;
      const lk = mapRawSystemToLayerKey(mp.system);
      layerCounts.set(lk, (layerCounts.get(lk) || 0) + 1);
    }
    let layerKey = mapRawSystemToLayerKey(partMap.get(validMeshes[0])!.system);
    let bestLayerCount = -1;
    for (const [lk, cnt] of layerCounts.entries()) {
      if (cnt > bestLayerCount) {
        bestLayerCount = cnt;
        layerKey = lk;
      }
    }
    const firstPart = partMap.get(validMeshes[0])!;
    layerStats[layerKey].conceptCount += 1;

    const minB: [number, number, number] = [Infinity, Infinity, Infinity];
    const maxB: [number, number, number] = [-Infinity, -Infinity, -Infinity];
    let tris = 0;
    for (const mid of validMeshes) {
      const mp = partMap.get(mid)!;
      tris += Math.round(mp.indexCount / 3);
      for (let k = 0; k < 3; k++) {
        if (mp.bounds[0][k] < minB[k]) minB[k] = mp.bounds[0][k];
        if (mp.bounds[1][k] > maxB[k]) maxB[k] = mp.bounds[1][k];
      }
    }

    const translated = translateAnatomyNameToVi(c.name, layerKey);
    const record: AtlasStructureRecord = {
      id: c.id,
      fmaId: c.id,
      nameVi: translated.nameVi,
      nameEn: c.name,
      latinName: translated.latinName,
      meshIds: validMeshes,
      meshCount: validMeshes.length,
      layerKey,
      rawSystem: firstPart.system,
      parentId: null,
      parentNameVi: null,
      relatedIds: validMeshes.slice(0, 10),
      functionVi: translated.customFn || defaultFunctionDescriptionForSystem(layerKey, c.name),
      locationVi: describeAnatomicalRegionFromBounds([minB, maxB]),
      source: sourceLabel,
      verifiedStatus,
      bounds: [minB, maxB],
      triangleCount: tris,
      isCompoundConcept: validMeshes.length > 1
    };

    structures.push(record);
    fmaToRecord.set(c.id, record);
  }

  return {
    structures,
    partToRecord,
    fmaToRecord,
    realMeshCount: manifest.parts.length,
    namedConceptCount: manifest.concepts.length,
    layerStats
  };
}

/**
 * Pure clipping plane equation helper returning [nx, ny, nz, constant] for Three.js Plane.
 * normalizedOffset is in [-1, 1] spanning across the model bounding box [min, max].
 */
export function computeAnatomyClipPlaneParams(
  axis: ClippingPlaneAxis,
  normalizedOffset: number,
  boundsMin: [number, number, number],
  boundsMax: [number, number, number],
  flipSign = false
): { normal: [number, number, number]; constant: number } | null {
  if (axis === 'none') return null;
  const clamped = Math.max(-1, Math.min(1, normalizedOffset));
  const t = (clamped + 1) * 0.5; // 0..1 across bounds

  if (axis === 'sagittal') {
    const coord = boundsMin[0] + (boundsMax[0] - boundsMin[0]) * t;
    const sign = flipSign ? 1 : -1;
    // plane: sign * x + constant >= 0 => kept when x <= coord (if sign=-1) -> constant = coord
    return { normal: [sign, 0, 0], constant: sign < 0 ? coord : -coord };
  }
  if (axis === 'coronal') {
    const coord = boundsMin[2] + (boundsMax[2] - boundsMin[2]) * t;
    const sign = flipSign ? 1 : -1;
    return { normal: [0, 0, sign], constant: sign < 0 ? coord : -coord };
  }
  // transverse (axial horizontal cut)
  const coord = boundsMin[1] + (boundsMax[1] - boundsMin[1]) * t;
  const sign = flipSign ? 1 : -1;
  return { normal: [0, sign, 0], constant: sign < 0 ? coord : -coord };
}
