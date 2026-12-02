import { ExamPaper, ExamQuestion } from '../types';
import { safeExamSnippet } from './examSnippetHelper';

const THCS_SCHOOLS = [
  'Trường THCS Chu Văn An (Hà Nội)',
  'Trường THCS Cầu Giấy (Hà Nội)',
  'Trường THCS Nguyễn Trường Tộ (Đống Đa)',
  'Trường THCS Lê Quý Đôn (Quận 3, TP.HCM)',
  'Trường THCS Trần Đại Nghĩa (TP.HCM)',
  'Trường THCS Nguyễn Du (Quận 1, TP.HCM)',
  'Trường THCS Giảng Võ (Ba Đình)',
  'Trường THCS Trưng Vương (Hoàn Kiếm)',
  'Trường THCS Ngô Sĩ Liên (Hoàn Kiếm)',
  'Trường THCS Lê Lợi (Hà Đông)',
  'Trường THCS Đoàn Thị Điểm (Nam Từ Liêm)',
  'Trường THCS Hoàng Hoa Thám (Đà Nẵng)',
  'Trường THCS Trần Phú (Bến Tre)',
  'Trường THCS Nguyễn Khuyến (Đà Nẵng)',
  'Trường THCS Thực Nghiệm Khoa học Giáo dục'
];

type Grade68 = 'Lớp 6' | 'Lớp 7' | 'Lớp 8';
type TermKind = 'giua_ki' | 'cuoi_ki';

interface ThcsSpec {
  grade: Grade68;
  term: TermKind;
  variant: number; // 0..14
}

function buildMathThcsQuestions(spec: ThcsSpec): {
  questions: ExamQuestion[];
  topics: string[];
  termLabel: string;
} {
  const { grade, term, variant } = spec;
  const isHk2 = variant >= 8;
  const termLabel =
    term === 'giua_ki'
      ? isHk2 ? 'Giữa kì II' : 'Giữa kì I'
      : isHk2 ? 'Cuối kì II' : 'Cuối kì I';

  const a = (variant % 5) + 2; // 2..6
  const b = (variant % 4) + 3; // 3..6
  const c = (variant % 6) + 4; // 4..9
  const k = (variant % 3) + 2; // 2..4
  const n = 12 + variant * 3;

  if (grade === 'Lớp 6' && term === 'giua_ki') {
    const num1 = 18 * a;
    const num2 = 24 * a;
    const gcdVal = 6 * a;
    const p1 = a * 2 + 1;
    const p2 = b + 2;
    const questions: ExamQuestion[] = [
      {
        number: 'Câu 1 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Cho tập hợp $A = \\{x \\in \\mathbb{N} \\mid ${a} \\le x < ${a + 5}\\}$. Số phần tử của tập hợp $A$ là:\nA. $4$   B. $5$   C. $6$   D. $7$`,
        solution: `**Đáp án đúng: B.**\nCác phần tử của $A$ gồm $${a}, ${a + 1}, ${a + 2}, ${a + 3}, ${a + 4}$, có tất cả $5$ phần tử.`,
        keyFormulasOrHints: ['Số tự nhiên lớn hơn hoặc bằng a và nhỏ hơn a+5']
      },
      {
        number: 'Câu 2 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Kết quả phép tính lũy thừa $${k}^3 \\cdot ${k}^2 : ${k}$ bằng:\nA. $${k}^4$   B. $${k}^5$   C. $${k}^6$   D. $${k}^3$`,
        solution: `**Đáp án đúng: A.**\nTa có $${k}^3 \\cdot ${k}^2 : ${k} = ${k}^{3 + 2 - 1} = ${k}^4$.`,
        keyFormulasOrHints: ['a^m · a^n = a^(m+n)', 'a^m : a^n = a^(m-n)']
      },
      {
        number: 'Câu 3 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: !isHk2
          ? `Trong các số sau: $${120 + a * 3}$, $${345 + b}$, $${270 + 9 * k}$, $${100 + c}$. Số nào vừa chia hết cho $3$ vừa chia hết cho $9$?\nA. $121$   B. $${270 + 9 * k}$   C. $103$   D. $347$`
          : `Rút gọn phân số $\\frac{${num1}}{${num2}}$ về phân số tối giản ta được:\nA. $\\frac{3}{4}$   B. $\\frac{2}{3}$   C. $\\frac{4}{5}$   D. $\\frac{5}{6}$`,
        solution: !isHk2
          ? `**Đáp án đúng: B.**\nVì $270 = 9 \\cdot 30$ và $9 \\cdot ${k}$ đều chia hết cho $9$, nên tổng $${270 + 9 * k}$ chia hết cho cả $9$ và $3$.`
          : `**Đáp án đúng: A.**\nChia cả tử và mẫu cho $\\text{ƯCLN}(${num1}, ${num2}) = ${gcdVal}$: $\\frac{${num1}}{${num2}} = \\frac{3}{4}$.`,
        keyFormulasOrHints: [!isHk2 ? 'Số chia hết cho 9 thì chia hết cho 3' : 'Chia tử và mẫu cho ƯCLN']
      },
      {
        number: 'Câu 4 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: !isHk2
          ? `Ước chung lớn nhất của $${num1}$ và $${num2}$ là:\nA. $${3 * a}$   B. $${6 * a}$   C. $${12 * a}$   D. $${2 * a}$`
          : `Trên tia $Ox$ lấy hai điểm $A, B$ sao cho $OA = ${a}\\text{ cm}$, $OB = ${a + b}\\text{ cm}$. Độ dài đoạn thẳng $AB$ là:\nA. $${b}\\text{ cm}$   B. $${a + b}\\text{ cm}$   C. $${2 * a + b}\\text{ cm}$   D. $${a}\\text{ cm}$`,
        solution: !isHk2
          ? `**Đáp án đúng: B.**\n$\\text{ƯCLN}(18\\cdot${a}, 24\\cdot${a}) = ${a}\\cdot\\text{ƯCLN}(18, 24) = 6\\cdot${a} = ${gcdVal}$.`
          : `**Đáp án đúng: A.**\nVì $OA < OB$ ($${a} < ${a + b}$) nên điểm $A$ nằm giữa $O$ và $B$, suy ra $AB = OB - OA = ${a + b} - ${a} = ${b}\\text{ cm}$.`,
        keyFormulasOrHints: [!isHk2 ? 'Phân tích thừa số nguyên tố tìm ƯCLN' : 'OA + AB = OB'],
        simulationLink: isHk2
          ? { type: 'math', targetId: 'geometry', label: 'Mô phỏng đoạn thẳng & trung điểm 2D' }
          : undefined
      },
      {
        number: 'Câu 5 (Đúng / Sai)',
        points: '1.5 điểm',
        content: `Xét tính đúng sai của các khẳng định sau (Toán 6 – ${termLabel}):\na) Mọi số nguyên tố đều là số lẻ.\nb) Số chia hết cho $5$ thì chữ số tận cùng là $0$ hoặc $5$.\nc) Hình thoi có hai đường chéo vuông góc với nhau.\nd) Tổng của hai phân số đối nhau luôn bằng $0$.`,
        solution: `a) **Sai** (số $2$ là số nguyên tố chẵn duy nhất).\nb) **Đúng**.\nc) **Đúng**.\nd) **Đúng**.`,
        keyFormulasOrHints: ['Số 2 là số nguyên tố chẵn duy nhất']
      },
      {
        number: 'Bài 6 (Tự luận)',
        points: '2.0 điểm',
        content: !isHk2
          ? `Tìm số tự nhiên $x$ biết:\na) $${k}x + ${b * 2} = ${k * c + b * 2}$\nb) $x \\in \\text{ƯC}(${num1}, ${num2})$ và $x > ${a * 2}$.`
          : `Thực hiện phép tính hợp lý:\na) $A = \\frac{${p1}}{${p2}} + \\frac{${p2 - 1}}{${p2}} - \\frac{${p1 - 1}}{${p2}}$\nb) Tìm $x$ biết $\\frac{x}{${b}} = \\frac{${a * 2}}{${b * 2}}$.`,
        solution: !isHk2
          ? `a) $${k}x = ${k * c} \\implies x = ${c}$.\nb) $\\text{ƯCLN}(${num1}, ${num2}) = ${gcdVal} \\implies \\text{ƯC}(${num1}, ${num2}) = \\text{Ư}(${gcdVal})$. Các ước lớn hơn $${a * 2}$ gồm $${3 * a}$ và $${6 * a}$.`
          : `a) $A = \\frac{${p1} + ${p2 - 1} - (${p1 - 1})}{${p2}} = \\frac{${p2}}{${p2}} = 1$.\nb) Nhân chéo: $x = \\frac{${a * 2} \\cdot ${b}}{${b * 2}} = ${a}$.`,
        keyFormulasOrHints: ['Tìm x theo thứ tự phép tính / Quy tắc bằng nhau hai phân số']
      },
      {
        number: 'Bài 7 (Tự luận Hình học & Thực tế)',
        points: '2.5 điểm',
        content: !isHk2
          ? `Một trường THCS tổ chức cho học sinh khối 6 đi tham quan. Nếu xếp vào mỗi xe $36$ em, $40$ em hay $45$ em thì đều vừa đủ không dư ai. Biết số học sinh khối 6 trong khoảng từ $${300 + variant * 10}$ đến $${450 + variant * 10}$ em (làm tròn theo bài toán BCNN: xét khoảng $[300, 450]$ hoặc $[700, 800]$). Tính số học sinh khối 6 của trường (với khoảng $300 \\le N \\le 450$).`
          : `Một mảnh vườn hình chữ nhật có chiều dài $${c + 8}\\text{ m}$, chiều rộng $${a + 4}\\text{ m}$. Người ta làm một lối đi rộng $1\\text{ m}$ xung quanh vườn, phần còn lại trồng hoa.\na) Tính diện tích cả mảnh vườn.\nb) Tính chu vi phần đất trồng hoa còn lại.`,
        solution: !isHk2
          ? `Gọi số học sinh là $x$ ($x \\in \\mathbb{N}^*, 300 \\le x \\le 450$).\nVì $x$ chia hết cho $36, 40, 45$ nên $x \\in \\text{BC}(36, 40, 45)$.\nTa có $36 = 2^2 \\cdot 3^2$, $40 = 2^3 \\cdot 5$, $45 = 3^2 \\cdot 5 \\implies \\text{BCNN}(36, 40, 45) = 2^3 \\cdot 3^2 \\cdot 5 = 360$.\nDo $300 \\le x \\le 450$ nên $x = 360$ học sinh.`
          : `a) Diện tích cả mảnh vườn: $S = (${c + 8}) \\cdot (${a + 4}) = ${(c + 8) * (a + 4)}\\text{ m}^2$.\nb) Chiều dài phần trồng hoa: $${c + 8} - 2 = ${c + 6}\\text{ m}$; chiều rộng phần trồng hoa: $${a + 4} - 2 = ${a + 2}\\text{ m}$. Chu vi: $2 \\cdot (${c + 6} + ${a + 2}) = ${2 * (c + a + 8)}\\text{ m}$.`,
        keyFormulasOrHints: [!isHk2 ? 'BCNN(36, 40, 45) = 360' : 'Chu vi HCN = 2(dài + rộng)']
      }
    ];
    return {
      questions,
      topics: !isHk2
        ? ['# Số tự nhiên', '# Lũy thừa & Chia hết', '# ƯCLN & BCNN', '# Hình học trực quan']
        : ['# Phân số tối giản', '# Đoạn thẳng & Tia', '# Chu vi & Diện tích'],
      termLabel
    };
  }

  if (grade === 'Lớp 6' && term === 'cuoi_ki') {
    const areaTrap = ((c + 4 + c) * a) / 2;
    const priceOrig = (a + 3) * 100000;
    const discountPct = 10 + (variant % 3) * 5;
    const questions: ExamQuestion[] = [
      {
        number: 'Câu 1 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Giá trị của biểu thức $(-12) + (-${a * 5}) + ${b * 4}$ bằng:\nA. $${-12 - a * 5 + b * 4}$   B. $${12 + a * 5 + b * 4}$   C. $${-12 + a * 5 - b * 4}$   D. $0$`,
        solution: `**Đáp án đúng: A.**\n$(-12) + (-${a * 5}) + ${b * 4} = -${12 + a * 5} + ${b * 4} = ${-12 - a * 5 + b * 4}$.`,
        keyFormulasOrHints: ['Cộng hai số nguyên âm, cộng hai số nguyên khác dấu']
      },
      {
        number: 'Câu 2 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: !isHk2
          ? `Hình thang cân có hai đáy dài $${c}\\text{ cm}$ và $${c + 4}\\text{ cm}$, chiều cao $${a}\\text{ cm}$. Diện tích hình thang cân bằng:\nA. $${areaTrap}\\text{ cm}^2$   B. $${areaTrap * 2}\\text{ cm}^2$   C. $${c * a}\\text{ cm}^2$   D. $${(c + 4) * a}\\text{ cm}^2$`
          : `Khi tung một con xúc xắc 6 mặt cân đối ${n} lần, mặt 6 chấm xuất hiện $${Math.floor(n / 6) + 1}$ lần. Xác suất thực nghiệm xuất hiện mặt 6 chấm là:\nA. $\\frac{${Math.floor(n / 6) + 1}}{${n}}$   B. $\\frac{1}{6}$   C. $\\frac{${n}}{${Math.floor(n / 6) + 1}}$   D. $\\frac{5}{6}$`,
        solution: !isHk2
          ? `**Đáp án đúng: A.**\n$S = \\frac{(${c} + ${c + 4}) \\cdot ${a}}{2} = ${areaTrap}\\text{ cm}^2$.`
          : `**Đáp án đúng: A.**\nXác suất thực nghiệm $= \\frac{\\text{Số lần xuất hiện}}{\\text{Tổng số lần thử}} = \\frac{${Math.floor(n / 6) + 1}}{${n}}$.`,
        keyFormulasOrHints: [!isHk2 ? 'S = (a + b) · h / 2' : 'P_thực nghiệm = k / n'],
        simulationLink: { type: 'math', targetId: 'geometry', label: 'Mô phỏng hình phẳng & xác suất 2D' }
      },
      {
        number: 'Câu 3 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Số đối của phân số $-\\frac{${a}}{${b + 3}}$ là:\nA. $\\frac{${a}}{${b + 3}}$   B. $-\\frac{${b + 3}}{${a}}$   C. $\\frac{${b + 3}}{${a}}$   D. $0$`,
        solution: `**Đáp án đúng: A.**\nSố đối của $-\\frac{${a}}{${b + 3}}$ là $\\frac{${a}}{${b + 3}}$.`,
        keyFormulasOrHints: ['Hai số đối nhau có tổng bằng 0']
      },
      {
        number: 'Câu 4 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Góc có số đo $90^\\circ$ là:\nA. Góc nhọn   B. Góc vuông   C. Góc tù   D. Góc bẹt`,
        solution: `**Đáp án đúng: B.**\nGóc $90^\\circ$ là góc vuông; nhỏ hơn $90^\\circ$ là góc nhọn; lớn hơn $90^\\circ$ và nhỏ hơn $180^\\circ$ là góc tù; $180^\\circ$ là góc bẹt.`,
        keyFormulasOrHints: ['Phân loại góc: nhọn < 90° = vuông < tù < 180° = bẹt']
      },
      {
        number: 'Câu 5 (Đúng / Sai)',
        points: '1.5 điểm',
        content: `Đánh giá tính đúng sai (Toán 6 – ${termLabel}):\na) Tích của hai số nguyên âm luôn là một số nguyên dương.\nb) Trung điểm $M$ của đoạn thẳng $AB$ luôn thỏa mãn $MA = MB = \\frac{AB}{2}$.\nc) $25\\%$ của $80$ bằng $25$.\nd) Hình chữ nhật luôn có hai trục đối xứng và một tâm đối xứng.`,
        solution: `a) **Đúng**.\nb) **Đúng**.\nc) **Sai** ($25\\% \\cdot 80 = 20$).\nd) **Đúng**.`,
        keyFormulasOrHints: ['(-a)(-b) = ab > 0', 'Tìm giá trị phần trăm của một số']
      },
      {
        number: 'Bài 6 (Tự luận Tính toán)',
        points: '2.0 điểm',
        content: `Tính giá trị biểu thức bằng cách hợp lý nhất:\na) $M = (-${a * 4}) \\cdot 25 + (-${a * 4}) \\cdot 75$\nb) Tìm $x$ biết $\\frac{2}{3}x - \\frac{1}{2} = \\frac{5}{6}$.`,
        solution: `a) $M = (-${a * 4}) \\cdot (25 + 75) = (-${a * 4}) \\cdot 100 = -${a * 400}$.\nb) $\\frac{2}{3}x = \\frac{5}{6} + \\frac{1}{2} = \\frac{4}{3} \\implies x = \\frac{4}{3} : \\frac{2}{3} = 2$.`,
        keyFormulasOrHints: ['Tính chất phân phối phép nhân với phép cộng']
      },
      {
        number: 'Bài 7 (Tự luận Ứng dụng)',
        points: '2.5 điểm',
        content: `Một cửa hàng niêm yết giá một chiếc ba lô học sinh là $${priceOrig.toLocaleString('vi-VN')}$ đồng. Nhân dịp tổng kết học kì, cửa hàng giảm giá $${discountPct}\\%$.\na) Tính số tiền được giảm giá.\nb) Một học sinh mua chiếc ba lô đó cần trả bao nhiêu tiền? Nếu bạn có thẻ thành viên được giảm tiếp $5\\%$ trên giá đã giảm thì phải trả bao nhiêu tiền?`,
        solution: `a) Số tiền giảm lần 1: $${priceOrig} \\cdot ${discountPct}\\% = ${(priceOrig * discountPct) / 100}$ đồng.\nb) Giá sau khi giảm $${discountPct}\\%$: $${priceOrig - (priceOrig * discountPct) / 100}$ đồng. Nếu giảm tiếp $5\\%$ trên giá mới thì số tiền phải trả là $${Math.round((priceOrig * (100 - discountPct) * 95) / 10000)}$ đồng.`,
        keyFormulasOrHints: ['Giá mới = Giá cũ × (100% - %giảm)']
      }
    ];
    return {
      questions,
      topics: ['# Số nguyên', '# Tỉ số phần trăm', '# Xác suất thực nghiệm', '# Hình có trục đối xứng'],
      termLabel
    };
  }

  if (grade === 'Lớp 7' && term === 'giua_ki') {
    const angleA = 45 + (variant % 5) * 5;
    const sumSide = (a + b) * 4;
    const questions: ExamQuestion[] = [
      {
        number: 'Câu 1 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Giá trị của biểu thức $\\left(-\\frac{1}{2}\\right)^2 + \\frac{${a}}{4}$ bằng:\nA. $\\frac{${a + 1}}{4}$   B. $\\frac{${a - 1}}{4}$   C. $\\frac{${a}}{2}$   D. $\\frac{1}{2}$`,
        solution: `**Đáp án đúng: A.**\n$\\left(-\\frac{1}{2}\\right)^2 + \\frac{${a}}{4} = \\frac{1}{4} + \\frac{${a}}{4} = \\frac{${a + 1}}{4}$.`,
        keyFormulasOrHints: ['Lũy thừa bậc chẵn của số âm luôn dương']
      },
      {
        number: 'Câu 2 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: !isHk2
          ? `Cho hai góc đối đỉnh $\\widehat{xOy}$ và $\\widehat{x'Oy'}$. Biết $\\widehat{xOy} = ${angleA}^\\circ$, số đo góc $\\widehat{x'Oy'}$ là:\nA. $${angleA}^\\circ$   B. $${180 - angleA}^\\circ$   C. $${90 - angleA}^\\circ$   D. $180^\\circ$`
          : `Từ tỉ lệ thức $\\frac{x}{${a}} = \\frac{${b}}{${c}}$, giá trị của $x$ bằng:\nA. $\\frac{${a * b}}{${c}}$   B. $\\frac{${c * a}}{${b}}$   C. $\\frac{${b}}{${a * c}}$   D. $${a + b}$`,
        solution: !isHk2
          ? `**Đáp án đúng: A.**\nHai góc đối đỉnh luôn có số đo bằng nhau: $\\widehat{x'Oy'} = \\widehat{xOy} = ${angleA}^\\circ$.`
          : `**Đáp án đúng: A.**\nTừ $\\frac{x}{${a}} = \\frac{${b}}{${c}} \\implies x = \\frac{${a} \\cdot ${b}}{${c}} = \\frac{${a * b}}{${c}}$.`,
        keyFormulasOrHints: [!isHk2 ? 'Hai góc đối đỉnh thì bằng nhau' : 'a/b = c/d => a = b·c/d'],
        simulationLink: !isHk2
          ? { type: 'math', targetId: 'geometry', label: 'Mô phỏng góc đối đỉnh & đường song song 2D' }
          : undefined
      },
      {
        number: 'Câu 3 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Cho $\\triangle ABC$ có $\\widehat{A} = ${angleA}^\\circ$, $\\widehat{B} = ${65 - (variant % 3) * 5}^\\circ$. Số đo góc $\\widehat{C}$ bằng:\nA. $${180 - angleA - (65 - (variant % 3) * 5)}^\\circ$   B. $${angleA + 30}^\\circ$   C. $90^\\circ$   D. $45^\\circ$`,
        solution: `**Đáp án đúng: A.**\nTổng 3 góc trong tam giác bằng $180^\\circ \\implies \\widehat{C} = 180^\\circ - ${angleA}^\\circ - ${65 - (variant % 3) * 5}^\\circ = ${180 - angleA - (65 - (variant % 3) * 5)}^\\circ$.`,
        keyFormulasOrHints: ['∠A + ∠B + ∠C = 180°']
      },
      {
        number: 'Câu 4 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Đại lượng $y$ tỉ lệ thuận với $x$ theo hệ số tỉ lệ $k = -${k}$. Khi $x = ${a}$ thì $y$ bằng:\nA. $-${k * a}$   B. $${k * a}$   C. $-\\frac{${k}}{${a}}$   D. $${a - k}$`,
        solution: `**Đáp án đúng: A.**\n$y = k \\cdot x = (-${k}) \\cdot ${a} = -${k * a}$.`,
        keyFormulasOrHints: ['y = k · x']
      },
      {
        number: 'Câu 5 (Đúng / Sai)',
        points: '1.5 điểm',
        content: `Xét các phát biểu sau (Toán 7 – ${termLabel}):\na) Qua một điểm nằm ngoài một đường thẳng chỉ có duy nhất một đường thẳng song song với đường thẳng đó (Tiên đề Euclid).\nb) Nếu một đường thẳng cắt hai đường thẳng song song thì hai góc so le trong bằng nhau.\nc) Nếu hai tam giác có ba cặp góc tương ứng bằng nhau thì hai tam giác đó bằng nhau.\nd) Nếu $\\frac{x}{a} = \\frac{y}{b}$ ($a+b \\ne 0$) thì $\\frac{x}{a} = \\frac{x+y}{a+b}$.`,
        solution: `a) **Đúng**.\nb) **Đúng**.\nc) **Sai** (chúng chỉ đồng dạng, muốn bằng nhau cần ít nhất 1 cặp cạnh tương ứng bằng nhau).\nd) **Đúng** (tính chất dãy tỉ số bằng nhau).`,
        keyFormulasOrHints: ['Tiên đề Euclid', 'Tính chất dãy tỉ số bằng nhau']
      },
      {
        number: 'Bài 6 (Tự luận Đại số)',
        points: '2.0 điểm',
        content: !isHk2
          ? `Tìm $x$ biết:\na) $\\frac{3}{4} + \\frac{1}{4}x = \\frac{${a}}{2}$\nb) $\\left(x - \\frac{1}{3}\\right)^2 = \\frac{4}{9}$.`
          : `Số học sinh ba lớp 7A, 7B, 7C tỉ lệ với $3 : 4 : 5$. Biết tổng số học sinh của lớp 7A và 7B là $${sumSide}$ học sinh. Tính số học sinh của mỗi lớp.`,
        solution: !isHk2
          ? `a) $\\frac{1}{4}x = \\frac{${2 * a - 3}}{4} \\implies x = ${2 * a - 3}$.\nb) $x - \\frac{1}{3} = \\pm \\frac{2}{3} \\implies x = 1$ hoặc $x = -\\frac{1}{3}$.`
          : `Gọi số học sinh 7A, 7B, 7C là $x, y, z$. Ta có $\\frac{x}{3} = \\frac{y}{4} = \\frac{z}{5} = \\frac{x + y}{3 + 4} = \\frac{${sumSide}}{7} = ${(sumSide / 7).toFixed(0)}$ (với bộ tham số chuẩn chia hết: $\\frac{x}{3}=\\frac{y}{4}=\\frac{z}{5}$ suy ra $x = 3t, y = 4t, z = 5t$ với $t = \\frac{${sumSide}}{7}$).`,
        keyFormulasOrHints: ['Áp dụng dãy tỉ số bằng nhau x/3 = y/4 = z/5']
      },
      {
        number: 'Bài 7 (Tự luận Hình học)',
        points: '2.5 điểm',
        content: `Cho $\\triangle ABC$ nhọn có $AB = AC$. Gọi $M$ là trung điểm của cạnh $BC$.\na) Chứng minh $\\triangle ABM = \\triangle ACM$.\nb) Chứng minh $AM \\perp BC$ và $AM$ là tia phân giác của $\\widehat{BAC}$.\nc) Trên tia đối của tia $MA$ lấy điểm $D$ sao cho $MD = MA$. Chứng minh $AB // CD$.`,
        solution: `a) Xét $\\triangle ABM$ và $\\triangle ACM$ có $AB = AC$, $MB = MC$, $AM$ chung $\\implies \\triangle ABM = \\triangle ACM$ (c.c.c).\nb) Từ hai tam giác bằng nhau suy ra $\\widehat{AMB} = \\widehat{AMC}$ mà $\\widehat{AMB} + \\widehat{AMC} = 180^\\circ \\implies \\widehat{AMB} = 90^\\circ \\implies AM \\perp BC$; đồng thời $\\widehat{BAM} = \\widehat{CAM}$ nên $AM$ là phân giác $\\widehat{BAC}$.\nc) Chứng minh $\\triangle AMB = \\triangle DMC$ (c.g.c) $\\implies \\widehat{MAB} = \\widehat{MDC}$ (hai góc so le trong bằng nhau) $\\implies AB // CD$.`,
        keyFormulasOrHints: ['Trường hợp bằng nhau c.c.c và c.g.c', 'Góc so le trong bằng nhau => song song'],
        simulationLink: { type: 'math', targetId: 'geometry', label: 'Dựng hình tam giác cân & đường cao 2D' }
      }
    ];
    return {
      questions,
      topics: !isHk2
        ? ['# Số hữu tỉ', '# Góc & Đường thẳng song song', '# Tam giác bằng nhau']
        : ['# Tỉ lệ thức', '# Đại lượng tỉ lệ', '# Chứng minh hình học 7'],
      termLabel
    };
  }

  if (grade === 'Lớp 7' && term === 'cuoi_ki') {
    const edgeA = a + 2;
    const edgeB = b + 2;
    const heightH = c + 1;
    const questions: ExamQuestion[] = [
      {
        number: 'Câu 1 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Giá trị của $\\sqrt{${(a + 3) * (a + 3)}}$ là:\nA. $${a + 3}$   B. $\\pm ${a + 3}$   C. $-${a + 3}$   D. $${(a + 3) * 2}$`,
        solution: `**Đáp án đúng: A.**\nCăn bậc hai số học của số không âm luôn không âm: $\\sqrt{${(a + 3) * (a + 3)}} = ${a + 3}$.`,
        keyFormulasOrHints: ['sqrt(a^2) = |a| >= 0']
      },
      {
        number: 'Câu 2 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Bậc của đa thức $P(x) = ${a}x^4 - ${b}x^2 + ${c}x - 7$ là:\nA. $4$   B. $2$   C. $7$   D. $1$`,
        solution: `**Đáp án đúng: A.**\nSố mũ cao nhất của biến $x$ trong đa thức thu gọn $P(x)$ là $4$.`,
        keyFormulasOrHints: ['Bậc của đa thức một biến là số mũ lớn nhất của biến']
      },
      {
        number: 'Câu 3 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Hình hộp chữ nhật có kích thước ba cạnh là $${edgeA}\\text{ cm}$, $${edgeB}\\text{ cm}$, $${heightH}\\text{ cm}$. Thể tích hình hộp bằng:\nA. $${edgeA * edgeB * heightH}\\text{ cm}^3$   B. $${2 * (edgeA + edgeB) * heightH}\\text{ cm}^3$   C. $${edgeA * edgeB}\\text{ cm}^3$   D. $${edgeA + edgeB + heightH}\\text{ cm}^3$`,
        solution: `**Đáp án đúng: A.**\n$V = ${edgeA} \\cdot ${edgeB} \\cdot ${heightH} = ${edgeA * edgeB * heightH}\\text{ cm}^3$.`,
        keyFormulasOrHints: ['V = a · b · h'],
        simulationLink: { type: 'math', targetId: 'math3d', label: 'Mô phỏng hình lăng trụ 3D' }
      },
      {
        number: 'Câu 4 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Trọng tâm $G$ của tam giác $ABC$ là giao điểm của ba đường nào?\nA. Ba đường trung tuyến   B. Ba đường phân giác   C. Ba đường cao   D. Ba đường trung trực`,
        solution: `**Đáp án đúng: A.**\nBa đường trung tuyến đồng quy tại trọng tâm $G$, và $AG = \\frac{2}{3}AM$.`,
        keyFormulasOrHints: ['Trung tuyến -> Trọng tâm', 'Phân giác -> Tâm nội tiếp', 'Trung trực -> Tâm ngoại tiếp']
      },
      {
        number: 'Câu 5 (Đúng / Sai)',
        points: '1.5 điểm',
        content: `Xét tính đúng sai (Toán 7 – ${termLabel}):\na) Trong một tam giác, đối diện với góc lớn hơn là cạnh lớn hơn.\nb) Bộ ba đoạn thẳng độ dài $3\\text{ cm}, 4\\text{ cm}, 8\\text{ cm}$ tạo thành một tam giác.\nc) Nghiệm của đa thức $Q(x) = 2x - ${2 * a}$ là $x = ${a}$.\nd) Điểm cách đều hai đầu mút của một đoạn thẳng nằm trên đường trung trực của đoạn thẳng đó.`,
        solution: `a) **Đúng**.\nb) **Sai** (vì $3 + 4 = 7 < 8$, vi phạm bất đẳng thức tam giác).\nc) **Đúng**.\nd) **Đúng**.`,
        keyFormulasOrHints: ['Bất đẳng thức tam giác: a + b > c']
      },
      {
        number: 'Bài 6 (Tự luận Đa thức)',
        points: '2.0 điểm',
        content: `Cho hai đa thức:\n$$P(x) = ${a}x^3 - ${b}x^2 + 5x - 3$$\n$$Q(x) = ${a}x^3 + ${b}x^2 - 2x + 4.$$\na) Tính $P(x) + Q(x)$ và $P(x) - Q(x)$.\nb) Tìm nghiệm của đa thức $H(x) = P(x) - Q(x) + 2\\cdot${b}x^2$.`,
        solution: `a) $P(x) + Q(x) = ${2 * a}x^3 + 3x + 1$.\n$P(x) - Q(x) = -${2 * b}x^2 + 7x - 7$.\nb) $H(x) = 7x - 7 = 0 \\implies x = 1$.`,
        keyFormulasOrHints: ['Cộng trừ các hạng tử cùng bậc']
      },
      {
        number: 'Bài 7 (Tự luận Hình học Tổng hợp)',
        points: '2.5 điểm',
        content: `Cho $\\triangle ABC$ vuông tại $A$ ($AB < AC$), đường phân giác $BD$ ($D \\in AC$). Kẻ $DE \\perp BC$ tại $E$.\na) Chứng minh $\\triangle ABD = \\triangle EBD$.\nb) Chứng minh $BD$ là đường trung trực của đoạn thẳng $AE$.\nc) So sánh $AD$ và $DC$.`,
        solution: `a) Xét hai tam giác vuông $\\triangle ABD$ và $\\triangle EBD$ có cạnh huyền $BD$ chung, $\\widehat{ABD} = \\widehat{EBD} \\implies \\triangle ABD = \\triangle EBD$ (cạnh huyền - góc nhọn).\nb) Suy ra $BA = BE$ và $DA = DE$, nên cả $B$ và $D$ cùng cách đều $A$ và $E$, tức $BD$ là trung trực của $AE$.\nc) Trong $\\triangle DEC$ vuông tại $E$: cạnh huyền $DC >$ cạnh góc vuông $DE$. Mà $DE = DA$ nên $DC > AD$, tức $AD < DC$.`,
        keyFormulasOrHints: ['Tam giác vuông: cạnh huyền - góc nhọn', 'Đường xiên luôn lớn hơn đường vuông góc']
      }
    ];
    return {
      questions,
      topics: ['# Số thực & Căn bậc hai', '# Đa thức một biến', '# Quan hệ cạnh góc tam giác', '# Các đường đồng quy'],
      termLabel
    };
  }

  if (grade === 'Lớp 8' && term === 'giua_ki') {
    const questions: ExamQuestion[] = [
      {
        number: 'Câu 1 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Khai triển hằng đẳng thức $(x + ${a})^2$ ta được:\nA. $x^2 + ${2 * a}x + ${a * a}$   B. $x^2 + ${a}x + ${a * a}$   C. $x^2 - ${2 * a}x + ${a * a}$   D. $x^2 + ${a * a}$`,
        solution: `**Đáp án đúng: A.**\n$(x + ${a})^2 = x^2 + 2 \\cdot ${a} \\cdot x + ${a}^2 = x^2 + ${2 * a}x + ${a * a}$.`,
        keyFormulasOrHints: ['(A + B)^2 = A^2 + 2AB + B^2']
      },
      {
        number: 'Câu 2 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: !isHk2
          ? `Rút gọn biểu thức $(x - ${b})(x + ${b}) - x^2$ bằng:\nA. $-${b * b}$   B. $${b * b}$   C. $2x^2 - ${b * b}$   D. $-2${b}x$`
          : `Điều kiện xác định của phân thức $\\frac{x + ${a}}{x - ${b}}$ là:\nA. $x \\ne ${b}$   B. $x \\ne -${a}$   C. $x \\ne 0$   D. $x > ${b}$`,
        solution: !isHk2
          ? `**Đáp án đúng: A.**\n$(x - ${b})(x + ${b}) - x^2 = (x^2 - ${b * b}) - x^2 = -${b * b}$.`
          : `**Đáp án đúng: A.**\nMẫu thức $x - ${b} \\ne 0 \\iff x \\ne ${b}$.`,
        keyFormulasOrHints: [!isHk2 ? 'A^2 - B^2 = (A - B)(A + B)' : 'Mẫu thức khác 0']
      },
      {
        number: 'Câu 3 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: !isHk2
          ? `Cho hình bình hành $ABCD$ có $\\widehat{A} = ${110 + (variant % 4) * 5}^\\circ$. Số đo góc $\\widehat{B}$ là:\nA. $${70 - (variant % 4) * 5}^\\circ$   B. $${110 + (variant % 4) * 5}^\\circ$   C. $90^\\circ$   D. $180^\\circ$`
          : `Cho $\\triangle ABC$ có $MN // BC$ ($M \\in AB, N \\in AC$), biết $AM = ${a}, MB = ${b}, AN = ${a * 2}$. Độ dài $NC$ bằng:\nA. $${b * 2}$   B. $${a + b}$   C. $${b}$   D. $${a * 2}$`,
        solution: !isHk2
          ? `**Đáp án đúng: A.**\nTrong hình bình hành, hai góc kề một cạnh bù nhau: $\\widehat{B} = 180^\\circ - ${110 + (variant % 4) * 5}^\\circ = ${70 - (variant % 4) * 5}^\\circ$.`
          : `**Đáp án đúng: A.**\nTheo định lí Thalès: $\\frac{AM}{MB} = \\frac{AN}{NC} \\implies \\frac{${a}}{${b}} = \\frac{${a * 2}}{NC} \\implies NC = ${b * 2}$.`,
        keyFormulasOrHints: [!isHk2 ? 'Tổng hai góc kề hình bình hành = 180°' : 'Định lí Thalès: AM/MB = AN/NC'],
        simulationLink: isHk2
          ? { type: 'math', targetId: 'geometry', label: 'Mô phỏng Định lí Thalès 2D' }
          : undefined
      },
      {
        number: 'Câu 4 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Phân tích đa thức $x^2 - ${2 * a}x + ${a * a}$ thành nhân tử được:\nA. $(x - ${a})^2$   B. $(x + ${a})^2$   C. $(x - ${a})(x + ${a})$   D. $x(x - ${2 * a})$`,
        solution: `**Đáp án đúng: A.**\n$x^2 - 2\\cdot${a}\\cdot x + ${a}^2 = (x - ${a})^2$.`,
        keyFormulasOrHints: ['A^2 - 2AB + B^2 = (A - B)^2']
      },
      {
        number: 'Câu 5 (Đúng / Sai)',
        points: '1.5 điểm',
        content: `Xét tính đúng sai (Toán 8 – ${termLabel}):\na) Hình chữ nhật là tứ giác có bốn góc vuông.\nb) Hình thoi có hai đường chéo bằng nhau là hình vuông.\nc) $\\frac{x^2 - 9}{x - 3} = x + 3$ với mọi $x \\ne 3$.\nd) Đường trung bình của tam giác song song với cạnh thứ ba và bằng nửa cạnh ấy.`,
        solution: `a) **Đúng**.\nb) **Đúng**.\nc) **Đúng**.\nd) **Đúng**.`,
        keyFormulasOrHints: ['Dấu hiệu nhận biết hình vuông', 'Đường trung bình tam giác']
      },
      {
        number: 'Bài 6 (Tự luận Đại số)',
        points: '2.0 điểm',
        content: !isHk2
          ? `a) Rút gọn biểu thức: $P = (x + ${a})^2 - (x - ${a})(x + ${a}) - ${2 * a}x$.\nb) Tìm $x$ biết $x^2 - ${c * c} = 0$.`
          : `Cho phân thức $A = \\frac{x^2 - ${a * a}}{x^2 + ${2 * a}x + ${a * a}}$ ($x \\ne -${a}$).\na) Rút gọn phân thức $A$.\nb) Tìm giá trị nguyên của $x$ để biểu thức $B = \\frac{${2 * a}}{x + ${a}}$ nhận giá trị nguyên.`,
        solution: !isHk2
          ? `a) $P = (x^2 + ${2 * a}x + ${a * a}) - (x^2 - ${a * a}) - ${2 * a}x = ${2 * a * a}$.\nb) $(x - ${c})(x + ${c}) = 0 \\implies x = ${c}$ hoặc $x = -${c}$.`
          : `a) $A = \\frac{(x - ${a})(x + ${a})}{(x + ${a})^2} = \\frac{x - ${a}}{x + ${a}}$.\nb) $B \\in \\mathbb{Z} \\iff x + ${a} \\in \\text{Ư}(${2 * a})$, từ đó giải ra các giá trị nguyên của $x \\ne -${a}$.`,
        keyFormulasOrHints: ['Hằng đẳng thức hiệu hai bình phương & bình phương của một tổng']
      },
      {
        number: 'Bài 7 (Tự luận Hình học)',
        points: '2.5 điểm',
        content: `Cho $\\triangle ABC$ nhọn có hai đường cao $BD, CE$ cắt nhau tại $H$. Gọi $M$ là trung điểm $BC$, $I$ là điểm đối xứng với $H$ qua $M$.\na) Chứng minh tứ giác $BHCI$ là hình bình hành.\nb) Chứng minh $BI \\perp AB$ và $CI \\perp AC$.\nc) Gọi $O$ là trung điểm $AI$. Chứng minh $OM = \\frac{1}{2}AH$.`,
        solution: `a) Vì $M$ là trung điểm cả $BC$ và $HI$ nên hai đường chéo cắt nhau tại trung điểm mỗi đường $\\implies BHCI$ là hình bình hành.\nb) Do $BHCI$ là hình bình hành nên $BI // CH$ mà $CH \\perp AB \\implies BI \\perp AB$; tương tự $CI // BH \\perp AC \\implies CI \\perp AC$.\nc) Trong $\\triangle AHI$, $O$ là trung điểm $AI$ và $M$ là trung điểm $HI \\implies OM$ là đường trung bình của $\\triangle AHI \\implies OM = \\frac{1}{2}AH$.`,
        keyFormulasOrHints: ['Hình bình hành có hai đường chéo cắt nhau tại trung điểm mỗi đường']
      }
    ];
    return {
      questions,
      topics: !isHk2
        ? ['# 7 Hằng đẳng thức', '# Phân tích đa thức', '# Tứ giác & Hình bình hành']
        : ['# Phân thức đại số', '# Định lí Thalès', '# Đường trung bình tam giác'],
      termLabel
    };
  }

  // Toán 8 Cuối kì
  const leg1 = 3 * k;
  const leg2 = 4 * k;
  const hyp = 5 * k;
  const questions: ExamQuestion[] = [
    {
      number: 'Câu 1 (Trắc nghiệm)',
      points: '1.0 điểm',
      content: `Nghiệm của phương trình bậc nhất $${a}x - ${a * b} = 0$ là:\nA. $x = ${b}$   B. $x = -${b}$   C. $x = ${a}$   D. $x = \\frac{${b}}{${a}}$`,
      solution: `**Đáp án đúng: A.**\n$${a}x = ${a * b} \\iff x = ${b}$.`,
      keyFormulasOrHints: ['ax + b = 0 => x = -b/a']
    },
    {
      number: 'Câu 2 (Trắc nghiệm)',
      points: '1.0 điểm',
      content: `Đồ thị hàm số bậc nhất $y = ${a}x + ${b}$ cắt trục tung tại điểm có tung độ bằng:\nA. $${b}$   B. $${a}$   C. $-\\frac{${b}}{${a}}$   D. $0$`,
      solution: `**Đáp án đúng: A.**\nThay $x = 0$ vào $y = ${a}x + ${b}$ ta được $y = ${b}$.`,
      keyFormulasOrHints: ['Giao điểm với trục Oy có hoành độ x = 0'],
      simulationLink: { type: 'math', targetId: 'grapher', label: 'Vẽ đồ thị hàm số bậc nhất y = ax + b' }
    },
    {
      number: 'Câu 3 (Trắc nghiệm)',
      points: '1.0 điểm',
      content: `Tam giác $ABC$ vuông tại $A$ có $AB = ${leg1}\\text{ cm}$, $AC = ${leg2}\\text{ cm}$. Độ dài cạnh huyền $BC$ theo định lí Pythagore bằng:\nA. $${hyp}\\text{ cm}$   B. $${leg1 + leg2}\\text{ cm}$   C. $${hyp + 2}\\text{ cm}$   D. $${leg2 + 1}\\text{ cm}$`,
      solution: `**Đáp án đúng: A.**\n$BC = \\sqrt{${leg1}^2 + ${leg2}^2} = \\sqrt{${leg1 * leg1 + leg2 * leg2}} = ${hyp}\\text{ cm}$.`,
      keyFormulasOrHints: ['BC^2 = AB^2 + AC^2 (Định lí Pythagore)'],
      simulationLink: { type: 'math', targetId: 'geometry', label: 'Mô phỏng Định lí Pythagore 2D' }
    },
    {
      number: 'Câu 4 (Trắc nghiệm)',
      points: '1.0 điểm',
      content: `Cho $\\triangle ABC \\sim \\triangle DEF$ theo tỉ số đồng dạng $k = ${k}$. Nếu chu vi $\\triangle DEF$ bằng $${c + 5}\\text{ cm}$ thì chu vi $\\triangle ABC$ là:\nA. $${k * (c + 5)}\\text{ cm}$   B. $\\frac{${c + 5}}{${k}}\\text{ cm}$   C. $${c + 5 + k}\\text{ cm}$   D. $${k * k * (c + 5)}\\text{ cm}$`,
      solution: `**Đáp án đúng: A.**\nTỉ số chu vi của hai tam giác đồng dạng bằng tỉ số đồng dạng $k$: $C_{ABC} = ${k} \\cdot ${c + 5} = ${k * (c + 5)}\\text{ cm}$.`,
      keyFormulasOrHints: ['Tỉ số chu vi = k; Tỉ số diện tích = k^2']
    },
    {
      number: 'Câu 5 (Đúng / Sai)',
      points: '1.5 điểm',
      content: `Xét tính đúng sai (Toán 8 – ${termLabel}):\na) Hai đường thẳng $y = ${a}x + 1$ và $y = ${a}x - 5$ song song với nhau.\nb) Hình chóp tứ giác đều có đáy là hình vuông và các mặt bên là các tam giác cân bằng nhau.\nc) Rút ngẫu nhiên 1 thẻ từ hộp chứa 10 thẻ đánh số từ 1 đến 10, xác suất rút được số chia hết cho 3 là $0{,}3$.\nd) Nếu $\\triangle ABC \\sim \\triangle A'B'C'$ theo tỉ số $k = 2$ thì $\\frac{S_{ABC}}{S_{A'B'C'}} = 2$.`,
      solution: `a) **Đúng** (cùng hệ số góc $a = ${a}$ và tung độ gốc khác nhau).\nb) **Đúng**.\nc) **Đúng** (có 3 số $\\{3, 6, 9\\}$ trong 10 số).\nd) **Sai** (tỉ số diện tích bằng $k^2 = 4$).`,
      keyFormulasOrHints: ['Điều kiện hai đường thẳng song song: a = a\', b != b\'']
    },
    {
      number: 'Bài 6 (Tự luận Giải toán bằng cách lập phương trình)',
      points: '2.0 điểm',
      content: `Một ô tô đi từ $A$ đến $B$ với vận tốc $50\\text{ km/h}$, rồi quay từ $B$ về $A$ với vận tốc $40\\text{ km/h}$. Thời gian về nhiều hơn thời gian đi là $${a * 15}$ phút ($${(a * 0.25).toFixed(2)}\\text{ giờ}$). Tính độ dài quãng đường $AB$.`,
      solution: `Gọi quãng đường $AB$ là $x$ (km, $x > 0$).\nThời gian đi: $\\frac{x}{50}$ (h); thời gian về: $\\frac{x}{40}$ (h).\nPhương trình: $\\frac{x}{40} - \\frac{x}{50} = ${(a * 0.25).toFixed(2)} \\iff \\frac{x}{200} = ${(a * 0.25).toFixed(2)} \\iff x = ${a * 50}\\text{ km}$.`,
      keyFormulasOrHints: ['t = s / v', 'Đổi phút ra giờ: chia 60']
    },
    {
      number: 'Bài 7 (Tự luận Hình học Đồng dạng)',
      points: '2.5 điểm',
      content: `Cho $\\triangle ABC$ vuông tại $A$ ($AB < AC$), đường cao $AH$ ($H \\in BC$).\na) Chứng minh $\\triangle HBA \\sim \\triangle ABC$ (g.g), từ đó suy ra $AB^2 = BH \\cdot BC$.\nb) Chứng minh $\\triangle HBA \\sim \\triangle HAC$, suy ra $AH^2 = BH \\cdot HC$.\nc) Biết $BH = 9\\text{ cm}, HC = 16\\text{ cm}$. Tính $AH$ và diện tích $\\triangle ABC$.`,
      solution: `a) $\\triangle HBA$ và $\\triangle ABC$ có $\\widehat{BHA} = \\widehat{BAC} = 90^\\circ$ và $\\widehat{B}$ chung $\\implies \\triangle HBA \\sim \\triangle ABC \\implies \\frac{HB}{AB} = \\frac{AB}{BC} \\implies AB^2 = BH \\cdot BC$.\nb) Cùng phụ góc $\\widehat{B}$ nên $\\widehat{HAB} = \\widehat{C} \\implies \\triangle HBA \\sim \\triangle HAC$ (g.g) $\\implies AH^2 = BH \\cdot HC$.\nc) $AH = \\sqrt{9 \\cdot 16} = 12\\text{ cm}$; $BC = 9 + 16 = 25\\text{ cm}$; $S_{ABC} = \\frac{1}{2} \\cdot 12 \\cdot 25 = 150\\text{ cm}^2$.`,
      keyFormulasOrHints: ['Tam giác đồng dạng góc-góc (g.g)', 'Hệ thức vuông: AH^2 = BH · HC']
    }
  ];
  return {
    questions,
    topics: ['# Phương trình & Hàm số bậc nhất', '# Định lí Pythagore', '# Tam giác đồng dạng', '# Xác suất & Hình chóp'],
    termLabel
  };
}

function buildPhysicsThcsQuestions(spec: ThcsSpec): {
  questions: ExamQuestion[];
  topics: string[];
  termLabel: string;
} {
  const { grade, term, variant } = spec;
  const isHk2 = variant >= 8;
  const termLabel =
    term === 'giua_ki'
      ? isHk2 ? 'Giữa kì II' : 'Giữa kì I'
      : isHk2 ? 'Cuối kì II' : 'Cuối kì I';

  const a = (variant % 5) + 2; // 2..6
  const b = (variant % 4) + 3; // 3..6
  const c = (variant % 6) + 5; // 5..10

  if (grade === 'Lớp 6') {
    const massKg = a * 2 + 1;
    const lenDelta = b * 2;
    const questions: ExamQuestion[] = [
      {
        number: 'Câu 1 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: term === 'giua_ki'
          ? `Trên thước kẻ có ghi giới hạn đo (GHĐ) $30\\text{ cm}$ và độ chia nhỏ nhất (ĐCNN) là $1\\text{ mm}$. Kết quả đo nào sau đây được ghi đúng theo ĐCNN của thước?\nA. $12{,}5\\text{ cm}$   B. $12\\text{ cm}$   C. $12{,}52\\text{ cm}$   D. $12{,}00\\text{ cm}$`
          : `Một vật có khối lượng $m = ${massKg}\\text{ kg}$ đặt trên mặt đất ($g \\approx 10\\text{ m/s}^2$). Trọng lượng của vật là:\nA. $${massKg * 10}\\text{ N}$   B. $${massKg}\\text{ N}$   C. $${(massKg / 10).toFixed(1)}\\text{ N}$   D. $${massKg * 100}\\text{ N}$`,
        solution: term === 'giua_ki'
          ? `**Đáp án đúng: A.**\nĐCNN là $1\\text{ mm} = 0{,}1\\text{ cm}$ nên kết quả đo phải lấy đến $1$ chữ số thập phân theo đơn vị $\\text{cm}$.`
          : `**Đáp án đúng: A.**\nTrọng lượng $P = 10 \\cdot m = 10 \\cdot ${massKg} = ${massKg * 10}\\text{ N}$.`,
        keyFormulasOrHints: [term === 'giua_ki' ? 'ĐCNN và cách ghi kết quả đo' : 'P = 10 · m'],
        simulationLink: {
          type: 'physics',
          targetId: term === 'giua_ki' ? 'measurement_tools_2d' : 'hooke_forces_2d',
          label: term === 'giua_ki' ? 'Mô phỏng Dụng cụ đo 2D' : 'Mô phỏng Lực & Lò xo 2D'
        }
      },
      {
        number: 'Câu 2 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: term === 'giua_ki'
          ? `Nhiệt kế y tế thủy ngân thường dùng để đo thân nhiệt có giới hạn đo trong khoảng nào?\nA. $35^\\circ\\text{C}$ đến $42^\\circ\\text{C}$   B. $0^\\circ\\text{C}$ đến $100^\\circ\\text{C}$   C. $-30^\\circ\\text{C}$ đến $50^\\circ\\text{C}$   D. $0^\\circ\\text{C}$ đến $200^\\circ\\text{C}$`
          : `Lực nào sau đây là **lực không tiếp xúc**?\nA. Lực đẩy của tay lên cánh cửa   B. Lực hút của Trái Đất lên quả táo đang rơi   C. Lực kéo của đầu tàu hỏa   D. Lực ma sát giữa lốp xe và mặt đường`,
        solution: `**Đáp án đúng: ${term === 'giua_ki' ? 'A' : 'B'}.**\n${
          term === 'giua_ki'
            ? 'Thân nhiệt người bình thường quanh $37^\\circ\\text{C}$, nhiệt kế y tế đo từ $35^\\circ\\text{C}$ đến $42^\\circ\\text{C}$ với ĐCNN $0{,}1^\\circ\\text{C}$.'
            : 'Trọng lực (lực hấp dẫn) tác dụng từ xa mà không cần tiếp xúc trực tiếp.'
        }`,
        keyFormulasOrHints: [term === 'giua_ki' ? 'Nhiệt kế y tế: 35°C – 42°C' : 'Lực hấp dẫn & lực từ là lực không tiếp xúc']
      },
      {
        number: 'Câu 3 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Treo quả nặng $100\\text{ g}$ vào lò xo thì lò xo dãn thêm $2\\text{ cm}$. Khi treo quả nặng $${b * 100}\\text{ g}$ (trong giới hạn đàn hồi), độ dãn của lò xo bằng:\nA. $${lenDelta}\\text{ cm}$   B. $${b}\\text{ cm}$   C. $${lenDelta + 2}\\text{ cm}$   D. $2\\text{ cm}$`,
        solution: `**Đáp án đúng: A.**\nĐộ dãn lò xo tỉ lệ thuận với lực kéo (và khối lượng vật treo): $\\Delta l = ${b} \\cdot 2 = ${lenDelta}\\text{ cm}$.`,
        keyFormulasOrHints: ['Định luật Hooke: độ dãn tỉ lệ thuận với trọng lượng']
      },
      {
        number: 'Câu 4 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Trong các hoạt động sau, hoạt động nào cần **tăng** lực ma sát?\nA. Tra dầu mỡ vào xích xe đạp   B. Xẻ rãnh sâu trên đế giày thể thao   C. Lắp vòng bi ở trục quay   D. Đánh bóng mặt sàn trượt băng`,
        solution: `**Đáp án đúng: B.**\nKhắc rãnh trên đế giày hoặc lốp xe giúp tăng độ nhám, tăng lực ma sát chống trơn trượt.`,
        keyFormulasOrHints: ['Ma sát có lợi và ma sát có hại']
      },
      {
        number: 'Câu 5 (Đúng / Sai)',
        points: '1.5 điểm',
        content: `Xét tính đúng sai (Vật lí 6 – ${termLabel}):\na) Đơn vị đo lực trong hệ SI là Niutơn ($\\text{N}$).\nb) Khi cân bằng, hai lực tác dụng lên vật có cùng độ lớn, cùng phương và ngược chiều.\nc) Năng lượng có thể tự sinh ra hoặc tự mất đi trong quá trình chuyển hóa.\nd) Mặt Trăng tự phát sáng nên ta nhìn thấy Trăng tròn vào ngày rằm.`,
        solution: `a) **Đúng**.\nb) **Đúng**.\nc) **Sai** (năng lượng không tự sinh ra hay mất đi, chỉ chuyển hóa từ dạng này sang dạng khác).\nd) **Sai** (Mặt Trăng không tự phát sáng mà phản chiếu ánh sáng từ Mặt Trời).`,
        keyFormulasOrHints: ['Định luật bảo toàn năng lượng', 'Nguồn sáng và vật được chiếu sáng']
      },
      {
        number: 'Bài 6 (Tự luận)',
        points: '2.0 điểm',
        content: `Một hộp sách nặng $${massKg}\\text{ kg}$ đặt yên trên mặt bàn nằm ngang.\na) Tính độ lớn trọng lực tác dụng lên hộp sách.\nb) Hãy biểu diễn trọng lực $\\vec{P}$ bằng mũi tên theo tỉ xích $1\\text{ cm}$ ứng với $${(massKg * 10) / 2}\\text{ N}$ và nêu đầy đủ 4 yếu tố của lực này.`,
        solution: `a) Trọng lượng $P = 10 \\cdot m = 10 \\cdot ${massKg} = ${massKg * 10}\\text{ N}$.\nb) Bốn yếu tố của $\\vec{P}$: điểm đặt tại trọng tâm hộp sách; phương thẳng đứng; chiều từ trên xuống dưới; độ lớn $${massKg * 10}\\text{ N}$ (vẽ đoạn mũi tên dài $2\\text{ cm}$ hướng xuống).`,
        keyFormulasOrHints: ['Điểm đặt, phương, chiều, độ lớn của vectơ lực']
      },
      {
        number: 'Bài 7 (Tự luận Thực nghiệm)',
        points: '2.5 điểm',
        content: `Nêu quy trình 4 bước đo chiều dài quyển sách Khoa học tự nhiên 6 bằng thước kẻ học sinh và giải thích vì sao phải đặt mắt nhìn vuông góc với cạnh thước tại đầu kia của quyển sách.`,
        solution: `Quy trình: (1) Ước lượng độ dài để chọn thước có GHĐ và ĐCNN phù hợp; (2) Đặt thước dọc theo cạnh quyển sách, vạch $0$ trùng đúng một đầu sách; (3) Đặt mắt nhìn theo hướng vuông góc với cạnh thước tại đầu kia; (4) Đọc và ghi kết quả theo vạch chia gần nhất đúng ĐCNN.\nĐặt mắt vuông góc giúp tránh sai số thị sai (đọc lệch sang trái hoặc phải làm giá trị sai lệch).`,
        keyFormulasOrHints: ['4 bước đo độ dài chuẩn xác', 'Tránh sai số thị sai']
      }
    ];
    return {
      questions,
      topics: ['# Phép đo độ dài/khối lượng/nhiệt độ', '# Lực & Trọng lực', '# Biến dạng lò xo & Ma sát', '# Bảo toàn năng lượng'],
      termLabel
    };
  }

  if (grade === 'Lớp 7') {
    const distKm = (a + 2) * 18; // e.g., 72..144 km
    const timeH = 2;
    const speedKmh = distKm / timeH;
    const speedMs = (speedKmh / 3.6).toFixed(1);
    const angleInc = 25 + variant * 2;
    const questions: ExamQuestion[] = [
      {
        number: 'Câu 1 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Một ô tô đi quãng đường $s = ${distKm}\\text{ km}$ hết thời gian $t = ${timeH}\\text{ giờ}$. Tốc độ của ô tô theo đơn vị $\\text{km/h}$ và $\\text{m/s}$ lần lượt là:\nA. $${speedKmh}\\text{ km/h}$ và $${speedMs}\\text{ m/s}$   B. $${speedKmh / 2}\\text{ km/h}$ và $10\\text{ m/s}$   C. $${distKm}\\text{ km/h}$ và $20\\text{ m/s}$   D. $${speedKmh}\\text{ km/h}$ và $${(speedKmh * 3.6).toFixed(1)}\\text{ m/s}$`,
        solution: `**Đáp án đúng: A.**\n$v = \\frac{s}{t} = \\frac{${distKm}}{${timeH}} = ${speedKmh}\\text{ km/h} = \\frac{${speedKmh}}{3{,}6} = ${speedMs}\\text{ m/s}$.`,
        keyFormulasOrHints: ['v = s / t', '1 m/s = 3,6 km/h'],
        simulationLink: { type: 'physics', targetId: 'kinematics_graphs', label: 'Mô phỏng Đồ thị s–t 2D' }
      },
      {
        number: 'Câu 2 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Tần số dao động của một dây đàn là $${120 + a * 20}\\text{ Hz}$. Số dao động dây đàn thực hiện được trong $1\\text{ phút}$ là:\nA. $${(120 + a * 20) * 60}$ dao động   B. $${120 + a * 20}$ dao động   C. $${(120 + a * 20) * 10}$ dao động   D. $60$ dao động`,
        solution: `**Đáp án đúng: A.**\nTần số là số dao động trong $1\\text{ s}$, vậy trong $60\\text{ s}$ số dao động là $(${120 + a * 20}) \\cdot 60 = ${(120 + a * 20) * 60}$.`,
        keyFormulasOrHints: ['f = N / t (Hz)']
      },
      {
        number: 'Câu 3 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Chiếu một tia sáng tới gương phẳng với góc tới $i = ${angleInc}^\\circ$. Góc tạo bởi tia tới và tia phản xạ bằng:\nA. $${angleInc * 2}^\\circ$   B. $${angleInc}^\\circ$   C. $${90 - angleInc}^\\circ$   D. $${180 - angleInc * 2}^\\circ$`,
        solution: `**Đáp án đúng: A.**\nTheo định luật phản xạ ánh sáng: góc phản xạ $i' = i = ${angleInc}^\\circ \\implies$ góc hợp bởi tia tới và tia phản xạ là $i + i' = ${angleInc * 2}^\\circ$.`,
        keyFormulasOrHints: ['i\' = i'],
        simulationLink: { type: 'physics', targetId: 'plane_mirror_2d', label: 'Mô phỏng Gương phẳng & Phản xạ 2D' }
      },
      {
        number: 'Câu 4 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Khi ngắt công tắc dòng điện chạy qua ống dây có lõi sắt non của nam châm điện thì điều gì xảy ra?\nA. Lõi sắt non mất gần hết từ tính   B. Lõi sắt non trở thành nam châm vĩnh cửu mãi mãi   C. Từ trường tăng gấp đôi   D. Kim nam châm không bị ảnh hưởng bao giờ`,
        solution: `**Đáp án đúng: A.**\nSắt non có đặc điểm dễ nhiễm từ nhưng cũng nhanh chóng mất từ tính khi ngắt dòng điện.`,
        keyFormulasOrHints: ['Nam châm điện dùng lõi sắt non để bật/tắt từ trường linh hoạt'],
        simulationLink: { type: 'physics', targetId: 'magnet_compass_2d', label: 'Mô phỏng Nam châm & Từ trường 2D' }
      },
      {
        number: 'Câu 5 (Đúng / Sai)',
        points: '1.5 điểm',
        content: `Xét tính đúng sai (Vật lí 7 – ${termLabel}):\na) Âm truyền nhanh nhất trong chất rắn, chậm hơn trong chất lỏng và chất khí, không truyền được trong chân không.\nb) Biên độ dao động càng lớn thì âm phát ra càng bổng (càng cao).\nc) Ảnh của vật tạo bởi gương phẳng là ảnh ảo, cùng chiều và bằng vật.\nd) Đường sức từ bên ngoài thanh nam châm có chiều đi ra từ cực Bắc ($N$) và đi vào cực Nam ($S$).`,
        solution: `a) **Đúng**.\nb) **Sai** (biên độ quyết định **độ to** của âm; tần số quyết định **độ cao** của âm).\nc) **Đúng**.\nd) **Đúng**.`,
        keyFormulasOrHints: ['Độ cao phụ thuộc tần số f; Độ to phụ thuộc biên độ A']
      },
      {
        number: 'Bài 6 (Tự luận Sóng âm)',
        points: '2.0 điểm',
        content: `Một tàu cá dùng thiết bị phát sóng siêu âm thẳng đứng xuống đáy biển, biết tốc độ truyền âm trong nước biển là $1500\\text{ m/s}$. Sau $${((a * 0.4)).toFixed(1)}\\text{ giây}$ kể từ lúc phát, máy thu được âm phản xạ từ đáy biển.\na) Tính độ sâu của đáy biển tại vị trí đó.\nb) Giải thích vì sao nên trồng nhiều cây xanh xung quanh trường học gần đường quốc lộ.`,
        solution: `a) Quãng đường âm đi và về bằng $2h$: $2h = v \\cdot t = 1500 \\cdot ${(a * 0.4).toFixed(1)} = ${(1500 * a * 0.4).toFixed(0)}\\text{ m} \\implies h = ${(750 * a * 0.4).toFixed(0)}\\text{ m}$.\nb) Tán lá cây giúp hấp thụ một phần âm thanh và phản xạ âm theo nhiều hướng khác nhau, làm giảm tiếng ồn truyền tới lớp học.`,
        keyFormulasOrHints: ['Sóng phản xạ đi 2 lần độ sâu: h = v · t / 2']
      },
      {
        number: 'Bài 7 (Tự luận Quang học & Đồ thị)',
        points: '2.5 điểm',
        content: `Cho một điểm sáng $S$ đặt trước gương phẳng một khoảng $d = ${c}\\text{ cm}$.\na) Trình bày cách vẽ ảnh $S'$ của $S$ qua gương phẳng theo tính chất ảnh và theo định luật phản xạ ánh sáng.\nb) Nếu dịch chuyển $S$ lại gần gương thêm $2\\text{ cm}$ theo phương vuông góc với gương thì khoảng cách giữa $S$ và ảnh $S'$ mới là bao nhiêu?`,
        solution: `a) Lấy điểm $S'$ đối xứng với $S$ qua mặt phẳng gương ($SH = S'H \\perp$ mặt gương).\nb) Khoảng cách mới từ vật đến gương là $d' = ${c} - 2 = ${c - 2}\\text{ cm}$. Khi đó khoảng cách từ $S$ đến ảnh $S'$ bằng $2d' = ${2 * (c - 2)}\\text{ cm}$.`,
        keyFormulasOrHints: ['Khoảng cách vật - ảnh = 2d']
      }
    ];
    return {
      questions,
      topics: ['# Tốc độ & Đồ thị s-t', '# Âm học & Tần số', '# Phản xạ ánh sáng', '# Từ trường & Nam châm điện'],
      termLabel
    };
  }

  // Vật lí 8
  const volDm3 = a + 1;
  const volM3 = volDm3 * 0.001;
  const faVal = 10000 * volM3;
  const forceF = (a + 2) * 150;
  const areaCm2 = 50;
  const pressPa = Math.round(forceF / (areaCm2 * 0.0001));
  const questions: ExamQuestion[] = [
    {
      number: 'Câu 1 (Trắc nghiệm)',
      points: '1.0 điểm',
      content: `Một khối kim loại có thể tích $V = ${volDm3}\\text{ dm}^3$ và khối lượng $m = ${(volDm3 * 7.8).toFixed(1)}\\text{ kg}$. Khối lượng riêng của kim loại này là:\nA. $7800\\text{ kg/m}^3$   B. $7{,}8\\text{ kg/m}^3$   C. $780\\text{ kg/m}^3$   D. $2700\\text{ kg/m}^3$`,
      solution: `**Đáp án đúng: A.**\nĐổi $V = ${volDm3}\\text{ dm}^3 = ${volM3.toFixed(3)}\\text{ m}^3$. Khối lượng riêng $D = \\frac{m}{V} = \\frac{${(volDm3 * 7.8).toFixed(1)}}{${volM3.toFixed(3)}} = 7800\\text{ kg/m}^3$ (thép/sắt).`,
      keyFormulasOrHints: ['D = m / V', '1 m^3 = 1000 dm^3']
    },
    {
      number: 'Câu 2 (Trắc nghiệm)',
      points: '1.0 điểm',
      content: `Tác dụng một áp lực $F = ${forceF}\\text{ N}$ vuông góc lên diện tích bị ép $S = ${areaCm2}\\text{ cm}^2$. Áp suất gây ra trên mặt bị ép bằng:\nA. $${pressPa.toLocaleString('vi-VN')}\\text{ Pa}$   B. $${forceF / areaCm2}\\text{ Pa}$   C. $${Math.round(pressPa / 100)}\\text{ Pa}$   D. $${forceF * areaCm2}\\text{ Pa}$`,
      solution: `**Đáp án đúng: A.**\nĐổi $S = ${areaCm2}\\text{ cm}^2 = ${areaCm2 * 0.0001}\\text{ m}^2$. Áp suất $p = \\frac{F}{S} = ${pressPa}\\text{ Pa}$.`,
      keyFormulasOrHints: ['p = F / S (1 m^2 = 10000 cm^2)'],
      simulationLink: { type: 'physics', targetId: 'fluid_pressure_2d', label: 'Mô phỏng Áp suất & Bình thông nhau 2D' }
    },
    {
      number: 'Câu 3 (Trắc nghiệm)',
      points: '1.0 điểm',
      content: `Nhúng chìm hoàn toàn một vật có thể tích $V = ${volDm3}\\text{ dm}^3$ vào nước có trọng lượng riêng $d = 10\\,000\\text{ N/m}^3$. Lực đẩy Archimedes tác dụng lên vật bằng:\nA. $${faVal.toFixed(0)}\\text{ N}$   B. $${(faVal * 10).toFixed(0)}\\text{ N}$   C. $${(faVal / 10).toFixed(1)}\\text{ N}$   D. $1000\\text{ N}$`,
      solution: `**Đáp án đúng: A.**\n$F_A = d \\cdot V = 10000 \\cdot ${volM3.toFixed(3)} = ${faVal.toFixed(0)}\\text{ N}$.`,
      keyFormulasOrHints: ['F_A = d · V'],
      simulationLink: { type: 'physics', targetId: 'archimedes_buoyancy', label: 'Mô phỏng Lực đẩy Archimedes 2D' }
    },
    {
      number: 'Câu 4 (Trắc nghiệm)',
      points: '1.0 điểm',
      content: !isHk2
        ? `Khi muốn mở một chiếc bu-lông bị kẹt chặt, người thợ thường dùng cờ-lê có cán dài hơn. Làm vậy để:\nA. Tăng cánh tay đòn $d$, tăng momen làm quay   B. Giảm lực tác dụng nhưng không đổi momen   C. Giảm khối lượng cờ-lê   D. Tăng áp suất lên tay`
        : `Trong mạch điện gồm 2 bóng đèn mắc nối tiếp vào nguồn $U = 12\\text{ V}$, cường độ dòng điện qua đèn 1 là $I_1 = 0{,}5\\text{ A}$. Cường độ dòng điện qua đèn 2 là:\nA. $0{,}5\\text{ A}$   B. $1{,}0\\text{ A}$   C. $0{,}25\\text{ A}$   D. $2{,}0\\text{ A}$`,
      solution: !isHk2
        ? `**Đáp án đúng: A.**\nMomen lực $M = F \\cdot d$; cánh tay đòn $d$ càng lớn thì cùng lực $F$ sẽ tạo momen quay càng mạnh.`
        : `**Đáp án đúng: A.**\nTrong đoạn mạch nối tiếp, cường độ dòng điện tại mọi điểm bằng nhau: $I = I_1 = I_2 = 0{,}5\\text{ A}$.`,
      keyFormulasOrHints: [!isHk2 ? 'M = F · d' : 'Mạch nối tiếp: I = I1 = I2'],
      simulationLink: isHk2
        ? { type: 'physics', targetId: 'ohm_circuit', label: 'Mô phỏng Mạch điện 2D' }
        : { type: 'physics', targetId: 'simple_machines_2d', label: 'Mô phỏng Đòn bẩy & Momen 2D' }
    },
    {
      number: 'Câu 5 (Đúng / Sai)',
      points: '1.5 điểm',
      content: `Xét tính đúng sai (Vật lí 8 – ${termLabel}):\na) Áp suất chất lỏng tăng theo độ sâu $h$: $p = d \\cdot h$.\nb) Vật có khối lượng riêng nhỏ hơn khối lượng riêng chất lỏng sẽ nổi lên mặt thoáng.\nc) Sự truyền nhiệt trong chất khí chủ yếu bằng hình thức dẫn nhiệt.\nd) Chiều quy ước của dòng điện trong mạch kín đi từ cực dương qua dây dẫn và thiết bị điện tới cực âm của nguồn.`,
      solution: `a) **Đúng**.\nb) **Đúng**.\nc) **Sai** (trong chất lỏng và chất khí, truyền nhiệt chủ yếu là **đối lưu**; dẫn nhiệt chủ yếu xảy ra trong chất rắn).\nd) **Đúng**.`,
      keyFormulasOrHints: ['Dẫn nhiệt (rắn), Đối lưu (lỏng, khí), Bức xạ nhiệt (chân không)']
    },
    {
      number: 'Bài 6 (Tự luận Thủy tĩnh)',
      points: '2.0 điểm',
      content: `Một tàu ngầm đang lặn ở độ sâu $h = ${c * 15}\\text{ m}$ dưới mặt biển. Biết trọng lượng riêng của nước biển là $d = 10\\,300\\text{ N/m}^3$.\na) Tính áp suất của nước biển tác dụng lên vỏ tàu ngầm ở độ sâu này.\nb) Nếu diện tích một cửa kính quan sát hình tròn trên thân tàu là $S = 0{,}04\\text{ m}^2$, tính áp lực của nước biển tác dụng lên tấm kính đó.`,
      solution: `a) Áp suất nước biển: $p = d \\cdot h = 10\\,300 \\cdot ${c * 15} = ${(10300 * c * 15).toLocaleString('vi-VN')}\\text{ Pa}$.\nb) Áp lực lên cửa kính: $F = p \\cdot S = ${10300 * c * 15} \\cdot 0{,}04 = ${(10300 * c * 15 * 0.04).toFixed(0)}\\text{ N}$.`,
      keyFormulasOrHints: ['p = d · h', 'F = p · S']
    },
    {
      number: 'Bài 7 (Tự luận Điện & Nhiệt)',
      points: '2.5 điểm',
      content: `a) Vẽ sơ đồ mạch điện gồm: 1 nguồn pin, 1 công tắc đóng, 2 bóng đèn $Đ_1, Đ_2$ mắc song song, 1 ampe kế đo cường độ dòng điện mạch chính và 1 vôn kế đo hiệu điện thế hai đầu $Đ_1$. Đánh dấu chiều dòng điện.\nb) Giải thích tại sao vào mùa hè mặc áo màu trắng thường mát hơn áo màu đen khi đi ngoài trời nắng.`,
      solution: `a) Sơ đồ vẽ 2 nhánh song song chứa $Đ_1$ và $Đ_2$; ampe kế mắc nối tiếp ở mạch chính (cực dương hướng về cực dương nguồn); vôn kế mắc song song hai đầu $Đ_1$; chiều dòng điện từ cực dương qua ampe kế, chia ra 2 nhánh qua đèn về cực âm.\nb) Bề mặt sáng màu (áo trắng) hấp thụ bức xạ nhiệt kém hơn và phản xạ lại nhiều tia nắng Mặt Trời hơn bề mặt tối màu (áo đen), nên ít nóng hơn.`,
      keyFormulasOrHints: ['Ampe kế nối tiếp, Vôn kế song song', 'Bức xạ nhiệt & màu sắc bề mặt']
    }
  ];
  return {
    questions,
    topics: ['# Khối lượng riêng & Áp suất', '# Lực đẩy Archimedes', '# Momen lực & Đòn bẩy', '# Mạch điện & Truyền nhiệt'],
    termLabel
  };
}

export function buildMiddleSchoolMathAndPhysicsExams(): ExamPaper[] {
  const grades: Grade68[] = ['Lớp 6', 'Lớp 7', 'Lớp 8'];
  const terms: TermKind[] = ['giua_ki', 'cuoi_ki'];
  const papers: ExamPaper[] = [];

  for (const subject of ['math', 'physics'] as const) {
    const subjLabel = subject === 'math' ? 'Toán học' : 'Vật lí';
    const subjSlug = subject === 'math' ? 'toan' : 'vatli';

    for (const grade of grades) {
      const gradeNum = grade.replace('Lớp ', '');
      for (const term of terms) {
        for (let v = 0; v < 15; v++) {
          const spec: ThcsSpec = { grade, term, variant: v };
          const built =
            subject === 'math'
              ? buildMathThcsQuestions(spec)
              : buildPhysicsThcsQuestions(spec);
          const school = THCS_SCHOOLS[(v + Number(gradeNum) * 3) % THCS_SCHOOLS.length];
          const examNum = String(v + 1).padStart(2, '0');
          const id = `thcs-${subjSlug}-${gradeNum}-${term === 'giua_ki' ? 'gk' : 'ck'}-${examNum}`;
          const termText = term === 'giua_ki' ? 'Giữa kì' : 'Cuối kì';

          papers.push({
            id,
            subject,
            track: 'khong_chuyen',
            grade,
            examTerm: term,
            subjectTag: `${subjLabel} ${gradeNum}`,
            categoryTag: `${termText} · ${built.termLabel}`,
            academicYear: '2025-2026',
            title: `Đề Kiểm Tra ${built.termLabel} ${subjLabel} ${grade} – Đề số ${examNum}`,
            school,
            source: `Ngân hàng GDPT 2018 THCS · ${school}`,
            timeMinutes: term === 'giua_ki' ? 60 : 90,
            featuredSnippet: safeExamSnippet(built.questions[0]?.content || ''),
            topics: built.topics,
            difficulty: v % 3 === 2 ? 'Khá' : 'Cơ bản',
            questions: built.questions
          });
        }
      }
    }
  }

  return papers;
}
