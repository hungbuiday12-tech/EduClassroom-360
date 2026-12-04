import { InfiniteCanvasEdge, InfiniteCanvasNode, InfiniteCanvasVariant } from '../../types';

export interface CanvasTemplate {
  id: string;
  labelVi: string;
  labelEn: string;
  badgeVi: string;
  badgeEn: string;
  nodes: InfiniteCanvasNode[];
  edges: InfiniteCanvasEdge[];
}

export const STORAGE_KEYS: Record<InfiniteCanvasVariant, string> = {
  general: 'synapse_infinite_canvas_v1',
  khtn: 'synapse_infinite_canvas_khtn_v2',
  khvt: 'synapse_infinite_canvas_khvt_v2'
};

export const KHTN_QUICK_FORMULAS = [
  { label: 'Newton II', tex: '$$\\vec{F} = m\\vec{a}, \\quad x(t) = x_0 + v_0 t + \\frac{1}{2}at^2$$' },
  { label: 'Động năng & Thế năng', tex: '$$W = \\frac{1}{2}mv^2 + mgh$$' },
  { label: 'Định luật Ôm', tex: '$$I = \\frac{\\mathcal{E}}{R_N + r}, \\quad P = UI$$' },
  { label: 'Sóng cơ', tex: '$$\\lambda = vT = \\frac{v}{f}, \\quad u = A\\cos(\\omega t - \\frac{2\\pi x}{\\lambda})$$' },
  { label: 'pH Dung dịch', tex: '$$\\mathrm{pH} = -\\log_{10}[\\mathrm{H}^+], \\quad [\\mathrm{H}^+][\\mathrm{OH}^-] = 10^{-14}$$' },
  { label: 'Khí lí tưởng', tex: '$$pV = nRT, \\quad n = \\frac{m}{M}$$' }
];

export const KHVT_QUICK_FORMULAS = [
  { label: 'Đạo hàm & Tiếp tuyến', tex: '$$y - f(x_0) = f\'(x_0)(x - x_0)$$' },
  { label: 'Tích phân xác định', tex: '$$S = \\int_a^b |f(x) - g(x)|\\,dx$$' },
  { label: 'Độ phức tạp Big-O', tex: '$$T(n) = 2T\\!\\left(\\frac{n}{2}\\right) + O(n) \\implies O(n\\log n)$$' },
  { label: 'Gradient Descent', tex: '$$\\theta_{t+1} = \\theta_t - \\eta \\nabla_{\\theta} \\mathcal{L}(\\theta_t)$$' },
  { label: 'Tích vô hướng Oxyz', tex: '$$\\vec{u}\\cdot\\vec{v} = x_1x_2 + y_1y_2 + z_1z_2$$' },
  { label: 'De Morgan', tex: '$$\\overline{A \\land B} = \\overline{A} \\lor \\overline{B}$$' }
];

export const KHTN_TEMPLATES: CanvasTemplate[] = [
  {
    id: 'khtn_physics',
    labelVi: 'Cơ học & Sóng Vật lí',
    labelEn: 'Physics Mechanics & Waves',
    badgeVi: 'Vật lí',
    badgeEn: 'Physics',
    nodes: [
      {
        id: 'khtn_f1',
        kind: 'formula',
        x: 60,
        y: 80,
        width: 290,
        title: 'Định luật II Newton & Dao động',
        accent: 'sky',
        content: '$$\\vec{F}_{hl} = m\\vec{a} \\quad \\Rightarrow \\quad x(t) = A\\cos(\\omega t + \\varphi)$$'
      },
      {
        id: 'khtn_exp1',
        kind: 'experiment',
        x: 410,
        y: 60,
        width: 280,
        title: 'Phòng thí nghiệm Mini: Con lắc & Sóng',
        accent: 'emerald',
        content: 'Tương tác trực tiếp tần số & biên độ dao động',
        simPreset: 'pendulum',
        paramA: 1.4
      },
      {
        id: 'khtn_g1',
        kind: 'graph',
        x: 750,
        y: 70,
        width: 295,
        title: 'Đồ thị Ly độ Điều hòa x(t)',
        accent: 'amber',
        content: 'Biểu diễn sóng cơ theo biên độ a và tần số b',
        graphType: 'sine',
        expr: 'a * sin(b * x)',
        paramA: 1.5,
        paramB: 2.0,
        showTangent: false
      },
      {
        id: 'khtn_n1',
        kind: 'note',
        x: 410,
        y: 360,
        width: 285,
        title: 'Nhật ký Đo đạc Thực nghiệm',
        accent: 'rose',
        content: 'Chu kỳ con lắc đơn T = 2π√(l/g) không phụ thuộc vào khối lượng vật nặng khi bỏ qua lực cản không khí.'
      }
    ],
    edges: [
      { id: 'ke1', fromId: 'khtn_f1', toId: 'khtn_exp1', label: 'Mô phỏng' },
      { id: 'ke2', fromId: 'khtn_exp1', toId: 'khtn_g1', label: 'Đồ thị pha' },
      { id: 'ke3', fromId: 'khtn_exp1', toId: 'khtn_n1', label: 'Kết luận' }
    ]
  },
  {
    id: 'khtn_chem',
    labelVi: 'Hóa học Phân tử & Động học',
    labelEn: 'Molecular Chemistry & Kinetics',
    badgeVi: 'Hóa học',
    badgeEn: 'Chemistry',
    nodes: [
      {
        id: 'chem_mol',
        kind: 'molecule',
        x: 60,
        y: 70,
        width: 285,
        title: 'Cấu trúc Phân tử 3D (VSEPR)',
        accent: 'emerald',
        content: 'Kéo để xoay mô hình cầu-thanh phân tử',
        moleculeId: 'h2o'
      },
      {
        id: 'chem_f',
        kind: 'formula',
        x: 400,
        y: 65,
        width: 300,
        title: 'Phương trình Khí lí tưởng & pH',
        accent: 'sky',
        content: '$$pV = nRT \\qquad \\mathrm{pH} = -\\log_{10}[\\mathrm{H}^+]$$'
      },
      {
        id: 'chem_exp',
        kind: 'experiment',
        x: 400,
        y: 270,
        width: 300,
        title: 'Động học Nhiệt phân tử khí',
        accent: 'amber',
        content: 'Tăng nhiệt độ làm tăng vận tốc va chạm phân tử',
        simPreset: 'gas',
        paramA: 1.6
      },
      {
        id: 'chem_g',
        kind: 'graph',
        x: 755,
        y: 90,
        width: 290,
        title: 'Đường cong Chuẩn độ Axit – Bazơ',
        accent: 'violet',
        content: 'Điểm uốn Sigmoid biểu diễn bước nhảy pH',
        graphType: 'sigmoid',
        expr: 'a / (1 + exp(-b * x)) - a/2',
        paramA: 2.2,
        paramB: 2.4
      }
    ],
    edges: [
      { id: 'ce1', fromId: 'chem_mol', toId: 'chem_f', label: 'Tính chất' },
      { id: 'ce2', fromId: 'chem_f', toId: 'chem_exp', label: 'Tác động nhiệt' },
      { id: 'ce3', fromId: 'chem_f', toId: 'chem_g', label: 'Đường chuẩn độ' }
    ]
  },
  {
    id: 'khtn_bio',
    labelVi: 'Sinh học Tế bào & Quần thể',
    labelEn: 'Cell Biology & Population',
    badgeVi: 'Sinh học',
    badgeEn: 'Biology',
    nodes: [
      {
        id: 'bio_exp',
        kind: 'experiment',
        x: 70,
        y: 70,
        width: 295,
        title: 'Tế bào Nhân thực & Dòng ATP',
        accent: 'emerald',
        content: 'Quan sát nhân, ti thể và dòng bào chất',
        simPreset: 'cell',
        paramA: 1.2
      },
      {
        id: 'bio_f',
        kind: 'formula',
        x: 420,
        y: 65,
        width: 290,
        title: 'Hô hấp Tế bào & Tăng trưởng',
        accent: 'sky',
        content: '$$\\mathrm{C_6H_{12}O_6 + 6O_2 \\xrightarrow{ATP} 6CO_2 + 6H_2O}$$'
      },
      {
        id: 'bio_g',
        kind: 'graph',
        x: 760,
        y: 75,
        width: 295,
        title: 'Đồ thị Sinh trưởng Quần thể (S-curve)',
        accent: 'amber',
        content: 'Pha tiềm phát → Pha lũy thừa → Pha cân bằng',
        graphType: 'sigmoid',
        expr: 'a / (1 + exp(-b * x)) - a/2',
        paramA: 2.0,
        paramB: 1.8
      },
      {
        id: 'bio_mol',
        kind: 'molecule',
        x: 420,
        y: 290,
        width: 290,
        title: 'Phân tử Hữu cơ Nền tảng',
        accent: 'violet',
        content: 'Cấu trúc khung Carbon mạch vòng / tứ diện',
        moleculeId: 'c6h6'
      }
    ],
    edges: [
      { id: 'be1', fromId: 'bio_exp', toId: 'bio_f', label: 'Chuyển hóa' },
      { id: 'be2', fromId: 'bio_f', toId: 'bio_g', label: 'Động lực học' },
      { id: 'be3', fromId: 'bio_mol', toId: 'bio_f', label: 'Cơ chất' }
    ]
  }
];

export const KHVT_TEMPLATES: CanvasTemplate[] = [
  {
    id: 'khvt_calculus',
    labelVi: 'Giải tích & Tối ưu Hàm số',
    labelEn: 'Calculus & Function Optimization',
    badgeVi: 'Giải tích',
    badgeEn: 'Calculus',
    nodes: [
      {
        id: 'khvt_f1',
        kind: 'formula',
        x: 55,
        y: 75,
        width: 295,
        title: 'Đạo hàm, Tiếp tuyến & Cực trị',
        accent: 'sky',
        content: '$$f\'(x_0) = \\lim_{\\Delta x \\to 0}\\frac{f(x_0+\\Delta x)-f(x_0)}{\\Delta x}$$'
      },
      {
        id: 'khvt_g1',
        kind: 'graph',
        x: 400,
        y: 55,
        width: 315,
        title: 'Đồ thị Hàm số & Tiếp tuyến Live',
        accent: 'amber',
        content: 'Nhập biểu thức tùy ý và kéo điểm tiếp xúc x₀',
        graphType: 'cubic',
        expr: 'a * x^3 - b * x',
        paramA: 0.45,
        paramB: 1.8,
        showTangent: true,
        tangentX: 0.8
      },
      {
        id: 'khvt_c1',
        kind: 'code',
        x: 765,
        y: 65,
        width: 310,
        title: 'JS Sandbox: Tìm Cực tiểu Tam phân',
        accent: 'violet',
        content: `const f = (x) => 0.5*x*x - 2.4*x + 3;\nlet l = -10, r = 10;\nfor (let i = 0; i < 60; i++) {\n  const m1 = l + (r - l) / 3;\n  const m2 = r - (r - l) / 3;\n  if (f(m1) < f(m2)) r = m2; else l = m1;\n}\nconst xMin = (l + r) / 2;\nlog("x_min =", xMin.toFixed(5), "f(x) =", f(xMin).toFixed(4));`
      },
      {
        id: 'khvt_n1',
        kind: 'note',
        x: 55,
        y: 285,
        width: 295,
        title: 'Điều kiện Đủ Cực trị',
        accent: 'rose',
        content: 'Hàm số f(x) khả vi cấp 2 đạt cực tiểu tại x₀ khi f\'(x₀) = 0 và f\'\'(x₀) > 0. Tìm kiếm tam phân áp dụng cho mọi hàm đơn điệu lồi trên [l, r].'
      }
    ],
    edges: [
      { id: 'me1', fromId: 'khvt_f1', toId: 'khvt_g1', label: 'Tiếp tuyến f\'(x₀)' },
      { id: 'me2', fromId: 'khvt_g1', toId: 'khvt_c1', label: 'Tối ưu số' },
      { id: 'me3', fromId: 'khvt_f1', toId: 'khvt_n1', label: 'Định lý' }
    ]
  },
  {
    id: 'khvt_cs',
    labelVi: 'Logic Số, Thuật toán & AI',
    labelEn: 'Digital Logic, Algorithms & AI',
    badgeVi: 'Tin & AI',
    badgeEn: 'CS & AI',
    nodes: [
      {
        id: 'cs_logic',
        kind: 'logic_gate',
        x: 60,
        y: 70,
        width: 295,
        title: 'Mạch Logic Số Tương tác',
        accent: 'emerald',
        content: 'Nhấn công tắc A, B để kiểm tra bảng chân trị',
        logicMode: 'HALF_ADDER',
        inputA: true,
        inputB: true
      },
      {
        id: 'cs_code',
        kind: 'code',
        x: 410,
        y: 65,
        width: 320,
        title: 'Live Runner: Quy hoạch động Fibonacci',
        accent: 'violet',
        content: `const n = 12;\nconst dp = [0, 1];\nfor (let i = 2; i <= n; i++) dp[i] = dp[i-1] + dp[i-2];\nlog("Dãy Fibonacci F(0..12):", dp.join(", "));\nlog("Tỉ lệ vàng xấp xỉ:", (dp[n]/dp[n-1]).toFixed(6));`
      },
      {
        id: 'cs_g',
        kind: 'graph',
        x: 785,
        y: 65,
        width: 295,
        title: 'Hàm Kích hoạt Sigmoid AI / Loss',
        accent: 'amber',
        content: 'σ(x) = a / (1 + e^(-bx)) dùng trong mạng Neural',
        graphType: 'sigmoid',
        expr: 'a / (1 + exp(-b * x)) - a/2',
        paramA: 2.2,
        paramB: 2.0,
        showTangent: true,
        tangentX: 0.2
      },
      {
        id: 'cs_f',
        kind: 'formula',
        x: 410,
        y: 350,
        width: 320,
        title: 'Cập nhật Trọng số Gradient Descent',
        accent: 'sky',
        content: '$$w_{t+1} = w_t - \\eta \\frac{\\partial \\mathcal{L}}{\\partial w_t}$$'
      }
    ],
    edges: [
      { id: 'cse1', fromId: 'cs_logic', toId: 'cs_code', label: 'Bit → Thuật toán' },
      { id: 'cse2', fromId: 'cs_code', toId: 'cs_g', label: 'Phân tích' },
      { id: 'cse3', fromId: 'cs_f', toId: 'cs_g', label: 'Đạo hàm σ\'(x)' }
    ]
  },
  {
    id: 'khvt_3d',
    labelVi: 'Hình học Oxyz & Không gian 3D',
    labelEn: '3D Geometry & Linear Algebra',
    badgeVi: 'Hình Oxyz',
    badgeEn: 'Oxyz 3D',
    nodes: [
      {
        id: 'g3d_solid',
        kind: 'solid3d',
        x: 70,
        y: 70,
        width: 290,
        title: 'Khối Đa Diện & Hệ trục Oxyz',
        accent: 'emerald',
        content: 'Kéo chuột trên khung để xoay góc nhìn 3D',
        solidKind: 'octahedron'
      },
      {
        id: 'g3d_f',
        kind: 'formula',
        x: 415,
        y: 65,
        width: 315,
        title: 'Tích có hướng & Thể tích Tứ diện',
        accent: 'sky',
        content: '$$V = \\frac{1}{6}\\left|\\left[\\overrightarrow{AB}, \\overrightarrow{AC}\\right]\\cdot\\overrightarrow{AD}\\right|$$'
      },
      {
        id: 'g3d_torus',
        kind: 'solid3d',
        x: 775,
        y: 70,
        width: 290,
        title: 'Mặt Xoắn / Hình Xuyến Topology',
        accent: 'violet',
        content: 'Biểu diễn tham số hóa trong ℝ³',
        solidKind: 'torus'
      },
      {
        id: 'g3d_note',
        kind: 'note',
        x: 415,
        y: 265,
        width: 315,
        title: 'Mẹo giải nhanh Oxyz',
        accent: 'amber',
        content: 'Vector pháp tuyến của mặt phẳng (ABC) là tích có hướng [AB, AC]. Khoảng cách từ M đến mặt phẳng (P) bằng |ax₀ + by₀ + cz₀ + d| / √(a² + b² + c²).'
      }
    ],
    edges: [
      { id: 'ge1', fromId: 'g3d_solid', toId: 'g3d_f', label: 'Công thức thể tích' },
      { id: 'ge2', fromId: 'g3d_f', toId: 'g3d_torus', label: 'Mở rộng ℝ³' },
      { id: 'ge3', fromId: 'g3d_f', toId: 'g3d_note', label: 'Ghi nhớ' }
    ]
  }
];

export const GENERAL_TEMPLATES: CanvasTemplate[] = [
  {
    id: 'general_default',
    labelVi: 'Bảng Sơ đồ Tư duy STEM',
    labelEn: 'STEM Mindmap Board',
    badgeVi: 'Tổng hợp',
    badgeEn: 'General',
    nodes: [
      {
        id: 'n_formula',
        kind: 'formula',
        x: 60,
        y: 75,
        width: 280,
        title: 'Định luật II Newton & Động học',
        accent: 'sky',
        content: '$$v(t) = v_0 + at \\quad \\Rightarrow \\quad x(t) = x_0 + v_0 t + \\frac{1}{2}at^2$$'
      },
      {
        id: 'n_graph',
        kind: 'graph',
        x: 400,
        y: 55,
        width: 295,
        title: 'Đồ thị Live: Sóng điều hòa / Parabol',
        accent: 'amber',
        content: 'Kéo thanh trượt hoặc nhập hàm số tùy biến',
        graphType: 'sine',
        expr: 'a * sin(b * x)',
        paramA: 1.4,
        paramB: 2.0
      },
      {
        id: 'n_solid',
        kind: 'solid3d',
        x: 750,
        y: 75,
        width: 265,
        title: 'Khối Đa Diện 3D Tương Tác',
        accent: 'emerald',
        content: 'Tự quay & kéo chuột đổi góc nhìn Oxyz',
        solidKind: 'octahedron'
      },
      {
        id: 'n_code',
        kind: 'code',
        x: 400,
        y: 350,
        width: 305,
        title: 'Sandbox JS: Tìm Cực Trị Tam Phân',
        accent: 'violet',
        content: `const f = (x) => x*x - 4*x + 7;\nlet l = -10, r = 10;\nfor (let it = 0; it < 60; it++) {\n  const m1 = l + (r-l)/3, m2 = r - (r-l)/3;\n  if (f(m1) < f(m2)) r = m2; else l = m1;\n}\nlog("Cực tiểu x =", ((l+r)/2).toFixed(4));`
      }
    ],
    edges: [
      { id: 'e1', fromId: 'n_formula', toId: 'n_graph', label: 'Biểu diễn đồ thị' },
      { id: 'e2', fromId: 'n_graph', toId: 'n_solid', label: 'Mở rộng 3D' },
      { id: 'e3', fromId: 'n_graph', toId: 'n_code', label: 'Tối ưu cực trị' }
    ]
  }
];

export function getTemplatesForVariant(variant: InfiniteCanvasVariant): CanvasTemplate[] {
  if (variant === 'khtn') return KHTN_TEMPLATES;
  if (variant === 'khvt') return KHVT_TEMPLATES;
  return GENERAL_TEMPLATES;
}
