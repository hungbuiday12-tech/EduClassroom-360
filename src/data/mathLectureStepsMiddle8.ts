import { LectureStep } from '../types';

export const MATH_CUSTOM_LECTURE_STEPS_MIDDLE_8: Record<string, LectureStep[]> = {
  'math-8-b1': [
    {
      stepTitle: '1. Đa thức nhiều biến: Cộng – Trừ – Nhân – Chia cho Đơn thức',
      stepType: 'concept',
      quickIntuition:
        'Đa thức nhiều biến mở rộng từ biến $x$ sang nhiều biến $x, y, z$: các hạng tử đồng dạng phải có **y hệt phần biến cả số mũ lẫn tên biến** (như $3x^2y$ và $-5x^2y$, khác với $3xy^2$!).',
      stepByStepNotes: [
        'Bước 1: Thu gọn đa thức bằng cách nhóm các đơn thức có phần biến giống hệt nhau, chỉ cộng trừ phần hệ số.',
        'Bước 2: Nhân đơn thức với đa thức: $A(B + C) = AB + AC$; nhân hai đa thức $(A + B)(C + D) = AC + AD + BC + BD$.',
        'Bước 3: Chia đa thức $P$ cho đơn thức $Q \\neq 0$: lấy TỪNG hạng tử của $P$ chia cho $Q$ (mọi biến của $Q$ phải có số mũ $\\le$ số mũ trong từng hạng tử của $P$).'
      ],
      conceptSection:
        '• **Bậc của đơn thức**: Tổng số mũ của tất cả các biến (ví dụ $5x^2y^3$ có bậc $2 + 3 = 5$).\n• **Bậc của đa thức thu gọn**: Bậc cao nhất trong các hạng tử có hệ số khác $0$.',
      formulaSection: {
        primaryFormula: '(A + B)(C + D) = AC + AD + BC + BD',
        secondaryFormulas: ['(x^m y^n) \\cdot (x^p y^q) = x^{m+p} y^{n+q}, \\qquad \\frac{A + B}{M} = \\frac{A}{M} + \\frac{B}{M}'],
        variablesNote: '• Luôn xử lí dấu âm trước dấu ngoặc khi trừ hai đa thức: $P - (Q) = P - Q_{\\text{đổi dấu}}$.'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Gộp nhầm $2x^2y + 3xy^2$ thành $5x^3y^3$ (SAI hoàn toàn! Không đồng dạng vì số mũ của $x, y$ khác nhau).',
      teacherExplanation: 'Chỉ cộng được các hạng tử có phần chữ GIỐNG HỆT NHAU từng chữ cái và từng số mũ!',
      workedExample: {
        problem: 'Rút gọn biểu thức: $P = (2x - y)(x + 3y) - (2x^2 - 3y^2)$.',
        steps: [
          'Nhân phá ngoặc thứ nhất: $(2x - y)(x + 3y) = 2x^2 + 6xy - xy - 3y^2 = 2x^2 + 5xy - 3y^2$.',
          'Trừ ngoặc thứ hai (đổi dấu): $P = 2x^2 + 5xy - 3y^2 - 2x^2 + 3y^2 = 5xy$.'
        ],
        answer: '$P = 5xy$.'
      },
      keyTakeaway: 'Đồng dạng phải giống hệt phần biến; nhân phân phối từng hạng tử và đổi dấu cả ngoặc khi trừ.',
      miniQuiz: [
        {
          id: 'm8b1-s1-q1',
          question: 'Bậc của đa thức thu gọn $M = 4x^3y - 2x^2y^3 + 7xy - 4x^3y$ là:',
          options: ['A. $4$', 'B. $5$', 'C. $3$', 'D. $2$'],
          correctIndex: 1,
          explanation: '$4x^3y - 4x^3y = 0$, còn lại $-2x^2y^3$ có bậc $2 + 3 = 5$.'
        },
        {
          id: 'm8b1-s1-q2',
          question: 'Kết quả phép chia $(6x^3y^2 - 9x^2y^3) : (3x^2y)$ là:',
          options: ['A. $2xy - 3y^2$', 'B. $2x - 3y$', 'C. $3xy - 6y^2$', 'D. $2xy - 3xy^2$'],
          correctIndex: 0,
          explanation: '$6x^3y^2 : 3x^2y = 2xy$ và $-9x^2y^3 : 3x^2y = -3y^2$.'
        }
      ],
      miniEssay: {
        id: 'm8b1-s1-e1',
        question: 'Chứng minh giá trị của biểu thức $A = x(2x + 3) - 2x^2 - 3x + 2026$ không phụ thuộc vào giá trị của biến $x$.',
        hint: 'Khai triển và thu gọn tất cả các hạng tử chứa $x$ để thấy kết quả còn hằng số $2026$.',
        rubricChecklist: ['Nhân ra $2x^2 + 3x - 2x^2 - 3x + 2026$.', 'Triệt tiêu hết $x$ còn $2026$ và kết luận.'],
        sampleAnswer: 'Ta có $A = 2x^2 + 3x - 2x^2 - 3x + 2026 = 2026$. Vì kết quả là hằng số không chứa biến $x$ nên giá trị của $A$ không phụ thuộc vào $x$.'
      }
    },
    {
      stepTitle: '2. Bảy Hằng đẳng thức đáng nhớ & Tính nhanh Biểu thức',
      stepType: 'derivation',
      quickIntuition:
        'Bảy hằng đẳng thức là "bảng cửu chương" của Đại số THCS & THPT! Thay vì nhân chậm từng ngoặc, thuộc 7 công thức này giúp bạn khai triển và thu gọn trong $3$ giây.',
      stepByStepNotes: [
        'Bước 1 (Bộ 3 Bình phương): $(A+B)^2 = A^2+2AB+B^2$; $(A-B)^2 = A^2-2AB+B^2$; $A^2-B^2 = (A-B)(A+B)$.',
        'Bước 2 (Bộ 2 Lập phương tổng/hiệu): $(A\\pm B)^3 = A^3 \\pm 3A^2B + 3AB^2 \\pm B^3$.',
        'Bước 3 (Bộ 2 Tổng/Hiệu lập phương): $A^3 \\pm B^3 = (A \\pm B)(A^2 \\mp AB + B^2)$ (chú ý thiếu số $2$ ở $\\mp AB$!).'
      ],
      conceptSection:
        '• **Hình học hóa $(a+b)^2$**: Hình vuông cạnh $a+b$ chia thành $1$ hình vuông $a^2$, $1$ hình vuông $b^2$ và $2$ hình chữ nhật $a\\cdot b$.\n• **Mẹo nhớ dấu $A^3 \\pm B^3$**: Ngoặc ngắn CÙNG DẤU với đề; hạng tử giữa ngoặc dài NGƯỢC DẤU.',
      formulaSection: {
        primaryFormula: '(A \\pm B)^2 = A^2 \\pm 2AB + B^2, \\qquad A^2 - B^2 = (A - B)(A + B)',
        secondaryFormulas: [
          '(A \\pm B)^3 = A^3 \\pm 3A^2B + 3AB^2 \\pm B^3',
          'A^3 \\pm B^3 = (A \\pm B)(A^2 \\mp AB + B^2)'
        ],
        variablesNote: '• $A, B$ có thể là một số, một đơn thức (nhớ đóng ngoặc khi bình phương: $(2x)^2 = 4x^2$!) hoặc cả một đa thức.'
      },
      deepDiveSection:
        '• **Cạm bẫy số 1**: Viết $(x + 3)^2 = x^2 + 9$ (QUÊN $2AB = 6x$!) hoặc viết $(2x)^2 = 2x^2$ (QUÊN bình phương số $2$ thành $4x^2$!).',
      teacherExplanation: 'Khi khai triển $(A + B)^2$, tự đọc to: "Bình phương thứ nhất, CỘNG HAI LẦN TÍCH, cộng bình phương thứ hai" để không bao giờ rớt $2AB$!',
      workedExample: {
        problem: 'Tính nhanh $98^2$ và thu gọn $(x - 2)^2 - (x - 1)(x + 1)$.',
        steps: [
          '$98^2 = (100 - 2)^2 = 100^2 - 2\\cdot 100\\cdot 2 + 2^2 = 10\\,000 - 400 + 4 = 9604$.',
          '$(x - 2)^2 - (x^2 - 1) = (x^2 - 4x + 4) - x^2 + 1 = -4x + 5$.'
        ],
        answer: '$9604$ và $-4x + 5$.'
      },
      keyTakeaway: 'Thuộc 7 hằng đẳng thức cả hai chiều (xuôi để khai triển, ngược để gom nhân tử).',
      miniQuiz: [
        {
          id: 'm8b1-s2-q1',
          question: 'Khai triển $(2x - 3y)^2$ ta được kết quả đúng là:',
          options: ['A. $2x^2 - 6xy + 3y^2$', 'B. $4x^2 - 6xy + 9y^2$', 'C. $4x^2 - 12xy + 9y^2$', 'D. $4x^2 - 9y^2$'],
          correctIndex: 2,
          explanation: '$(2x)^2 - 2\\cdot(2x)\\cdot(3y) + (3y)^2 = 4x^2 - 12xy + 9y^2$.'
        },
        {
          id: 'm8b1-s2-q2',
          question: 'Biểu thức $x^3 + 8$ phân tích theo hằng đẳng thức bằng:',
          options: ['A. $(x + 2)^3$', 'B. $(x + 2)(x^2 - 2x + 4)$', 'C. $(x + 2)(x^2 + 2x + 4)$', 'D. $(x - 2)(x^2 + 2x + 4)$'],
          correctIndex: 1,
          explanation: '$x^3 + 2^3 = (x + 2)(x^2 - 2x + 4)$.'
        }
      ],
      miniEssay: {
        id: 'm8b1-s2-e1',
        question: 'Tìm giá trị nhỏ nhất của biểu thức $P = x^2 - 6x + 14$.',
        hint: 'Tách $14 = 9 + 5$ để gom $x^2 - 6x + 9 = (x - 3)^2$.',
        rubricChecklist: ['Viết được $P = (x - 3)^2 + 5$.', 'Đánh giá $(x - 3)^2 \\ge 0 \\implies P \\ge 5$ tại $x = 3$.'],
        sampleAnswer: 'Ta có $P = (x^2 - 6x + 9) + 5 = (x - 3)^2 + 5$. Vì $(x - 3)^2 \\ge 0$ với mọi $x$, suy ra $P \\ge 5$. Dấu "=" xảy ra khi $x = 3$. Vậy giá trị nhỏ nhất của $P$ là $5$.'
      }
    },
    {
      stepTitle: '3. Phân tích Đa thức thành Nhân tử (3 Phương pháp cốt lõi)',
      stepType: 'example',
      quickIntuition:
        'Phân tích thành nhân tử là biến một tổng/hiệu lộn xộn thành **một phép nhân** gọn gàng $(A)\\cdot(B)$, theo đúng thứ tự ưu tiên 3 bước: **Đặt chung $\\to$ Hằng đẳng thức $\\to$ Nhóm hạng tử**.',
      stepByStepNotes: [
        'Bước 1 (Ưu tiên số 1): Kiểm tra có nhân tử chung nào không (cả phần số là ƯCLN lẫn phần chữ có số mũ nhỏ nhất) để đặt ra ngoài.',
        'Bước 2 (Ưu tiên số 2): Đếm số hạng tử để ghép hằng đẳng thức ($2$ hạng tử $\\to$ $A^2-B^2$ hoặc $A^3\\pm B^3$; $3$ hạng tử $\\to$ $(A\\pm B)^2$).',
        'Bước 3 (Ưu tiên số 3): Nếu có $4$ hạng tử, thử nhóm $(2 + 2)$ hoặc $(3 + 1)$ sao cho xuất hiện nhân tử chung mới.'
      ],
      conceptSection:
        '• **Kĩ thuật nhóm $(3 + 1)$**: Gặp 4 hạng tử có 3 hạng tử tạo thành hằng đẳng thức bình phương như $x^2 + 2xy + y^2 - z^2$, ta nhóm $(x+y)^2 - z^2 = (x+y-z)(x+y+z)$.\n• **Tách hạng tử tam thức $x^2 + bx + c$**: Tách $b = p + q$ sao cho $p \\cdot q = c$.',
      formulaSection: {
        primaryFormula: 'P(x) = A(x) \\cdot B(x) \\quad (\\text{Đặt chung} \\to \\text{HĐT} \\to \\text{Nhóm})',
        secondaryFormulas: ['x^2 + (p+q)x + pq = (x+p)(x+q)'],
        variablesNote: '• Phân tích xong phải kiểm tra xem trong ngoặc còn phân tích tiếp được nữa không (triệt để hoàn toàn!).'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Quên đổi dấu khi tạo nhân tử chung đối nhau: nhớ quy tắc $B - A = -(A - B)$!',
      teacherExplanation: 'Luôn soi "Có nhân tử chung không?" ĐẦU TIÊN — rút gọn xong mới dùng Hằng đẳng thức hay Nhóm!',
      workedExample: {
        problem: 'Phân tích đa thức sau thành nhân tử: $A = x^2 - y^2 - 4x + 4$.',
        steps: [
          'Nhóm $(3 + 1)$ để tạo bình phương: $A = (x^2 - 4x + 4) - y^2 = (x - 2)^2 - y^2$.',
          'Dùng hiệu hai bình phương: $A = (x - 2 - y)(x - 2 + y)$.'
        ],
        answer: '$(x - 2 - y)(x - 2 + y)$.'
      },
      keyTakeaway: 'Thứ tự vàng: Đặt nhân tử chung $\\to$ Dùng hằng đẳng thức $\\to$ Nhóm $(2+2)$ hoặc $(3+1)$.',
      miniQuiz: [
        {
          id: 'm8b1-s3-q1',
          question: 'Phân tích đa thức $2x^2 - 8$ thành nhân tử hoàn chỉnh nhất là:',
          options: ['A. $2(x^2 - 4)$', 'B. $2(x - 2)^2$', 'C. $2(x - 2)(x + 2)$', 'D. $(2x - 4)(x + 2)$'],
          correctIndex: 2,
          explanation: 'Đặt $2$ ra ngoài được $2(x^2 - 4)$, rồi dùng $A^2 - B^2$ ra $2(x - 2)(x + 2)$.'
        },
        {
          id: 'm8b1-s3-q2',
          question: 'Phân tích $x(x - 3) + 2(3 - x)$ thành nhân tử ta được:',
          options: ['A. $(x - 3)(x + 2)$', 'B. $(x - 3)(x - 2)$', 'C. $(x + 3)(x - 2)$', 'D. $2x(x - 3)$'],
          correctIndex: 1,
          explanation: 'Đổi $2(3 - x) = -2(x - 3)$, đặt $(x - 3)$ chung được $(x - 3)(x - 2)$.'
        }
      ],
      miniEssay: {
        id: 'm8b1-s3-e1',
        question: 'Giải phương trình tìm $x$: $x^2 - 5x + 6 = 0$.',
        hint: 'Tách $-5x = -2x - 3x$ rồi nhóm nhân tử chung để đưa về $(x - 2)(x - 3) = 0$.',
        rubricChecklist: ['Phân tích được $(x - 2)(x - 3) = 0$.', 'Kết luận $x = 2$ hoặc $x = 3$.'],
        sampleAnswer: 'Ta có $x^2 - 2x - 3x + 6 = 0 \\iff x(x - 2) - 3(x - 2) = 0 \\iff (x - 2)(x - 3) = 0 \\implies x = 2$ hoặc $x = 3$.'
      }
    }
  ],

  'math-8-b2': [
    {
      stepTitle: '1. Phân thức Đại số, Điều kiện Xác định & Tính chất Cơ bản',
      stepType: 'concept',
      quickIntuition:
        'Phân thức đại số $\\frac{A}{B}$ là "phân số có chứa chữ" với tử $A$, mẫu $B$ là đa thức ($B \\neq 0$). Việc sống còn đầu tiên trước khi làm bất kỳ bài phân thức nào là tìm **Điều kiện xác định (ĐKXĐ): cho mẫu khác $0$**!',
      stepByStepNotes: [
        'Bước 1 (Tìm ĐKXĐ): Đặt mẫu thức $B \\neq 0$, phân tích $B$ thành nhân tử nếu cần để tìm hết các giá trị làm mẫu bằng $0$.',
        'Bước 2 (Hai phân thức bằng nhau): $\\frac{A}{B} = \\frac{C}{D} \\iff A\\cdot D = B\\cdot C$.',
        'Bước 3 (Rút gọn phân thức): Phân tích CẢ tử và mẫu thành nhân tử rồi mới gạch nhân tử chung!'
      ],
      conceptSection:
        '• **Quy tắc đổi dấu cực hay**: $\\frac{A}{B} = \\frac{-A}{-B} = -\\frac{-A}{B} = -\\frac{A}{-B}$ (đổi dấu cùng lúc CẢ tử và mẫu, hoặc đổi dấu mẫu kèm dấu trừ trước phân thức).\n• **Lỗi cấm kỵ**: Tuyệt đối không gạch rút gọn phép CỘNG/TRỪ như $\\frac{x + 2}{x} \\to 2$ (SAI nặng!).',
      formulaSection: {
        primaryFormula: '\\text{ĐKXĐ của } \\frac{A(x)}{B(x)}: \\quad B(x) \\neq 0',
        secondaryFormulas: ['\\frac{A\\cdot M}{B\\cdot M} = \\frac{A}{B} \\ (M \\neq 0), \\qquad \\frac{A}{B - C} = -\\frac{A}{C - B}'],
        variablesNote: '• Khi tính giá trị phân thức tại $x = x_0$, luôn đối chiếu $x_0$ có thỏa ĐKXĐ hay không trước khi thay số!'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Cho phân thức $\\frac{x^2 - 4}{x - 2}$ rút gọn thành $x + 2$. Tại $x = 2$, biểu thức rút gọn $x + 2 = 4$ NHƯNG phân thức ban đầu KHÔNG xác định tại $x = 2$ vì mẫu $x - 2 = 0$!',
      teacherExplanation: 'Chỉ rút gọn được THỪA SỐ NHÂN chung, không bao giờ rút gọn số hạng đang cộng trừ!',
      workedExample: {
        problem: 'Tìm ĐKXĐ và rút gọn phân thức $P = \\frac{x^2 - 9}{x^2 + 3x}$.',
        steps: [
          'ĐKXĐ: $x^2 + 3x \\neq 0 \\iff x(x + 3) \\neq 0 \\iff x \\neq 0$ và $x \\neq -3$.',
          'Phân tích tử và mẫu: $P = \\frac{(x - 3)(x + 3)}{x(x + 3)} = \\frac{x - 3}{x}$.'
        ],
        answer: 'ĐKXĐ: $x \\neq 0, x \\neq -3$; $P = \\frac{x - 3}{x}$.'
      },
      keyTakeaway: 'Luôn tìm ĐKXĐ ($\\text{Mẫu} \\neq 0$); phân tích tử và mẫu thành nhân tử trước khi rút gọn.',
      miniQuiz: [
        {
          id: 'm8b2-s1-q1',
          question: 'Điều kiện xác định của phân thức $\\frac{x + 1}{x^2 - 4}$ là:',
          options: ['A. $x \\neq 2$', 'B. $x \\neq -2$', 'C. $x \\neq \\pm 2$', 'D. $x \\neq -1$'],
          correctIndex: 2,
          explanation: '$x^2 - 4 = (x - 2)(x + 2) \\neq 0 \\iff x \\neq 2$ và $x \\neq -2$.'
        },
        {
          id: 'm8b2-s1-q2',
          question: 'Rút gọn phân thức $\\frac{4x^2 y}{6x y^3}$ ($x, y \\neq 0$) ta được:',
          options: ['A. $\\frac{2x}{3y^2}$', 'B. $\\frac{2y^2}{3x}$', 'C. $\\frac{4x}{6y^2}$', 'D. $\\frac{2x^2}{3y^2}$'],
          correctIndex: 0,
          explanation: 'Chia cả tử và mẫu cho $2xy$ được $\\frac{2x}{3y^2}$.'
        }
      ],
      miniEssay: {
        id: 'm8b2-s1-e1',
        question: 'Cho phân thức $A = \\frac{x^2 - 2x + 1}{x^2 - 1}$. Tìm ĐKXĐ, rút gọn $A$ và tính giá trị của $A$ tại $x = 3$.',
        hint: 'Tử là $(x - 1)^2$, mẫu là $(x - 1)(x + 1)$.',
        rubricChecklist: ['ĐKXĐ: $x \\neq \\pm 1$.', 'Rút gọn $A = \\frac{x - 1}{x + 1}$ và thay $x = 3 \\implies A = \\frac{1}{2}$.'],
        sampleAnswer: 'ĐKXĐ: $x^2 - 1 \\neq 0 \\iff x \\neq \\pm 1$. Rút gọn: $A = \\frac{(x - 1)^2}{(x - 1)(x + 1)} = \\frac{x - 1}{x + 1}$. Với $x = 3$ (thỏa ĐKXĐ), $A = \\frac{3 - 1}{3 + 1} = \\frac{2}{4} = \\frac{1}{2}$.'
      }
    },
    {
      stepTitle: '2. Quy đồng Mẫu thức, Cộng & Trừ Phân thức Đại số',
      stepType: 'derivation',
      quickIntuition:
        'Cộng/trừ phân thức giống hệt phân số, chỉ khác bước tìm **Mẫu thức chung (MTC)**: phân tích các mẫu thành nhân tử rồi chọn BCNN của phần số cùng tất cả nhân tử chữ lấy **số mũ cao nhất**!',
      stepByStepNotes: [
        'Bước 1: Phân tích từng mẫu thành nhân tử; nếu thấy $(b - a)$ và $(a - b)$ thì đổi dấu để giống hệt nhau!',
        'Bước 2: Chọn MTC = (BCNN các hệ số) $\\times$ (tích mọi nhân tử chung & riêng với số mũ lớn nhất).',
        'Bước 3: Nhân cả tử và mẫu mỗi phân thức với nhân tử phụ, cộng trừ tử giữ nguyên MTC, rồi rút gọn kết quả.'
      ],
      conceptSection:
        '• **Cùng mẫu**: $\\frac{A}{M} \\pm \\frac{B}{M} = \\frac{A \\pm B}{M}$.\n• **Mẹo dấu trừ trước phân thức**: Khi trừ $\\frac{A}{M} - \\frac{B}{M}$, đặt $B$ trong ngoặc để đổi dấu TẤT CẢ hạng tử của $B$!',
      formulaSection: {
        primaryFormula: '\\frac{A}{M} - \\frac{B + C}{M} = \\frac{A - B - C}{M}',
        secondaryFormulas: ['\\frac{A}{x - y} + \\frac{B}{y - x} = \\frac{A - B}{x - y}'],
        variablesNote: '• Luôn rút gọn phân thức kết quả ở bước cuối cùng vì sau khi cộng tử lại thường xuất hiện nhân tử chung mới!'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Quên đổi dấu hạng tử thứ hai khi thực hiện phép trừ $\\frac{x}{x-1} - \\frac{x - 2}{x-1} = \\frac{x - x + 2}{x-1} = \\frac{2}{x-1}$.',
      teacherExplanation: 'Gặp $x - 2$ và $2 - x$ ở hai mẫu, đổi dấu phân thức thứ hai thành dấu đối lập ngay trước khi quy đồng!',
      workedExample: {
        problem: 'Thực hiện phép tính: $\\frac{3}{x - 2} + \\frac{2x}{2 - x}$.',
        steps: [
          'Đổi dấu phân thức thứ hai: $\\frac{2x}{2 - x} = -\\frac{2x}{x - 2}$.',
          'Cộng cùng mẫu: $\\frac{3 - 2x}{x - 2}$.'
        ],
        answer: '$\\frac{3 - 2x}{x - 2}$ (với $x \\neq 2$).'
      },
      keyTakeaway: 'Đổi dấu mẫu trái chiều trước khi chọn MTC; nhớ đặt ngoặc khi trừ tử thức.',
      miniQuiz: [
        {
          id: 'm8b2-s2-q1',
          question: 'Mẫu thức chung đơn giản nhất của hai phân thức $\\frac{1}{x^2 - 1}$ và $\\frac{2}{x + 1}$ là:',
          options: ['A. $(x + 1)^2$', 'B. $x^2 - 1$', 'C. $(x^2 - 1)(x + 1)$', 'D. $x - 1$'],
          correctIndex: 1,
          explanation: '$x^2 - 1 = (x - 1)(x + 1)$ đã chia hết cho $(x + 1)$, nên MTC là $x^2 - 1$.'
        },
        {
          id: 'm8b2-s2-q2',
          question: 'Kết quả phép tính $\\frac{x + 3}{x - 1} - \\frac{4}{x - 1}$ ($x \\neq 1$) là:',
          options: ['A. $1$', 'B. $-1$', 'C. $\\frac{x + 7}{x - 1}$', 'D. $\\frac{x - 1}{x + 1}$'],
          correctIndex: 0,
          explanation: '$\\frac{x + 3 - 4}{x - 1} = \\frac{x - 1}{x - 1} = 1$.'
        }
      ],
      miniEssay: {
        id: 'm8b2-s2-e1',
        question: 'Rút gọn biểu thức: $B = \\frac{x}{x - 3} + \\frac{9}{3x - x^2}$ ($x \\neq 0, x \\neq 3$).',
        hint: 'Phân tích $3x - x^2 = -x(x - 3)$ để đưa về MTC là $x(x - 3)$.',
        rubricChecklist: ['Đổi dấu và phân tích mẫu $3x - x^2 = -x(x - 3)$.', 'Quy đồng ra $\\frac{x^2 - 9}{x(x - 3)} = \\frac{x + 3}{x}$.'],
        sampleAnswer: 'Ta có $B = \\frac{x}{x - 3} - \\frac{9}{x(x - 3)} = \\frac{x^2 - 9}{x(x - 3)} = \\frac{(x - 3)(x + 3)}{x(x - 3)} = \\frac{x + 3}{x}$.'
      }
    },
    {
      stepTitle: '3. Nhân – Chia Phân thức & Rút gọn Biểu thức Hữu tỉ tổng hợp',
      stepType: 'example',
      quickIntuition:
        'Nhân hai phân thức thì lấy **tử nhân tử, mẫu nhân mẫu**; chia phân thức thì **nhân nghịch đảo** $\\frac{C}{D} \\to \\frac{D}{C}$! Tuyệt chiêu là phân tích thành nhân tử hết rồi gạch chéo triệt tiêu trước khi nhân bung ra.',
      stepByStepNotes: [
        'Bước 1: Nếu có phép toán trong ngoặc, thực hiện trong ngoặc (quy đồng cộng/trừ) trước.',
        'Bước 2: Chuyển phép chia thành nhân phân thức nghịch đảo.',
        'Bước 3: Phân tích mọi tử và mẫu thành nhân tử, rút gọn chéo gọn nhẹ rồi mới kết luận.'
      ],
      conceptSection:
        '• **Phép nhân**: $\\frac{A}{B} \\cdot \\frac{C}{D} = \\frac{A\\cdot C}{B\\cdot D}$.\n• **Phép chia**: $\\frac{A}{B} : \\frac{C}{D} = \\frac{A}{B} \\cdot \\frac{D}{C}$ ($C \\neq 0$, ĐKXĐ gồm cả $B \\neq 0, D \\neq 0, C \\neq 0$!).',
      formulaSection: {
        primaryFormula: '\\frac{A}{B} : \\frac{C}{D} = \\frac{A \\cdot D}{B \\cdot C} \\quad (B, C, D \\neq 0)',
        secondaryFormulas: ['\\left(\\frac{A}{B}\\right)^{-1} = \\frac{B}{A}'],
        variablesNote: '• Khi rút gọn phân thức tổng hợp, kết quả thường rất đẹp (như $\\frac{x}{x+1}$ hoặc hằng số) — nếu thấy quá rối, kiểm tra lại dấu và hằng đẳng thức!'
      },
      deepDiveSection:
        '• **Cạm bẫy ĐKXĐ phép chia**: Ở $\\frac{A}{B} : \\frac{C}{D}$, ngoài mẫu $B \\neq 0, D \\neq 0$ còn phải bắt buộc **tử của phân thức chia $C \\neq 0$** (vì không được chia cho $0$!).',
      teacherExplanation: 'Đừng bao giờ nhân tung các đa thức lại khi làm phép nhân/chia phân thức — phân tích thành nhân tử để TRIỆT TIÊU chéo mới nhanh!',
      workedExample: {
        problem: 'Thực hiện phép tính: $Q = \\frac{x^2 - 1}{x + 2} : \\frac{x + 1}{x^2 - 4}$ ($x \\neq -2, 2, -1$).',
        steps: [
          'Nhân nghịch đảo và phân tích hằng đẳng thức: $Q = \\frac{(x - 1)(x + 1)}{x + 2} \\cdot \\frac{(x - 2)(x + 2)}{x + 1}$.',
          'Triệt tiêu $(x + 1)$ và $(x + 2)$: $Q = (x - 1)(x - 2)$.'
        ],
        answer: '$Q = (x - 1)(x - 2)$.'
      },
      keyTakeaway: 'Chia $\\to$ nhân nghịch đảo; phân tích nhân tử toàn bộ tử/mẫu để gạch chéo trước khi kết luận.',
      miniQuiz: [
        {
          id: 'm8b2-s3-q1',
          question: 'Kết quả rút gọn tích $\\frac{x - 3}{x + 1} \\cdot \\frac{x^2 + x}{2x - 6}$ ($x \\neq -1, 3$) là:',
          options: ['A. $\\frac{x}{2}$', 'B. $\\frac{2}{x}$', 'C. $\\frac{x^2}{2}$', 'D. $\\frac{x + 1}{2}$'],
          correctIndex: 0,
          explanation: '$\\frac{x-3}{x+1} \\cdot \\frac{x(x+1)}{2(x-3)} = \\frac{x}{2}$.'
        },
        {
          id: 'm8b2-s3-q2',
          question: 'Nghịch đảo của phân thức $\\frac{x - 2}{x + 5}$ ($x \\neq 2, -5$) là:',
          options: ['A. $-\\frac{x - 2}{x + 5}$', 'B. $\\frac{x + 5}{x - 2}$', 'C. $\\frac{2 - x}{x + 5}$', 'D. $\\frac{1}{x + 5}$'],
          correctIndex: 1,
          explanation: 'Đảo tử và mẫu thu được $\\frac{x + 5}{x - 2}$.'
        }
      ],
      miniEssay: {
        id: 'm8b2-s3-e1',
        question: 'Rút gọn biểu thức: $M = \\left(\\frac{1}{x - 1} - \\frac{1}{x + 1}\\right) \\cdot \\frac{x^2 - 1}{2}$ ($x \\neq \\pm 1$).',
        hint: 'Quy đồng trong ngoặc được $\\frac{2}{x^2 - 1}$, rồi nhân với $\\frac{x^2 - 1}{2}$.',
        rubricChecklist: ['Quy đồng ngoặc ra $\\frac{(x+1)-(x-1)}{x^2-1} = \\frac{2}{x^2-1}$.', 'Nhân rút gọn ra đúng $M = 1$.'],
        sampleAnswer: 'Ta có $M = \\frac{(x + 1) - (x - 1)}{(x - 1)(x + 1)} \\cdot \\frac{x^2 - 1}{2} = \\frac{2}{x^2 - 1} \\cdot \\frac{x^2 - 1}{2} = 1$.'
      }
    }
  ],

  'math-8-b3': [
    {
      stepTitle: '1. Định lí Pythagore thuận – đảo & Thực hành Δ Vuông 2D',
      stepType: 'concept',
      quickIntuition:
        'Trong tam giác vuông, bình phương cạnh huyền bằng tổng bình phương hai cạnh góc vuông ($BC^2 = AB^2 + AC^2$). Hãy kéo trực tiếp hai cạnh trên bảng vẽ **Δ Vuông** bên dưới để thấy ngay $3^2 + 4^2 = 5^2$ và đường cao $h$!',
      stepByStepNotes: [
        'Bước 1 (Pythagore thuận): Tìm cạnh huyền $c = \\sqrt{a^2 + b^2}$ hoặc cạnh góc vuông $a = \\sqrt{c^2 - b^2}$.',
        'Bước 2 (Pythagore đảo): Kiểm tra $a^2 + b^2 = c^2$ ($c$ lớn nhất) để chứng minh góc vuông $90^\\circ$.',
        'Bước 3 (Ứng dụng thực tế): Tính đường chéo màn hình TV, chiều cao thang tựa tường, khoảng cách chim bay thẳng.'
      ],
      conceptSection:
        '• **Thuận**: $\\triangle ABC$ vuông tại $A \\implies AB^2 + AC^2 = BC^2$.\n• **Đảo**: $AB^2 + AC^2 = BC^2 \\implies \\widehat{A} = 90^\\circ$.\n• **Hệ quả tính đường cao $AH$**: $AH \\cdot BC = AB \\cdot AC$ (vì cùng bằng $2S_{ABC}$).',
      formulaSection: {
        primaryFormula: 'c^2 = a^2 + b^2 \\iff \\widehat{C} = 90^\\circ',
        secondaryFormulas: ['h = \\frac{a \\cdot b}{c}, \\qquad \\text{Đường chéo vuông cạnh } a: d = a\\sqrt{2}'],
        variablesNote: '• Bấm chọn **Δ Vuông** ở bảng 2D bên dưới và thử kéo đỉnh $B$ hoặc $C$ xem các cạnh cập nhật theo thời gian thực!'
      },
      deepDiveSection:
        '• **Mẹo nhớ bộ 3 nguyên**: $(3, 4, 5)$, $(5, 12, 13)$, $(8, 15, 17)$, $(7, 24, 25)$ và các bội số như $(6, 8, 10), (9, 12, 15)$.',
      teacherExplanation: 'Nhìn thấy cặp cạnh $6$ và $8$ trong tam giác vuông là nhẩm ngay ra cạnh huyền $10$ không cần bấm máy!',
      workedExample: {
        problem: 'Một chiếc ti vi màn hình chữ nhật có chiều rộng $48\\text{ cm}$, chiều dài $64\\text{ cm}$. Tính đường chéo màn hình ti vi.',
        steps: [
          'Nhận thấy $48 = 16 \\cdot 3$, $64 = 16 \\cdot 4$ (tỉ lệ bộ $3 - 4 - 5$).',
          'Áp dụng Pythagore: $d = \\sqrt{48^2 + 64^2} = 16 \\cdot 5 = 80\\text{ cm}$.'
        ],
        answer: '$80\\text{ cm}$.'
      },
      keyTakeaway: '$c^2 = a^2 + b^2$; nhớ các bộ ba $(3,4,5), (5,12,13), (8,15,17)$ để tính siêu nhanh.',
      miniQuiz: [
        {
          id: 'm8b3-s1-q1',
          question: 'Cho $\\triangle ABC$ vuông tại $B$, biết $BA = 5\\text{ cm}, BC = 12\\text{ cm}$. Độ dài cạnh huyền $AC$ là:',
          options: ['A. $17\\text{ cm}$', 'B. $13\\text{ cm}$', 'C. $15\\text{ cm}$', 'D. $\\sqrt{119}\\text{ cm}$'],
          correctIndex: 1,
          explanation: 'Vuông tại $B$ nên $AC$ là cạnh huyền: $AC = \\sqrt{5^2 + 12^2} = \\sqrt{169} = 13\\text{ cm}$.'
        },
        {
          id: 'm8b3-s1-q2',
          question: 'Tam giác có ba cạnh nào dưới đây KHÔNG phải tam giác vuông?',
          options: ['A. $9; 12; 15$', 'B. $8; 15; 17$', 'C. $6; 7; 9$', 'D. $5; 12; 13$'],
          correctIndex: 2,
          explanation: '$6^2 + 7^2 = 36 + 49 = 85 \\neq 9^2 = 81$.'
        }
      ],
      miniEssay: {
        id: 'm8b3-s1-e1',
        question: 'Cho $\\triangle ABC$ vuông tại $A$ có $AB = 6\\text{ cm}, AC = 8\\text{ cm}$. Tính cạnh huyền $BC$ và đường cao $AH$ hạ từ $A$ xuống $BC$.',
        hint: 'Tính $BC = 10\\text{ cm}$, rồi dùng $2S_{ABC} = AB\\cdot AC = AH\\cdot BC$.',
        rubricChecklist: ['Tính đúng $BC = 10\\text{ cm}$.', 'Tính đúng $AH = \\frac{6\\cdot 8}{10} = 4{,}8\\text{ cm}$.'],
        sampleAnswer: 'Theo định lí Pythagore: $BC = \\sqrt{6^2 + 8^2} = 10\\text{ cm}$. Ta có $S_{ABC} = \\frac{1}{2}AB\\cdot AC = \\frac{1}{2}AH\\cdot BC \\implies AH = \\frac{6\\cdot 8}{10} = 4{,}8\\text{ cm}$.'
      }
    },
    {
      stepTitle: '2. Tứ giác, Hình thang cân & Hình bình hành trên Bảng vẽ 2D',
      stepType: 'derivation',
      quickIntuition:
        'Bắt đầu từ Tứ giác bất kỳ (tổng $4$ góc $= 360^\\circ$), nâng cấp thêm **2 cạnh đối song song** ta có Hình thang; cân đối hai đáy được **Hình thang cân**; còn **cả 2 cặp cạnh đối đều song song** cho ra **Hình bình hành**!',
      stepByStepNotes: [
        'Bước 1 (**Tổng góc Tứ giác**): $\\widehat{A} + \\widehat{B} + \\widehat{C} + \\widehat{D} = 360^\\circ$.',
        'Bước 2 (**Hình thang cân** — $AB // CD$, $\\widehat{C} = \\widehat{D}$): $2$ cạnh bên bằng nhau, **$2$ đường chéo bằng nhau** ($AC = BD$), có $1$ trục đối xứng.',
        'Bước 3 (**Hình bình hành** — $AB // CD, AD // BC$): các cạnh đối bằng nhau, các góc đối bằng nhau, **$2$ đường chéo cắt nhau tại trung điểm mỗi đường**!'
      ],
      conceptSection:
        '• **5 Dấu hiệu nhận biết Hình bình hành**:\n  1. Các cạnh đối song song.\n  2. Các cạnh đối bằng nhau.\n  3. Một cặp cạnh đối **vừa song song vừa bằng nhau** (rất hay dùng!).\n  4. Các góc đối bằng nhau.\n  5. Hai đường chéo cắt nhau tại trung điểm mỗi đường.',
      formulaSection: {
        primaryFormula: '\\widehat{A} + \\widehat{B} + \\widehat{C} + \\widehat{D} = 360^\\circ',
        secondaryFormulas: ['S_{\\text{hình thang}} = \\frac{(a + b)h}{2}, \\qquad S_{\\text{bình hành}} = a \\cdot h'],
        variablesNote: '• Hãy chọn **Hình thang cân** hoặc **Hình bình hành** ở thanh vẽ nhanh 2D bên dưới và kéo góc/độ dài để quan sát đường chéo và đối xứng!'
      },
      deepDiveSection:
        '• **Cạm bẫy kinh điển**: Hình thang có 2 cạnh bên bằng nhau CHƯA CHẮC là hình thang cân (hình bình hành cũng có 2 cạnh đối bằng nhau nhưng không cân!). Phải có **2 góc kề một đáy bằng nhau** hoặc **2 đường chéo bằng nhau** mới là hình thang cân!',
      teacherExplanation: 'Khi chứng minh Hình bình hành, cách ngắn nhất hay dùng là tìm **1 cặp cạnh đối vừa song song vừa bằng nhau** hoặc **2 đường chéo cắt nhau tại trung điểm**!',
      workedExample: {
        problem: 'Cho hình bình hành $ABCD$ có $\\widehat{A} = 110^\\circ$. Tính số đo các góc còn lại $B, C, D$.',
        steps: [
          'Trong hình bình hành, hai góc đối bằng nhau nên $\\widehat{C} = \\widehat{A} = 110^\\circ$.',
          'Vì $AD // BC$ nên $\\widehat{A}$ và $\\widehat{B}$ trong cùng phía bù nhau: $\\widehat{B} = 180^\\circ - 110^\\circ = 70^\\circ \\implies \\widehat{D} = 70^\\circ$.'
        ],
        answer: '$\\widehat{B} = \\widehat{D} = 70^\\circ$, $\\widehat{C} = 110^\\circ$.'
      },
      keyTakeaway: 'Hình thang cân: 2 đường chéo bằng nhau; Hình bình hành: 2 đường chéo cắt nhau tại trung điểm.',
      miniQuiz: [
        {
          id: 'm8b3-s2-q1',
          question: 'Tứ giác $ABCD$ có $\\widehat{A} = 70^\\circ, \\widehat{B} = 100^\\circ, \\widehat{C} = 115^\\circ$. Số đo góc $\\widehat{D}$ là:',
          options: ['A. $65^\\circ$', 'B. $75^\\circ$', 'C. $85^\\circ$', 'D. $95^\\circ$'],
          correctIndex: 1,
          explanation: '$\\widehat{D} = 360^\\circ - (70^\\circ + 100^\\circ + 115^\\circ) = 75^\\circ$.'
        },
        {
          id: 'm8b3-s2-q2',
          question: 'Khẳng định nào SAI về Hình bình hành $ABCD$?',
          options: ['A. $AB = CD$ và $AD = BC$', 'B. Hai đường chéo cắt nhau tại trung điểm mỗi đường', 'C. Hai đường chéo luôn bằng nhau', 'D. $\\widehat{A} = \\widehat{C}$ và $\\widehat{B} = \\widehat{D}$'],
          correctIndex: 2,
          explanation: 'Hình bình hành tổng quát hai đường chéo KHÔNG bằng nhau (chỉ bằng nhau khi nó trở thành hình chữ nhật).'
        }
      ],
      miniEssay: {
        id: 'm8b3-s2-e1',
        question: 'Cho hình bình hành $ABCD$, gọi $E, F$ lần lượt là trung điểm của $AB$ và $CD$. Chứng minh tứ giác $AECF$ là hình bình hành.',
        hint: 'Chỉ ra $AE // CF$ và $AE = CF$ (cùng bằng nửa $AB = CD$).',
        rubricChecklist: ['Nêu $AE // CF$ (do $AB // CD$).', 'Nêu $AE = CF = \\frac{1}{2}AB$ $\\implies AECF$ là hình bình hành.'],
        sampleAnswer: 'Vì $ABCD$ là hình bình hành nên $AB // CD$ và $AB = CD$. Suy ra $AE // CF$ và $AE = \\frac{1}{2}AB = \\frac{1}{2}CD = CF$. Tứ giác $AECF$ có một cặp cạnh đối vừa song song vừa bằng nhau nên là hình bình hành.'
      }
    },
    {
      stepTitle: '3. Hình chữ nhật, Hình thoi & Hình vuông — Trải nghiệm Bảng 2D',
      stepType: 'example',
      quickIntuition:
        'Từ Hình bình hành, dựng thẳng đứng lên ($1$ góc $90^\\circ$) được **Hình chữ nhật**; ép $2$ cạnh kề bằng nhau được **Hình thoi**; kết hợp cả hai ta có vị vua hoàn hảo **Hình vuông**! Bấm lần lượt **Hình chữ nhật**, **Hình thoi**, **Hình vuông** trên bảng 2D bên dưới để xem tính chất đường chéo!',
      stepByStepNotes: [
        'Bước 1 (**Hình chữ nhật**): Có $4$ góc vuông; hai đường chéo **bằng nhau** và cắt nhau tại trung điểm ($OA = OB = OC = OD$). Trung tuyến ứng với cạnh huyền tam giác vuông bằng **nửa cạnh huyền**!',
        'Bước 2 (**Hình thoi**): Có $4$ cạnh bằng nhau; hai đường chéo **vuông góc** với nhau tại trung điểm và là **phân giác các góc**.',
        'Bước 3 (**Hình vuông**): Vừa là hình chữ nhật vừa là hình thoi $\\implies 4$ góc $90^\\circ, 4$ cạnh bằng nhau, $2$ đường chéo **bằng nhau, vuông góc, cắt nhau tại trung điểm và là phân giác $45^\\circ$**.'
      ],
      conceptSection:
        '• **Dấu hiệu biến Hình bình hành thành**:\n  - Hình chữ nhật: thêm **1 góc vuông** hoặc **2 đường chéo bằng nhau**.\n  - Hình thoi: thêm **2 cạnh kề bằng nhau**, hoặc **2 đường chéo vuông góc**, hoặc **1 đường chéo là phân giác**.\n• **Hình vuông**: Hình chữ nhật + (2 cạnh kề bằng nhau / 2 chéo vuông góc) HOẶC Hình thoi + (1 góc vuông / 2 chéo bằng nhau).',
      formulaSection: {
        primaryFormula: 'S_{\\text{thoi}} = \\frac{1}{2} d_1 \\cdot d_2, \\qquad S_{\\text{hcn}} = a \\cdot b, \\qquad S_{\\text{vuông}} = a^2 = \\frac{d^2}{2}',
        secondaryFormulas: ['\\triangle ABC \\text{ vuông tại } A, \\ M \\text{ trung điểm } BC \\implies AM = \\frac{1}{2}BC'],
        variablesNote: '• Dùng các nút **Hình chữ nhật**, **Hình thoi**, **Hình vuông** ngay trên bảng 2D bên dưới để kéo cạnh & kiểm chứng $d_1 \\perp d_2$!'
      },
      deepDiveSection:
        '• **Ứng dụng siêu hay của Hình chữ nhật**: Chứng minh tam giác vuông hay tính trung tuyến cạnh huyền! Hễ $\\triangle ABC$ có trung tuyến $AM = \\frac{1}{2}BC$ thì $\\triangle ABC$ chắc chắn **vuông tại $A$**.',
      teacherExplanation: 'Nhớ sơ đồ cây: Bình hành + góc vuông = Chữ nhật; Bình hành + cạnh bằng = Thoi; Chữ nhật + Thoi = Hình vuông!',
      workedExample: {
        problem: 'Cho hình thoi $ABCD$ có hai đường chéo $AC = 12\\text{ cm}$ và $BD = 16\\text{ cm}$. Tính diện tích và độ dài cạnh hình thoi.',
        steps: [
          'Diện tích hình thoi: $S = \\frac{1}{2} AC \\cdot BD = \\frac{1}{2} \\cdot 12 \\cdot 16 = 96\\text{ cm}^2$.',
          'Gọi $O$ là giao hai đường chéo: $OA = 6\\text{ cm}, OB = 8\\text{ cm}$ và $AC \\perp BD$ tại $O$.',
          'Theo Pythagore trong $\\triangle OAB$ vuông tại $O$: $AB = \\sqrt{6^2 + 8^2} = 10\\text{ cm}$.'
        ],
        answer: '$S = 96\\text{ cm}^2$, cạnh $AB = 10\\text{ cm}$.'
      },
      keyTakeaway: 'Chữ nhật: chéo bằng nhau; Thoi: chéo vuông góc & phân giác; Vuông: hội tụ tất cả!',
      miniQuiz: [
        {
          id: 'm8b3-s3-q1',
          question: 'Tam giác $ABC$ vuông tại $A$ có cạnh huyền $BC = 14\\text{ cm}$. Độ dài đường trung tuyến $AM$ ứng với cạnh huyền bằng:',
          options: ['A. $14\\text{ cm}$', 'B. $7\\text{ cm}$', 'C. $28\\text{ cm}$', 'D. $3{,}5\\text{ cm}$'],
          correctIndex: 1,
          explanation: 'Trong tam giác vuông, trung tuyến ứng với cạnh huyền bằng nửa cạnh huyền: $14 : 2 = 7\\text{ cm}$.'
        },
        {
          id: 'm8b3-s3-q2',
          question: 'Hình thoi có hai đường chéo bằng nhau là hình gì?',
          options: ['A. Hình thang cân', 'B. Hình bình hành thường', 'C. Hình vuông', 'D. Không kết luận được'],
          correctIndex: 2,
          explanation: 'Hình thoi có hai đường chéo bằng nhau trở thành hình vuông.'
        }
      ],
      miniEssay: {
        id: 'm8b3-s3-e1',
        question: 'Cho hình chữ nhật $ABCD$ có $AB = 8\\text{ cm}, AD = 6\\text{ cm}$. Gọi $O$ là giao điểm hai đường chéo. Tính độ dài $OA$.',
        hint: 'Tính đường chéo $BD = \\sqrt{8^2 + 6^2} = 10\\text{ cm}$, rồi chia đôi $OA = \\frac{1}{2}AC = \\frac{1}{2}BD$.',
        rubricChecklist: ['Tính đúng đường chéo $AC = BD = 10\\text{ cm}$.', 'Suy ra $OA = 5\\text{ cm}$.'],
        sampleAnswer: 'Trong $\\triangle ABD$ vuông tại $A$, ta có $BD = \\sqrt{AB^2 + AD^2} = \\sqrt{8^2 + 6^2} = 10\\text{ cm}$. Vì hai đường chéo hình chữ nhật bằng nhau và cắt nhau tại trung điểm mỗi đường nên $OA = \\frac{1}{2}AC = \\frac{1}{2}BD = 5\\text{ cm}$.'
      }
    }
  ],

  'math-8-b4': [
    {
      stepTitle: '1. Định lí Thalès Thuận & Đảo trên Tam giác (Bảng vẽ 2D)',
      stepType: 'concept',
      quickIntuition:
        'Nếu cắt ngang một tam giác bằng đường thẳng $MN // BC$, hai bên sườn $AB, AC$ sẽ bị cắt theo **cùng một tỉ lệ chính xác**! Hãy mở bảng vẽ **Thalès $\\Delta$** bên dưới và kéo thanh trượt vị trí $M, N$ để xem tỉ số $\\frac{AM}{AB} = \\frac{AN}{AC}$ luôn khớp nhau!',
      stepByStepNotes: [
        'Bước 1 (Thalès thuận): Có $MN // BC$ ($M \\in AB, N \\in AC$) $\\implies$ lập $3$ cặp tỉ số: $\\frac{AM}{AB} = \\frac{AN}{AC}$, $\\frac{AM}{MB} = \\frac{AN}{NC}$, $\\frac{MB}{AB} = \\frac{NC}{AC}$.',
        'Bước 2 (Hệ quả Thalès — liên quan đáy): $\\frac{AM}{AB} = \\frac{AN}{AC} = \\frac{MN}{BC}$ (nhớ lấy **đoạn trên / cả cạnh**, tuyệt đối KHÔNG lấy $AM/MB = MN/BC$!).',
        'Bước 3 (Thalès đảo): Kiểm tra $\\frac{AM}{MB} = \\frac{AN}{NC}$ để chứng minh hai đường thẳng SONG SONG $MN // BC$!'
      ],
      conceptSection:
        '• **Thalès thuận**: Một đường thẳng song song một cạnh tam giác định ra trên hai cạnh kia các đoạn thẳng tương ứng tỉ lệ.\n• **Hệ quả Thalès**: Đường song song tạo thành tam giác mới đồng dạng tỉ số $k = \\frac{MN}{BC}$.',
      formulaSection: {
        primaryFormula: 'MN // BC \\implies \\frac{AM}{AB} = \\frac{AN}{AC} = \\frac{MN}{BC}, \\qquad \\frac{AM}{MB} = \\frac{AN}{NC}',
        secondaryFormulas: ['\\frac{AM}{MB} = \\frac{AN}{NC} \\implies MN // BC \\quad (\\text{Thalès đảo})'],
        variablesNote: '• Hãy bật bảng **Thalès $\\Delta$** bên dưới và kéo điểm $M$ lên xuống để kiểm chứng hệ quả $\\frac{MN}{BC} = \\frac{AM}{AB}$!'
      },
      deepDiveSection:
        '• **Cạm bẫy kinh điển**: Viết $\\frac{AM}{MB} = \\frac{MN}{BC}$ là SAI! Cạnh đáy $\\frac{MN}{BC}$ chỉ được ghép với $\\frac{AM}{AB}$ hoặc $\\frac{AN}{AC}$ (tức đoạn nhỏ chia cả cạnh tam giác lớn).',
      teacherExplanation: 'Khi dính tới đáy $MN$ và $BC$, bắt buộc vế kia phải chia cho CẢ CẠNH LỚN $AB$ hoặc $AC$ nhé!',
      workedExample: {
        problem: 'Cho $\\triangle ABC$ có $MN // BC$ ($M \\in AB, N \\in AC$), biết $AM = 4\\text{ cm}, MB = 6\\text{ cm}, BC = 15\\text{ cm}$. Tính $MN$.',
        steps: [
          'Tính cả cạnh $AB = AM + MB = 4 + 6 = 10\\text{ cm}$.',
          'Theo hệ quả Thalès: $\\frac{MN}{BC} = \\frac{AM}{AB} \\implies \\frac{MN}{15} = \\frac{4}{10} \\implies MN = 6\\text{ cm}$.'
        ],
        answer: '$MN = 6\\text{ cm}$.'
      },
      keyTakeaway: 'Thalès thuận tính đoạn tỉ lệ; Thalès đảo chứng minh song song; hệ quả nhớ ghép đáy với cả cạnh.',
      miniQuiz: [
        {
          id: 'm8b4-s1-q1',
          question: 'Cho $\\triangle ABC$, $DE // BC$ ($D \\in AB, E \\in AC$) biết $AD = 3, DB = 6, AE = 4$. Độ dài $EC$ là:',
          options: ['A. $2$', 'B. $8$', 'C. $12$', 'D. $6$'],
          correctIndex: 1,
          explanation: '$\\frac{AD}{DB} = \\frac{AE}{EC} \\implies \\frac{3}{6} = \\frac{4}{EC} \\implies EC = 8$.'
        },
        {
          id: 'm8b4-s1-q2',
          question: 'Cho $\\triangle ABC$ có $MN // BC$ ($M \\in AB, N \\in AC$). Hệ thức nào dưới đây SAI?',
          options: ['A. $\\frac{AM}{AB} = \\frac{AN}{AC}$', 'B. $\\frac{AM}{MB} = \\frac{AN}{NC}$', 'C. $\\frac{AM}{AB} = \\frac{MN}{BC}$', 'D. $\\frac{AM}{MB} = \\frac{MN}{BC}$'],
          correctIndex: 3,
          explanation: 'Tỉ số hai đáy $\\frac{MN}{BC}$ bằng $\\frac{AM}{AB}$, không bằng $\\frac{AM}{MB}$.'
        }
      ],
      miniEssay: {
        id: 'm8b4-s1-e1',
        question: 'Cho $\\triangle ABC$ có $AB = 9\\text{ cm}, AC = 12\\text{ cm}$. Lấy $M \\in AB$ với $AM = 3\\text{ cm}$ và $N \\in AC$ với $AN = 4\\text{ cm}$. Chứng minh $MN // BC$.',
        hint: 'So sánh hai tỉ số $\\frac{AM}{AB}$ và $\\frac{AN}{AC}$ rồi dùng Thalès đảo.',
        rubricChecklist: ['Tính $\\frac{AM}{AB} = \\frac{3}{9} = \\frac{1}{3}$ và $\\frac{AN}{AC} = \\frac{4}{12} = \\frac{1}{3}$.', 'Kết luận $MN // BC$ theo định lí Thalès đảo.'],
        sampleAnswer: 'Ta có $\\frac{AM}{AB} = \\frac{3}{9} = \\frac{1}{3}$ và $\\frac{AN}{AC} = \\frac{4}{12} = \\frac{1}{3}$. Suy ra $\\frac{AM}{AB} = \\frac{AN}{AC}$, theo định lí Thalès đảo ta được $MN // BC$.'
      }
    },
    {
      stepTitle: '2. Đường Trung bình Tam giác & Tính chất Đường Phân giác',
      stepType: 'derivation',
      quickIntuition:
        '**Đường trung bình** nối $2$ trung điểm hai cạnh tam giác thì tự động song song và bằng **đúng một nửa cạnh đáy** ($MN = \\frac{1}{2}BC$). Còn **Đường phân giác** $AD$ cắt cạnh đối diện $BC$ theo đúng tỉ lệ hai cạnh kề bên cạnh nó!',
      stepByStepNotes: [
        'Bước 1 (**Đường trung bình**): $M$ trung điểm $AB$, $N$ trung điểm $AC \\implies MN // BC$ và $MN = \\frac{1}{2}BC$.',
        'Bước 2 (**Định lí ngược đường trung bình**): Đi qua trung điểm $1$ cạnh và song song cạnh thứ hai $\\implies$ đi qua **trung điểm cạnh thứ ba**!',
        'Bước 3 (**Đường phân giác $AD$**): Chia đáy $BC$ thành hai đoạn $\\frac{DB}{DC} = \\frac{AB}{AC}$ (đoạn kề cạnh nào thì đi với cạnh đó!).'
      ],
      conceptSection:
        '• **Đường trung bình**: Thực chất là trường hợp đặc biệt của Thalès với tỉ lệ $k = \\frac{1}{2}$!\n• **Tỉ số diện tích**: Đường trung bình cắt ra tam giác nhỏ có diện tích bằng $\\frac{1}{4}$ tam giác ban đầu ($k^2 = \\frac{1}{4}$).',
      formulaSection: {
        primaryFormula: 'MN \\text{ là ĐTB } \\triangle ABC \\implies MN // BC,\\ MN = \\frac{1}{2}BC',
        secondaryFormulas: ['AD \\text{ là phân giác } \\widehat{A} \\implies \\frac{DB}{DC} = \\frac{AB}{AC}'],
        variablesNote: '• Định lí phân giác đúng với cả tia phân giác **góc ngoài** tại đỉnh $A$!'
      },
      deepDiveSection:
        '• **Lỗi hay gặp**: Viết nhầm thứ tự $\\frac{DB}{DC} = \\frac{AC}{AB}$ (bị lộn ngược!). Nhớ: $DB$ chạm đỉnh $B$ thì tử là $AB$; $DC$ chạm đỉnh $C$ thì mẫu là $AC$.',
      teacherExplanation: 'Mẹo nhớ phân giác: **D-B** đi với **A-B**, **D-C** đi với **A-C** ($\\frac{DB}{DC} = \\frac{AB}{AC}$)!',
      workedExample: {
        problem: 'Cho $\\triangle ABC$ có $AB = 6\\text{ cm}, AC = 9\\text{ cm}, BC = 10\\text{ cm}$. Tia phân giác góc $\\widehat{A}$ cắt $BC$ tại $D$. Tính $DB$ và $DC$.',
        steps: [
          'Theo tính chất phân giác: $\\frac{DB}{DC} = \\frac{AB}{AC} = \\frac{6}{9} = \\frac{2}{3} \\implies \\frac{DB}{2} = \\frac{DC}{3}$.',
          'Dãy tỉ số bằng nhau: $\\frac{DB}{2} = \\frac{DC}{3} = \\frac{DB + DC}{2 + 3} = \\frac{10}{5} = 2$.',
          'Vậy $DB = 4\\text{ cm}, DC = 6\\text{ cm}$.'
        ],
        answer: '$DB = 4\\text{ cm}, DC = 6\\text{ cm}$.'
      },
      keyTakeaway: 'Đường trung bình // đáy và $= \\frac{1}{2}$ đáy; Phân giác $\\implies \\frac{DB}{DC} = \\frac{AB}{AC}$.',
      miniQuiz: [
        {
          id: 'm8b4-s2-q1',
          question: 'Cho $\\triangle ABC$ có $M, N$ lần lượt là trung điểm $AB$ và $AC$. Biết $BC = 18\\text{ cm}$, độ dài $MN$ là:',
          options: ['A. $36\\text{ cm}$', 'B. $9\\text{ cm}$', 'C. $6\\text{ cm}$', 'D. $12\\text{ cm}$'],
          correctIndex: 1,
          explanation: '$MN$ là đường trung bình nên $MN = \\frac{1}{2} BC = 9\\text{ cm}$.'
        },
        {
          id: 'm8b4-s2-q2',
          question: 'Cho $\\triangle ABC$ có $AB = 8, AC = 12$, phân giác $AD$ ($D \\in BC$). Tỉ số $\\frac{BD}{CD}$ bằng:',
          options: ['A. $\\frac{3}{2}$', 'B. $\\frac{2}{3}$', 'C. $\\frac{2}{5}$', 'D. $\\frac{3}{5}$'],
          correctIndex: 1,
          explanation: '$\\frac{BD}{CD} = \\frac{AB}{AC} = \\frac{8}{12} = \\frac{2}{3}$.'
        }
      ],
      miniEssay: {
        id: 'm8b4-s2-e1',
        question: 'Gọi $M, N, P$ lần lượt là trung điểm các cạnh $AB, BC, CA$ của $\\triangle ABC$ có chu vi $24\\text{ cm}$. Tính chu vi $\\triangle MNP$.',
        hint: 'Ba cạnh $MN, NP, PM$ là $3$ đường trung bình của $\\triangle ABC$.',
        rubricChecklist: ['Nêu $MN = \\frac{1}{2}AC, NP = \\frac{1}{2}AB, PM = \\frac{1}{2}BC$.', 'Cộng ra chu vi $\\triangle MNP = \\frac{1}{2}\\cdot 24 = 12\\text{ cm}$.'],
        sampleAnswer: 'Vì $MN, NP, PM$ là các đường trung bình nên $MN = \\frac{1}{2}AC$, $NP = \\frac{1}{2}AB$, $PM = \\frac{1}{2}BC$. Chu vi $\\triangle MNP = \\frac{1}{2}(AB + BC + CA) = \\frac{1}{2}\\cdot 24 = 12\\text{ cm}$.'
      }
    },
    {
      stepTitle: '3. Khái niệm Hai Tam giác Đồng dạng & Tỉ số Đồng dạng $k$',
      stepType: 'example',
      quickIntuition:
        'Hai tam giác đồng dạng giống như ảnh chụp được **phóng to hoặc thu nhỏ** đúng tỉ lệ $k$: $3$ góc giữ nguyên bằng nhau hoàn toàn, còn mọi độ dài ($3$ cạnh, đường cao, chu vi) đều nhân lên $k$ lần — riêng **diện tích** nhân lên **$k^2$ lần**!',
      stepByStepNotes: [
        'Bước 1: Đọc đúng thứ tự đỉnh tương ứng $\\triangle A\'B\'C\' \\backsim \\triangle ABC$ để lấy đúng tỉ số cạnh $\\frac{A\'B\'}{AB} = \\frac{B\'C\'}{BC} = \\frac{A\'C\'}{AC} = k$.',
        'Bước 2: Tỉ số chu vi $= k$, tỉ số hai đường cao tương ứng $= k$.',
        'Bước 3: Tỉ số diện tích $= k^2$ (rất hay thi!).'
      ],
      conceptSection:
        '• **Định lí tạo tam giác đồng dạng từ song song**: Một đường thẳng cắt hai cạnh (hoặc phần kéo dài) và song song cạnh thứ ba tạo ra tam giác mới đồng dạng với tam giác đã cho.\n• **Bằng nhau $\\iff$ đồng dạng với $k = 1$**.',
      formulaSection: {
        primaryFormula: '\\triangle A\'B\'C\' \\backsim \\triangle ABC \\text{ (tỉ số } k) \\implies \\frac{P\'}{P} = k,\\quad \\frac{S\'}{S} = k^2',
        secondaryFormulas: ['k = \\frac{A\'B\'}{AB} = \\frac{B\'C\'}{BC} = \\frac{A\'C\'}{AC} = \\frac{h\'}{h}'],
        variablesNote: '• Chú ý thứ tự: $\\triangle A\'B\'C\' \\backsim \\triangle ABC$ tỉ số $k$ thì ngược lại $\\triangle ABC \\backsim \\triangle A\'B\'C\'$ tỉ số $\\frac{1}{k}$!'
      },
      deepDiveSection:
        '• **Lỗi hay gặp**: Cạnh tăng gấp đôi ($k = 2$) mà tưởng diện tích cũng tăng gấp đôi! Thực ra diện tích tăng $2^2 = 4$ lần!',
      teacherExplanation: 'Độ dài (cạnh, cao, chu vi) nhân $k$, còn Diện tích nhân $k^2$!',
      workedExample: {
        problem: 'Cho $\\triangle A\'B\'C\' \\backsim \\triangle ABC$ theo tỉ số $k = \\frac{2}{3}$. Biết diện tích $\\triangle ABC$ là $45\\text{ cm}^2$. Tính diện tích $\\triangle A\'B\'C\'$.',
        steps: [
          'Tỉ số diện tích bằng bình phương tỉ số đồng dạng: $\\frac{S_{A\'B\'C\'}}{S_{ABC}} = k^2 = \\left(\\frac{2}{3}\\right)^2 = \\frac{4}{9}$.',
          '$S_{A\'B\'C\'} = 45 \\cdot \\frac{4}{9} = 20\\text{ cm}^2$.'
        ],
        answer: '$20\\text{ cm}^2$.'
      },
      keyTakeaway: 'Đồng dạng tỉ số $k$: giữ nguyên góc, độ dài nhân $k$, diện tích nhân $k^2$.',
      miniQuiz: [
        {
          id: 'm8b4-s3-q1',
          question: 'Cho $\\triangle DEF \\backsim \\triangle ABC$ với tỉ số đồng dạng $k = 3$. Tỉ số diện tích $\\frac{S_{DEF}}{S_{ABC}}$ bằng:',
          options: ['A. $3$', 'B. $6$', 'C. $9$', 'D. $\\frac{1}{9}$'],
          correctIndex: 2,
          explanation: 'Tỉ số diện tích bằng $k^2 = 3^2 = 9$.'
        },
        {
          id: 'm8b4-s3-q2',
          question: 'Cho $\\triangle MNP \\backsim \\triangle ABC$ biết chu vi $\\triangle ABC$ bằng $20\\text{ cm}$ và $\\frac{MN}{AB} = \\frac{1}{2}$. Chu vi $\\triangle MNP$ là:',
          options: ['A. $40\\text{ cm}$', 'B. $10\\text{ cm}$', 'C. $5\\text{ cm}$', 'D. $15\\text{ cm}$'],
          correctIndex: 1,
          explanation: 'Tỉ số chu vi bằng tỉ số đồng dạng $\\frac{1}{2} \\implies 20 \\cdot \\frac{1}{2} = 10\\text{ cm}$.'
        }
      ],
      miniEssay: {
        id: 'm8b4-s3-e1',
        question: 'Cho $\\triangle ABC$ có $MN // BC$ ($M \\in AB, N \\in AC$) biết $\\frac{AM}{AB} = \\frac{2}{5}$ và $S_{ABC} = 50\\text{ cm}^2$. Tính $S_{AMN}$ và diện tích hình thang $BMNC$.',
        hint: '$\\triangle AMN \\backsim \\triangle ABC$ với tỉ số $k = \\frac{2}{5} \\implies S_{AMN} = \\frac{4}{25} S_{ABC}$.',
        rubricChecklist: ['Tính $S_{AMN} = 50\\cdot \\left(\\frac{2}{5}\\right)^2 = 8\\text{ cm}^2$.', 'Tính $S_{BMNC} = 50 - 8 = 42\\text{ cm}^2$.'],
        sampleAnswer: 'Vì $MN // BC$ nên $\\triangle AMN \\backsim \\triangle ABC$ với tỉ số $k = \\frac{AM}{AB} = \\frac{2}{5}$. Suy ra $S_{AMN} = \\left(\\frac{2}{5}\\right)^2 S_{ABC} = \\frac{4}{25}\\cdot 50 = 8\\text{ cm}^2$. Do đó $S_{BMNC} = 50 - 8 = 42\\text{ cm}^2$.'
      }
    }
  ],

  'math-8-b5': [
    {
      stepTitle: '1. Hình chóp Tam giác đều: Mặt đáy, Trung đoạn, $S_{xq}$ & Thể tích',
      stepType: 'concept',
      quickIntuition:
        'Hình chóp tam giác đều giống chiếc kim tự tháp $3$ cạnh: đáy là **tam giác đều**, $3$ mặt bên là $3$ **tam giác cân bằng nhau** chụm lên đỉnh $S$, và đường cao $SO$ hạ thẳng xuống tâm tam giác đáy!',
      stepByStepNotes: [
        'Bước 1: Đếm cấu trúc: $4$ mặt (1 đáy tam giác đều + 3 mặt bên tam giác cân), $4$ đỉnh, $6$ cạnh.',
        'Bước 2: Phân biệt **chiều cao chóp $h = SO$** (từ đỉnh $S$ vuông góc mặt đáy, dùng tính Thể tích $V$) với **trung đoạn $d = SI$** (đường cao của mặt bên tam giác cân, dùng tính $S_{xq}$!).',
        'Bước 3: Áp dụng $S_{xq} = p \\cdot d$ ($p = \\frac{1}{2} C_{\\text{đáy}}$ là nửa chu vi đáy) và $V = \\frac{1}{3} S_{\\text{đáy}} \\cdot h$.'
      ],
      conceptSection:
        '• **Diện tích xung quanh**: $S_{xq} = \\frac{1}{2} C_{\\text{đáy}} \\cdot d = p \\cdot d$ (với $3$ tam giác bên bằng nhau có đáy $a$, cao $d$).\n• **Thể tích**: Bằng $\\frac{1}{3}$ thể tích lăng trụ có cùng đáy và chiều cao: $V = \\frac{1}{3} S_{\\text{đáy}} \\cdot h$.',
      formulaSection: {
        primaryFormula: 'S_{xq} = p \\cdot d = \\frac{3a \\cdot d}{2}, \\qquad V = \\frac{1}{3} S_{\\text{đáy}} \\cdot h',
        secondaryFormulas: ['S_{\\triangle \\text{ đều cạnh } a} = \\frac{a^2\\sqrt{3}}{4}'],
        variablesNote: '• $a$ là cạnh đáy, $d$ là trung đoạn (chiều cao mặt bên), $h$ là chiều cao hình chóp, $p$ là nửa chu vi đáy.'
      },
      deepDiveSection:
        '• **Cạm bẫy kinh điển**: Dùng nhầm chiều cao chóp $h$ để tính $S_{xq}$ hoặc dùng nhầm trung đoạn $d$ để tính $V$! Nhớ: **Mặt bên nghiêng $\\to$ dùng $d$ ($S_{xq}$); Đứng thẳng bên trong $\\to$ dùng $h$ ($V$)**.',
      teacherExplanation: 'Luôn kiểm tra kỹ đề cho **trung đoạn $d$** hay **chiều cao hình chóp $h$** để tránh lắp nhầm công thức!',
      workedExample: {
        problem: 'Một hình chóp tam giác đều có cạnh đáy $6\\text{ cm}$, trung đoạn $d = 8\\text{ cm}$, diện tích đáy $S_{\\text{đáy}} \\approx 15{,}6\\text{ cm}^2$ và chiều cao $h = 7\\text{ cm}$. Tính $S_{xq}$ và $V$.',
        steps: [
          'Nửa chu vi đáy: $p = \\frac{3\\cdot 6}{2} = 9\\text{ cm} \\implies S_{xq} = 9 \\cdot 8 = 72\\text{ cm}^2$.',
          'Thể tích: $V = \\frac{1}{3} \\cdot 15{,}6 \\cdot 7 = 5{,}2 \\cdot 7 = 36{,}4\\text{ cm}^3$.'
        ],
        answer: '$S_{xq} = 72\\text{ cm}^2$, $V = 36{,}4\\text{ cm}^3$.'
      },
      keyTakeaway: '$S_{xq} = p\\cdot d$ (dùng trung đoạn $d$); $V = \\frac{1}{3}S_{\\text{đáy}}\\cdot h$ (dùng chiều cao $h$).',
      miniQuiz: [
        {
          id: 'm8b5-s1-q1',
          question: 'Hình chóp tam giác đều có mặt đáy là hình gì?',
          options: ['A. Tam giác cân', 'B. Tam giác vuông', 'C. Tam giác đều', 'D. Hình vuông'],
          correctIndex: 2,
          explanation: 'Chóp tam giác đều có đáy là tam giác đều và $3$ mặt bên là các tam giác cân bằng nhau.'
        },
        {
          id: 'm8b5-s1-q2',
          question: 'Hình chóp tam giác đều có diện tích đáy $24\\text{ cm}^2$ và chiều cao $5\\text{ cm}$ có thể tích là:',
          options: ['A. $120\\text{ cm}^3$', 'B. $40\\text{ cm}^3$', 'C. $60\\text{ cm}^3$', 'D. $20\\text{ cm}^3$'],
          correctIndex: 1,
          explanation: '$V = \\frac{1}{3} \\cdot 24 \\cdot 5 = 40\\text{ cm}^3$.'
        }
      ],
      miniEssay: {
        id: 'm8b5-s1-e1',
        question: 'Tính diện tích xung quanh của hình chóp tam giác đều biết cạnh đáy bằng $10\\text{ cm}$ và trung đoạn bằng $12\\text{ cm}$.',
        hint: 'Tính nửa chu vi đáy $p = \\frac{3\\cdot 10}{2} = 15\\text{ cm}$, rồi nhân trung đoạn $12$.',
        rubricChecklist: ['Tính đúng $p = 15\\text{ cm}$ (hoặc diện tích 1 mặt bên $60\\text{ cm}^2$).', 'Ra $S_{xq} = 180\\text{ cm}^2$.'],
        sampleAnswer: 'Nửa chu vi đáy là $p = \\frac{3 \\cdot 10}{2} = 15\\text{ cm}$. Diện tích xung quanh hình chóp tam giác đều là $S_{xq} = p \\cdot d = 15 \\cdot 12 = 180\\text{ cm}^2$.'
      }
    },
    {
      stepTitle: '2. Hình chóp Tứ giác đều & Quan hệ Pythagore $d^2 = h^2 + (a/2)^2$',
      stepType: 'derivation',
      quickIntuition:
        'Hình chóp tứ giác đều là Kim tự tháp Ai Cập kinh điển: đáy là **hình vuông** cạnh $a$, $4$ mặt bên là $4$ tam giác cân bằng nhau, chân đường cao $O$ là giao $2$ đường chéo đáy. Trong tam giác vuông $SOI$ bên trong chóp, có ngay công thức nối trung đoạn $d$ và chiều cao $h$: $d^2 = h^2 + \\left(\\frac{a}{2}\\right)^2$!',
      stepByStepNotes: [
        'Bước 1: Đếm cấu trúc chóp tứ giác đều: $5$ mặt ($1$ đáy vuông + $4$ mặt bên tam giác cân), $5$ đỉnh, $8$ cạnh.',
        'Bước 2: Nửa chu vi đáy vuông $p = 2a \\implies S_{xq} = 2a\\cdot d$; $S_{tp} = 2a\\cdot d + a^2$.',
        'Bước 3: Nếu đề chỉ cho $h$ (chưa cho $d$) hoặc ngược lại, dùng Pythagore trên $\\triangle SOI$ vuông tại $O$ ($OI = \\frac{a}{2}$): $SI^2 = SO^2 + OI^2$.'
      ],
      conceptSection:
        '• **Diện tích toàn phần**: $S_{tp} = S_{xq} + S_{\\text{đáy}} = 2ad + a^2$.\n• **Thể tích**: $V = \\frac{1}{3} a^2 \\cdot h$.',
      formulaSection: {
        primaryFormula: 'S_{xq} = 2a\\cdot d, \\quad V = \\frac{1}{3} a^2 h, \\quad d^2 = h^2 + \\left(\\frac{a}{2}\\right)^2',
        secondaryFormulas: ['S_{tp} = 2ad + a^2'],
        variablesNote: '• $OI = \\frac{a}{2}$ là khoảng cách từ tâm đáy $O$ ra trung điểm cạnh đáy $I$.'
      },
      deepDiveSection:
        '• **Liên kết liên môn (Pythagore + Chóp)**: Rất nhiều đề thi cho cạnh đáy $a = 6\\text{ cm}$, chiều cao $h = 4\\text{ cm}$, bắt tìm $S_{xq}$: phải tự tính $OI = 3\\text{ cm} \\implies d = \\sqrt{4^2 + 3^2} = 5\\text{ cm}$ rồi mới ra $S_{xq}$!',
      teacherExplanation: 'Tam giác vuông $SOI$ ($OI = a/2$, $SO = h$, $SI = d$) là chìa khóa chuyển đổi qua lại giữa $h$ và $d$!',
      workedExample: {
        problem: 'Cho hình chóp tứ giác đều có cạnh đáy $a = 12\\text{ cm}$, chiều cao $h = 8\\text{ cm}$. Tính trung đoạn $d$, $S_{xq}$ và $V$.',
        steps: [
          'Tính $OI = \\frac{a}{2} = 6\\text{ cm}$. Trung đoạn: $d = \\sqrt{h^2 + OI^2} = \\sqrt{8^2 + 6^2} = 10\\text{ cm}$.',
          'Diện tích xung quanh: $S_{xq} = 2a\\cdot d = 2\\cdot 12\\cdot 10 = 240\\text{ cm}^2$.',
          'Thể tích: $V = \\frac{1}{3}\\cdot 12^2 \\cdot 8 = \\frac{1}{3}\\cdot 144 \\cdot 8 = 384\\text{ cm}^3$.'
        ],
        answer: '$d = 10\\text{ cm}$, $S_{xq} = 240\\text{ cm}^2$, $V = 384\\text{ cm}^3$.'
      },
      keyTakeaway: 'Chóp tứ giác đều đáy vuông $a^2$; dùng $d^2 = h^2 + (a/2)^2$ để đổi giữa trung đoạn và chiều cao.',
      miniQuiz: [
        {
          id: 'm8b5-s2-q1',
          question: 'Hình chóp tứ giác đều có bao nhiêu cạnh?',
          options: ['A. $5$ cạnh', 'B. $6$ cạnh', 'C. $8$ cạnh', 'D. $12$ cạnh'],
          correctIndex: 2,
          explanation: 'Gồm $4$ cạnh đáy hình vuông và $4$ cạnh bên $\\implies 8$ cạnh.'
        },
        {
          id: 'm8b5-s2-q2',
          question: 'Chóp tứ giác đều cạnh đáy $10\\text{ cm}$, chiều cao $12\\text{ cm}$ có trung đoạn $d$ bằng:',
          options: ['A. $13\\text{ cm}$', 'B. $14\\text{ cm}$', 'C. $\\sqrt{244}\\text{ cm}$', 'D. $15\\text{ cm}$'],
          correctIndex: 0,
          explanation: '$a/2 = 5\\text{ cm} \\implies d = \\sqrt{12^2 + 5^2} = 13\\text{ cm}$.'
        }
      ],
      miniEssay: {
        id: 'm8b5-s2-e1',
        question: 'Một mái lều hình chóp tứ giác đều bằng bạt có cạnh đáy $4\\text{ m}$ và trung đoạn $3\\text{ m}$. Tính diện tích bạt cần dùng cho $4$ mặt xung quanh và chiều cao đỉnh lều.',
        hint: '$S_{xq} = 2\\cdot 4\\cdot 3$; tính chiều cao $h = \\sqrt{3^2 - 2^2} = \\sqrt{5}\\text{ m}$.',
        rubricChecklist: ['Tính đúng $S_{xq} = 24\\text{ m}^2$.', 'Tính chiều cao $h = \\sqrt{5} \\approx 2{,}24\\text{ m}$.'],
        sampleAnswer: 'Diện tích bạt $4$ mặt bên: $S_{xq} = 2\\cdot 4\\cdot 3 = 24\\text{ m}^2$. Nửa cạnh đáy $a/2 = 2\\text{ m} \\implies$ chiều cao đỉnh lều là $h = \\sqrt{3^2 - 2^2} = \\sqrt{5} \\approx 2{,}24\\text{ m}$.'
      }
    },
    {
      stepTitle: '3. Thực hành Khai triển 2D & Gập Khối Chóp trên Mô phỏng 2D/3D',
      stepType: 'example',
      quickIntuition:
        'Khi cắt dọc $4$ cạnh bên hình chóp tứ giác đều rồi trải phẳng ra bàn, ta thu được **bông hoa $4$ cánh** gồm hình vuông ở tâm và $4$ tam giác cân ở $4$ cạnh! Hãy xem lưới khai triển 2D và kéo thanh gập 3D ngay bên dưới!',
      stepByStepNotes: [
        'Bước 1: Quan sát lưới khai triển **chóp tam giác đều** ($1$ tam giác đều + $3$ tam giác cân) và **chóp tứ giác đều** ($1$ vuông + $4$ tam giác cân).',
        'Bước 2: Kiểm tra quy tắc gập kín: cạnh bên kề nhau của hai mặt tam giác liền kề phải có độ dài BẰNG NHAU để khép khít.',
        'Bước 3: Đổi kích thước trên mô phỏng 2D/3D để so sánh diện tích toàn phần với tổng diện tích lưới trải phẳng.'
      ],
      conceptSection:
        '• **Điều kiện gấp được chóp đều**: Đáy là đa giác đều; tất cả các mặt bên phải là những tam giác cân bằng nhau có cạnh đáy khớp đúng cạnh của đa giác đáy.\n• **Tính thực tiễn**: Thiết kế bao bì hộp quà, đèn lồng chóp, mái ngói chóp đều.',
      formulaSection: {
        primaryFormula: 'S_{tp} = S_{\\text{đáy}} + n \\cdot S_{\\text{1 mặt bên}}',
        secondaryFormulas: ['S_{\\text{1 mặt bên}} = \\frac{1}{2} a \\cdot d'],
        variablesNote: '• Với chóp tam giác đều $n = 3$; với chóp tứ giác đều $n = 4$.'
      },
      deepDiveSection:
        '• **Câu hỏi hay**: Một tấm bìa hình vuông cạnh $12\\text{ cm}$ cắt $4$ góc để lại chóp tứ giác đều, hay dùng $4$ tam giác đều ghép với nhau thành **tứ diện đều** (trường hợp đặc biệt của chóp tam giác đều khi cạnh bên bằng cạnh đáy!).',
      teacherExplanation: 'Trải phẳng 2D giúp thấy ngay $S_{tp}$ chẳng có gì bí ẩn: chỉ là cộng diện tích các tam giác + hình đáy!',
      workedExample: {
        problem: 'Một tấm bìa khai triển gồm hình vuông cạnh $6\\text{ cm}$ ở giữa và $4$ tam giác cân đều có đường cao $5\\text{ cm}$ gắn trên $4$ cạnh. Gập lại thành hình chóp, tính diện tích tấm bìa.',
        steps: [
          'Diện tích hình vuông đáy: $6^2 = 36\\text{ cm}^2$.',
          'Diện tích $4$ mặt tam giác: $4 \\cdot \\frac{1}{2} \\cdot 6 \\cdot 5 = 60\\text{ cm}^2$.',
          'Tổng diện tích tấm bìa ($S_{tp}$): $36 + 60 = 96\\text{ cm}^2$.'
        ],
        answer: '$96\\text{ cm}^2$.'
      },
      keyTakeaway: 'Khai triển chóp đều là đa giác đều ở giữa với các tam giác cân bao quanh; tổng diện tích đúng bằng $S_{tp}$.',
      miniQuiz: [
        {
          id: 'm8b5-s3-q1',
          question: 'Hình khai triển của một hình chóp tam giác đều gồm những hình phẳng nào?',
          options: ['A. $1$ hình vuông và $4$ tam giác cân', 'B. $1$ tam giác đều và $3$ tam giác cân bằng nhau', 'C. $4$ hình chữ nhật', 'D. $3$ hình vuông và $2$ tam giác'],
          correctIndex: 1,
          explanation: 'Chóp tam giác đều có $1$ đáy tam giác đều và $3$ mặt bên tam giác cân bằng nhau.'
        },
        {
          id: 'm8b5-s3-q2',
          question: 'Một hình tứ diện đều có tất cả các cạnh đều bằng $4\\text{ cm}$ thì có tổng cộng bao nhiêu mặt tam giác đều?',
          options: ['A. $3$', 'B. $4$', 'C. $5$', 'D. $6$'],
          correctIndex: 1,
          explanation: 'Gồm $1$ mặt đáy + $3$ mặt bên đều là tam giác đều $= 4$ mặt.'
        }
      ],
      miniEssay: {
        id: 'm8b5-s3-e1',
        question: 'Tại sao một hình chóp tứ giác đều có cạnh đáy $a = 10\\text{ cm}$ KHÔNG thể có trung đoạn $d = 4\\text{ cm}$?',
        hint: 'Trong tam giác vuông $SOI$, cạnh huyền $d$ bắt buộc phải lớn hơn cạnh góc vuông $OI = a/2 = 5\\text{ cm}$!',
        rubricChecklist: ['Tính $OI = a/2 = 5\\text{ cm}$.', 'Chỉ ra $d = 4 < 5$ vô lí (hoặc $2$ cạnh bên cộng lại không đủ khép mặt bên).'],
        sampleAnswer: 'Khoảng cách từ tâm đáy đến trung điểm cạnh đáy là $OI = \\frac{a}{2} = 5\\text{ cm}$. Trong tam giác vuông $SOI$ vuông tại $O$, trung đoạn $d = SI$ là cạnh huyền nên bắt buộc $d > OI = 5\\text{ cm}$. Do đó $d = 4\\text{ cm}$ không thể dựng được hình chóp!'
      }
    }
  ],

  'math-8-b6': [
    {
      stepTitle: '1. Phương trình Bậc nhất Một ẩn $ax + b = 0$ & Giải toán lập PT',
      stepType: 'concept',
      quickIntuition:
        'Phương trình bậc nhất $ax + b = 0$ ($a \\neq 0$) giống một chiếc cân thăng bằng: chuyển số hạng qua dấu "=" thì đổi dấu, rồi chia hai vế cho hệ số $a$ để tìm ra duy nhất $x = -\\frac{b}{a}$.',
      stepByStepNotes: [
        'Bước 1: Quy đồng khử mẫu nếu có mẫu số (nhớ phân biệt mẫu là số với mẫu chứa ẩn!).',
        'Bước 2: Chuyển tất cả hạng tử chứa $x$ sang vế trái, số tự do sang vế phải (nhớ đổi dấu).',
        'Bước 3 (Lập phương trình từ bài toán thực tế): Chọn ẩn kèm đơn vị & điều kiện $\\to$ Biểu diễn các đại lượng theo ẩn $\\to$ Lập PT $\\to$ Giải và đối chiếu điều kiện!'
      ],
      conceptSection:
        '• **Dạng chuẩn**: $ax + b = 0$ ($a \\neq 0$) luôn có nghiệm duy nhất $x = -\\frac{b}{a}$.\n• **Hai quy tắc biến đổi tương đương**: Cộng/trừ cùng một số vào hai vế; Nhân/chia hai vế với cùng một số **khác $0$**.',
      formulaSection: {
        primaryFormula: 'ax + b = 0 \\ (a \\neq 0) \\iff x = -\\frac{b}{a}',
        secondaryFormulas: ['S = v \\cdot t \\implies t = \\frac{S}{v}'],
        variablesNote: '• Với bài toán chuyển động hay năng suất, kẻ bảng $3$ cột ($S - v - t$) giúp lập phương trình không bao giờ sai!'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Gặp phương trình $\\frac{x - 1}{2} - \\frac{x + 3}{3} = 1$, học sinh hay quên nhân số $1$ bên vế phải với $6$, và quên đổi dấu $+3$ thành $-3$ khi bỏ dấu trừ trước phân số thứ hai!',
      teacherExplanation: 'Khi khử mẫu phương trình, đóng ngoặc tất cả các tử thức trước khi ghép lại để không bị sai dấu!',
      workedExample: {
        problem: 'Giải phương trình $\\frac{2x - 1}{3} - \\frac{x + 2}{2} = 1$.',
        steps: [
          'Quy đồng mẫu chung $6$ hai vế: $\\frac{2(2x - 1) - 3(x + 2)}{6} = \\frac{6}{6}$.',
          'Khử mẫu: $4x - 2 - 3x - 6 = 6 \\iff x - 8 = 6 \\iff x = 14$.'
        ],
        answer: '$x = 14$.'
      },
      keyTakeaway: 'Chuyển vế đổi dấu; khử mẫu nhớ nhân đủ mọi số hạng và đặt ngoặc tử thức trước dấu trừ.',
      miniQuiz: [
        {
          id: 'm8b6-s1-q1',
          question: 'Nghiệm của phương trình $5x - 12 = 2x + 9$ là:',
          options: ['A. $x = 1$', 'B. $x = 7$', 'C. $x = -7$', 'D. $x = 3$'],
          correctIndex: 1,
          explanation: '$5x - 2x = 9 + 12 \\iff 3x = 21 \\iff x = 7$.'
        },
        {
          id: 'm8b6-s1-q2',
          question: 'Phương trình nào sau đây là phương trình bậc nhất một ẩn?',
          options: ['A. $0x + 3 = 0$', 'B. $x^2 - 4 = 0$', 'C. $-3x + 5 = 0$', 'D. $\\frac{2}{x} + 1 = 0$'],
          correctIndex: 2,
          explanation: 'Dạng $ax + b = 0$ với $a = -3 \\neq 0$.'
        }
      ],
      miniEssay: {
        id: 'm8b6-s1-e1',
        question: 'Một người đi xe máy từ A đến B với vận tốc $40\\text{ km/h}$, lúc về đi với vận tốc $50\\text{ km/h}$. Tổng thời gian cả đi lẫn về là $4\\text{ giờ } 30\\text{ phút}$. Tính quãng đường AB.',
        hint: 'Đổi $4\\text{h } 30\\text{p} = 4{,}5\\text{ giờ}$. Gọi quãng đường $x$ (km), lập PT $\\frac{x}{40} + \\frac{x}{50} = 4{,}5$.',
        rubricChecklist: ['Đặt ẩn $x > 0$ và lập đúng PT $\\frac{x}{40} + \\frac{x}{50} = \\frac{9}{2}$.', 'Giải ra $x = 100\\text{ km}$.'],
        sampleAnswer: 'Gọi quãng đường AB là $x$ km ($x > 0$). Thời gian đi là $\\frac{x}{40}$ h, về là $\\frac{x}{50}$ h. Ta có $\\frac{x}{40} + \\frac{x}{50} = 4{,}5 \\iff \\frac{9x}{200} = \\frac{9}{2} \\implies x = 100$ (km, thỏa ĐK).'
      }
    },
    {
      stepTitle: '2. Hàm số Bậc nhất $y = ax + b$ ($a \\neq 0$) & Hệ số góc $a$',
      stepType: 'derivation',
      quickIntuition:
        'Đồ thị hàm số bậc nhất $y = ax + b$ là một **đường thẳng** không đi qua gốc (nếu $b \\neq 0$): hệ số $a$ quyết định **độ dốc (hệ số góc)** đường thẳng, còn $b$ là **điểm cắt trục đứng $Oy$** tại $(0; b)$!',
      stepByStepNotes: [
        'Bước 1: Xác định hệ số góc $a$ (đồng biến đi lên khi $a > 0$, nghịch biến đi xuống khi $a < 0$) và tung độ gốc $b$.',
        'Bước 2: Để vẽ đồ thị $y = ax + b$ ($a, b \\neq 0$), lấy đúng $2$ giao điểm với hai trục: $A(0; b)$ trên $Oy$ và $B(-\\frac{b}{a}; 0)$ trên $Ox$.',
        'Bước 3: Hai đường thẳng $y = ax + b$ và $y = a\'x + b\'$ **song song** $\\iff a = a\', b \\neq b\'$; **cắt nhau** $\\iff a \\neq a\'$.'
      ],
      conceptSection:
        '• **Vị trí tương đối 2 đường thẳng**:\n  - Song song: $a = a\'$ và $b \\neq b\'$.\n  - Trùng nhau: $a = a\'$ và $b = b\'$.\n  - Cắt nhau: $a \\neq a\'$ (cắt nhau trên trục tung $Oy$ khi thêm $b = b\'$!).',
      formulaSection: {
        primaryFormula: 'y = ax + b \\ (a \\neq 0): \\quad (d) // (d\') \\iff \\begin{cases} a = a\' \\\\ b \\neq b\' \\end{cases}',
        secondaryFormulas: ['(d) \\cap Oy = (0; b), \\qquad (d) \\cap Ox = \\left(-\\frac{b}{a}; 0\\right)'],
        variablesNote: '• $a$ gọi là **hệ số góc** của đường thẳng $y = ax + b$ (góc tạo với chiều dương trục $Ox$ là góc nhọn khi $a > 0$, góc tù khi $a < 0$).'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Quên điều kiện $b \\neq b\'$ khi tìm $m$ để hai đường thẳng song song! Nếu $a = a\'$ mà $b = b\'$ thì chúng TRÙNG nhau chứ không song song.',
      teacherExplanation: 'Hễ hỏi "song song" thì nhớ ngay cặp điều kiện đôi: $a = a\'$ VÀ $b \\neq b\'$!',
      workedExample: {
        problem: 'Tìm $m$ để đường thẳng $y = (m - 1)x + 3$ song song với đường thẳng $y = 2x - 5$.',
        steps: [
          'Điều kiện song song: $a = a\'$ và $b \\neq b\'$.',
          'Vì $3 \\neq -5$ đã thỏa sẵn, ta giải $m - 1 = 2 \\implies m = 3$.'
        ],
        answer: '$m = 3$.'
      },
      keyTakeaway: '$a$ là độ dốc (hệ số góc), $b$ là giao với $Oy$; song song $\\iff a=a\', b\\neq b\'$; cắt $\\iff a\\neq a\'$.',
      miniQuiz: [
        {
          id: 'm8b6-s2-q1',
          question: 'Đường thẳng $y = -3x + 6$ cắt trục hoành $Ox$ tại điểm có tọa độ:',
          options: ['A. $(0; 6)$', 'B. $(2; 0)$', 'C. $(-2; 0)$', 'D. $(6; 0)$'],
          correctIndex: 1,
          explanation: 'Cắt $Ox$ cho $y = 0 \\implies -3x + 6 = 0 \\implies x = 2$. Vậy điểm là $(2; 0)$.'
        },
        {
          id: 'm8b6-s2-q2',
          question: 'Hai đường thẳng $y = 2x + 1$ và $y = -x + 1$ có vị trí tương đối là:',
          options: ['A. Song song', 'B. Trùng nhau', 'C. Cắt nhau tại $(0; 1)$ trên $Oy$', 'D. Không giao nhau'],
          correctIndex: 2,
          explanation: 'Vì $a = 2 \\neq a\' = -1$ nên cắt nhau, lại có $b = b\' = 1$ nên cắt nhau đúng tại $(0; 1) \\in Oy$.'
        }
      ],
      miniEssay: {
        id: 'm8b6-s2-e1',
        question: 'Tìm $a, b$ biết đường thẳng $y = ax + b$ song song với $y = 3x - 2$ và đi qua điểm $M(1; 7)$.',
        hint: 'Song song $\\implies a = 3$ (với $b \\neq -2$), rồi thay $x = 1, y = 7$ tìm $b$.',
        rubricChecklist: ['Tìm đúng $a = 3$.', 'Thay $M(1; 7)$ ra $b = 4$ (khác $-2$, thỏa mãn).'],
        sampleAnswer: 'Vì đường thẳng song song với $y = 3x - 2$ nên $a = 3$ và $b \\neq -2$. Vì đường thẳng đi qua $M(1; 7)$ nên $7 = 3\\cdot 1 + b \\implies b = 4$ (thỏa $b \\neq -2$). Vậy $y = 3x + 4$.'
      }
    },
    {
      stepTitle: '3. Tìm Giao điểm Hai Đường thẳng & Ứng dụng Thực tiễn',
      stepType: 'example',
      quickIntuition:
        'Giao điểm của hai đường thẳng $y = ax + b$ và $y = a\'x + b\'$ là điểm chung duy nhất nằm trên cả hai đường — muốn tìm nó, chỉ việc cho hai vế phải BẰNG NHAU: $ax + b = a\'x + b\'$!',
      stepByStepNotes: [
        'Bước 1: Lập phương trình hoành độ giao điểm $ax + b = a\'x + b\'$.',
        'Bước 2: Giải ra hoành độ $x_0$, rồi thay vào một trong hai hàm số để tính tung độ $y_0$.',
        'Bước 3: Trong thực tế (cước taxi, tiền điện, tiết kiệm): $a$ là đơn giá tăng thêm mỗi đơn vị, còn $b$ là phí mở cửa / tiền vốn ban đầu!'
      ],
      conceptSection:
        '• **Bài toán cước phí / chuyển động**: Hàm chi phí $y = ax + b$ có $b$ là giá trị tại thời điểm $x = 0$ (giá mở cửa) và $a$ là tốc độ tăng mỗi km hoặc mỗi tháng.\n• **Điểm hòa vốn (giao điểm)**: Thời điểm/quãng đường mà hai gói cước tốn cùng một số tiền.',
      formulaSection: {
        primaryFormula: 'a x + b = a\' x + b\' \\implies x_0 = \\frac{b\' - b}{a - a\'} \\quad (a \\neq a\')',
        secondaryFormulas: ['S_{\\triangle OAB} = \\frac{1}{2} |OA| \\cdot |OB| = \\frac{1}{2} |b| \\cdot \\left|\\frac{b}{a}\\right|'],
        variablesNote: '• $S_{\\triangle OAB}$ là diện tích tam giác tạo bởi đường thẳng với hai trục tọa độ $Ox, Oy$.'
      },
      deepDiveSection:
        '• **Mẹo hay**: Nếu bài yêu cầu chứng minh 3 đường thẳng đồng quy, chỉ cần tìm giao điểm $I(x_0; y_0)$ của 2 đường đầu rồi thay $(x_0; y_0)$ vào kiểm tra có thỏa đường thứ 3 hay không!',
      teacherExplanation: 'Tìm giao điểm 2 đường thẳng $\\to$ cho 2 hàm số bằng nhau $\\to$ giải $x_0$ $\\to$ thế tìm $y_0$!',
      workedExample: {
        problem: 'Tìm tọa độ giao điểm của $(d_1): y = 2x - 1$ và $(d_2): y = -x + 5$.',
        steps: [
          'Phương trình hoành độ giao điểm: $2x - 1 = -x + 5 \\iff 3x = 6 \\iff x = 2$.',
          'Thay $x = 2$ vào $(d_1)$: $y = 2\\cdot 2 - 1 = 3$.'
        ],
        answer: 'Giao điểm $I(2; 3)$.'
      },
      keyTakeaway: 'Cho $ax + b = a\'x + b\'$ tìm hoành độ giao điểm $x_0$, thế lại tính $y_0$.',
      miniQuiz: [
        {
          id: 'm8b6-s3-q1',
          question: 'Giao điểm của hai đường thẳng $y = x + 3$ và $y = 3x - 1$ là điểm:',
          options: ['A. $(2; 5)$', 'B. $(1; 4)$', 'C. $(2; 1)$', 'D. $(-2; 1)$'],
          correctIndex: 0,
          explanation: '$x + 3 = 3x - 1 \\implies 2x = 4 \\implies x = 2 \\implies y = 5$.'
        },
        {
          id: 'm8b6-s3-q2',
          question: 'Giá mở cửa taxi là $12\\,000$ đồng và mỗi km tính thêm $15\\,000$ đồng. Hàm số tính tiền $y$ (nghìn đồng) theo $x$ km là:',
          options: ['A. $y = 12x + 15$', 'B. $y = 15x + 12$', 'C. $y = 27x$', 'D. $y = 15x - 12$'],
          correctIndex: 1,
          explanation: 'Phí cố định $b = 12$ (nghìn), đơn giá biến thiên $a = 15$ (nghìn/km) $\\implies y = 15x + 12$.'
        }
      ],
      miniEssay: {
        id: 'm8b6-s3-e1',
        question: 'Tính diện tích tam giác tạo bởi đường thẳng $y = 2x - 4$ với hai trục tọa độ $Ox$ và $Oy$.',
        hint: 'Tìm giao với $Ox$ là $A(2; 0)$ ($OA = 2$) và với $Oy$ là $B(0; -4)$ ($OB = 4$).',
        rubricChecklist: ['Tìm đúng $OA = 2$ và $OB = |-4| = 4$.', 'Tính $S = \\frac{1}{2}\\cdot 2\\cdot 4 = 4$ (đvdt).'],
        sampleAnswer: 'Đường thẳng cắt $Ox$ tại $A(2; 0) \\implies OA = 2$ và cắt $Oy$ tại $B(0; -4) \\implies OB = 4$. Tam giác $OAB$ vuông tại $O$ có diện tích $S = \\frac{1}{2} OA \\cdot OB = \\frac{1}{2} \\cdot 2 \\cdot 4 = 4$ (đơn vị diện tích).'
      }
    }
  ],

  'math-8-b7': [
    {
      stepTitle: '1. Phân loại Dữ liệu & Lựa chọn Biểu đồ Trực quan',
      stepType: 'concept',
      quickIntuition:
        'Dữ liệu thu thập chia làm $2$ nhóm: **Dữ liệu số (định lượng)** đo đếm được bằng con số và **Dữ liệu phi số (định tính)** là chữ/nhãn phân loại. Chọn đúng biểu đồ giúp nhìn ra ngay câu trả lời từ bảng số liệu!',
      stepByStepNotes: [
        'Bước 1: Kiểm tra tính hợp lí của dữ liệu (ví dụ tổng % không vượt $100\\%$, số học sinh không thể âm hay lẻ $3{,}5$ bạn!).',
        'Bước 2: Chọn biểu đồ đúng mục tiêu: Cột/Cột kép (so sánh số lượng), Đoạn thẳng (xu hướng thời gian), Quạt tròn (tỉ trọng % tổng thể).',
        'Bước 3: Đọc kĩ chú giải, đơn vị và tỉ lệ trục trước khi tính hiệu hay phần trăm thay đổi.'
      ],
      conceptSection:
        '• **Dữ liệu định lượng**: Chiều cao ($\\text{cm}$), điểm số, doanh thu — tính được trung bình cộng.\n• **Dữ liệu định tính**: Sở thích, xếp loại A/B/C, quê quán — sắp xếp theo thứ tự hoặc đếm tần số.',
      formulaSection: {
        primaryFormula: '\\%\\,\\text{chênh lệch} = \\frac{\\text{Mới} - \\text{Cũ}}{\\text{Cũ}} \\cdot 100\\%',
        secondaryFormulas: ['\\overline{x} = \\frac{1}{n}\\sum_{i=1}^n x_i'],
        variablesNote: '• Luôn chia cho **giá trị gốc (Cũ)** ở mẫu khi tính phần trăm tăng/giảm!'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Giá cổ phiếu tăng $20\\%$ rồi giảm $20\\%$ KHÔNG quay về giá cũ! Thử với $100$: tăng $20\\%$ thành $120$, giảm $20\\%$ của $120$ mất $24$ còn $96$!',
      teacherExplanation: 'Khi kiểm tra bảng dữ liệu có điểm bất thường hay không, soi ngay dấu âm, số thập phân cho người/vật nguyên, và tổng tỉ lệ %!',
      workedExample: {
        problem: 'Số học sinh giỏi của lớp 8A kì I là $16$ bạn, kì II tăng lên $20$ bạn. Hỏi số học sinh giỏi tăng bao nhiêu phần trăm?',
        steps: [
          'Số lượng tăng thêm: $20 - 16 = 4$ bạn.',
          'Tỉ lệ phần trăm tăng so với kì I: $\\frac{4}{16} \\cdot 100\\% = 25\\%$.'
        ],
        answer: 'Tăng $25\\%$.'
      },
      keyTakeaway: 'Phân biệt dữ liệu số – phi số; chọn biểu đồ theo mục đích (Cột – Đoạn thẳng – Quạt tròn).',
      miniQuiz: [
        {
          id: 'm8b7-s1-q1',
          question: 'Dữ liệu nào sau đây là dữ liệu số (định lượng)?',
          options: ['A. Tên các môn học yêu thích', 'B. Xếp loại hạnh kiểm Tốt, Khá', 'C. Cân nặng (kg) của học sinh lớp 8', 'D. Phương tiện đi học (xe đạp, đi bộ)'],
          correctIndex: 2,
          explanation: 'Cân nặng đo bằng số thực hiện được phép cộng, tính trung bình.'
        },
        {
          id: 'm8b7-s1-q2',
          question: 'Một áo giá $200\\,000$ đồng được giảm giá $15\\%$. Giá sau khi giảm là:',
          options: ['A. $185\\,000$ đ', 'B. $170\\,000$ đ', 'C. $30\\,000$ đ', 'D. $160\\,000$ đ'],
          correctIndex: 1,
          explanation: '$200\\,000 \\cdot (1 - 0{,}15) = 170\\,000$ đồng.'
        }
      ],
      miniEssay: {
        id: 'm8b7-s1-e1',
        question: 'Bảng thống kê tỉ lệ phương tiện đến trường của học sinh ghi: Đi bộ $30\\%$, Xe đạp $45\\%$, Xe buýt $20\\%$, Bố mẹ đưa $15\\%$. Chỉ ra điểm vô lí trong bảng trên.',
        hint: 'Cộng cả bốn tỉ lệ phần trăm lại xem có bằng $100\\%$ không.',
        rubricChecklist: ['Tính tổng $30 + 45 + 20 + 15 = 110\\%$.', 'Kết luận vô lí vì tổng vượt quá $100\\%$ (trừ phi một học sinh chọn nhiều phương tiện).'],
        sampleAnswer: 'Tổng tỉ lệ các thành phần là $30\\% + 45\\% + 20\\% + 15\\% = 110\\% > 100\\%$, nên dữ liệu thống kê không hợp lí nếu mỗi học sinh chỉ chọn một phương tiện chính.'
      }
    },
    {
      stepTitle: '2. Xác suất Lí thuyết vs Xác suất Thực nghiệm & Ước lượng',
      stepType: 'derivation',
      quickIntuition:
        '**Xác suất lí thuyết $P(A)$** tính trước bằng công thức trên giấy $\\frac{n(A)}{n(\\Omega)}$, còn **Xác suất thực nghiệm** đo sau khi thử nghiệm thật $N$ lần $\\frac{k}{N}$. Khi $N$ đủ lớn, ta dùng xác suất thực nghiệm để **ước lượng ngược** xác suất lí thuyết của những sự kiện không đếm trước được (như tỉ lệ hạt nảy mầm)!',
      stepByStepNotes: [
        'Bước 1: Đếm không gian mẫu $n(\\Omega)$ khi thực hiện phép thử (lập bảng hoặc sơ đồ cây cho $2$ lần tung/rút).',
        'Bước 2: Tính xác suất lí thuyết $P(A) = \\frac{n(A)}{n(\\Omega)}$.',
        'Bước 3: Áp dụng ước lượng: Số lần xảy ra kì vọng $\\approx N \\cdot P_{\\text{ước lượng}}$.'
      ],
      conceptSection:
        '• **Sơ đồ cây 2 bước**: Tung 2 đồng xu có $2 \\times 2 = 4$ kết quả đồng khả năng: $\\{NN, NS, SN, SS\\}$.\n• **Mối liên hệ**: Với $N$ lớn, $\\frac{k}{N} \\approx P(A)$ — nền tảng của thống kê y học, dự báo thời tiết và kiểm định chất lượng.',
      formulaSection: {
        primaryFormula: 'P_{\\text{lí thuyết}}(A) = \\frac{n(A)}{n(\\Omega)} \\approx \\frac{k}{N} = P_{\\text{thực nghiệm}}',
        secondaryFormulas: ['\\text{Số cá thể ước lượng } \\approx M \\cdot \\frac{k}{N}'],
        variablesNote: '• Khi gieo $2$ con xúc xắc, tổng số kết quả đồng khả năng là $6 \\times 6 = 36$ kết quả!'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Tung $2$ đồng xu, hỏi xác suất ra "1 Ngửa, 1 Sấp": nhiều bạn đếm 3 khả năng (2 Ngửa, 1N-1S, 2 Sấp) rồi ra $\\frac{1}{3}$ (SAI!). Phải tách rõ $(N, S)$ và $(S, N)$ nên đáp án đúng là $\\frac{2}{4} = \\frac{1}{2}$!',
      teacherExplanation: 'Tung $2$ đồng xu hay $2$ xúc xắc, luôn phân biệt thứ tự đồng $1$ và đồng $2$ để các kết quả thật sự ĐỒNG KHẢ NĂNG!',
      workedExample: {
        problem: 'Gieo một con xúc xắc cân đối $2$ lần liên tiếp. Tính xác suất để tổng số chấm của $2$ lần bằng $7$.',
        steps: [
          'Tổng số kết quả có thể: $6 \\times 6 = 36$.',
          'Các cặp có tổng bằng $7$: $(1;6), (2;5), (3;4), (4;3), (5;2), (6;1)$ ($6$ cặp).',
          'Xác suất: $P = \\frac{6}{36} = \\frac{1}{6}$.'
        ],
        answer: '$\\frac{1}{6}$.'
      },
      keyTakeaway: 'Phân biệt đồng 1 – đồng 2 ($4$ kết quả cho $2$ xu, $36$ cho $2$ xúc xắc); $N$ lớn $\\implies k/N \\approx P(A)$.',
      miniQuiz: [
        {
          id: 'm8b7-s2-q1',
          question: 'Tung hai đồng xu cân đối một lần. Xác suất để cả hai đồng đều xuất hiện mặt Ngửa là:',
          options: ['A. $\\frac{1}{2}$', 'B. $\\frac{1}{3}$', 'C. $\\frac{1}{4}$', 'D. $\\frac{3}{4}$'],
          correctIndex: 2,
          explanation: 'Trong $4$ kết quả $(NN, NS, SN, SS)$, chỉ có $1$ kết quả $NN \\implies \\frac{1}{4}$.'
        },
        {
          id: 'm8b7-s2-q2',
          question: 'Thử nghiệm $200$ hạt giống thấy $170$ hạt nảy mầm. Tỉ lệ nảy mầm thực nghiệm là:',
          options: ['A. $85\\%$', 'B. $80\\%$', 'C. $15\\%$', 'D. $75\\%$'],
          correctIndex: 0,
          explanation: '$\\frac{170}{200} = 0{,}85 = 85\\%$.'
        }
      ],
      miniEssay: {
        id: 'm8b7-s2-e1',
        question: 'Gieo đồng thời $2$ đồng xu cân đối. Tính xác suất để có ít nhất $1$ đồng xuất hiện mặt Sấp.',
        hint: 'Các kết quả: $NN, NS, SN, SS$. Có $3$ kết quả có ít nhất $1$ Sấp (hoặc dùng biến cố đối $1 - P(NN)$).',
        rubricChecklist: ['Liệt kê đủ $4$ kết quả đồng khả năng.', 'Tính đúng $P = \\frac{3}{4}$.'],
        sampleAnswer: 'Không gian mẫu gồm $4$ kết quả đồng khả năng: $\\{NN; NS; SN; SS\\}$. Có $3$ kết quả có ít nhất $1$ mặt Sấp là $NS, SN, SS$. Vậy xác suất là $P = \\frac{3}{4}$.'
      }
    },
    {
      stepTitle: '3. Thực hành Phân tích Bảng số liệu & Dự báo Xác suất',
      stepType: 'example',
      quickIntuition:
        'Kết hợp Đọc biểu đồ với Tính xác suất: nhiều bài toán thực tế cho bảng thống kê số học sinh đạt giải, rồi hỏi xác suất chọn ngẫu nhiên $1$ bạn trúng điều kiện nào đó — tỉ lệ trên biểu đồ chính là **xác suất**!',
      stepByStepNotes: [
        'Bước 1: Cộng tổng tất cả các cột hoặc hàng trên bảng thống kê để tìm mẫu số $n(\\Omega)$.',
        'Bước 2: Lọc ra đúng các nhóm thỏa điều kiện của biến cố để tìm tử số $n(A)$.',
        'Bước 3: Đưa ra nhận xét và quyết định dựa trên số liệu so sánh.'
      ],
      conceptSection:
        '• **Liên kết Thống kê – Xác suất**: Tần suất tương đối $\\frac{n_i}{N}$ của một nhóm trong bảng thống kê chính là xác suất chọn ngẫu nhiên được một phần tử thuộc nhóm đó.',
      formulaSection: {
        primaryFormula: 'P(\\text{nhóm } i) = f_i = \\frac{n_i}{N}',
        secondaryFormulas: ['\\sum f_i = 1 = 100\\%'],
        variablesNote: '• $f_i$ gọi là tần suất tương đối của giá trị/nhóm thứ $i$.'
      },
      deepDiveSection:
        '• **Cạm bẫy đọc bảng hai chiều**: Chú ý đề hỏi "chọn trong TOÀN BỘ học sinh" ($N$) hay "chọn trong RIÊNG nhóm học sinh nam"!',
      teacherExplanation: 'Đọc thật kỹ mẫu số là TOÀN BỘ mẫu hay chỉ một NHÓM CON được nêu ở câu hỏi!',
      workedExample: {
        problem: 'Lớp 8B có $12$ bạn thích Toán, $10$ bạn thích Văn, $18$ bạn thích Tiếng Anh (mỗi bạn chọn 1 môn). Chọn ngẫu nhiên $1$ bạn. Tính xác suất bạn đó thích Toán hoặc Tiếng Anh.',
        steps: [
          'Tổng số học sinh lớp 8B: $12 + 10 + 18 = 40$ bạn.',
          'Số bạn thích Toán hoặc Tiếng Anh: $12 + 18 = 30$ bạn.',
          'Xác suất: $P = \\frac{30}{40} = \\frac{3}{4} = 75\\%$.'
        ],
        answer: '$\\frac{3}{4}$ ($75\\%$).'
      },
      keyTakeaway: 'Tần suất trong bảng thống kê là xác suất chọn ngẫu nhiên từ tập dữ liệu đó.',
      miniQuiz: [
        {
          id: 'm8b7-s3-q1',
          question: 'Khảo sát $50$ xe máy qua trạm: $20$ xe màu đỏ, $15$ xe màu đen, còn lại màu trắng. Xác suất chiếc xe tiếp theo đi qua có màu trắng ước lượng là:',
          options: ['A. $0{,}2$', 'B. $0{,}3$', 'C. $0{,}4$', 'D. $0{,}35$'],
          correctIndex: 1,
          explanation: 'Số xe trắng là $50 - 20 - 15 = 15 \\implies \\frac{15}{50} = 0{,}3$.'
        },
        {
          id: 'm8b7-s3-q2',
          question: 'Gieo một xúc xắc cân đối $100$ lần thấy mặt chẵn xuất hiện $54$ lần. Xác suất thực nghiệm và xác suất lí thuyết của biến cố ra mặt chẵn lần lượt là:',
          options: ['A. $0{,}54$ và $0{,}5$', 'B. $0{,}5$ và $0{,}54$', 'C. $0{,}46$ và $0{,}5$', 'D. $0{,}54$ và $0{,}167$'],
          correctIndex: 0,
          explanation: 'Thực nghiệm $\\frac{54}{100} = 0{,}54$; lí thuyết $\\frac{3}{6} = 0{,}5$.'
        }
      ],
      miniEssay: {
        id: 'm8b7-s3-e1',
        question: 'Trong hộp có $30$ thẻ đánh số $1$ đến $30$. Rút ngẫu nhiên $1$ thẻ. Tính xác suất rút được số vừa chia hết cho $2$ vừa chia hết cho $3$.',
        hint: 'Chia hết cho cả $2$ và $3$ tức chia hết cho $6$: $\\{6; 12; 18; 24; 30\\}$.',
        rubricChecklist: ['Tìm đúng $5$ số chia hết cho $6$.', 'Tính $P = \\frac{5}{30} = \\frac{1}{6}$.'],
        sampleAnswer: 'Các số từ $1$ đến $30$ chia hết cho cả $2$ và $3$ (tức chia hết cho $6$) là $\\{6; 12; 18; 24; 30\\}$ ($5$ số). Xác suất cần tìm là $P = \\frac{5}{30} = \\frac{1}{6}$.'
      }
    }
  ],

  'math-8-b8': [
    {
      stepTitle: '1. Phân tích bằng Đặt Nhân tử chung & Dùng Hằng đẳng thức',
      stepType: 'concept',
      quickIntuition:
        'Rút nhân tử chung giống như tìm "món đồ giống nhau" mà mọi số hạng đều có để lôi ra ngoài dấu ngoặc! Xong bước này mới kiểm tra xem bên trong có khớp $7$ hằng đẳng thức quen thuộc không.',
      stepByStepNotes: [
        'Bước 1: Tìm ƯCLN của các hệ số nguyên và lấy lũy thừa nhỏ nhất của từng biến xuất hiện ở TẤT CẢ hạng tử.',
        'Bước 2: Nếu thấy hai ngoặc ngược dấu $(x - y)$ và $(y - x)$, đặt dấu trừ đổi chiều một ngoặc.',
        'Bước 3: Áp dụng $A^2 - B^2 = (A-B)(A+B)$, $A^2 \\pm 2AB + B^2 = (A\\pm B)^2$, hoặc $A^3 \\pm B^3$.'
      ],
      conceptSection:
        '• **Dạng $A^2 - B^2$ mở rộng**: $(2x + 1)^2 - (x - 3)^2 = [(2x+1)-(x-3)][(2x+1)+(x-3)] = (x+4)(3x-2)$.\n• **Chú ý hằng số $1$**: Khi rút hết cả một hạng tử ra làm nhân tử chung, trong ngoặc vẫn còn lại số $1$ (ví dụ $5x^2 + 5x = 5x(x + 1)$)!',
      formulaSection: {
        primaryFormula: 'AB + AC = A(B + C), \\qquad A^2 - B^2 = (A - B)(A + B)',
        secondaryFormulas: ['(A - B) = -(B - A), \\qquad (A - B)^2 = (B - A)^2'],
        variablesNote: '• Bậc $2$ lũy thừa chẵn $(B - A)^2 = (A - B)^2$ nên được đổi chiều thoải mái mà KHÔNG cần thêm dấu trừ!'
      },
      deepDiveSection:
        '• **Lỗi hay gặp**: Phân tích $(x - 2)^2 - 9$ dừng lại hoặc ghi $(x - 2 - 9)(x - 2 + 9)$ (quên lấy $\\sqrt{9} = 3$!). Đáp án đúng phải là $(x - 5)(x + 1)$.',
      teacherExplanation: 'Với bình phương $(a - b)^2 = (b - a)^2$, đổi chiều trong ngoặc thoải mái KHÔNG đổi dấu ngoài ngoặc!',
      workedExample: {
        problem: 'Phân tích $P = 3x^3 - 12x$ thành nhân tử.',
        steps: [
          'Đặt $3x$ làm nhân tử chung: $P = 3x(x^2 - 4)$.',
          'Dùng hiệu hai bình phương: $P = 3x(x - 2)(x + 2)$.'
        ],
        answer: '$3x(x - 2)(x + 2)$.'
      },
      keyTakeaway: 'Đặt nhân tử chung triệt để trước khi áp dụng hằng đẳng thức; $(a-b)^2 = (b-a)^2$.',
      miniQuiz: [
        {
          id: 'm8b8-s1-q1',
          question: 'Phân tích $5x^2(x - y) - 15x(y - x)$ thành nhân tử ta được:',
          options: ['A. $5x(x - y)(x - 3)$', 'B. $5x(x - y)(x + 3)$', 'C. $5x(y - x)(x + 3)$', 'D. $5x^2(x - y)$'],
          correctIndex: 1,
          explanation: 'Đổi $-15x(y-x) = +15x(x-y)$, đặt $5x(x-y)$ chung được $5x(x-y)(x+3)$.'
        },
        {
          id: 'm8b8-s1-q2',
          question: 'Phân tích $(x + 1)^2 - 16$ thành nhân tử bằng:',
          options: ['A. $(x - 15)(x + 17)$', 'B. $(x - 3)(x + 5)$', 'C. $(x - 4)(x + 4)$', 'D. $(x - 3)^2$'],
          correctIndex: 1,
          explanation: '$(x + 1 - 4)(x + 1 + 4) = (x - 3)(x + 5)$.'
        }
      ],
      miniEssay: {
        id: 'm8b8-s1-e1',
        question: 'Tìm $x$ biết $(2x - 1)^2 - (x + 3)^2 = 0$.',
        hint: 'Dùng $A^2 - B^2 = (A - B)(A + B) = 0$.',
        rubricChecklist: ['Phân tích được $(x - 4)(3x + 2) = 0$.', 'Kết luận $x = 4$ hoặc $x = -\\frac{2}{3}$.'],
        sampleAnswer: 'Ta có $[(2x - 1) - (x + 3)][(2x - 1) + (x + 3)] = 0 \\iff (x - 4)(3x + 2) = 0 \\implies x = 4$ hoặc $x = -\\frac{2}{3}$.'
      }
    },
    {
      stepTitle: '2. Phương pháp Nhóm hạng tử $(2 + 2)$ & $(3 + 1)$',
      stepType: 'derivation',
      quickIntuition:
        'Khi $4$ hạng tử không có chung nhau cái gì cả, hãy "bắt cặp" từng $2$ bạn một (nhóm $2 + 2$) hoặc gom $3$ bạn tạo hằng đẳng thức (nhóm $3 + 1$) để làm lộ ra nhân tử chung ẩn giấu!',
      stepByStepNotes: [
        'Bước 1: Thử nhóm $2 + 2$ theo hệ số tỉ lệ giống nhau (ví dụ $x^2 - 2x + xy - 2y$ có tỉ lệ $1 : -2$ ở cả hai cặp).',
        'Bước 2: Nếu đặt dấu trừ trước ngoặc khi nhóm, ĐỔI DẤU mọi hạng tử đưa vào trong ngoặc đó!',
        'Bước 3: Nếu thấy $x^2, y^2$ và $2xy$ đứng rải rác, gom $3$ hạng tử đó lại (nhóm $3 + 1$) để thành $(x \\pm y)^2 - z^2$.'
      ],
      conceptSection:
        '• **Chiến thuật nhận diện $3 + 1$**: Luôn tìm số hạng chéo $2xy$ — nó sẽ chỉ điểm $2$ bình phương đi chung bộ với nó!\n• Sau khi nhóm xong bắt buộc các nhóm phải tạo ra **cùng một nhân tử chung** hoặc **hiệu 2 bình phương**.',
      formulaSection: {
        primaryFormula: 'ax + ay + bx + by = (a + b)(x + y)',
        secondaryFormulas: ['x^2 + 2xy + y^2 - z^2 = (x + y - z)(x + y + z)'],
        variablesNote: '• Nếu nhóm thử cách 1 không ra nhân tử chung, lập tức đổi cặp ghép cách 2!'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Gặp $x^2 - y^2 - 2y - 1$ mà viết $x^2 - (y^2 - 2y - 1)$ là SAI! Đặt dấu trừ ngoài ngoặc phải đổi hết dấu bên trong thành $x^2 - (y^2 + 2y + 1) = x^2 - (y + 1)^2$.',
      teacherExplanation: 'Đặt dấu trừ trước ngoặc nhóm hạng tử thì nhớ câu: "Bên trong ngoặc phải đổi dấu TẤT CẢ"!',
      workedExample: {
        problem: 'Phân tích $B = 25 - x^2 + 4xy - 4y^2$ thành nhân tử.',
        steps: [
          'Số hạng $4xy$ nối $x^2$ và $4y^2$. Nhóm $3$ hạng tử cuối đặt dấu trừ ra trước: $B = 25 - (x^2 - 4xy + 4y^2)$.',
          'Thu gọn: $B = 5^2 - (x - 2y)^2 = (5 - x + 2y)(5 + x - 2y)$.'
        ],
        answer: '$(5 - x + 2y)(5 + x - 2y)$.'
      },
      keyTakeaway: 'Tích $2xy$ chỉ điểm bộ nhóm $3+1$; đặt ngoặc sau dấu trừ phải đổi dấu mọi hạng tử trong ngoặc.',
      miniQuiz: [
        {
          id: 'm8b8-s2-q1',
          question: 'Phân tích $x^2 - 3x + xy - 3y$ thành nhân tử ta được:',
          options: ['A. $(x - 3)(x - y)$', 'B. $(x - 3)(x + y)$', 'C. $(x + 3)(x + y)$', 'D. $(x + 3)(x - y)$'],
          correctIndex: 1,
          explanation: '$x(x - 3) + y(x - 3) = (x - 3)(x + y)$.'
        },
        {
          id: 'm8b8-s2-q2',
          question: 'Phân tích $x^2 + 6x + 9 - y^2$ thành nhân tử là:',
          options: ['A. $(x + 3 - y)(x + 3 + y)$', 'B. $(x - 3 - y)(x - 3 + y)$', 'C. $(x + 3 - y)^2$', 'D. $(x + 9 - y)(x + 9 + y)$'],
          correctIndex: 0,
          explanation: '$(x + 3)^2 - y^2 = (x + 3 - y)(x + 3 + y)$.'
        }
      ],
      miniEssay: {
        id: 'm8b8-s2-e1',
        question: 'Phân tích đa thức $C = x^3 - x^2 - 4x + 4$ thành nhân tử.',
        hint: 'Nhóm $(x^3 - x^2) - (4x - 4) = x^2(x - 1) - 4(x - 1)$.',
        rubricChecklist: ['Nhóm đúng ra $(x - 1)(x^2 - 4)$.', 'Phân tích tiếp ra $(x - 1)(x - 2)(x + 2)$.'],
        sampleAnswer: 'Ta có $C = (x^3 - x^2) - (4x - 4) = x^2(x - 1) - 4(x - 1) = (x - 1)(x^2 - 4) = (x - 1)(x - 2)(x + 2)$.'
      }
    },
    {
      stepTitle: '3. Kỹ thuật Tách Hạng tử cho Tam thức bậc hai $ax^2 + bx + c$',
      stepType: 'example',
      quickIntuition:
        'Với tam thức $x^2 + bx + c$ (không phải bình phương đủ), bí quyết là tách hạng tử giữa $bx$ thành $px + qx$ sao cho **$p + q = b$** và **$p\\cdot q = c$**! Khi có thêm hệ số $a$ phía trước, cần $p\\cdot q = a\\cdot c$.',
      stepByStepNotes: [
        'Bước 1: Tính tích $a\\cdot c$ rồi phân tích thành các cặp thừa số $(p, q)$.',
        'Bước 2: Chọn đúng cặp có tổng $p + q = b$.',
        'Bước 3: Tách $bx = px + qx$ rồi dùng phương pháp nhóm $(2 + 2)$ như thường!'
      ],
      conceptSection:
        '• **Kỹ thuật thêm bớt (nâng cao)**: Gặp $x^4 + 4$, thêm bớt $4x^2$ để được $(x^2 + 2)^2 - (2x)^2 = (x^2 - 2x + 2)(x^2 + 2x + 2)$.\n• **Nghiệm hữu tỉ**: Nếu $P(k) = 0$ thì chắc chắn $P(x)$ chứa nhân tử $(x - k)$!',
      formulaSection: {
        primaryFormula: 'ax^2 + bx + c: \\quad \\text{Tìm } p + q = b,\\ p \\cdot q = a \\cdot c',
        secondaryFormulas: ['x^2 + Sx + P = (x + p)(x + q) \\quad (p+q=S,\\ pq=P)'],
        variablesNote: '• Luôn kiểm tra ngược lại bằng phép nhân nhẩm xem có khớp lại $ax^2 + bx + c$ không!'
      },
      deepDiveSection:
        '• **Mẹo giải nhanh**: Gặp $x^2 - 7x + 12$, thấy $12 = (-3)\\cdot(-4)$ và $(-3) + (-4) = -7 \\implies$ viết ngay $(x - 3)(x - 4)$!',
      teacherExplanation: 'Nhẩm hai số có tổng $= b$ và tích $= a\\cdot c$ — làm $5$ bài là thành phản xạ trong $5$ giây!',
      workedExample: {
        problem: 'Phân tích $2x^2 + 7x + 3$ thành nhân tử.',
        steps: [
          'Tính $a\\cdot c = 2 \\cdot 3 = 6$. Cần tìm $p + q = 7$ và $p\\cdot q = 6 \\implies p = 6, q = 1$.',
          'Tách $7x = 6x + x$: $2x^2 + 6x + x + 3 = 2x(x + 3) + (x + 3) = (x + 3)(2x + 1)$.'
        ],
        answer: '$(x + 3)(2x + 1)$.'
      },
      keyTakeaway: 'Tam thức $ax^2 + bx + c$ tách $bx = px + qx$ với $p + q = b$ và $p\\cdot q = a\\cdot c$.',
      miniQuiz: [
        {
          id: 'm8b8-s3-q1',
          question: 'Phân tích đa thức $x^2 - 8x + 15$ thành nhân tử ta được:',
          options: ['A. $(x - 3)(x + 5)$', 'B. $(x - 3)(x - 5)$', 'C. $(x + 3)(x + 5)$', 'D. $(x - 1)(x - 15)$'],
          correctIndex: 1,
          explanation: '$(-3) + (-5) = -8$ và $(-3)(-5) = 15 \\implies (x - 3)(x - 5)$.'
        },
        {
          id: 'm8b8-s3-q2',
          question: 'Để tách $3x^2 - 5x - 2$ thành $3x^2 + px + qx - 2$, cặp $(p; q)$ thích hợp là:',
          options: ['A. $(-2; -3)$', 'B. $(-6; 1)$', 'C. $(6; -1)$', 'D. $(-1; -4)$'],
          correctIndex: 1,
          explanation: '$a\\cdot c = 3\\cdot(-2) = -6$; $(-6) + 1 = -5$ và $(-6)\\cdot 1 = -6$.'
        }
      ],
      miniEssay: {
        id: 'm8b8-s3-e1',
        question: 'Tính giá trị của $M = x^2 - 10x + 21$ bằng cách phân tích thành nhân tử tại $x = 13$.',
        hint: 'Tách $-10x = -3x - 7x \\implies (x - 3)(x - 7)$, rồi thay $x = 13$.',
        rubricChecklist: ['Phân tích đúng $(x - 3)(x - 7)$.', 'Thay $x = 13$ tính $10 \\cdot 6 = 60$.'],
        sampleAnswer: 'Ta có $M = x^2 - 3x - 7x + 21 = x(x - 3) - 7(x - 3) = (x - 3)(x - 7)$. Tại $x = 13$, $M = (13 - 3)(13 - 7) = 10 \\cdot 6 = 60$.'
      }
    }
  ],

  'math-8-b9': [
    {
      stepTitle: '1. Ba trường hợp Đồng dạng của Tam giác: c.c.c – c.g.c – g.g',
      stepType: 'concept',
      quickIntuition:
        'Giống hệt 3 trường hợp bằng nhau ở lớp 7, nhưng thay "cạnh bằng nhau" thành **"cạnh tỉ lệ cùng một số $k$"**! Riêng trường hợp góc: chỉ cần **2 góc bằng nhau (g.g)** là đủ (vì góc thứ ba tự động bằng nhau theo tổng $180^\\circ$).',
      stepByStepNotes: [
        'Bước 1 (**c.c.c**): Xếp thứ tự $3$ cạnh mỗi tam giác từ bé đến lớn rồi lập $3$ tỉ số xem có bằng nhau không.',
        'Bước 2 (**c.g.c**): Có $2$ cặp cạnh tỉ lệ và **góc xen giữa** bằng nhau.',
        'Bước 3 (**g.g** — dùng nhiều nhất!): Chỉ cần tìm **2 cặp góc bằng nhau** (góc chung, đối đỉnh, so le trong, cùng phụ một góc...).'
      ],
      conceptSection:
        '• **Trường hợp g.g**: $\\widehat{A} = \\widehat{A\'},\\ \\widehat{B} = \\widehat{B\'} \\implies \\triangle ABC \\backsim \\triangle A\'B\'C\'$.\n• **Từ đồng dạng suy ra hệ thức tích**: $\\frac{AB}{AD} = \\frac{AE}{AC} \\implies AB \\cdot AC = AD \\cdot AE$ (chứng minh đẳng thức tích siêu kinh điển!).',
      formulaSection: {
        primaryFormula: '\\widehat{A} = \\widehat{A\'},\\ \\widehat{B} = \\widehat{B\'} \\implies \\triangle ABC \\backsim \\triangle A\'B\'C\' \\ (\\text{g.g})',
        secondaryFormulas: ['\\frac{A\'B\'}{AB} = \\frac{A\'C\'}{AC} \\text{ và } \\widehat{A\'} = \\widehat{A} \\implies \\text{đồng dạng (c.g.c)}'],
        variablesNote: '• Khi viết $\\triangle ABC \\backsim \\triangle DEF$, phải xếp đúng $A \\leftrightarrow D, B \\leftrightarrow E, C \\leftrightarrow F$ thì nhân chéo mới không sai!'
      },
      deepDiveSection:
        '• **Chiêu chứng minh đẳng thức tích $MA\\cdot MB = MC\\cdot MD$**: Lập tỉ lệ $\\frac{MA}{MC} = \\frac{MD}{MB}$ rồi ghép tử với tử, mẫu với mẫu (hoặc chéo) để chọn đúng 2 tam giác đồng dạng!',
      teacherExplanation: 'Thấy đề bắt chứng minh $AB^2 = BH \\cdot BC$, hãy viết ngay $\\frac{AB}{BH} = \\frac{BC}{AB}$ để thấy ngay hai tam giác cần chứng minh là $\\triangle ABH \\backsim \\triangle CBA$!',
      workedExample: {
        problem: 'Cho $\\triangle ABC$ vuông tại $A$, đường cao $AH$. Chứng minh $\\triangle HBA \\backsim \\triangle ABC$ và suy ra $AB^2 = BH \\cdot BC$.',
        steps: [
          'Xét $\\triangle HBA$ và $\\triangle ABC$ có: $\\widehat{BHA} = \\widehat{BAC} = 90^\\circ$ và góc $\\widehat{B}$ chung.',
          'Vậy $\\triangle HBA \\backsim \\triangle ABC$ (g.g) $\\implies \\frac{AB}{BC} = \\frac{HB}{AB} \\implies AB^2 = BH \\cdot BC$.'
        ],
        answer: '$AB^2 = BH \\cdot BC$.'
      },
      keyTakeaway: 'g.g là vũ khí số 1; muốn chứng minh $X\\cdot Y = Z\\cdot T$ hãy lập tỉ lệ ghép đỉnh tam giác đồng dạng.',
      miniQuiz: [
        {
          id: 'm8b9-s1-q1',
          question: 'Hai tam giác nào có $3$ cạnh tỉ lệ $2; 3; 4$ và $6; 9; 12$ thì chúng đồng dạng theo trường hợp nào?',
          options: ['A. c.g.c', 'B. c.c.c', 'C. g.g', 'D. Không đồng dạng'],
          correctIndex: 1,
          explanation: '$\\frac{2}{6} = \\frac{3}{9} = \\frac{4}{12} = \\frac{1}{3}$ nên đồng dạng (c.c.c).'
        },
        {
          id: 'm8b9-s1-q2',
          question: 'Cho $\\triangle ABC \\backsim \\triangle MNP$ theo $g.g$ biết $\\widehat{A} = 50^\\circ, \\widehat{B} = 60^\\circ$. Số đo góc $\\widehat{P}$ bằng:',
          options: ['A. $50^\\circ$', 'B. $60^\\circ$', 'C. $70^\\circ$', 'D. $110^\\circ$'],
          correctIndex: 2,
          explanation: '$\\widehat{P} = \\widehat{C} = 180^\\circ - (50^\\circ + 60^\\circ) = 70^\\circ$.'
        }
      ],
      miniEssay: {
        id: 'm8b9-s1-e1',
        question: 'Cho $\\triangle ABC$ nhọn có hai đường cao $BD$ và $CE$ cắt nhau tại $H$. Chứng minh $\\triangle ABD \\backsim \\triangle ACE$ và $AB \\cdot AE = AC \\cdot AD$.',
        hint: 'Hai tam giác vuông có chung góc nhọn $\\widehat{A}$.',
        rubricChecklist: ['Chỉ ra $\\widehat{ADB} = \\widehat{AEC} = 90^\\circ$ và $\\widehat{A}$ chung.', 'Kết luận đồng dạng (g.g) $\\implies \\frac{AB}{AC} = \\frac{AD}{AE} \\implies AB\\cdot AE = AC\\cdot AD$.'],
        sampleAnswer: 'Xét $\\triangle ABD$ và $\\triangle ACE$ có $\\widehat{ADB} = \\widehat{AEC} = 90^\\circ$ và $\\widehat{A}$ chung, nên $\\triangle ABD \\backsim \\triangle ACE$ (g.g). Suy ra $\\frac{AB}{AC} = \\frac{AD}{AE} \\implies AB\\cdot AE = AC\\cdot AD$.'
      }
    },
    {
      stepTitle: '2. Các trường hợp Đồng dạng của Tam giác vuông',
      stepType: 'derivation',
      quickIntuition:
        'Tam giác vuông có sẵn $1$ góc $90^\\circ$, nên chỉ cần thêm **1 góc nhọn bằng nhau** (g.g), hoặc **2 cạnh góc vuông tỉ lệ** (c.g.c), hoặc **cạnh huyền – cạnh góc vuông tỉ lệ** là đồng dạng ngay!',
      stepByStepNotes: [
        'Bước 1: Hai tam giác vuông có $1$ góc nhọn bằng nhau $\\implies$ đồng dạng ngay (g.g).',
        'Bước 2: Hai tam giác vuông có $\\frac{a\'}{a} = \\frac{b\'}{b}$ (hai cạnh góc vuông tỉ lệ) $\\implies$ đồng dạng (c.g.c).',
        'Bước 3 (**Đặc biệt cho tam giác vuông**): Cạnh huyền và $1$ cạnh góc vuông tỉ lệ $\\frac{c\'}{c} = \\frac{a\'}{a} \\implies$ đồng dạng!'
      ],
      conceptSection:
        '• **Bộ $3$ hệ thức đường cao $AH$ trong $\\triangle ABC$ vuông tại $A$** (tất cả đều chứng minh bằng đồng dạng!):\n  1. $AB^2 = BH\\cdot BC$ và $AC^2 = CH\\cdot CB$.\n  2. $AH^2 = HB\\cdot HC$.\n  3. $AH\\cdot BC = AB\\cdot AC$.',
      formulaSection: {
        primaryFormula: 'AH^2 = HB \\cdot HC, \\qquad AB^2 = BH \\cdot BC',
        secondaryFormulas: ['\\triangle A\'B\'C\' \\backsim \\triangle ABC \\text{ (vuông)} \\iff \\frac{c\'}{c} = \\frac{a\'}{a}'],
        variablesNote: '• Bảng 2D **Thalès $\\Delta$ / Δ Vuông** bên dưới giúp bạn đo kiểm trực tiếp tỉ số các cạnh!'
      },
      deepDiveSection:
        '• **Góc nhọn bằng nhau nhờ "cùng phụ"**: Khi gặp nhiều đường vuông góc lồng nhau, nhớ mẹo hai góc cùng phụ với góc thứ ba ($= 90^\\circ - \\alpha$) thì bằng nhau!',
      teacherExplanation: 'Bộ ba công thức vuông tại $A$ đường cao $AH$ ($AB^2 = BH\\cdot BC$, $AH^2 = HB\\cdot HC$) học ở lớp 8 bằng đồng dạng sẽ dùng suốt lên lớp 9!',
      workedExample: {
        problem: 'Cho $\\triangle ABC$ vuông tại $A$, đường cao $AH$. Biết $HB = 4\\text{ cm}, HC = 9\\text{ cm}$. Tính $AH$.',
        steps: [
          'Dễ thấy $\\triangle HBA \\backsim \\triangle HAC$ (cùng vuông tại $H$ và $\\widehat{HAB} = \\widehat{C}$ cùng phụ $\\widehat{B}$).',
          'Suy ra $\\frac{AH}{HC} = \\frac{HB}{AH} \\implies AH^2 = HB \\cdot HC = 4 \\cdot 9 = 36 \\implies AH = 6\\text{ cm}$.'
        ],
        answer: '$AH = 6\\text{ cm}$.'
      },
      keyTakeaway: 'Tam giác vuông chỉ cần 1 góc nhọn hoặc 2 cặp cạnh tỉ lệ (kể cả huyền – góc vuông) là đồng dạng.',
      miniQuiz: [
        {
          id: 'm8b9-s2-q1',
          question: 'Cho $\\triangle ABC$ vuông tại $A$, đường cao $AH$ biết $BH = 2\\text{ cm}, BC = 8\\text{ cm}$. Độ dài $AB$ là:',
          options: ['A. $4\\text{ cm}$', 'B. $16\\text{ cm}$', 'C. $6\\text{ cm}$', 'D. $4\\sqrt{2}\\text{ cm}$'],
          correctIndex: 0,
          explanation: '$AB^2 = BH \\cdot BC = 2 \\cdot 8 = 16 \\implies AB = 4\\text{ cm}$.'
        },
        {
          id: 'm8b9-s2-q2',
          question: 'Hai tam giác vuông đồng dạng nếu có thêm điều kiện nào sau đây?',
          options: ['A. Có hai góc vuông', 'B. Cạnh huyền và một cạnh góc vuông tỉ lệ', 'C. Có tổng hai góc nhọn bằng $90^\\circ$', 'D. Có cùng diện tích'],
          correctIndex: 1,
          explanation: 'Đó là trường hợp đồng dạng đặc biệt của tam giác vuông.'
        }
      ],
      miniEssay: {
        id: 'm8b9-s2-e1',
        question: 'Chứng minh rằng nếu $\\triangle AHB$ và $\\triangle CHA$ (với $AH$ là đường cao trong $\\triangle ABC$ vuông tại $A$) đồng dạng thì $AH^2 = HB \\cdot HC$.',
        hint: 'Lập tỉ số từ $\\triangle AHB \\backsim \\triangle CHA$ rồi nhân chéo.',
        rubricChecklist: ['Chỉ ra cặp góc nhọn bằng nhau (cùng phụ $\\widehat{B}$).', 'Viết đúng $\\frac{AH}{CH} = \\frac{HB}{HA} \\implies AH^2 = HB\\cdot HC$.'],
        sampleAnswer: 'Xét hai tam giác vuông $\\triangle AHB$ và $\\triangle CHA$ ($\\widehat{H} = 90^\\circ$): ta có $\\widehat{BAH} = \\widehat{ACH}$ (vì cùng phụ với $\\widehat{ABH}$). Do đó $\\triangle AHB \\backsim \\triangle CHA$ (g.g). Suy ra $\\frac{AH}{CH} = \\frac{HB}{HA} \\implies AH^2 = HB \\cdot HC$.'
      }
    },
    {
      stepTitle: '3. Ứng dụng Đo chiều cao Gián tiếp & Thực hành Thalès 2D',
      stepType: 'example',
      quickIntuition:
        'Làm sao đo chiều cao cây cổ thụ hay tòa tháp cao vút mà không cần trèo lên? Chỉ cần cắm một chiếc cọc thẳng đứng xuống sân nắng (hoặc dùng gương phẳng): tia nắng song song tạo ra **2 tam giác vuông đồng dạng** giữa cây–bóng cây và cọc–bóng cọc!',
      stepByStepNotes: [
        'Bước 1: Đọc dữ kiện bài toán thực tế (chiều cao vật, độ dài bóng, khoảng cách từ mắt tới gương).',
        'Bước 2: Chứng minh $2$ tam giác vuông đồng dạng (g.g) nhờ tia nắng song song hoặc góc phản xạ bằng góc tới.',
        'Bước 3: Lập tỉ lệ $\\frac{\\text{Cao}_{\\text{cây}}}{\\text{Cao}_{\\text{cọc}}} = \\frac{\\text{Bóng}_{\\text{cây}}}{\\text{Bóng}_{\\text{cọc}}}$ và nhớ đổi cùng đơn vị mét hoặc cm!'
      ],
      conceptSection:
        '• **Phương pháp bóng nắng (Thalès)**: Tại cùng thời điểm, các tia nắng song song tạo với mặt đất góc bằng nhau.\n• **Phương pháp gương phẳng**: Tia tới và tia phản xạ tạo với mặt gương hai góc nhọn bằng nhau.',
      formulaSection: {
        primaryFormula: '\\frac{H_{\\text{tháp}}}{h_{\\text{cọc}}} = \\frac{L_{\\text{bóng tháp}}}{l_{\\text{bóng cọc}}}',
        secondaryFormulas: ['\\frac{H_{\\text{tháp}}}{h_{\\text{mắt}}} = \\frac{d_{\\text{gương} \\to \\text{tháp}}}{d_{\\text{gương} \\to \\text{người}}}'],
        variablesNote: '• Hãy mở bảng **Thalès $\\Delta$** bên dưới và kéo điểm $M$ để mô phỏng tia nắng song song qua đỉnh cọc!'
      },
      deepDiveSection:
        '• **Lỗi hay gặp**: Cọc ghi đơn vị **cm** ($150\\text{ cm}$) trong khi bóng cây ghi đơn vị **m** ($12\\text{ m}$) — phải đổi tất cả sang cùng **m** hoặc cùng **cm** trước khi nhân chéo!',
      teacherExplanation: 'Luôn kiểm tra đơn vị mét và xentimét trước khi lắp số vào tỉ lệ đồng dạng đo chiều cao!',
      workedExample: {
        problem: 'Cùng một lúc, một cột cờ có bóng dài $6\\text{ m}$ trên mặt đất, còn một chiếc cọc cao $1{,}5\\text{ m}$ cắm thẳng đứng có bóng dài $1\\text{ m}$. Tính chiều cao cột cờ.',
        steps: [
          'Hai tam giác vuông tạo bởi cột cờ – bóng và cọc – bóng đồng dạng (g.g) do tia nắng song song.',
          'Tỉ lệ: $\\frac{H}{1{,}5} = \\frac{6}{1} \\implies H = 6 \\cdot 1{,}5 = 9\\text{ m}$.'
        ],
        answer: 'Cột cờ cao $9\\text{ m}$.'
      },
      keyTakeaway: 'Bóng nắng hoặc gương phẳng tạo cặp tam giác vuông đồng dạng; đổi cùng đơn vị trước khi tính.',
      miniQuiz: [
        {
          id: 'm8b9-s3-q1',
          question: 'Một bạn học sinh cao $1{,}6\\text{ m}$ có bóng dài $2\\text{ m}$, cùng lúc một cái cây có bóng dài $10\\text{ m}$. Cây cao bao nhiêu mét?',
          options: ['A. $6{,}4\\text{ m}$', 'B. $8\\text{ m}$', 'C. $12{,}5\\text{ m}$', 'D. $5\\text{ m}$'],
          correctIndex: 1,
          explanation: '$\\frac{H}{1{,}6} = \\frac{10}{2} = 5 \\implies H = 8\\text{ m}$.'
        },
        {
          id: 'm8b9-s3-q2',
          question: 'Đo chiều cao tòa nhà bằng gương phẳng: mắt bạn An cao $1{,}5\\text{ m}$ đứng cách gương $2\\text{ m}$, gương cách chân tòa nhà $20\\text{ m}$. Tòa nhà cao:',
          options: ['A. $15\\text{ m}$', 'B. $12\\text{ m}$', 'C. $30\\text{ m}$', 'D. $18\\text{ m}$'],
          correctIndex: 0,
          explanation: '$\\frac{H}{1{,}5} = \\frac{20}{2} = 10 \\implies H = 15\\text{ m}$.'
        }
      ],
      miniEssay: {
        id: 'm8b9-s3-e1',
        question: 'Cọc thẳng đứng cao $120\\text{ cm}$ có bóng dài $80\\text{ cm}$. Cùng thời điểm đó, một tháp truyền hình có bóng dài $24\\text{ m}$. Tính chiều cao tháp truyền hình.',
        hint: 'Đổi $120\\text{ cm} = 1{,}2\\text{ m}$ và $80\\text{ cm} = 0{,}8\\text{ m}$ rồi lập tỉ lệ.',
        rubricChecklist: ['Đổi cùng đơn vị mét (hoặc cm).', 'Tính đúng $H = \\frac{1{,}2 \\cdot 24}{0{,}8} = 36\\text{ m}$.'],
        sampleAnswer: 'Đổi $120\\text{ cm} = 1{,}2\\text{ m}$, $80\\text{ cm} = 0{,}8\\text{ m}$. Do hai tam giác vuông tạo bởi tia nắng đồng dạng nên $\\frac{H}{1{,}2} = \\frac{24}{0{,}8} = 30 \\implies H = 30 \\cdot 1{,}2 = 36\\text{ m}$.'
      }
    }
  ],

  'math-8-b10': [
    {
      stepTitle: '1. Vẽ Đồ thị $y = ax + b$ & Ý nghĩa Hình học Hệ số góc $a$',
      stepType: 'concept',
      quickIntuition:
        'Trên hệ trục $Oxy$, hệ số $a$ của $y = ax + b$ là **độ nghiêng (hệ số góc)**: $a > 0$ thì đường thẳng đi lên sang phải tạo góc nhọn $\\alpha$ với trục $Ox$; $a < 0$ thì đi xuống tạo góc tù!',
      stepByStepNotes: [
        'Bước 1: Chọn hai điểm đặc biệt $A(0; b)$ và $B(-b/a; 0)$ để vẽ đường thẳng nhanh và chính xác.',
        'Bước 2: Khi $a > 0$, $a$ càng lớn thì đường thẳng càng dốc đứng; khi $a < 0$, $|a|$ càng lớn càng dốc xuống mạnh.',
        'Bước 3: Các đường thẳng có CÙNG hệ số góc $a$ đều hợp với trục $Ox$ những góc bằng nhau (chúng song song hoặc trùng nhau).'
      ],
      conceptSection:
        '• **Góc tạo bởi đường thẳng và trục $Ox$**: Là góc $\\alpha$ tạo bởi tia $Ox$ theo chiều dương và phần đường thẳng nằm phía trên trục $Ox$.\n• $a > 0 \\implies \\alpha < 90^\\circ$ (góc nhọn); $a < 0 \\implies \\alpha > 90^\\circ$ (góc tù).',
      formulaSection: {
        primaryFormula: 'y = ax + b \\ (a \\neq 0): \\quad a > 0 \\iff \\alpha \\text{ nhọn}; \\quad a < 0 \\iff \\alpha \\text{ tù}',
        secondaryFormulas: ['\\tan\\alpha = a \\quad (\\text{khi } a > 0)'],
        variablesNote: '• Khi $a = 1$, đường thẳng $y = x + b$ tạo với trục $Ox$ một góc đúng bằng $45^\\circ$!'
      },
      deepDiveSection:
        '• **Lỗi hay gặp**: Nhầm hệ số góc của đường thẳng $y = 5 - 2x$ là $5$! Phải viết lại theo thứ tự $ax + b = -2x + 5$ để đọc đúng $a = -2$ và $b = 5$.',
      teacherExplanation: 'Hệ số góc $a$ luôn là số ĐỨNG TRƯỚC $x$ (sau khi đã đưa $y$ đứng một mình ở vế trái)!',
      workedExample: {
        problem: 'Xác định hệ số góc của đường thẳng $2x + y - 4 = 0$ và cho biết góc tạo với $Ox$ là nhọn hay tù.',
        steps: [
          'Chuyển vế cô lập $y$: $y = -2x + 4$.',
          'Hệ số góc là $a = -2 < 0$, nên góc tạo bởi đường thẳng và chiều dương trục $Ox$ là góc tù.'
        ],
        answer: 'Hệ số góc $a = -2$; góc tù.'
      },
      keyTakeaway: 'Cô lập $y = ax + b$ để đọc đúng hệ số góc $a$; $a > 0$ góc nhọn, $a < 0$ góc tù.',
      miniQuiz: [
        {
          id: 'm8b10-s1-q1',
          question: 'Hệ số góc của đường thẳng $y = 4 - 3x$ là:',
          options: ['A. $4$', 'B. $3$', 'C. $-3$', 'D. $-4$'],
          correctIndex: 2,
          explanation: 'Viết lại $y = -3x + 4 \\implies$ hệ số đứng trước $x$ là $a = -3$.'
        },
        {
          id: 'm8b10-s1-q2',
          question: 'Đường thẳng nào sau đây tạo với trục $Ox$ một góc nhọn?',
          options: ['A. $y = -x + 5$', 'B. $y = 2x - 7$', 'C. $y = -0{,}5x$', 'D. $y = 3 - 4x$'],
          correctIndex: 1,
          explanation: 'Chỉ có $y = 2x - 7$ có hệ số góc $a = 2 > 0$.'
        }
      ],
      miniEssay: {
        id: 'm8b10-s1-e1',
        question: 'Tìm $m$ để đường thẳng $y = (2m - 4)x + 5$ tạo với trục $Ox$ một góc nhọn và đi qua điểm $A(1; 9)$.',
        hint: 'Góc nhọn $\\implies 2m - 4 > 0$; thay $x=1, y=9$ tìm $m$.',
        rubricChecklist: ['Thay $(1; 9)$ giải ra $2m + 1 = 9 \\implies m = 4$.', 'Kiểm tra $a = 2(4) - 4 = 4 > 0$ thỏa góc nhọn.'],
        sampleAnswer: 'Thay $x = 1, y = 9$ vào phương trình: $9 = (2m - 4)\\cdot 1 + 5 \\implies 2m + 1 = 9 \\implies m = 4$. Khi $m = 4$, hệ số góc $a = 2(4) - 4 = 4 > 0$, nên đường thẳng tạo với $Ox$ góc nhọn (thỏa mãn).'
      }
    },
    {
      stepTitle: '2. Điều kiện Song song, Trùng nhau, Cắt nhau & Vuông góc',
      stepType: 'derivation',
      quickIntuition:
        'Chỉ cần so sánh hai cặp số $(a, b)$ và $(a\', b\')$: cùng độ dốc $a = a\'$ thì không bao giờ cắt (song song hoặc trùng); khác độ dốc $a \\neq a\'$ thì chắc chắn cắt nhau; đặc biệt tích $a\\cdot a\' = -1$ là **vuông góc**!',
      stepByStepNotes: [
        'Bước 1: Đưa cả hai đường thẳng về dạng chuẩn $y = ax + b$ ($a \\neq 0$) và $y = a\'x + b\'$ ($a\' \\neq 0$).',
        'Bước 2: So sánh $a$ với $a\'$ trước, rồi mới so sánh $b$ với $b\'$.',
        'Bước 3: Nếu đề có tham số $m$ ở hệ số $a$, nhớ đặt điều kiện $a \\neq 0$ và $a\' \\neq 0$ để là hàm số bậc nhất!'
      ],
      conceptSection:
        '• **Song song**: $a = a\'$ và $b \\neq b\'$.\n• **Trùng nhau**: $a = a\'$ và $b = b\'$.\n• **Cắt nhau**: $a \\neq a\'$ (cắt trên $Oy$ khi thêm $b = b\'$; cắt trên $Ox$ khi cùng nghiệm $-\\frac{b}{a} = -\\frac{b\'}{a\'}$).\n• **Vuông góc (nâng cao)**: $a \\cdot a\' = -1$.',
      formulaSection: {
        primaryFormula: '\\text{Song song}: \\begin{cases} a = a\' \\\\ b \\neq b\' \\end{cases}, \\quad \\text{Cắt}: a \\neq a\', \\quad \\text{Vuông góc}: a \\cdot a\' = -1',
        secondaryFormulas: ['\\text{Cắt nhau tại } Oy \\iff a \\neq a\' \\text{ và } b = b\''],
        variablesNote: '• Luôn giữ điều kiện $a \\neq 0$ nếu đề nói "hàm số bậc nhất".'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Tìm $m$ để $y = mx + 2$ cắt $y = 3x - 1$: chỉ cần $m \\neq 3$ VÀ $m \\neq 0$ (nếu là hàm bậc nhất!).',
      teacherExplanation: 'Nhớ kiểm tra 2 chốt chặn khi có tham số $m$: chốt 1 là $a \\neq 0$, chốt 2 là $b \\neq b\'$ khi xét song song!',
      workedExample: {
        problem: 'Cho hai hàm số bậc nhất $y = (m - 2)x + m$ và $y = 2x + 4$. Tìm $m$ để hai đường thẳng song song.',
        steps: [
          'Điều kiện hàm bậc nhất: $m - 2 \\neq 0 \\iff m \\neq 2$.',
          'Điều kiện song song: $m - 2 = 2 \\implies m = 4$ và kiểm tra $b = m = 4 = b\' = 4$! Ôi: lúc $m = 4$ thì hai đường **TRÙNG NHAU** chứ không song song!',
          'Vậy KHÔNG có giá trị $m$ nào để hai đường thẳng song song.'
        ],
        answer: 'Không có giá trị $m$ nào thỏa mãn.'
      },
      keyTakeaway: 'Song song bắt buộc $a = a\'$ VÀ $b \\neq b\'$; nếu $b = b\'$ luôn thì hai đường trùng nhau!',
      miniQuiz: [
        {
          id: 'm8b10-s2-q1',
          question: 'Đường thẳng nào song song với đường thẳng $y = -2x + 5$?',
          options: ['A. $y = 2x + 5$', 'B. $y = -2x - 3$', 'C. $y = 5 - 2x$', 'D. $y = -\\frac{1}{2}x + 5$'],
          correctIndex: 1,
          explanation: 'C có $y = -2x + 5$ trùng nhau! Chỉ có B có $a = -2$ và $b = -3 \\neq 5$.'
        },
        {
          id: 'm8b10-s2-q2',
          question: 'Đường thẳng vuông góc với $y = 2x - 1$ có hệ số góc bằng:',
          options: ['A. $2$', 'B. $-2$', 'C. $-\\frac{1}{2}$', 'D. $\\frac{1}{2}$'],
          correctIndex: 2,
          explanation: '$a \\cdot a\' = -1 \\implies 2 \\cdot a\' = -1 \\implies a\' = -\\frac{1}{2}$.'
        }
      ],
      miniEssay: {
        id: 'm8b10-s2-e1',
        question: 'Tìm $m$ để đường thẳng $(d_1): y = (m + 1)x + 3$ cắt $(d_2): y = 2x + m - 1$ tại một điểm nằm trên trục tung $Oy$.',
        hint: 'Cắt nhau trên $Oy \\iff a_1 \\neq a_2$ và $b_1 = b_2$.',
        rubricChecklist: ['Lập điều kiện $m + 1 \\neq 2$ ($m \\neq 1$) và $m + 1 \\neq 0$ ($m \\neq -1$).', 'Giải $m - 1 = 3 \\implies m = 4$ (thỏa mãn).'],
        sampleAnswer: 'Để $(d_1)$ và $(d_2)$ là hàm bậc nhất và cắt nhau tại một điểm trên $Oy$, cần $m + 1 \\neq 0 \\iff m \\neq -1$, $m + 1 \\neq 2 \\iff m \\neq 1$ và $b_1 = b_2 \\iff 3 = m - 1 \\implies m = 4$ (thỏa mãn). Vậy $m = 4$.'
      }
    },
    {
      stepTitle: '3. Viết Phương trình Đường thẳng & Điểm cố định theo Tham số $m$',
      stepType: 'example',
      quickIntuition:
        'Để xác định một đường thẳng $y = ax + b$, ta cần giải hệ $2$ điều kiện để tìm $a$ và $b$. Còn khi một họ đường thẳng chứa tham số $m$ xoay quanh nhau, nó thường đi qua một **điểm cố định** không phụ thuộc $m$!',
      stepByStepNotes: [
        'Bước 1 (Viết PT qua 2 điểm $A(x_1; y_1), B(x_2; y_2)$): Thay tọa độ 2 điểm vào $y = ax + b$, trừ vế theo vế để tìm $a = \\frac{y_2 - y_1}{x_2 - x_1}$, rồi suy ra $b$.',
        'Bước 2 (Tìm điểm cố định theo $m$): Gom toàn bộ hạng tử chứa $m$ về một nhóm $m\\cdot A(x) + B(x, y) = 0$.',
        'Bước 3: Cho cả $A(x) = 0$ và $B(x, y) = 0$ để giải ra tọa độ điểm cố định $(x_0; y_0)$!'
      ],
      conceptSection:
        '• **Công thức nhanh hệ số góc qua 2 điểm**: $a = \\frac{y_2 - y_1}{x_2 - x_1}$ ($x_1 \\neq x_2$).\n• **Điểm cố định**: Điểm mà với mọi $m$, phương trình đường thẳng đều đúng ($0\\cdot m + 0 = 0$).',
      formulaSection: {
        primaryFormula: 'a = \\frac{y_B - y_A}{x_B - x_A} \\quad (x_A \\neq x_B)',
        secondaryFormulas: ['m\\cdot A(x) + B(x, y) = 0 \\ \\forall m \\iff \\begin{cases} A(x) = 0 \\\\ B(x, y) = 0 \\end{cases}'],
        variablesNote: '• Rất hữu ích cho cả câu lấy điểm 9–10 trong đề thi Học kì II Toán 8 và thi vào lớp 10!'
      },
      deepDiveSection:
        '• **Kiểm tra chéo**: Sau khi viết xong $y = ax + b$, luôn thay ngược cả hai điểm $A$ và $B$ vào để chắc chắn kết quả đúng 100%.',
      teacherExplanation: 'Tìm điểm cố định chỉ cần 2 bước: gom hết $m$ lại một chỗ, rồi cho hệ số của $m$ bằng $0$!',
      workedExample: {
        problem: 'Tìm điểm cố định mà đường thẳng $y = mx - 2m + 3$ luôn đi qua với mọi giá trị $m$.',
        steps: [
          'Gom theo $m$: $m(x - 2) + (3 - y) = 0$.',
          'Đúng với mọi $m \\iff x - 2 = 0$ và $3 - y = 0 \\iff x = 2, y = 3$.'
        ],
        answer: 'Điểm cố định $I(2; 3)$.'
      },
      keyTakeaway: 'Tìm $a = \\frac{y_2 - y_1}{x_2 - x_1}$; tìm điểm cố định bằng cách gom $m(A) + B = 0 \\implies A = B = 0$.',
      miniQuiz: [
        {
          id: 'm8b10-s3-q1',
          question: 'Hệ số góc của đường thẳng đi qua hai điểm $A(1; 3)$ và $B(3; 7)$ là:',
          options: ['A. $1$', 'B. $2$', 'C. $4$', 'D. $-2$'],
          correctIndex: 1,
          explanation: '$a = \\frac{7 - 3}{3 - 1} = \\frac{4}{2} = 2$.'
        },
        {
          id: 'm8b10-s3-q2',
          question: 'Đường thẳng $y = (m + 1)x + m - 2$ luôn đi qua điểm cố định nào?',
          options: ['A. $(-1; -3)$', 'B. $(1; -3)$', 'C. $(-1; 3)$', 'D. $(0; -2)$'],
          correctIndex: 0,
          explanation: 'Gom $m(x + 1) + (x - y - 2) = 0 \\implies x = -1, y = -3$.'
        }
      ],
      miniEssay: {
        id: 'm8b10-s3-e1',
        question: 'Viết phương trình đường thẳng đi qua hai điểm $A(0; -2)$ và $B(2; 4)$.',
        hint: 'Từ $A(0; -2)$ suy ra ngay $b = -2$, rồi thay $B(2; 4)$ tìm $a$.',
        rubricChecklist: ['Tìm đúng $b = -2$.', 'Thay $B(2; 4)$ tính $a = 3$ và viết $y = 3x - 2$.'],
        sampleAnswer: 'Đường thẳng $y = ax + b$ đi qua $A(0; -2) \\implies b = -2$. Thay tiếp $B(2; 4)$: $4 = 2a - 2 \\implies 2a = 6 \\implies a = 3$. Vậy đường thẳng cần tìm là $y = 3x - 2$.'
      }
    }
  ]
};

// ============================================================================
// CHƯƠNG TRÌNH TOÁN LỚP 8 — SGK 2006 (10 BÀI: math-2006-8-1 .. math-2006-8-10)
// ============================================================================
function clone8(targetId: string, sourceId: string, overrideFirstTitle?: string): LectureStep[] {
  const base = MATH_CUSTOM_LECTURE_STEPS_MIDDLE_8[sourceId] || [];
  return base.map((st, idx) => ({
    ...st,
    stepTitle: idx === 0 && overrideFirstTitle ? overrideFirstTitle : st.stepTitle,
    miniQuiz: st.miniQuiz?.map((q, qi) => ({ ...q, id: `${targetId}-s${idx}-q${qi}` })),
    miniEssay: st.miniEssay ? { ...st.miniEssay, id: `${targetId}-s${idx}-e1` } : undefined
  }));
}

export const MATH_CUSTOM_LECTURE_STEPS_MIDDLE_8_ALL: Record<string, LectureStep[]> = {
  ...MATH_CUSTOM_LECTURE_STEPS_MIDDLE_8,
  'math-2006-8-1': clone8('math-2006-8-1', 'math-8-b1', '1. Nhân chia Đa thức, 7 Hằng đẳng thức & Nhân tử (SGK 2006)'),
  'math-2006-8-2': clone8('math-2006-8-2', 'math-8-b2', '1. Phân thức Đại số, ĐKXĐ & Quy đồng – Rút gọn (SGK 2006)'),
  'math-2006-8-3': [
    MATH_CUSTOM_LECTURE_STEPS_MIDDLE_8['math-8-b6'][0],
    {
      stepTitle: '2. Phương trình Tích $A(x)\\cdot B(x) = 0$ & Đưa về PT Tích',
      stepType: 'derivation',
      quickIntuition:
        'Một tích bằng $0$ khi và chỉ khi **ít nhất một thừa số bằng $0$**! Bí quyết giải các phương trình bậc cao $x^2, x^3$ ở lớp 8 là chuyển hết sang vế trái cho $= 0$ rồi phân tích vế trái thành nhân tử.',
      stepByStepNotes: [
        'Bước 1: Chuyển toàn bộ các hạng tử sang vế trái, vế phải là số $0$.',
        'Bước 2: Phân tích vế trái thành tích bằng Đặt chung, Hằng đẳng thức hoặc Nhóm hạng tử.',
        'Bước 3: Cho từng nhân tử bằng $0$, giải từng phương trình nhỏ rồi kết luận tập nghiệm $S = \\{\\dots\\}$.'
      ],
      conceptSection:
        '• **Dạng cơ bản**: $A(x)\\cdot B(x) = 0 \\iff A(x) = 0$ hoặc $B(x) = 0$.\n• **Dạng $A^2(x) = B^2(x)$**: Chuyển vế $A^2 - B^2 = 0 \\iff (A - B)(A + B) = 0$ (cẩn thận không mất nghiệm nếu chỉ khai căn 1 phía!).',
      formulaSection: {
        primaryFormula: 'A(x) \\cdot B(x) = 0 \\iff A(x) = 0 \\text{ hoặc } B(x) = 0',
        secondaryFormulas: ['A^2 = B^2 \\iff A = B \\text{ hoặc } A = -B'],
        variablesNote: '• Tuyệt đối KHÔNG chia hai vế cho biểu thức chứa ẩn $x$ (ví dụ chia cho $x - 1$) vì sẽ làm mất nghiệm $x = 1$!'
      },
      deepDiveSection:
        '• **Cạm bẫy kinh điển**: Gặp $x(x - 2) = 3(x - 2)$ lại chia hai vế cho $(x - 2)$ thành $x = 3$ — MẤT NGAY nghiệm $x = 2$! Phải chuyển vế đặt $(x - 2)$ làm nhân tử chung: $(x - 2)(x - 3) = 0$.',
      teacherExplanation: 'Không bao giờ gạch chia bỏ ẩn hai vế — luôn CHUYỂN VẾ đặt nhân tử chung!',
      workedExample: {
        problem: 'Giải phương trình $(x - 2)(3x + 1) = x^2 - 4$.',
        steps: [
          'Phân tích vế phải: $x^2 - 4 = (x - 2)(x + 2)$, rồi chuyển vế: $(x - 2)(3x + 1) - (x - 2)(x + 2) = 0$.',
          'Đặt $(x - 2)$ chung: $(x - 2)(2x - 1) = 0 \\iff x = 2$ hoặc $x = \\frac{1}{2}$.'
        ],
        answer: '$S = \\left\\{\\frac{1}{2};\\ 2\\right\\}$.'
      },
      keyTakeaway: 'Chuyển hết sang một vế $= 0$, phân tích nhân tử rồi giải từng nhân tử $= 0$.',
      miniQuiz: [
        {
          id: 'm2006-8-3-s2-q1',
          question: 'Tập nghiệm của phương trình $x^2 - 3x = 0$ là:',
          options: ['A. $\\{3\\}$', 'B. $\\{0; 3\\}$', 'C. $\\{-3; 0\\}$', 'D. $\\{0; 9\\}$'],
          correctIndex: 1,
          explanation: '$x(x - 3) = 0 \\implies x = 0$ hoặc $x = 3$.'
        },
        {
          id: 'm2006-8-3-s2-q2',
          question: 'Phương trình $(2x + 4)(x^2 + 1) = 0$ có bao nhiêu nghiệm thực?',
          options: ['A. $3$ nghiệm', 'B. $2$ nghiệm', 'C. $1$ nghiệm', 'D. Vô nghiệm'],
          correctIndex: 2,
          explanation: 'Vì $x^2 + 1 \\ge 1 > 0$ vô nghiệm nên chỉ có $2x + 4 = 0 \\implies x = -2$ ($1$ nghiệm).'
        }
      ],
      miniEssay: {
        id: 'm2006-8-3-s2-e1',
        question: 'Giải phương trình: $x(x - 5) + 2(x - 5) = 0$.',
        hint: 'Đặt nhân tử chung $(x - 5)$ ra ngoài.',
        rubricChecklist: ['Đưa về $(x - 5)(x + 2) = 0$.', 'Kết luận tập nghiệm $S = \\{-2; 5\\}$.'],
        sampleAnswer: 'Đặt $(x - 5)$ làm nhân tử chung: $(x - 5)(x + 2) = 0 \\iff x - 5 = 0$ hoặc $x + 2 = 0 \\iff x = 5$ hoặc $x = -2$. Tập nghiệm $S = \\{-2; 5\\}$.'
      }
    },
    {
      stepTitle: '3. Phương trình Chứa ẩn ở Mẫu & Kiểm tra ĐKXĐ (SGK 2006)',
      stepType: 'example',
      quickIntuition:
        'Phương trình chứa ẩn ở mẫu có một "bộ lọc an toàn" cực quan trọng ở cả đầu lẫn cuối: bước 1 đặt **ĐKXĐ** (mẫu $\\neq 0$), bước cuối giải xong **bắt buộc đối chiếu lại ĐKXĐ** để loại nghiệm ngoại lai!',
      stepByStepNotes: [
        'Bước 1: Tìm ĐKXĐ của phương trình (tất cả mẫu thức chứa ẩn đều phải $\\neq 0$).',
        'Bước 2: Quy đồng mẫu thức hai vế rồi **khử mẫu** (dùng dấu suy ra $\\implies$, không dùng $\\iff$).',
        'Bước 3: Giải phương trình vừa nhận được, rồi đối chiếu từng giá trị với ĐKXĐ để nhận hoặc loại.'
      ],
      conceptSection:
        '• **Nghiệm ngoại lai**: Khi khử mẫu ta có thể sinh ra nghiệm làm cho mẫu bằng $0$ — nếu không đặt ĐKXĐ ở bước 1 sẽ kết luận sai đáp án!\n• Ví dụ kinh điển: $\\frac{x}{x - 1} = \\frac{1}{x - 1} \\implies x = 1$, nhưng đối chiếu ĐKXĐ $x \\neq 1 \\implies$ **Vô nghiệm**!',
      formulaSection: {
        primaryFormula: '4 \\text{ Bước}: \\ \\text{ĐKXĐ} \\to \\text{Quy đồng & Khử mẫu} \\to \\text{Giải PT} \\to \\text{Đối chiếu ĐKXĐ}',
        secondaryFormulas: ['\\frac{A(x)}{B(x)} = 0 \\iff \\begin{cases} B(x) \\neq 0 \\\\ A(x) = 0 \\end{cases}'],
        variablesNote: '• Nhớ đối chiếu từng nghiệm tìm được với ĐKXĐ và ghi rõ "thỏa mãn ĐKXĐ" hoặc "loại vì không thỏa ĐKXĐ"!'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Trong bước khử mẫu nếu có hằng số đứng riêng (như $+ 2$), quên nhân hằng số đó với MTC!',
      teacherExplanation: 'Giải PT chứa ẩn ở mẫu mà thiếu Bước 1 (ĐKXĐ) hoặc Bước 4 (Đối chiếu ĐKXĐ) là mất ngay nửa số điểm bài thi!',
      workedExample: {
        problem: 'Giải phương trình: $\\frac{x + 1}{x - 1} - \\frac{x - 1}{x + 1} = \\frac{4}{x^2 - 1}$.',
        steps: [
          'ĐKXĐ: $x \\neq 1$ và $x \\neq -1$.',
          'Quy đồng MTC $(x-1)(x+1)$ rồi khử mẫu: $(x + 1)^2 - (x - 1)^2 = 4$.',
          'Khai triển: $(x^2 + 2x + 1) - (x^2 - 2x + 1) = 4 \\implies 4x = 4 \\implies x = 1$.',
          'Đối chiếu ĐKXĐ ($x \\neq \\pm 1$): giá trị $x = 1$ bị LOẠI. Vậy phương trình vô nghiệm.'
        ],
        answer: '$S = \\varnothing$ (vô nghiệm).'
      },
      keyTakeaway: 'ĐKXĐ trước khi khử mẫu và đối chiếu lại sau khi giải để loại nghiệm ngoại lai.',
      miniQuiz: [
        {
          id: 'm2006-8-3-s3-q1',
          question: 'ĐKXĐ của phương trình $\\frac{2}{x - 3} + \\frac{x}{x + 2} = 1$ là:',
          options: ['A. $x \\neq 3$', 'B. $x \\neq -2$', 'C. $x \\neq 3$ và $x \\neq -2$', 'D. $x \\neq 0$'],
          correctIndex: 2,
          explanation: 'Cả hai mẫu $x - 3 \\neq 0$ và $x + 2 \\neq 0$.'
        },
        {
          id: 'm2006-8-3-s3-q2',
          question: 'Nghiệm của phương trình $\\frac{x^2 - 4}{x - 2} = 0$ là:',
          options: ['A. $x = 2$ và $x = -2$', 'B. $x = -2$', 'C. $x = 2$', 'D. Vô nghiệm'],
          correctIndex: 1,
          explanation: 'ĐKXĐ $x \\neq 2$. Tử $x^2 - 4 = 0 \\implies x = 2$ (loại) hoặc $x = -2$ (nhận).'
        }
      ],
      miniEssay: {
        id: 'm2006-8-3-s3-e1',
        question: 'Giải phương trình: $\\frac{2x}{x + 1} = 1 + \\frac{1}{x - 1}$.',
        hint: 'ĐKXĐ: $x \\neq \\pm 1$; MTC: $(x+1)(x-1)$.',
        rubricChecklist: ['Đặt ĐKXĐ $x \\neq \\pm 1$ và khử mẫu ra $2x(x-1) = x^2 - 1 + x + 1$.', 'Giải ra $x^2 - 3x = 0 \\implies x = 0$ hoặc $x = 3$ (cả hai thỏa ĐK).'],
        sampleAnswer: 'ĐKXĐ: $x \\neq \\pm 1$. Quy đồng khử mẫu với MTC $(x+1)(x-1)$: $2x(x - 1) = (x^2 - 1) + (x + 1) \\implies 2x^2 - 2x = x^2 + x \\iff x^2 - 3x = 0 \\iff x(x - 3) = 0 \\implies x = 0$ hoặc $x = 3$ (đều thỏa ĐKXĐ). Vậy $S = \\{0; 3\\}$.'
      }
    }
  ],
  'math-2006-8-4': [
    {
      stepTitle: '1. Bất đẳng thức & Liên hệ Thứ tự với Phép cộng – Phép nhân',
      stepType: 'concept',
      quickIntuition:
        'Bất đẳng thức ($a < b, a \\ge b$) tuân theo quy tắc cộng như phương trình, nhưng khi **nhân hoặc chia hai vế với SỐ ÂM**, chiều bất đẳng thức lập tức **QUAY NGƯỢC LẠI**!',
      stepByStepNotes: [
        'Bước 1: Cộng/trừ cùng một số $c$ vào hai vế $\\implies$ GIỮ NGUYÊN chiều bất đẳng thức.',
        'Bước 2: Nhân/chia với số DƯƠNG $c > 0$ $\\implies$ GIỮ NGUYÊN chiều.',
        'Bước 3: Nhân/chia với số ÂM $c < 0$ $\\implies$ ĐỔI CHIỀU bất đẳng thức ($< \\leftrightarrow >$).'
      ],
      conceptSection:
        '• **Tính chất bắc cầu**: $a < b$ và $b < c \\implies a < c$.\n• **So sánh gián tiếp**: Muốn chứng minh $A \\ge B$, chứng minh hiệu $A - B \\ge 0$ (thường đưa về tổng các bình phương $\\ge 0$!).',
      formulaSection: {
        primaryFormula: 'a < b \\implies a + c < b + c; \\qquad c < 0:\\ a < b \\implies ac > bc',
        secondaryFormulas: ['(A - B)^2 \\ge 0 \\iff A^2 + B^2 \\ge 2AB'],
        variablesNote: '• Nhớ đổi chiều ngay ở dòng nhân/chia số âm — đây là lỗi mất điểm phổ biến nhất chương!'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Từ $a < b$ nhân cả hai vế với $-3$ lại viết $-3a < -3b$ (SAI! Đúng phải là $-3a > -3b$).',
      teacherExplanation: 'Thấy dấu âm khi nhân/chia bất đẳng thức thì khoanh tròn dấu "$<$" hay "$>$" lại để tự nhắc: "ĐẢO CHIỀU NGAY!"',
      workedExample: {
        problem: 'Cho $a > b$. Chứng minh $5 - 2a < 5 - 2b$.',
        steps: [
          'Nhân hai vế $a > b$ với số âm $-2$ (đổi chiều): $-2a < -2b$.',
          'Cộng thêm $5$ vào hai vế (giữ nguyên chiều): $5 - 2a < 5 - 2b$.'
        ],
        answer: 'Đã chứng minh $5 - 2a < 5 - 2b$.'
      },
      keyTakeaway: 'Cộng/trừ & nhân dương giữ chiều; nhân/chia số ÂM bắt buộc ĐẢO CHIỀU.',
      miniQuiz: [
        {
          id: 'm2006-8-4-s1-q1',
          question: 'Nếu $-3a \\le -3b$ thì kết luận nào sau đây ĐÚNG?',
          options: ['A. $a \\le b$', 'B. $a \\ge b$', 'C. $a < b$', 'D. $a + 3 \\le b + 3$'],
          correctIndex: 1,
          explanation: 'Chia cả hai vế cho $-3 < 0$ phải đổi chiều thành $a \\ge b$.'
        },
        {
          id: 'm2006-8-4-s1-q2',
          question: 'Cho $m < n$, bất đẳng thức nào SAI?',
          options: ['A. $m - 4 < n - 4$', 'B. $2m + 1 < 2n + 1$', 'C. $-m < -n$', 'D. $\\frac{m}{3} < \\frac{n}{3}$'],
          correctIndex: 2,
          explanation: 'Nhân với $-1 < 0$ phải đổi chiều thành $-m > -n$.'
        }
      ],
      miniEssay: {
        id: 'm2006-8-4-s1-e1',
        question: 'Chứng minh rằng $x^2 + 4y^2 \\ge 4xy$ với mọi số thực $x, y$.',
        hint: 'Xét hiệu $x^2 + 4y^2 - 4xy = (x - 2y)^2 \\ge 0$.',
        rubricChecklist: ['Chuyển vế $x^2 - 4xy + 4y^2 = (x - 2y)^2$.', 'Khẳng định $(x - 2y)^2 \\ge 0 \\implies x^2 + 4y^2 \\ge 4xy$.'],
        sampleAnswer: 'Ta xét hiệu: $(x^2 + 4y^2) - 4xy = x^2 - 4xy + 4y^2 = (x - 2y)^2 \\ge 0$ với mọi $x, y \\in \\mathbb{R}$. Vậy $x^2 + 4y^2 \\ge 4xy$.'
      }
    },
    {
      stepTitle: '2. Bất phương trình Bậc nhất Một ẩn & Biểu diễn trên Trục số',
      stepType: 'derivation',
      quickIntuition:
        'Bất phương trình bậc nhất $ax + b < 0$ giải gần giống phương trình, cho ra một **nửa trục số** làm nghiệm: dấu "$<, >$" dùng ngoặc tròn **$($ / $)$**, còn dấu "$\\le, \\ge$" có dấu bằng thì dùng ngoặc vuông **$[$ / $]$**!',
      stepByStepNotes: [
        'Bước 1: Chuyển vế đổi dấu để đưa ẩn $x$ sang trái, số sang phải.',
        'Bước 2: Chia cả hai vế cho hệ số của $x$ — nếu hệ số ÂM thì ĐỔI CHIỀU!',
        'Bước 3: Vẽ trục số, đặt đúng dấu ngoặc vuông/tròn tại mốc nghiệm và gạch bỏ phần không thỏa mãn.'
      ],
      conceptSection:
        '• **Quy tắc ngoặc trên trục số**:\n  - Có dấu bằng ($\\ge, \\le$): ngoặc vuông $[\\ ]$.\n  - Không dấu bằng ($>, <$): ngoặc tròn $(\\ )$.\n• Mũi tên ngoặc luôn quay về phía **lấy nghiệm** (không gạch).',
      formulaSection: {
        primaryFormula: 'ax + b > 0 \\implies \\begin{cases} x > -\\frac{b}{a} & (a > 0) \\\\ x < -\\frac{b}{a} & (a < 0) \\end{cases}',
        secondaryFormulas: ['\\{x \\mid x \\ge k\\} \\to [k; +\\infty), \\qquad \\{x \\mid x < k\\} \\to (-\\infty; k)'],
        variablesNote: '• Phải ghi câu kết luận tập nghiệm bằng kí hiệu $\\{x \\mid \\dots\\}$ đầy đủ!'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Khi chia cho $-2$ trong $-2x \\le 6$ lại quên đổi chiều thành $x \\le -3$ (đúng phải là $x \\ge -3$!).',
      teacherExplanation: 'Nhớ cặp dấu ngoặc: "Bằng thì Vuông $[$, không Bằng thì Tròn $($", và nhớ gạch bỏ phần SAI trên trục số!',
      workedExample: {
        problem: 'Giải bất phương trình $3(x - 2) > 5x + 4$ và viết tập nghiệm.',
        steps: [
          'Nhân phá ngoặc: $3x - 6 > 5x + 4 \\iff 3x - 5x > 4 + 6 \\iff -2x > 10$.',
          'Chia cho $-2 < 0$ (đổi chiều): $x < -5$.'
        ],
        answer: 'Tập nghiệm $S = \\{x \\mid x < -5\\}$.'
      },
      keyTakeaway: 'Chia hệ số âm đổi chiều bất phương trình; có dấu $=$ dùng ngoặc vuông $[$, không có dùng tròn $($.',
      miniQuiz: [
        {
          id: 'm2006-8-4-s2-q1',
          question: 'Nghiệm của bất phương trình $12 - 3x \\ge 0$ là:',
          options: ['A. $x \\ge 4$', 'B. $x \\le 4$', 'C. $x \\le -4$', 'D. $x \\ge -4$'],
          correctIndex: 1,
          explanation: '$-3x \\ge -12 \\iff x \\le 4$ (chia cho $-3$ đổi chiều).'
        },
        {
          id: 'm2006-8-4-s2-q2',
          question: 'Giá trị $x = -2$ là nghiệm của bất phương trình nào dưới đây?',
          options: ['A. $x + 3 < 0$', 'B. $2x - 1 > 0$', 'C. $5 - x > 6$', 'D. $x^2 < 3$'],
          correctIndex: 2,
          explanation: 'Thay $x = -2$ vào C: $5 - (-2) = 7 > 6$ (đúng).'
        }
      ],
      miniEssay: {
        id: 'm2006-8-4-s2-e1',
        question: 'Tìm các số nguyên dương $x$ thỏa mãn bất phương trình $\\frac{2x - 1}{3} \\le 3$.',
        hint: 'Nhân $3$ hai vế giải được $x \\le 5$, rồi liệt kê số nguyên dương $1, 2, 3, 4, 5$.',
        rubricChecklist: ['Giải đúng bất phương trình $x \\le 5$.', 'Liệt kê đủ $5$ số nguyên dương $\\{1; 2; 3; 4; 5\\}$.'],
        sampleAnswer: 'Nhân cả hai vế với $3 > 0$: $2x - 1 \\le 9 \\iff 2x \\le 10 \\iff x \\le 5$. Vì $x$ là số nguyên dương nên $x \\in \\{1; 2; 3; 4; 5\\}$.'
      }
    },
    {
      stepTitle: '3. Phương trình Chứa dấu Giá trị Tuyệt đối $|A(x)| = B(x)$',
      stepType: 'example',
      quickIntuition:
        'Phá dấu $|A|$ giống như mở hai cánh cửa theo dấu của $A$: nếu $A \\ge 0$ thì giữ nguyên là $A$, còn nếu $A < 0$ thì đổi dấu thành $-A$. Phải kèm điều kiện từng nhánh rồi đối chiếu nghiệm!',
      stepByStepNotes: [
        'Bước 1 (Dạng $1$: $|A(x)| = m$ với $m \\ge 0$): Giải trực tiếp $A(x) = m$ hoặc $A(x) = -m$ (nếu $m < 0$ kết luận vô nghiệm ngay!).',
        'Bước 2 (Dạng $2$: $|A(x)| = B(x)$): Chia $2$ trường hợp xét dấu $A(x) \\ge 0$ (nhận nghiệm thỏa ĐK) và $A(x) < 0$ (nhận nghiệm thỏa ĐK).',
        'Bước 3 (Cách nhanh khi $B(x)$ đơn giản): Đặt điều kiện $B(x) \\ge 0$ rồi giải $A(x) = B(x)$ hoặc $A(x) = -B(x)$!'
      ],
      conceptSection:
        '• **Định nghĩa**: $|A| = A$ khi $A \\ge 0$; $|A| = -A$ khi $A < 0$.\n• **Tính chất luôn dương**: $|A(x)| \\ge 0 \\ \\forall x$.',
      formulaSection: {
        primaryFormula: '|A(x)| = B(x) \\iff \\begin{cases} B(x) \\ge 0 \\\\ A(x) = B(x) \\text{ hoặc } A(x) = -B(x) \\end{cases}',
        secondaryFormulas: ['|A| = |B| \\iff A = B \\text{ hoặc } A = -B'],
        variablesNote: '• Luôn kiểm tra lại nghiệm tìm được có làm cho vế phải $B(x) \\ge 0$ hay không!'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Gặp $|x - 2| = 2x - 5$, giải trường hợp 2 ra $x - 2 = -2x + 5 \\implies x = \\frac{7}{3}$, thay vào vế phải thấy $2\\cdot \\frac{7}{3} - 5 = -\\frac{1}{3} < 0$ (âm!) $\\implies$ PHẢI LOẠI nghiệm này!',
      teacherExplanation: 'Nhớ kiểm tra vế phải $B(x) \\ge 0$ vì trị tuyệt đối KHÔNG BAO GIỜ bằng một số âm!',
      workedExample: {
        problem: 'Giải phương trình $|x - 3| = 2x - 3$.',
        steps: [
          'Trường hợp 1 ($x - 3 \\ge 0 \\iff x \\ge 3$): PT trở thành $x - 3 = 2x - 3 \\iff x = 0$ (Loại vì $0 < 3$).',
          'Trường hợp 2 ($x - 3 < 0 \\iff x < 3$): PT trở thành $3 - x = 2x - 3 \\iff 3x = 6 \\iff x = 2$ (Nhận vì $2 < 3$).'
        ],
        answer: '$S = \\{2\\}$.'
      },
      keyTakeaway: 'Chia $2$ nhánh xét dấu $A \\ge 0$ và $A < 0$, hoặc đặt $B \\ge 0$ rồi đối chiếu điều kiện.',
      miniQuiz: [
        {
          id: 'm2006-8-4-s3-q1',
          question: 'Tập nghiệm của phương trình $|2x - 1| = 5$ là:',
          options: ['A. $\\{3\\}$', 'B. $\\{-2; 3\\}$', 'C. $\\{-3; 2\\}$', 'D. $\\varnothing$'],
          correctIndex: 1,
          explanation: '$2x - 1 = 5 \\implies x = 3$; $2x - 1 = -5 \\implies x = -2$.'
        },
        {
          id: 'm2006-8-4-s3-q2',
          question: 'Số nghiệm của phương trình $|x + 4| = -2$ là:',
          options: ['A. $0$ (vô nghiệm)', 'B. $1$ nghiệm', 'C. $2$ nghiệm', 'D. Vô số nghiệm'],
          correctIndex: 0,
          explanation: '$|x + 4| \\ge 0$ nên không thể bằng $-2 < 0$.'
        }
      ],
      miniEssay: {
        id: 'm2006-8-4-s3-e1',
        question: 'Giải phương trình: $|x + 2| = 3x - 4$.',
        hint: 'Đặt điều kiện vế phải $3x - 4 \\ge 0 \\iff x \\ge \\frac{4}{3}$, rồi giải $x + 2 = 3x - 4$ và $x + 2 = 4 - 3x$.',
        rubricChecklist: ['Đặt đúng ĐK $x \\ge \\frac{4}{3}$ (hoặc xét 2 TH $x \\ge -2$ và $x < -2$).', 'Loại $x = \\frac{1}{2}$, chỉ nhận $x = 3$.'],
        sampleAnswer: 'Điều kiện $3x - 4 \\ge 0 \\iff x \\ge \\frac{4}{3}$. Ta có $x + 2 = 3x - 4 \\iff 2x = 6 \\iff x = 3$ (nhận); hoặc $x + 2 = -3x + 4 \\iff 4x = 2 \\iff x = \\frac{1}{2}$ (loại vì $< \\frac{4}{3}$). Vậy $S = \\{3\\}$.'
      }
    }
  ],
  'math-2006-8-5': [
    {
      stepTitle: '1. Tứ giác, Đường trung bình & Hình đối xứng trục – đối xứng tâm',
      stepType: 'concept',
      quickIntuition:
        'Hai điểm đối xứng qua đường thẳng $d$ thì $d$ là **trung trực** của đoạn nối; hai điểm đối xứng qua tâm $O$ thì $O$ là **trung điểm**! Hãy bật chế độ **Đối xứng 2D** ở bảng vẽ bên dưới để kéo điểm và thấy bóng phản chiếu trực tiếp!',
      stepByStepNotes: [
        'Bước 1: Tổng $4$ góc tứ giác $= 360^\\circ$; đường trung bình hình thang song song hai đáy và bằng **nửa tổng hai đáy** $MN = \\frac{AB + CD}{2}$.',
        'Bước 2 (Đối xứng trục $d$): Hình thang cân ($1$ trục), Hình chữ nhật ($2$ trục), Hình thoi ($2$ trục), Hình vuông ($4$ trục).',
        'Bước 3 (Đối xứng tâm $O$): Hình bình hành, Hình chữ nhật, Hình thoi, Hình vuông nhận giao điểm hai đường chéo làm tâm đối xứng.'
      ],
      conceptSection:
        '• **Đường trung bình hình thang**: Nối trung điểm hai cạnh bên $\\implies$ song song hai đáy và $MN = \\frac{a + b}{2}$.\n• **Hình thang cân** có trục đối xứng nhưng KHÔNG có tâm đối xứng; **Hình bình hành** có tâm đối xứng nhưng KHÔNG có trục đối xứng!',
      formulaSection: {
        primaryFormula: 'MN_{\\text{ĐTB thang}} = \\frac{a + b}{2}, \\qquad \\widehat{A} + \\widehat{B} + \\widehat{C} + \\widehat{D} = 360^\\circ',
        secondaryFormulas: ['S_{\\text{thang}} = \\frac{a + b}{2} \\cdot h = MN \\cdot h'],
        variablesNote: '• Chọn **Đối xứng 2D** trên bảng vẽ bên dưới để trải nghiệm gấp trục & quay $180^\\circ$ qua tâm!'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Đường trung bình của hình thang không đi qua giao điểm hai đường chéo đâu nhé (trừ khi hai đáy bằng nhau thành hình bình hành)!',
      teacherExplanation: 'Đoạn nối 2 trung điểm cạnh bên hình thang $= \\frac{a + b}{2}$; còn đoạn nối 2 trung điểm đường chéo hình thang $= \\frac{|a - b|}{2}$!',
      workedExample: {
        problem: 'Cho hình thang $ABCD$ ($AB // CD$) có đáy nhỏ $AB = 6\\text{ cm}$, đường trung bình $MN = 10\\text{ cm}$. Tính đáy lớn $CD$.',
        steps: [
          'Áp dụng công thức đường trung bình: $MN = \\frac{AB + CD}{2}$.',
          'Thay số: $10 = \\frac{6 + CD}{2} \\implies 6 + CD = 20 \\implies CD = 14\\text{ cm}$.'
        ],
        answer: '$CD = 14\\text{ cm}$.'
      },
      keyTakeaway: 'ĐTB hình thang $= \\frac{a + b}{2}$; Hình thang cân có trục đối xứng, Hình bình hành có tâm đối xứng.',
      miniQuiz: [
        {
          id: 'm2006-8-5-s1-q1',
          question: 'Hình thang có độ dài hai đáy là $8\\text{ cm}$ và $14\\text{ cm}$. Độ dài đường trung bình của hình thang là:',
          options: ['A. $6\\text{ cm}$', 'B. $11\\text{ cm}$', 'C. $22\\text{ cm}$', 'D. $3\\text{ cm}$'],
          correctIndex: 1,
          explanation: '$\\frac{8 + 14}{2} = 11\\text{ cm}$.'
        },
        {
          id: 'm2006-8-5-s1-q2',
          question: 'Tứ giác nào sau đây có tâm đối xứng NHƯNG không có trục đối xứng?',
          options: ['A. Hình thang cân', 'B. Hình chữ nhật', 'C. Hình bình hành (tổng quát)', 'D. Hình thoi'],
          correctIndex: 2,
          explanation: 'Hình bình hành tổng quát có tâm đối xứng tại giao $2$ đường chéo, không có trục đối xứng.'
        }
      ],
      miniEssay: {
        id: 'm2006-8-5-s1-e1',
        question: 'Cho hình thang $ABCD$ ($AB // CD$) có $AB = 4\\text{ cm}, CD = 10\\text{ cm}$. Gọi $M, N$ là trung điểm $AD, BC$; $MN$ cắt $AC, BD$ tại $P, Q$. Tính $MN$ và $PQ$.',
        hint: '$MN = \\frac{10+4}{2} = 7\\text{ cm}$; $MP$ là ĐTB $\\triangle ADC$ ($5\\text{ cm}$), $MQ$ là ĐTB $\\triangle ADB$ ($2\\text{ cm}$).',
        rubricChecklist: ['Tính đúng $MN = 7\\text{ cm}$.', 'Tính đúng $PQ = MP - MQ = 5 - 2 = 3\\text{ cm}$.'],
        sampleAnswer: 'Đường trung bình hình thang: $MN = \\frac{4 + 10}{2} = 7\\text{ cm}$. Trong $\\triangle ADC$, $MP$ là đường trung bình nên $MP = \\frac{CD}{2} = 5\\text{ cm}$. Trong $\\triangle ADB$, $MQ$ là đường trung bình nên $MQ = \\frac{AB}{2} = 2\\text{ cm}$. Vậy $PQ = MP - MQ = 5 - 2 = 3\\text{ cm}$.'
      }
    },
    MATH_CUSTOM_LECTURE_STEPS_MIDDLE_8['math-8-b3'][1],
    MATH_CUSTOM_LECTURE_STEPS_MIDDLE_8['math-8-b3'][2]
  ],
  'math-2006-8-6': [
    MATH_CUSTOM_LECTURE_STEPS_MIDDLE_8['math-8-b4'][0],
    MATH_CUSTOM_LECTURE_STEPS_MIDDLE_8['math-8-b4'][1],
    MATH_CUSTOM_LECTURE_STEPS_MIDDLE_8['math-8-b5'][0]
  ],
  'math-2006-8-7': clone8('math-2006-8-7', 'math-8-b8', '1. Phân tích Đa thức thành Nhân tử & Chia Đa thức một biến (SGK 2006)'),
  'math-2006-8-8': [
    {
      stepTitle: '1. Đa giác, Đa giác đều & Tổng các Góc Đa giác $n$ cạnh',
      stepType: 'concept',
      quickIntuition:
        'Từ một đỉnh của đa giác lồi $n$ cạnh, kẻ các đường chéo ta chia đa giác thành đúng **$(n - 2)$ tam giác**, suy ra ngay tổng mọi góc trong bằng **$(n - 2)\\cdot 180^\\circ$**! Hãy bấm chọn **Lục giác đều** ở bảng 2D bên dưới để kiểm chứng!',
      stepByStepNotes: [
        'Bước 1: Đếm số cạnh $n$ (ngũ giác $n=5$, lục giác $n=6$, bát giác $n=8$).',
        'Bước 2: Tổng số đo $n$ góc trong $= (n - 2)\\cdot 180^\\circ$; số đường chéo $= \\frac{n(n - 3)}{2}$.',
        'Bước 3: Với **đa giác đều**, mọi cạnh bằng nhau và mọi góc bằng nhau $= \\frac{(n - 2)\\cdot 180^\\circ}{n}$.'
      ],
      conceptSection:
        '• **Bảng góc đa giác đều quen thuộc**:\n  - Tam giác đều ($n=3$): $60^\\circ$.\n  - Hình vuông ($n=4$): $90^\\circ$.\n  - Ngũ giác đều ($n=5$): $108^\\circ$.\n  - Lục giác đều ($n=6$): $120^\\circ$.',
      formulaSection: {
        primaryFormula: '\\sum \\widehat{A_i} = (n - 2)\\cdot 180^\\circ, \\qquad \\alpha_{\\text{đều}} = \\frac{(n - 2)\\cdot 180^\\circ}{n}',
        secondaryFormulas: ['\\text{Số đường chéo } = \\frac{n(n - 3)}{2}'],
        variablesNote: '• Tổng các góc NGOÀI của mọi đa giác lồi bất kì luôn không đổi bằng $360^\\circ$!'
      },
      deepDiveSection:
        '• **Ứng dụng tổ ong**: Lục giác đều ($120^\\circ$) chia hết $360^\\circ$ ($360 : 120 = 3$) nên lát kín mặt phẳng không khe hở với chu vi nhỏ nhất!',
      teacherExplanation: 'Lấy $(n - 2)$ nhân $180^\\circ$ là ra tổng các góc — thử kiểm tra $n=3 \\to 180^\\circ$, $n=4 \\to 360^\\circ$ chuẩn không cần chỉnh!',
      workedExample: {
        problem: 'Tính tổng số đo các góc trong, số đo mỗi góc và số đường chéo của một lục giác đều ($n = 6$).',
        steps: [
          'Tổng góc: $(6 - 2) \\cdot 180^\\circ = 720^\\circ$.',
          'Mỗi góc lục giác đều: $720^\\circ : 6 = 120^\\circ$.',
          'Số đường chéo: $\\frac{6(6 - 3)}{2} = 9$ đường chéo.'
        ],
        answer: '$720^\\circ$; mỗi góc $120^\\circ$; $9$ đường chéo.'
      },
      keyTakeaway: 'Tổng góc $n$-giác $= (n - 2)\\cdot 180^\\circ$; số đường chéo $= \\frac{n(n-3)}{2}$.',
      miniQuiz: [
        {
          id: 'm2006-8-8-s1-q1',
          question: 'Tổng số đo các góc của một hình ngũ giác ($5$ cạnh) bằng:',
          options: ['A. $360^\\circ$', 'B. $540^\\circ$', 'C. $720^\\circ$', 'D. $900^\\circ$'],
          correctIndex: 1,
          explanation: '$(5 - 2) \\cdot 180^\\circ = 3 \\cdot 180^\\circ = 540^\\circ$.'
        },
        {
          id: 'm2006-8-8-s1-q2',
          question: 'Một đa giác đều có tổng số đo các góc bằng $1080^\\circ$. Số cạnh của đa giác là:',
          options: ['A. $6$', 'B. $7$', 'C. $8$', 'D. $9$'],
          correctIndex: 2,
          explanation: '$(n - 2) \\cdot 180 = 1080 \\implies n - 2 = 6 \\implies n = 8$ (bát giác đều).'
        }
      ],
      miniEssay: {
        id: 'm2006-8-8-s1-e1',
        question: 'Tính số đo mỗi góc của một hình bát giác đều ($8$ cạnh) và số đường chéo của nó.',
        hint: 'Thay $n = 8$ vào $\\frac{(n-2)\\cdot 180^\\circ}{n}$ và $\\frac{n(n-3)}{2}$.',
        rubricChecklist: ['Tính đúng mỗi góc $\\frac{6\\cdot 180^\\circ}{8} = 135^\\circ$.', 'Tính đúng số đường chéo $\\frac{8\\cdot 5}{2} = 20$.'],
        sampleAnswer: 'Số đo mỗi góc của bát giác đều là $\\frac{(8 - 2)\\cdot 180^\\circ}{8} = \\frac{1080^\\circ}{8} = 135^\\circ$. Số đường chéo là $\\frac{8(8 - 3)}{2} = 20$ (đường chéo).'
      }
    },
    {
      stepTitle: '2. Diện tích Hình chữ nhật, Tam giác & Hình bình hành trên Bảng 2D',
      stepType: 'derivation',
      quickIntuition:
        'Mọi công thức diện tích đa giác đều suy ra từ **Hình chữ nhật $S = a\\cdot b$**: cắt đôi chéo hình chữ nhật được Tam giác vuông; trượt phần thừa của Hình bình hành từ trái sang phải ghép lại được chính Hình chữ nhật $S = a\\cdot h$!',
      stepByStepNotes: [
        'Bước 1: Diện tích **Hình chữ nhật**: $S = a\\cdot b$; **Hình vuông**: $S = a^2$.',
        'Bước 2: Diện tích **Tam giác**: $S = \\frac{1}{2} a \\cdot h$ (hai tam giác chung đáy và cùng chiều cao luôn có diện tích bằng nhau!).',
        'Bước 3: Diện tích **Hình bình hành**: $S = a \\cdot h$ (cạnh đáy nhân chiều cao tương ứng vuông góc với cạnh đó!).'
      ],
      conceptSection:
        '• **Tính chất bất biến diện tích**: Hai hình bằng nhau có diện tích bằng nhau; chia hình thành nhiều phần không chồng lấn thì $S = S_1 + S_2 + \\dots$.\n• **Đường trung tuyến $AM$ chia đôi diện tích**: $S_{ABM} = S_{ACM} = \\frac{1}{2} S_{ABC}$.',
      formulaSection: {
        primaryFormula: 'S_{\\triangle} = \\frac{1}{2} a \\cdot h, \\qquad S_{\\text{bình hành}} = a \\cdot h',
        secondaryFormulas: ['S_{\\triangle \\text{ vuông}} = \\frac{1}{2} a \\cdot b, \\qquad S_{\\text{hcn}} = a \\cdot b'],
        variablesNote: '• Hãy chọn **Hình bình hành** ở bảng 2D bên dưới và kéo cạnh đáy/chiều cao để xem $S$ cập nhật tức thì!'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Tính diện tích hình bình hành lấy $a\\cdot b$ (hai cạnh kề nhân nhau) là SAI! Phải nhân với **chiều cao $h$** hạ vuông góc xuống cạnh đáy $a$.',
      teacherExplanation: 'Trung tuyến luôn chia tam giác thành hai nửa có DIỆN TÍCH BẰNG NHAU — chiêu siêu nhanh giải các bài toán chia hình!',
      workedExample: {
        problem: 'Cho $\\triangle ABC$ có diện tích $30\\text{ cm}^2$. Gọi $M$ là trung điểm $BC$, $N$ là trung điểm $AM$. Tính diện tích $\\triangle ABN$.',
        steps: [
          '$AM$ là trung tuyến $\\triangle ABC \\implies S_{ABM} = \\frac{1}{2} S_{ABC} = 15\\text{ cm}^2$.',
          '$BN$ là trung tuyến $\\triangle ABM \\implies S_{ABN} = \\frac{1}{2} S_{ABM} = 7{,}5\\text{ cm}^2$.'
        ],
        answer: '$7{,}5\\text{ cm}^2$.'
      },
      keyTakeaway: 'Hình bình hành $S = a\\cdot h$; Tam giác $S = \\frac{1}{2}a\\cdot h$; trung tuyến chia đôi diện tích.',
      miniQuiz: [
        {
          id: 'm2006-8-8-s2-q1',
          question: 'Một hình bình hành có cạnh đáy $12\\text{ cm}$ và chiều cao tương ứng $5\\text{ cm}$. Diện tích của nó là:',
          options: ['A. $30\\text{ cm}^2$', 'B. $60\\text{ cm}^2$', 'C. $34\\text{ cm}^2$', 'D. $17\\text{ cm}^2$'],
          correctIndex: 1,
          explanation: '$S = a\\cdot h = 12 \\cdot 5 = 60\\text{ cm}^2$.'
        },
        {
          id: 'm2006-8-8-s2-q2',
          question: 'Nếu tăng chiều dài hình chữ nhật lên $3$ lần và giảm chiều rộng đi $2$ lần thì diện tích mới thay đổi thế nào?',
          options: ['A. Tăng $6$ lần', 'B. Tăng $1{,}5$ lần', 'C. Giảm $1{,}5$ lần', 'D. Không đổi'],
          correctIndex: 1,
          explanation: '$S\' = (3a)\\cdot \\left(\\frac{b}{2}\\right) = \\frac{3}{2} ab = 1{,}5 S$.'
        }
      ],
      miniEssay: {
        id: 'm2006-8-8-s2-e1',
        question: 'Cho hình chữ nhật $ABCD$ có diện tích $48\\text{ cm}^2$. Lấy một điểm $M$ bất kì trên cạnh $AB$. Tính diện tích tam giác $MCD$.',
        hint: '$\\triangle MCD$ có đáy $CD$ và chiều cao đúng bằng chiều rộng $AD$.',
        rubricChecklist: ['Chỉ ra chiều cao từ $M$ xuống $CD$ bằng $AD$.', 'Tính $S_{MCD} = \\frac{1}{2} CD\\cdot AD = \\frac{1}{2} S_{ABCD} = 24\\text{ cm}^2$.'],
        sampleAnswer: 'Tam giác $MCD$ có cạnh đáy $CD$ và chiều cao hạ từ $M$ xuống $CD$ bằng đúng $AD$. Do đó $S_{MCD} = \\frac{1}{2} CD \\cdot AD = \\frac{1}{2} S_{ABCD} = \\frac{48}{2} = 24\\text{ cm}^2$.'
      }
    },
    {
      stepTitle: '3. Diện tích Hình thang, Hình thoi & Chia Đa giác trên Bảng 2D',
      stepType: 'example',
      quickIntuition:
        'Bất kì tứ giác nào có **hai đường chéo vuông góc** ($d_1 \\perp d_2$) — bao gồm Hình thoi và Hình vuông — đều tính gọn bằng công thức **$S = \\frac{1}{2} d_1 \\cdot d_2$**! Hãy thử ngay với **Hình thoi** trên bảng 2D bên dưới!',
      stepByStepNotes: [
        'Bước 1 (Hình thang): $S = \\frac{a + b}{2} \\cdot h$ (bằng đường trung bình nhân chiều cao).',
        'Bước 2 (Tứ giác có 2 đường chéo vuông góc / Hình thoi): $S = \\frac{1}{2} d_1 \\cdot d_2$ (bằng nửa tích hai đường chéo).',
        'Bước 3 (Đa giác bất kì): Chia nhỏ thành các tam giác, hình thang vuông, hình chữ nhật không chồng nhau rồi cộng tổng diện tích.'
      ],
      conceptSection:
        '• **Diện tích Hình thoi 2 cách**: Cách 1: $S = \\frac{1}{2} d_1\\cdot d_2$; Cách 2: Coi như hình bình hành $S = a \\cdot h$.\n• **Chiêu giải nhanh đường cao hình thoi**: Tính $S$ bằng $\\frac{1}{2} d_1 d_2$ trước rồi chia cho cạnh $a$ để tìm chiều cao $h$!',
      formulaSection: {
        primaryFormula: 'S_{\\text{thang}} = \\frac{(a + b)h}{2}, \\qquad S_{\\text{thoi}} = \\frac{1}{2} d_1 \\cdot d_2 = a \\cdot h',
        secondaryFormulas: ['S_{\\text{đa giác}} = \\sum S_i'],
        variablesNote: '• Hãy chọn **Hình thoi** trên bảng 2D bên dưới, kéo hai đường chéo $d_1, d_2$ để kiểm chứng diện tích đổi trực tiếp!'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Quên chia $2$ khi tính $S_{\\text{thoi}} = d_1\\cdot d_2$ (sai mất gấp đôi!). Thực ra $d_1\\cdot d_2$ là diện tích hình chữ nhật bao quanh hình thoi, nên hình thoi chỉ chiếm đúng một nửa!',
      teacherExplanation: 'Tứ giác cứ có hai đường chéo VUÔNG GÓC là tính ngay $S = \\frac{1}{2} d_1 \\cdot d_2$ — không cần phải hình thoi mới dùng được đâu!',
      workedExample: {
        problem: 'Một hình thoi có cạnh $10\\text{ cm}$, đường chéo $AC = 12\\text{ cm}$, $BD = 16\\text{ cm}$. Tính chiều cao $h$ của hình thoi.',
        steps: [
          'Tính diện tích theo đường chéo: $S = \\frac{1}{2} \\cdot 12 \\cdot 16 = 96\\text{ cm}^2$.',
          'Mặt khác $S = a \\cdot h \\implies h = \\frac{96}{10} = 9{,}6\\text{ cm}$.'
        ],
        answer: '$h = 9{,}6\\text{ cm}$.'
      },
      keyTakeaway: 'Thang: $\\frac{a+b}{2}h$; Hai chéo vuông góc / Thoi: $\\frac{1}{2}d_1 d_2$; Đa giác chia nhỏ thành tam giác/hình thang.',
      miniQuiz: [
        {
          id: 'm2006-8-8-s3-q1',
          question: 'Tứ giác $ABCD$ có $AC \\perp BD$, biết $AC = 8\\text{ cm}, BD = 11\\text{ cm}$. Diện tích $ABCD$ bằng:',
          options: ['A. $88\\text{ cm}^2$', 'B. $44\\text{ cm}^2$', 'C. $19\\text{ cm}^2$', 'D. $22\\text{ cm}^2$'],
          correctIndex: 1,
          explanation: '$S = \\frac{1}{2} \\cdot 8 \\cdot 11 = 44\\text{ cm}^2$.'
        },
        {
          id: 'm2006-8-8-s3-q2',
          question: 'Hình thang có đường trung bình dài $15\\text{ cm}$ và chiều cao $6\\text{ cm}$ có diện tích là:',
          options: ['A. $45\\text{ cm}^2$', 'B. $90\\text{ cm}^2$', 'C. $180\\text{ cm}^2$', 'D. $21\\text{ cm}^2$'],
          correctIndex: 1,
          explanation: '$S = \\text{ĐTB} \\cdot h = 15 \\cdot 6 = 90\\text{ cm}^2$.'
        }
      ],
      miniEssay: {
        id: 'm2006-8-8-s3-e1',
        question: 'Hình thang $ABCD$ ($AB // CD$) có đáy lớn $CD = 12\\text{ cm}$, đáy nhỏ $AB = 8\\text{ cm}$, diện tích $50\\text{ cm}^2$. Tính chiều cao $h$ của hình thang.',
        hint: 'Thay vào $S = \\frac{a+b}{2}\\cdot h$.',
        rubricChecklist: ['Lập phương trình $\\frac{12 + 8}{2}\\cdot h = 50$.', 'Giải ra $h = 5\\text{ cm}$.'],
        sampleAnswer: 'Ta có $S = \\frac{AB + CD}{2}\\cdot h \\implies 50 = \\frac{8 + 12}{2}\\cdot h = 10h \\implies h = 5\\text{ cm}$.'
      }
    }
  ],
  'math-2006-8-9': [
    MATH_CUSTOM_LECTURE_STEPS_MIDDLE_8['math-8-b4'][1],
    MATH_CUSTOM_LECTURE_STEPS_MIDDLE_8['math-8-b9'][0],
    MATH_CUSTOM_LECTURE_STEPS_MIDDLE_8['math-8-b9'][1]
  ],
  'math-2006-8-10': [
    {
      stepTitle: '1. Hình hộp chữ nhật & Hình lập phương trong Không gian (SGK 2006)',
      stepType: 'concept',
      quickIntuition:
        'Mỗi phòng học là một hình hộp chữ nhật: các bức tường vuông góc với sàn nhà, các mép trần song song với mép sàn! Từ một khối hộp $a \\times b \\times c$ ta tính ngay được $S_{xq}, S_{tp}$ và $V$.',
      stepByStepNotes: [
        'Bước 1: Nhận diện cặp đường thẳng song song, đường thẳng song song mặt phẳng và đường thẳng vuông góc mặt phẳng.',
        'Bước 2: Áp dụng $S_{xq} = 2(a + b)h$, $S_{tp} = S_{xq} + 2ab$, $V = a\\cdot b\\cdot h$.',
        'Bước 3: Đường chéo không gian hình hộp (dùng Pythagore 2 lần): $D = \\sqrt{a^2 + b^2 + h^2}$.'
      ],
      conceptSection:
        '• **Dấu hiệu đường thẳng vuông góc mặt phẳng**: Đường thẳng $d$ vuông góc với **hai đường thẳng cắt nhau** nằm trong mặt phẳng $(P)$ thì $d \\perp (P)$.\n• **Hình lập phương cạnh $a$**: $S_{tp} = 6a^2$, $V = a^3$, đường chéo $D = a\\sqrt{3}$.',
      formulaSection: {
        primaryFormula: 'V = a \\cdot b \\cdot h, \\qquad D = \\sqrt{a^2 + b^2 + h^2}',
        secondaryFormulas: ['S_{xq} = 2(a + b)h, \\qquad S_{tp} = 2(ab + bh + ah)'],
        variablesNote: '• Hãy mở bảng **Khai triển khối** bên dưới và chuyển qua tab 3D để quan sát trực tiếp $6$ mặt gập lại!'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Đường chéo mặt đáy là $\\sqrt{a^2 + b^2}$, còn đường chéo không gian xuyên qua ruột hình hộp phải cộng thêm $h^2$: $\\sqrt{a^2 + b^2 + h^2}$!',
      teacherExplanation: 'Kiến thức hình hộp & lập phương học ở lớp 8 này là nền tảng cho Hình học không gian lớp 11–12!',
      workedExample: {
        problem: 'Tính độ dài đường chéo không gian của hình hộp chữ nhật kích thước $3\\text{ cm} \\times 4\\text{ cm} \\times 12\\text{ cm}$.',
        steps: [
          'Đường chéo mặt đáy: $d_{\\text{đáy}} = \\sqrt{3^2 + 4^2} = 5\\text{ cm}$.',
          'Đường chéo hình hộp: $D = \\sqrt{5^2 + 12^2} = \\sqrt{25 + 144} = 13\\text{ cm}$.'
        ],
        answer: '$13\\text{ cm}$.'
      },
      keyTakeaway: '$V = abh$; đường chéo không gian $D = \\sqrt{a^2 + b^2 + h^2}$.',
      miniQuiz: [
        {
          id: 'm2006-8-10-s1-q1',
          question: 'Hình lập phương có diện tích một mặt bằng $16\\text{ cm}^2$. Thể tích của hình lập phương đó là:',
          options: ['A. $32\\text{ cm}^3$', 'B. $64\\text{ cm}^3$', 'C. $96\\text{ cm}^3$', 'D. $48\\text{ cm}^3$'],
          correctIndex: 1,
          explanation: 'Cạnh $a = \\sqrt{16} = 4\\text{ cm} \\implies V = 4^3 = 64\\text{ cm}^3$.'
        },
        {
          id: 'm2006-8-10-s1-q2',
          question: 'Đường chéo không gian của hình lập phương cạnh $2\\text{ cm}$ bằng:',
          options: ['A. $2\\sqrt{2}\\text{ cm}$', 'B. $2\\sqrt{3}\\text{ cm}$', 'C. $6\\text{ cm}$', 'D. $4\\text{ cm}$'],
          correctIndex: 1,
          explanation: '$\\sqrt{2^2 + 2^2 + 2^2} = \\sqrt{12} = 2\\sqrt{3}\\text{ cm}$.'
        }
      ],
      miniEssay: {
        id: 'm2006-8-10-s1-e1',
        question: 'Một hình hộp chữ nhật có thể tích $240\\text{ cm}^3$, chiều dài $10\\text{ cm}$, chiều rộng $6\\text{ cm}$. Tính chiều cao và diện tích xung quanh hình hộp.',
        hint: 'Tìm $h = \\frac{V}{a\\cdot b}$, rồi tính $S_{xq} = 2(a+b)h$.',
        rubricChecklist: ['Tính đúng $h = \\frac{240}{10\\cdot 6} = 4\\text{ cm}$.', 'Tính $S_{xq} = 2(10 + 6)\\cdot 4 = 128\\text{ cm}^2$.'],
        sampleAnswer: 'Chiều cao hình hộp: $h = \\frac{240}{10 \\cdot 6} = 4\\text{ cm}$. Diện tích xung quanh: $S_{xq} = 2(10 + 6)\\cdot 4 = 128\\text{ cm}^2$.'
      }
    },
    {
      stepTitle: '2. Hình Lăng trụ đứng & Công thức $S_{xq} = 2p\\cdot h,\\ V = S\\cdot h$ (SGK 2006)',
      stepType: 'derivation',
      quickIntuition:
        'Bất kể đáy lăng trụ đứng là tam giác, hình thang hay ngũ giác, các mặt bên đều là hình chữ nhật dựng đứng nên công thức luôn thống nhất tuyệt đối: **$S_{xq} = \\text{Chu vi đáy} \\times \\text{Chiều cao}$** và **$V = \\text{Diện tích đáy} \\times \\text{Chiều cao}$**!',
      stepByStepNotes: [
        'Bước 1: Xác định đúng hai mặt đáy song song bằng nhau để tính chu vi đáy $2p$ và diện tích đáy $S_{\\text{đáy}}$.',
        'Bước 2: Nhân chu vi đáy với chiều cao lăng trụ $h$ để ra $S_{xq}$.',
        'Bước 3: Nhân diện tích đáy với chiều cao $h$ để ra thể tích $V$.'
      ],
      conceptSection:
        '• **Tổng quát**: Hình hộp chữ nhật và hình lập phương thực chất chỉ là trường hợp đặc biệt của lăng trụ đứng đáy tứ giác!\n• Các cạnh bên của lăng trụ đứng vừa song song vừa bằng $h$, lại vuông góc với hai mặt đáy.',
      formulaSection: {
        primaryFormula: 'S_{xq} = 2p \\cdot h, \\qquad V = S_{\\text{đáy}} \\cdot h',
        secondaryFormulas: ['S_{tp} = S_{xq} + 2 S_{\\text{đáy}}'],
        variablesNote: '• $2p$ là chu vi đáy, $h$ là độ dài cạnh bên (chiều cao lăng trụ đứng).'
      },
      deepDiveSection:
        '• **Ví dụ hay**: Mương nước hay bể bơi có đáy là hình thang vuông thì lăng trụ đứng nằm ngang — chiều cao $h$ chính là chiều dài con mương!',
      teacherExplanation: 'Thấy chữ "Lăng trụ đứng", cứ lấy Đáy $\\times$ Cao ($V = S_{\\text{đáy}}\\cdot h$) và Chu vi đáy $\\times$ Cao ($S_{xq} = C_{\\text{đáy}}\\cdot h$)!',
      workedExample: {
        problem: 'Một lăng trụ đứng có đáy là hình thoi với hai đường chéo $6\\text{ cm}$ và $8\\text{ cm}$, chiều cao lăng trụ $10\\text{ cm}$. Tính cạnh đáy, $S_{xq}$ và $V$.',
        steps: [
          'Cạnh hình thoi đáy: $a = \\sqrt{3^2 + 4^2} = 5\\text{ cm} \\implies$ chu vi đáy $4\\cdot 5 = 20\\text{ cm}$.',
          '$S_{xq} = 20 \\cdot 10 = 200\\text{ cm}^2$.',
          'Diện tích đáy: $S_{\\text{đáy}} = \\frac{1}{2}\\cdot 6\\cdot 8 = 24\\text{ cm}^2 \\implies V = 24 \\cdot 10 = 240\\text{ cm}^3$.'
        ],
        answer: '$a = 5\\text{ cm}$, $S_{xq} = 200\\text{ cm}^2$, $V = 240\\text{ cm}^3$.'
      },
      keyTakeaway: 'Lăng trụ đứng: $S_{xq} = 2p\\cdot h$ và $V = S_{\\text{đáy}}\\cdot h$; phân biệt đúng hai mặt đáy song song.',
      miniQuiz: [
        {
          id: 'm2006-8-10-s2-q1',
          question: 'Lăng trụ đứng ngũ giác có tất cả bao nhiêu mặt bên hình chữ nhật?',
          options: ['A. $3$', 'B. $5$', 'C. $7$', 'D. $10$'],
          correctIndex: 1,
          explanation: 'Đáy $5$ cạnh $\\implies 5$ mặt bên hình chữ nhật (tổng $7$ mặt cả $2$ đáy).'
        },
        {
          id: 'm2006-8-10-s2-q2',
          question: 'Lăng trụ đứng có thể tích $180\\text{ cm}^3$ và chiều cao $12\\text{ cm}$ thì diện tích đáy bằng:',
          options: ['A. $15\\text{ cm}^2$', 'B. $30\\text{ cm}^2$', 'C. $45\\text{ cm}^2$', 'D. $12\\text{ cm}^2$'],
          correctIndex: 0,
          explanation: '$S_{\\text{đáy}} = \\frac{V}{h} = \\frac{180}{12} = 15\\text{ cm}^2$.'
        }
      ],
      miniEssay: {
        id: 'm2006-8-10-s2-e1',
        question: 'Một bể bơi hình lăng trụ đứng nằm ngang dài $25\\text{ m}$, rộng $10\\text{ m}$, đầu nông sâu $1{,}2\\text{ m}$ và đầu sâu sâu $2{,}2\\text{ m}$ (mặt cắt dọc hình thang). Tính thể tích nước tối đa bể chứa được.',
        hint: 'Đáy hình thang có 2 đáy $1{,}2\\text{ m}$ và $2{,}2\\text{ m}$, chiều cao thang $25\\text{ m}$; chiều cao lăng trụ là chiều rộng bể $10\\text{ m}$.',
        rubricChecklist: ['Tính $S_{\\text{thang}} = \\frac{1{,}2 + 2{,}2}{2}\\cdot 25 = 42{,}5\\text{ m}^2$.', 'Nhân $10\\text{ m}$ ra $V = 425\\text{ m}^3$.'],
        sampleAnswer: 'Mặt cắt dọc hình thang có diện tích $S_{\\text{đáy}} = \\frac{1{,}2 + 2{,}2}{2} \\cdot 25 = 42{,}5\\text{ m}^2$. Chiều cao lăng trụ là bề rộng bể $h = 10\\text{ m}$. Thể tích nước tối đa là $V = 42{,}5 \\cdot 10 = 425\\text{ m}^3$.'
      }
    },
    MATH_CUSTOM_LECTURE_STEPS_MIDDLE_8['math-8-b5'][1]
  ]
};
