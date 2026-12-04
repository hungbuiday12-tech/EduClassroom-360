import { LectureStep } from '../types';

export const MATH_CUSTOM_LECTURE_STEPS_MIDDLE_6: Record<string, LectureStep[]> = {
  'math-6-b1': [
    {
      stepTitle: '1. Tập hợp số tự nhiên $\\mathbb{N}$, $\\mathbb{N}^*$ & Thứ tự trên Tia số',
      stepType: 'concept',
      quickIntuition:
        'Tập hợp giống như một chiếc giỏ chứa các phần tử xác định: tập $\\mathbb{N} = \\{0; 1; 2; 3; \\dots\\}$ có số $0$, còn $\\mathbb{N}^* = \\{1; 2; 3; \\dots\\}$ bỏ số $0$ đi.',
      stepByStepNotes: [
        'Bước 1: Đọc kỹ đề xem yêu cầu $\\mathbb{N}$ (có số $0$) hay $\\mathbb{N}^*$ (bắt đầu từ $1$).',
        'Bước 2: Viết tập hợp bằng cách liệt kê trong ngoặc nhọn $\\{\\dots\\}$, mỗi phần tử chỉ ghi 1 lần.',
        'Bước 3: Dùng ký hiệu $\\in$ (thuộc) hoặc $\\notin$ (không thuộc) để chỉ quan hệ phần tử với tập hợp.'
      ],
      conceptSection:
        '• **Số tự nhiên**: $\\mathbb{N} = \\{0; 1; 2; 3; \\dots\\}$; $\\mathbb{N}^* = \\{1; 2; 3; \\dots\\}$.\n• **Hai cách cho tập hợp**: (1) Liệt kê các phần tử, (2) Chỉ ra tính chất đặc trưng (ví dụ $A = \\{x \\in \\mathbb{N} \\mid x < 5\\} = \\{0; 1; 2; 3; 4\\}$).\n• **Trên tia số nằm ngang**: điểm biểu diễn số nhỏ nằm bên trái điểm biểu diễn số lớn.',
      formulaSection: {
        primaryFormula: '\\mathbb{N} = \\{0; 1; 2; 3; \\dots\\}, \\qquad \\mathbb{N}^* = \\{1; 2; 3; \\dots\\}',
        secondaryFormulas: ['\\text{Số phần tử từ } a \\text{ đến } b: \\quad n = (b - a) + 1'],
        variablesNote: '• $a, b \\in \\mathbb{N}$ với $a \\le b$. Chú ý không quên cộng $1$ khi đếm cả hai đầu mút.'
      },
      deepDiveSection:
        '• **Số La Mã**: $I = 1$, $V = 5$, $X = 10$; viết bên trái để trừ ($IV = 4, IX = 9$), bên phải để cộng ($VI = 6, XI = 11$).\n• **Lỗi hay gặp**: Nhầm lẫn giữa $\\mathbb{N}$ và $\\mathbb{N}^*$, hoặc quên đếm số $0$ khi tìm tập các số tự nhiên nhỏ hơn $n$.',
      teacherExplanation:
        'Tập $\\mathbb{N}$ là nền móng của toàn bộ Số học. Hãy luôn kiểm tra xem số $0$ có được tính hay không!',
      workedExample: {
        problem: 'Viết tập hợp $A = \\{x \\in \\mathbb{N}^* \\mid x \\le 5\\}$ bằng cách liệt kê và cho biết $0 \\in A$ đúng hay sai.',
        steps: [
          'Vì $x \\in \\mathbb{N}^*$ nên $x \\ge 1$, kết hợp $x \\le 5$ ta được $A = \\{1; 2; 3; 4; 5\\}$.',
          'Số $0$ không thuộc $\\mathbb{N}^*$ nên viết $0 \\in A$ là SAI, phải viết $0 \\notin A$.'
        ],
        answer: '$A = \\{1; 2; 3; 4; 5\\}$; $0 \\notin A$.'
      },
      keyTakeaway: '$\\mathbb{N}$ có số $0$, $\\mathbb{N}^*$ khác $0$; hai số tự nhiên liên tiếp hơn kém nhau $1$ đơn vị.',
      miniQuiz: [
        {
          id: 'm6b1-s1-q1',
          question: 'Tập hợp $M = \\{x \\in \\mathbb{N} \\mid 3 < x \\le 7\\}$ viết dưới dạng liệt kê là:',
          options: ['A. $\\{3; 4; 5; 6; 7\\}$', 'B. $\\{4; 5; 6\\}$', 'C. $\\{4; 5; 6; 7\\}$', 'D. $\\{3; 4; 5; 6\\}$'],
          correctIndex: 2,
          explanation: 'Vì $x > 3$ nên không lấy $3$, còn $x \\le 7$ nên lấy cả $7$.'
        },
        {
          id: 'm6b1-s1-q2',
          question: 'Số La Mã $XIV$ biểu diễn giá trị nào trong hệ thập phân?',
          options: ['A. $16$', 'B. $14$', 'C. $15$', 'D. $24$'],
          correctIndex: 1,
          explanation: '$X = 10$ và $IV = 5 - 1 = 4 \\implies XIV = 14$.'
        }
      ],
      miniEssay: {
        id: 'm6b1-s1-e1',
        question: 'Có bao nhiêu số tự nhiên từ $15$ đến $42$ (tính cả $15$ và $42$)? Nêu cách tính nhanh.',
        hint: 'Dùng công thức $(b - a) + 1$.',
        rubricChecklist: ['Áp dụng đúng công thức $42 - 15 + 1$.', 'Ra đúng kết quả $28$ số.'],
        sampleAnswer: 'Số lượng các số tự nhiên từ $15$ đến $42$ là: $(42 - 15) + 1 = 28$ (số).'
      }
    },
    {
      stepTitle: '2. Phép tính Cộng – Trừ – Nhân – Chia & Tính nhanh',
      stepType: 'derivation',
      quickIntuition:
        'Tính nhanh nghĩa là gom các số tròn chục, tròn trăm lại với nhau ($25\\times 4 = 100$, $125\\times 8 = 1000$) trước khi tính thay vì làm máy móc từ trái sang phải.',
      stepByStepNotes: [
        'Bước 1: Quan sát xem có cặp số nào cộng thành $100, 1000$ hoặc nhân thành $100, 1000$ không.',
        'Bước 2: Nếu thấy thừa số giống nhau xuất hiện ở nhiều hạng tử, dùng tính chất phân phối $a\\cdot b + a\\cdot c = a\\cdot (b+c)$ đặt nhân tử chung.',
        'Bước 3: Với phép chia có dư: $a = b\\cdot q + r$ luôn nhớ số dư $0 \\le r < b$.'
      ],
      conceptSection:
        '• **Giao hoán & Kết hợp**: $a + b = b + a$; $a\\cdot b = b\\cdot a$.\n• **Phân phối nhân với cộng/trừ**: $a\\cdot(b + c) = a\\cdot b + a\\cdot c$.\n• **Phép chia hết và chia có dư**: $a = b\\cdot q + r$ với $b \\ne 0$ và $0 \\le r < b$.',
      formulaSection: {
        primaryFormula: 'a\\cdot b + a\\cdot c = a\\cdot (b + c), \\qquad a = b\\cdot q + r \\ (0 \\le r < b)',
        secondaryFormulas: ['25\\cdot 4 = 100, \\quad 125\\cdot 8 = 1000'],
        variablesNote: '• $a$ là số bị chia, $b$ là số chia ($b \\ne 0$), $q$ là thương, $r$ là số dư.'
      },
      deepDiveSection:
        '• **Cạm bẫy hay sai**: Không được chia cho $0$. Khi đặt thừa số chung $a\\cdot 99 + a$, nhiều bạn quên rằng $a = a\\cdot 1$ nên phải viết thành $a\\cdot(99 + 1) = a\\cdot 100$.',
      teacherExplanation: 'Thấy $a\\cdot b + a$ thì tự động nhẩm thêm $\\cdot 1$ thành $a\\cdot(b + 1)$ ngay!',
      workedExample: {
        problem: 'Tính hợp lí: $A = 37\\cdot 64 + 37\\cdot 36 - 700$.',
        steps: [
          'Đặt $37$ làm thừa số chung: $37\\cdot (64 + 36) - 700$.',
          'Tính trong ngoặc: $37\\cdot 100 - 700 = 3700 - 700 = 3000$.'
        ],
        answer: '$3000$.'
      },
      keyTakeaway: 'Gom cặp tròn chục/trăm và dùng tính chất phân phối giúp giải gọn hơn gấp nhiều lần.',
      miniQuiz: [
        {
          id: 'm6b1-s2-q1',
          question: 'Kết quả tính nhanh $58\\cdot 99 + 58$ là:',
          options: ['A. $5800$', 'B. $5742$', 'C. $5858$', 'D. $5900$'],
          correctIndex: 0,
          explanation: '$58\\cdot 99 + 58\\cdot 1 = 58\\cdot (99 + 1) = 5800$.'
        },
        {
          id: 'm6b1-s2-q2',
          question: 'Khi chia một số tự nhiên cho $7$, số dư lớn nhất có thể là:',
          options: ['A. $7$', 'B. $6$', 'C. $5$', 'D. $1$'],
          correctIndex: 1,
          explanation: 'Số dư $r$ luôn thỏa $0 \\le r < 7$, nên lớn nhất là $6$.'
        }
      ],
      miniEssay: {
        id: 'm6b1-s2-e1',
        question: 'Tính nhanh giá trị biểu thức $B = 125\\cdot 17\\cdot 8 - 25\\cdot 4\\cdot 70$.',
        hint: 'Nhóm $125\\cdot 8 = 1000$ và $25\\cdot 4 = 100$.',
        rubricChecklist: ['Nhóm $125\\cdot 8$ và $25\\cdot 4$.', 'Tính ra $17000 - 7000 = 10000$.'],
        sampleAnswer: '$B = (125\\cdot 8)\\cdot 17 - (25\\cdot 4)\\cdot 70 = 1000\\cdot 17 - 100\\cdot 70 = 17000 - 7000 = 10\\,000$.'
      }
    },
    {
      stepTitle: '3. Lũy thừa với số mũ tự nhiên & Thứ tự thực hiện phép tính',
      stepType: 'example',
      quickIntuition:
        'Lũy thừa $a^n$ chỉ là cách viết gọn của phép nhân $n$ số $a$ giống nhau ($2^3 = 2\\cdot 2\\cdot 2 = 8$, KHÔNG phải $2\\cdot 3 = 6$!).',
      stepByStepNotes: [
        'Bước 1: Nhân cùng cơ số thì CỘNG số mũ ($a^m\\cdot a^n = a^{m+n}$); chia cùng cơ số thì TRỪ số mũ ($a^m : a^n = a^{m-n}$).',
        'Bước 2: Mọi số khác $0$ mũ $0$ đều bằng $1$ ($a^0 = 1$).',
        'Bước 3: Thứ tự tính khi không có ngoặc: Lũy thừa $\\to$ Nhân/Chia $\\to$ Cộng/Trừ; có ngoặc thì làm $(\\;) \\to [\\;] \\to \\{\\;\\}$.'
      ],
      conceptSection:
        '• **Định nghĩa**: $a^n = \\underbrace{a\\cdot a\\cdot \\dots \\cdot a}_{n \\text{ thừa số}}$ ($n \\in \\mathbb{N}^*$), quy ước $a^1 = a$ và $a^0 = 1$ ($a \\ne 0$).\n• **Quy tắc mũ**: $a^m\\cdot a^n = a^{m+n}$; $a^m : a^n = a^{m-n}$ ($a \\ne 0, m \\ge n$).',
      formulaSection: {
        primaryFormula: 'a^m \\cdot a^n = a^{m+n}, \\qquad a^m : a^n = a^{m-n} \\ (a \\ne 0,\\ m \\ge n)',
        secondaryFormulas: ['a^0 = 1 \\ (a \\ne 0), \\qquad (\\;) \\to [\\;] \\to \\{\\;\\}'],
        variablesNote: '• $a$ là cơ số, $m, n$ là số mũ. Khi nhân/chia phải giữ nguyên cơ số $a$, chỉ cộng/trừ số mũ.'
      },
      deepDiveSection:
        '• **Sai lầm kinh điển**: Nhầm $3^2 = 3\\cdot 2 = 6$ (đúng phải là $3\\cdot 3 = 9$), hoặc nhân hai lũy thừa lại nhân cả cơ số lẫn số mũ ($2^3\\cdot 2^4 = 4^7$ là SAI, đúng phải là $2^7$).',
      teacherExplanation: 'Luôn tính lũy thừa trước khi nhân chia, và làm từ ngoặc tròn vào ngoặc vuông rồi ngoặc nhọn!',
      workedExample: {
        problem: 'Tính giá trị: $P = 3^2 \\cdot 2 + \\{50 - [16 - (7 - 3)^2]\\}$.',
        steps: [
          'Tính trong ngoặc tròn và lũy thừa: $(7-3)^2 = 4^2 = 16$, $3^2 = 9$.',
          'Ngoặc vuông: $[16 - 16] = 0$. Ngoặc nhọn: $\\{50 - 0\\} = 50$.',
          'Cộng cuối: $9\\cdot 2 + 50 = 18 + 50 = 68$.'
        ],
        answer: '$68$.'
      },
      keyTakeaway: 'Giữ nguyên cơ số khi nhân/chia lũy thừa; thứ tự: Lũy thừa $\\to$ Nhân/Chia $\\to$ Cộng/Trừ.',
      miniQuiz: [
        {
          id: 'm6b1-s3-q1',
          question: 'Viết kết quả phép tính $5^7 : 5^3 \\cdot 5^2$ dưới dạng một lũy thừa:',
          options: ['A. $5^6$', 'B. $5^2$', 'C. $5^{12}$', 'D. $5^8$'],
          correctIndex: 0,
          explanation: '$5^{7 - 3 + 2} = 5^6$.'
        },
        {
          id: 'm6b1-s3-q2',
          question: 'Giá trị của biểu thức $2^3 + 3^2 - 2026^0$ là:',
          options: ['A. $11$', 'B. $16$', 'C. $17$', 'D. $15$'],
          correctIndex: 1,
          explanation: '$8 + 9 - 1 = 16$.'
        }
      ],
      miniEssay: {
        id: 'm6b1-s3-e1',
        question: 'Tìm số tự nhiên $x$ biết $2\\cdot (x - 3)^2 = 50$.',
        hint: 'Chia cả hai vế cho $2$ trước để tìm $(x-3)^2 = 25 = 5^2$.',
        rubricChecklist: ['Tính $(x-3)^2 = 25 = 5^2$.', 'Suy ra $x - 3 = 5$ (vì $x \\in \\mathbb{N}$) và $x = 8$.'],
        sampleAnswer: 'Ta có $(x - 3)^2 = 50 : 2 = 25 = 5^2$. Với $x \\in \\mathbb{N}$ và $x \\ge 3$, suy ra $x - 3 = 5 \\implies x = 8$.'
      }
    }
  ],

  'math-6-b2': [
    {
      stepTitle: '1. Tính chất chia hết của Tổng & Dấu hiệu chia hết 2, 3, 5, 9',
      stepType: 'concept',
      quickIntuition:
        'Chia hết cho $2, 5$ chỉ cần nhìn chữ số tận cùng; còn chia hết cho $3, 9$ thì cộng tất cả các chữ số lại rồi kiểm tra!',
      stepByStepNotes: [
        'Bước 1: Xét chữ số tận cùng: chẵn ($0,2,4,6,8$) $\\vdots\\ 2$; tận cùng $0$ hoặc $5$ $\\vdots\\ 5$; tận cùng $0$ $\\vdots\\ 2$ và $5$.',
        'Bước 2: Cộng tổng các chữ số: tổng $\\vdots\\ 9 \\implies$ số đó $\\vdots\\ 9$ (và chắc chắn $\\vdots\\ 3$).',
        'Bước 3: Áp dụng tính chất tổng: nếu tất cả số hạng $\\vdots\\ m$ thì tổng $\\vdots\\ m$; nếu có đúng 1 số hạng không $\\vdots\\ m$ thì tổng không $\\vdots\\ m$.'
      ],
      conceptSection:
        '• **Dấu hiệu chia hết cho $2$**: tận cùng là chữ số chẵn ($0; 2; 4; 6; 8$).\n• **Dấu hiệu chia hết cho $5$**: tận cùng là $0$ hoặc $5$.\n• **Dấu hiệu chia hết cho $9$ / $3$**: tổng các chữ số chia hết cho $9$ (hoặc $3$).',
      formulaSection: {
        primaryFormula: 'a \\vdots m,\\; b \\vdots m \\implies (a \\pm b) \\vdots m',
        secondaryFormulas: ['a \\not\\vdots m,\\; b \\vdots m \\implies (a \\pm b) \\not\\vdots m'],
        variablesNote: '• $m \\in \\mathbb{N}^*$. Lưu ý: nếu cả $a$ và $b$ đều không chia hết cho $m$, tổng vẫn CÓ THỂ chia hết cho $m$ (ví dụ $5 + 7 = 12 \\vdots 3$).'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Số chia hết cho $9$ luôn chia hết cho $3$, nhưng chia hết cho $3$ chưa chắc chia hết cho $9$ (ví dụ $12 \\vdots 3$ nhưng $12 \\not\\vdots 9$).',
      teacherExplanation: 'Muốn chia hết cho cả $2, 3, 5, 9$ thì tận cùng phải là $0$ và tổng các chữ số chia hết cho $9$.',
      workedExample: {
        problem: 'Tìm chữ số $x, y$ để số $\\overline{34x5y}$ chia hết cho cả $2, 5$ và $9$.',
        steps: [
          'Chia hết cho cả $2$ và $5 \\implies$ chữ số tận cùng $y = 0$.',
          'Tổng các chữ số: $3 + 4 + x + 5 + 0 = 12 + x$ phải chia hết cho $9$.',
          'Vì $0 \\le x \\le 9$ nên $12 + x = 18 \\implies x = 6$.'
        ],
        answer: '$x = 6, y = 0$ (số $34650$).'
      },
      keyTakeaway: 'Tận cùng xét $2, 5$; tổng chữ số xét $3, 9$.',
      miniQuiz: [
        {
          id: 'm6b2-s1-q1',
          question: 'Tổng $A = 2025 + 18 + 36$ chia hết cho số nào sau đây?',
          options: ['A. $2$', 'B. $5$', 'C. $9$', 'D. $10$'],
          correctIndex: 2,
          explanation: '$2025$ (tổng chữ số $9$), $18$ và $36$ đều chia hết cho $9$ nên tổng $A \\vdots 9$.'
        },
        {
          id: 'm6b2-s1-q2',
          question: 'Số nào chia hết cho cả $3$ và $5$ nhưng KHÔNG chia hết cho $2$?',
          options: ['A. $120$', 'B. $135$', 'C. $145$', 'D. $150$'],
          correctIndex: 1,
          explanation: '$135$ tận cùng $5$ (chia hết $5$, không chia hết $2$), tổng $1+3+5 = 9 \\vdots 3$.'
        }
      ],
      miniEssay: {
        id: 'm6b2-s1-e1',
        question: 'Không tính giá trị tổng, giải thích vì sao $M = 12\\cdot 15 + 24 - 11$ không chia hết cho $3$.',
        hint: 'Xét từng số hạng xem có chia hết cho $3$ không.',
        rubricChecklist: ['Chỉ ra $12\\cdot 15 \\vdots 3$ và $24 \\vdots 3$.', 'Chỉ ra $11 \\not\\vdots 3$ nên cả biểu thức không chia hết cho $3$.'],
        sampleAnswer: 'Ta có $12 \\vdots 3 \\implies 12\\cdot 15 \\vdots 3$ và $24 \\vdots 3$. Tuy nhiên $11$ không chia hết cho $3$. Theo tính chất chia hết của tổng, $M \\not\\vdots 3$.'
      }
    },
    {
      stepTitle: '2. Số nguyên tố, Hợp số & Phân tích ra thừa số nguyên tố',
      stepType: 'derivation',
      quickIntuition:
        'Số nguyên tố là "viên gạch cơ bản" lớn hơn $1$ chỉ chia hết cho $1$ và chính nó ($2, 3, 5, 7, 11, 13\\dots$). Còn $0$ và $1$ không là số nguyên tố cũng không là hợp số!',
      stepByStepNotes: [
        'Bước 1: Ghi nhớ các số nguyên tố nhỏ: $2, 3, 5, 7, 11, 13, 17, 19, 23, 29\\dots$ ($2$ là số nguyên tố chẵn duy nhất).',
        'Bước 2: Để phân tích số $n$ ra thừa số nguyên tố, chia liên tiếp cho $2, 3, 5, 7\\dots$ theo cột dọc hoặc sơ đồ cây.',
        'Bước 3: Gom các thừa số giống nhau thành lũy thừa (ví dụ $36 = 2^2 \\cdot 3^2$).'
      ],
      conceptSection:
        '• **Số nguyên tố**: số tự nhiên $> 1$, chỉ có đúng $2$ ước là $1$ và chính nó.\n• **Hợp số**: số tự nhiên $> 1$, có nhiều hơn $2$ ước.\n• **Định lí phân tích**: Mọi hợp số đều phân tích được một cách duy nhất thành tích các thừa số nguyên tố.',
      formulaSection: {
        primaryFormula: 'n = p_1^{a_1}\\cdot p_2^{a_2}\\cdots p_k^{a_k}',
        secondaryFormulas: ['\\text{Số lượng ước của } n = (a_1+1)(a_2+1)\\cdots(a_k+1)'],
        variablesNote: '• $p_1, p_2, \\dots$ là các số nguyên tố khác nhau; $a_1, a_2, \\dots \\in \\mathbb{N}^*$.'
      },
      deepDiveSection:
        '• **Mẹo hay**: Nhờ phân tích ra thừa số nguyên tố, ta đếm được ngay số lượng ước của $n = 60 = 2^2\\cdot 3^1\\cdot 5^1$ là $(2+1)(1+1)(1+1) = 12$ ước mà không sợ sót!',
      teacherExplanation: 'Số $0$ và $1$ đứng ngoài cuộc chơi: chúng KHÔNG phải số nguyên tố và cũng KHÔNG phải hợp số.',
      workedExample: {
        problem: 'Phân tích số $120$ ra thừa số nguyên tố và cho biết $120$ có bao nhiêu ước nguyên tố.',
        steps: [
          'Chia liên tiếp: $120 : 2 = 60$; $60 : 2 = 30$; $30 : 2 = 15$; $15 : 3 = 5$; $5 : 5 = 1$.',
          'Viết gọn: $120 = 2^3 \\cdot 3 \\cdot 5$.',
          'Các ước nguyên tố là $2, 3, 5$ (gồm $3$ ước nguyên tố).'
        ],
        answer: '$120 = 2^3 \\cdot 3 \\cdot 5$, có $3$ ước nguyên tố.'
      },
      keyTakeaway: '$2$ là số nguyên tố chẵn duy nhất; mọi hợp số đều phân tích duy nhất ra tích các thừa số nguyên tố.',
      miniQuiz: [
        {
          id: 'm6b2-s2-q1',
          question: 'Phân tích số $72$ ra thừa số nguyên tố ta được:',
          options: ['A. $2^3 \\cdot 3^2$', 'B. $2^2 \\cdot 3^3$', 'C. $8 \\cdot 9$', 'D. $2^3 \\cdot 9$'],
          correctIndex: 0,
          explanation: '$72 = 8 \\cdot 9 = 2^3 \\cdot 3^2$. Lưu ý $8$ và $9$ không phải số nguyên tố.'
        },
        {
          id: 'm6b2-s2-q2',
          question: 'Khẳng định nào sau đây ĐÚNG?',
          options: [
            'A. Số $1$ là số nguyên tố nhỏ nhất',
            'B. Mọi số nguyên tố đều là số lẻ',
            'C. Số $2$ là số nguyên tố chẵn duy nhất',
            'D. Số $0$ là hợp số'
          ],
          correctIndex: 2,
          explanation: '$2$ là số nguyên tố nhỏ nhất và cũng là số nguyên tố chẵn duy nhất.'
        }
      ],
      miniEssay: {
        id: 'm6b2-s2-e1',
        question: 'Phân tích số $180$ ra thừa số nguyên tố và tính tổng số lượng ước tự nhiên của $180$.',
        hint: '$180 = 2^2 \\cdot 3^2 \\cdot 5^1$, dùng công thức $(a_1+1)(a_2+1)(a_3+1)$.',
        rubricChecklist: ['Phân tích đúng $180 = 2^2 \\cdot 3^2 \\cdot 5$.', 'Tính số ước $(2+1)(2+1)(1+1) = 18$ ước.'],
        sampleAnswer: 'Ta có $180 = 2^2 \\cdot 3^2 \\cdot 5^1$. Số lượng ước tự nhiên của $180$ là $(2+1)(2+1)(1+1) = 3\\cdot 3\\cdot 2 = 18$ (ước).'
      }
    },
    {
      stepTitle: '3. Ước chung lớn nhất (ƯCLN) & Bội chung nhỏ nhất (BCNN)',
      stepType: 'example',
      quickIntuition:
        'Thấy bài toán "chia đều tối đa vào các nhóm/ô vuông" $\\to$ tìm **ƯCLN** (lấy thừa số CHUNG, mũ NHỎ NHẤT). Thấy "cùng gặp lại / xếp hàng vừa đủ ít nhất" $\\to$ tìm **BCNN** (lấy CHUNG & RIÊNG, mũ LỚN NHẤT).',
      stepByStepNotes: [
        'Bước 1: Phân tích các số ra thừa số nguyên tố.',
        'Bước 2 (ƯCLN): Chỉ chọn các thừa số nguyên tố **CHUNG**, lấy số mũ **NHỎ NHẤT** rồi nhân lại.',
        'Bước 3 (BCNN): Chọn tất cả thừa số nguyên tố **CHUNG và RIÊNG**, lấy số mũ **LỚN NHẤT** rồi nhân lại.'
      ],
      conceptSection:
        '• **ƯCLN$(a, b)$**: số lớn nhất vừa là ước của $a$, vừa là ước của $b$. Nếu ƯCLN$(a, b) = 1$ thì $a, b$ gọi là **hai số nguyên tố cùng nhau**.\n• **BCNN$(a, b)$**: số nhỏ nhất khác $0$ vừa là bội của $a$, vừa là bội của $b$.\n• Có thể quan sát cách chia ô vuông ƯCLN trực tiếp trên bảng 2D bên dưới!',
      formulaSection: {
        primaryFormula: '\\text{ƯCLN}(a, b) \\cdot \\text{BCNN}(a, b) = a \\cdot b',
        secondaryFormulas: ['\\text{ƯC}(a,b) = \\text{Ư}(\\text{ƯCLN}(a,b)), \\qquad \\text{BC}(a,b) = \\text{B}(\\text{BCNN}(a,b))'],
        variablesNote: '• Công thức tích $\\text{ƯCLN}\\cdot\\text{BCNN} = a\\cdot b$ đúng với **hai** số nguyên dương $a, b$.'
      },
      deepDiveSection:
        '• **Mẹo đọc đề đố thực tế**:\n  - "Chia hết $48$ bút và $36$ vở vào nhiều phần thưởng nhất": $x = \\text{ƯCLN}(48, 36) = 12$ phần thưởng.\n  - "Hai xe buýt cứ $12$ phút và $15$ phút lại cùng xuất bến": $t = \\text{BCNN}(12, 15) = 60$ phút.',
      teacherExplanation: 'Nhớ khẩu quyết vàng: ƯCLN = Chung + Bé; BCNN = Chung Riêng + Lớn!',
      workedExample: {
        problem: 'Tìm ƯCLN và BCNN của $24$ và $36$.',
        steps: [
          'Phân tích: $24 = 2^3 \\cdot 3^1$; $36 = 2^2 \\cdot 3^2$.',
          'ƯCLN$(24, 36) = 2^2 \\cdot 3^1 = 12$.',
          'BCNN$(24, 36) = 2^3 \\cdot 3^2 = 72$. (Kiểm tra: $12\\cdot 72 = 864 = 24\\cdot 36$).'
        ],
        answer: 'ƯCLN $= 12$, BCNN $= 72$.'
      },
      keyTakeaway: 'ƯCLN: thừa số chung, mũ nhỏ nhất; BCNN: thừa số chung & riêng, mũ lớn nhất.',
      miniQuiz: [
        {
          id: 'm6b2-s3-q1',
          question: 'ƯCLN$(18, 24)$ bằng:',
          options: ['A. $3$', 'B. $6$', 'C. $12$', 'D. $72$'],
          correctIndex: 1,
          explanation: '$18 = 2\\cdot 3^2$, $24 = 2^3\\cdot 3 \\implies \\text{ƯCLN} = 2\\cdot 3 = 6$.'
        },
        {
          id: 'm6b2-s3-q2',
          question: 'Cô giáo muốn chia $24$ cái kẹo và $32$ cái bánh thành các phần quà giống nhau sao cho số phần nhiều nhất. Hỏi chia được nhiều nhất bao nhiêu phần?',
          options: ['A. $4$ phần', 'B. $8$ phần', 'C. $12$ phần', 'D. $16$ phần'],
          correctIndex: 1,
          explanation: 'Số phần nhiều nhất là $\\text{ƯCLN}(24, 32) = 8$.'
        }
      ],
      miniEssay: {
        id: 'm6b2-s3-e1',
        question: 'Số học sinh khối 6 của một trường khi xếp hàng $12$, hàng $15$ hay hàng $18$ đều vừa đủ. Biết số học sinh trong khoảng từ $300$ đến $400$. Tính số học sinh khối 6.',
        hint: 'Tìm $\\text{BCNN}(12, 15, 18) = 180$ rồi tìm bội của $180$ nằm trong khoảng $[300; 400]$.',
        rubricChecklist: ['Tính được $\\text{BCNN}(12, 15, 18) = 180$.', 'Chọn bội $360 \\in [300; 400]$.'],
        sampleAnswer: 'Gọi số học sinh là $x$ ($300 \\le x \\le 400$). Vì $x \\vdots 12, 15, 18$ nên $x \\in \\text{BC}(12, 15, 18)$. Ta có $\\text{BCNN}(12, 15, 18) = 180$, suy ra $x \\in \\{180; 360; 540; \\dots\\}$. Vì $300 \\le x \\le 400$ nên $x = 360$ học sinh.'
      }
    }
  ],

  'math-6-b3': [
    {
      stepTitle: '1. Số nguyên âm, Tập hợp $\\mathbb{Z}$ & Thứ tự trên Trục số',
      stepType: 'concept',
      quickIntuition:
        'Số âm xuất hiện hằng ngày quanh ta: nhiệt độ $-5^\\circ\\text{C}$, độ sâu $-200\\text{ m}$ dưới mực nước biển, hay tài khoản nợ $-50\\,000\\text{ đ}$. Trên trục số nằm ngang, càng sang trái số càng bé!',
      stepByStepNotes: [
        'Bước 1: Tập hợp số nguyên $\\mathbb{Z} = \\{\\dots; -3; -2; -1; 0; 1; 2; 3; \\dots\\}$ gồm số nguyên âm, số $0$ và số nguyên dương.',
        'Bước 2: Hai số đối nhau nằm đối xứng qua gốc $0$ (như $-5$ và $+5$), tổng của chúng luôn bằng $0$.',
        'Bước 3: So sánh hai số âm: bỏ dấu trừ đi số nào lớn hơn thì mang dấu trừ sẽ BÉ hơn (ví dụ $12 > 5 \\implies -12 < -5$).'
      ],
      conceptSection:
        '• **Số đối** của số nguyên $a$ kí hiệu là $-a$. Số đối của $0$ là $0$; số đối của $-7$ là $7$.\n• **Thứ tự trong $\\mathbb{Z}$**: Mọi số nguyên âm đều nhỏ hơn $0$ và nhỏ hơn mọi số nguyên dương.',
      formulaSection: {
        primaryFormula: '\\mathbb{Z} = \\{\\dots; -2; -1; 0; 1; 2; \\dots\\}, \\qquad a + (-a) = 0',
        secondaryFormulas: ['a > b > 0 \\implies -a < -b < 0'],
        variablesNote: '• Dấu trừ trước $-a$ đọc là "số đối của $a$", nên nếu $a = -4$ thì $-a = -(-4) = +4$.'
      },
      deepDiveSection:
        '• **Lỗi hay mắc**: Nghĩ $-10 > -2$ vì thấy $10 > 2$. Hãy hình dung nhiệt độ $-10^\\circ\\text{C}$ lạnh (thấp) hơn $-2^\\circ\\text{C}$, nên $-10 < -2$!',
      teacherExplanation: 'Trục số là người bạn tốt nhất của số nguyên: mũi tên chỉ chiều tăng từ trái sang phải.',
      workedExample: {
        problem: 'Sắp xếp các số sau theo thứ tự tăng dần: $4; -9; 0; -2; 7; -15$.',
        steps: [
          'Tách nhóm số âm: $-15; -9; -2$. Vì $15 > 9 > 2$ nên $-15 < -9 < -2$.',
          'Ghép với $0$ và các số dương $4 < 7$.'
        ],
        answer: '$-15; -9; -2; 0; 4; 7$.'
      },
      keyTakeaway: 'Trên trục số nằm ngang, số bên trái luôn nhỏ hơn số bên phải; tổng hai số đối nhau bằng $0$.',
      miniQuiz: [
        {
          id: 'm6b3-s1-q1',
          question: 'Số nào lớn nhất trong các số $-12; -5; -1; 0$?',
          options: ['A. $-12$', 'B. $-5$', 'C. $-1$', 'D. $0$'],
          correctIndex: 3,
          explanation: 'Mọi số nguyên âm đều nhỏ hơn $0$.'
        },
        {
          id: 'm6b3-s1-q2',
          question: 'Số đối của $-(-15)$ là:',
          options: ['A. $15$', 'B. $-15$', 'C. $0$', 'D. $\\frac{1}{15}$'],
          correctIndex: 1,
          explanation: '$-(-15) = 15$, và số đối của $15$ là $-15$.'
        }
      ],
      miniEssay: {
        id: 'm6b3-s1-e1',
        question: 'Liệt kê các số nguyên $x$ thỏa mãn $-4 < x \\le 2$ và tính tổng của chúng.',
        hint: 'Chú ý các số đối nhau cộng lại bằng $0$.',
        rubricChecklist: ['Liệt kê đủ $-3; -2; -1; 0; 1; 2$.', 'Ghép cặp đối nhau để tính tổng bằng $-3$.'],
        sampleAnswer: 'Các số nguyên $x$ là $\\{-3; -2; -1; 0; 1; 2\\}$. Tổng: $(-3) + (-2+2) + (-1+1) + 0 = -3$.'
      }
    },
    {
      stepTitle: '2. Quy tắc Cộng – Trừ hai số nguyên & Dấu ngoặc',
      stepType: 'derivation',
      quickIntuition:
        'Cộng hai số cùng dấu thì cộng độ lớn và giữ dấu chung; cộng hai số trái dấu thì lấy phần lớn trừ phần nhỏ rồi mang dấu của số có phần lớn hơn. Còn trừ đi $b$ chính là cộng với số đối $(-b)$!',
      stepByStepNotes: [
        'Bước 1 (Cộng cùng dấu): $(-3) + (-5) = -(3+5) = -8$.',
        'Bước 2 (Cộng trái dấu): $(-10) + 4 = -(10-4) = -6$; $10 + (-4) = +(10-4) = 6$.',
        'Bước 3 (Phép trừ & Bỏ ngoặc): $a - b = a + (-b)$. Dấu $+$ trước ngoặc giữ nguyên dấu; dấu $-$ trước ngoặc ĐỔI TẤT CẢ các dấu bên trong!'
      ],
      conceptSection:
        '• **Phép trừ trong $\\mathbb{Z}$**: Luôn thực hiện được với mọi $a, b \\in \\mathbb{Z}$ theo công thức $a - b = a + (-b)$.\n• **Quy tắc dấu ngoặc**: $-(a - b + c) = -a + b - c$.',
      formulaSection: {
        primaryFormula: 'a - b = a + (-b), \\qquad -(a - b + c) = -a + b - c',
        secondaryFormulas: ['(-a) + (-b) = -(a + b) \\ (a, b > 0)'],
        variablesNote: '• Khi bỏ ngoặc có dấu trừ đằng trước, nhớ đổi dấu MỌI hạng tử bên trong ngoặc (cả hạng tử đầu tiên!).'
      },
      deepDiveSection:
        '• **Cạm bẫy kinh điển**: $10 - (4 - 7)$ nhiều bạn viết thành $10 - 4 - 7 = -1$ (SAI!). Đúng phải là $10 - 4 + 7 = 13$.',
      teacherExplanation: 'Trừ số âm thành cộng số dương: $a - (-b) = a + b$!',
      workedExample: {
        problem: 'Tính hợp lí: $S = (25 - 137) - (125 - 37)$.',
        steps: [
          'Bỏ ngoặc: $S = 25 - 137 - 125 + 37$.',
          'Nhóm cặp tròn trăm: $S = (25 - 125) + (-137 + 37) = -100 + (-100) = -200$.'
        ],
        answer: '$-200$.'
      },
      keyTakeaway: 'Trừ thành cộng số đối; trước ngoặc là dấu trừ thì đổi dấu tất cả số hạng bên trong.',
      miniQuiz: [
        {
          id: 'm6b3-s2-q1',
          question: 'Kết quả của phép tính $(-15) - (-9)$ là:',
          options: ['A. $-24$', 'B. $-6$', 'C. $6$', 'D. $24$'],
          correctIndex: 1,
          explanation: '$(-15) - (-9) = -15 + 9 = -6$.'
        },
        {
          id: 'm6b3-s2-q2',
          question: 'Bỏ dấu ngoặc biểu thức $a - (b + c - d)$ ta được:',
          options: ['A. $a - b + c - d$', 'B. $a - b - c - d$', 'C. $a - b - c + d$', 'D. $a + b - c + d$'],
          correctIndex: 2,
          explanation: 'Đổi dấu tất cả các hạng tử trong ngoặc: $+b \\to -b$, $+c \\to -c$, $-d \\to +d$.'
        }
      ],
      miniEssay: {
        id: 'm6b3-s2-e1',
        question: 'Tính nhanh giá trị $A = -(175 - 29) + (75 - 129)$.',
        hint: 'Bỏ ngoặc cẩn thận dấu trừ phía trước $(175 - 29)$ rồi ghép $175$ với $75$, $29$ với $129$.',
        rubricChecklist: ['Bỏ ngoặc đúng: $-175 + 29 + 75 - 129$.', 'Nhóm $(-175 + 75) + (29 - 129) = -100 - 100 = -200$.'],
        sampleAnswer: '$A = -175 + 29 + 75 - 129 = (-175 + 75) + (29 - 129) = -100 + (-100) = -200$.'
      }
    },
    {
      stepTitle: '3. Phép Nhân hai số nguyên & Quy tắc Dấu khi Nhân/Chia',
      stepType: 'example',
      quickIntuition:
        'Nhớ quy tắc 4 chữ: **Cùng dấu ra DƯƠNG, Trái dấu ra ÂM**! Tích của một số chẵn thừa số âm mang dấu $+$, tích của một số lẻ thừa số âm mang dấu $-$.',
      stepByStepNotes: [
        'Bước 1: Xác định dấu trước: đếm xem có bao nhiêu dấu trừ ($-$) ở thừa số; chẵn dấu trừ $\\to (+)$, lẻ dấu trừ $\\to (-)$.',
        'Bước 2: Nhân phần số tự nhiên với nhau rồi đặt dấu vào trước kết quả.',
        'Bước 3: Áp dụng tính chất phân phối $a\\cdot b + a\\cdot c = a\\cdot(b+c)$ cả với số âm!'
      ],
      conceptSection:
        '• **Cùng dấu**: $(+)\\cdot(+) = (+)$; $(-)\\cdot(-) = (+)$.\n• **Trái dấu**: $(+)\\cdot(-) = (-)$; $(-)\\cdot(+) = (-)$.\n• **Bội và Ước trong $\\mathbb{Z}$**: Nếu $a \\vdots b$ thì $-a$ cũng là bội của $b$, và $-b$ cũng là ước của $a$.',
      formulaSection: {
        primaryFormula: '(-a)\\cdot(-b) = a\\cdot b, \\qquad (-a)\\cdot b = -(a\\cdot b)',
        secondaryFormulas: ['(-1)^{2k} = 1, \\qquad (-1)^{2k+1} = -1'],
        variablesNote: '• Lưu ý $( -2 )^2 = +4$ nhưng $-2^2 = -(2^2) = -4$!'
      },
      deepDiveSection:
        '• **Phân biệt cực quan trọng**: $(-3)^2 = (-3)\\cdot(-3) = 9$, còn $-3^2 = -(3\\cdot 3) = -9$. Dấu ngoặc quyết định dấu trừ có được bình phương hay không!',
      teacherExplanation: 'Đếm số lượng dấu trừ trước khi nhân giúp bạn không bao giờ bị nhầm dấu!',
      workedExample: {
        problem: 'Tính hợp lí: $P = (-25)\\cdot 17 + (-25)\\cdot 83$.',
        steps: [
          'Đặt $(-25)$ làm thừa số chung: $P = (-25)\\cdot (17 + 83)$.',
          'Tính trong ngoặc: $P = (-25)\\cdot 100 = -2500$.'
        ],
        answer: '$-2500$.'
      },
      keyTakeaway: 'Cùng dấu ra dương, trái dấu ra âm; cẩn thận phân biệt $(-a)^2$ và $-a^2$.',
      miniQuiz: [
        {
          id: 'm6b3-s3-q1',
          question: 'Kết quả của phép tính $(-4)^2 \\cdot (-5)$ là:',
          options: ['A. $80$', 'B. $-80$', 'C. $40$', 'D. $-40$'],
          correctIndex: 1,
          explanation: '$(-4)^2 = 16$, suy ra $16\\cdot (-5) = -80$.'
        },
        {
          id: 'm6b3-s3-q2',
          question: 'Tập hợp tất cả các ước nguyên của $6$ có bao nhiêu phần tử?',
          options: ['A. $4$', 'B. $6$', 'C. $8$', 'D. $12$'],
          correctIndex: 2,
          explanation: 'Gồm $4$ ước dương $\\{1; 2; 3; 6\\}$ và $4$ ước âm $\\{-1; -2; -3; -6\\} \\implies 8$ ước.'
        }
      ],
      miniEssay: {
        id: 'm6b3-s3-e1',
        question: 'Tìm tất cả các số nguyên $x$ biết $(x - 2)\\cdot (x + 5) = 0$.',
        hint: 'Tích bằng $0$ khi ít nhất một thừa số bằng $0$.',
        rubricChecklist: ['Cho từng thừa số $x - 2 = 0$ hoặc $x + 5 = 0$.', 'Tìm đúng hai giá trị $x = 2$ hoặc $x = -5$.'],
        sampleAnswer: 'Vì $(x - 2)(x + 5) = 0$ nên $x - 2 = 0$ hoặc $x + 5 = 0$. Suy ra $x = 2$ hoặc $x = -5$.'
      }
    }
  ],

  'math-6-b4': [
    {
      stepTitle: '1. Mở rộng Phân số, Phân số bằng nhau & Quy đồng mẫu số',
      stepType: 'concept',
      quickIntuition:
        'Ở lớp 6, tử số và mẫu số của phân số $\\frac{a}{b}$ có thể là **số nguyên âm** (chỉ cần mẫu $b \\ne 0$). Muốn dễ so sánh và cộng trừ, ta luôn đẩy dấu trừ từ mẫu lên tử (ví dụ $\\frac{3}{-5} = \\frac{-3}{5}$)!',
      stepByStepNotes: [
        'Bước 1: Đưa phân số có mẫu âm về mẫu dương bằng cách nhân cả tử và mẫu với $-1$.',
        'Bước 2: Kiểm tra hai phân số bằng nhau bằng nhân chéo: $\\frac{a}{b} = \\frac{c}{d} \\iff a\\cdot d = b\\cdot c$.',
        'Bước 3: Rút gọn về phân số tối giản (chia cả tử và mẫu cho $\\text{ƯCLN}(|a|, |b|)$) rồi mới quy đồng theo mẫu chung $\\text{BCNN}$.'
      ],
      conceptSection:
        '• **Tính chất cơ bản**: Nhân hoặc chia cả tử và mẫu của phân số cho cùng một số nguyên khác $0$ thì được phân số mới bằng phân số đã cho.\n• **So sánh**: Đưa về cùng mẫu dương, phân số nào có tử lớn hơn thì lớn hơn.',
      formulaSection: {
        primaryFormula: '\\frac{a}{b} = \\frac{c}{d} \\iff a\\cdot d = b\\cdot c \\quad (b, d \\ne 0)',
        secondaryFormulas: ['\\frac{a}{-b} = \\frac{-a}{b}'],
        variablesNote: '• $a, b, c, d \\in \\mathbb{Z}$ và mẫu số luôn phải khác $0$.'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Không được cộng/trừ cùng một số vào tử và mẫu! Chỉ được NHÂN hoặc CHIA cả tử và mẫu cho cùng số khác $0$.',
      teacherExplanation: 'Luôn rút gọn phân số tối giản và đổi mẫu âm thành mẫu dương trước khi làm tiếp!',
      workedExample: {
        problem: 'Tìm số nguyên $x$ biết $\\frac{x}{6} = \\frac{-10}{15}$.',
        steps: [
          'Nhân chéo: $x \\cdot 15 = 6 \\cdot (-10) = -60$.',
          'Suy ra $x = (-60) : 15 = -4$.'
        ],
        answer: '$x = -4$.'
      },
      keyTakeaway: '$\\frac{a}{b} = \\frac{c}{d} \\iff a\\cdot d = b\\cdot c$; luôn đưa mẫu về dương trước khi so sánh.',
      miniQuiz: [
        {
          id: 'm6b4-s1-q1',
          question: 'Phân số nào bằng phân số $\\frac{-3}{4}$?',
          options: ['A. $\\frac{6}{8}$', 'B. $\\frac{-6}{-8}$', 'C. $\\frac{9}{-12}$', 'D. $\\frac{-9}{16}$'],
          correctIndex: 2,
          explanation: '$\\frac{9}{-12} = \\frac{-9}{12} = \\frac{-3}{4}$.'
        },
        {
          id: 'm6b4-s1-q2',
          question: 'Trong các phân số sau, phân số nào lớn nhất?',
          options: ['A. $\\frac{-5}{6}$', 'B. $\\frac{-2}{3}$', 'C. $\\frac{1}{-2}$', 'D. $\\frac{-7}{6}$'],
          correctIndex: 2,
          explanation: 'Quy đồng mẫu $6$: $\\frac{-5}{6}; \\frac{-4}{6}; \\frac{-3}{6}; \\frac{-7}{6} \\implies \\frac{-3}{6} = \\frac{1}{-2}$ lớn nhất.'
        }
      ],
      miniEssay: {
        id: 'm6b4-s1-e1',
        question: 'Rút gọn phân số $\\frac{-36}{48}$ về tối giản rồi quy đồng mẫu số với phân số $\\frac{5}{12}$.',
        hint: 'Chia cả tử và mẫu của $\\frac{-36}{48}$ cho $12$.',
        rubricChecklist: ['Rút gọn đúng thành $\\frac{-3}{4}$.', 'Quy đồng mẫu chung $12$ được $\\frac{-9}{12}$ và $\\frac{5}{12}$.'],
        sampleAnswer: 'Ta có $\\frac{-36}{48} = \\frac{-36 : 12}{48 : 12} = \\frac{-3}{4}$. Quy đồng mẫu chung $12$: $\\frac{-3}{4} = \\frac{-9}{12}$, giữ nguyên $\\frac{5}{12}$.'
      }
    },
    {
      stepTitle: '2. Cộng, Trừ, Nhân, Chia Phân số & Hỗn số',
      stepType: 'derivation',
      quickIntuition:
        'Cộng trừ phân số phải cùng mẫu; còn nhân phân số thì thẳng hàng "tử nhân tử, mẫu nhân mẫu", chia phân số thì nhân với phân số nghịch đảo!',
      stepByStepNotes: [
        'Bước 1 (Cộng/Trừ): Quy đồng cùng mẫu dương rồi cộng/trừ các tử số, giữ nguyên mẫu.',
        'Bước 2 (Nhân): $\\frac{a}{b}\\cdot \\frac{c}{d} = \\frac{a\\cdot c}{b\\cdot d}$ (nên rút gọn chéo trước khi nhân cho gọn!).',
        'Bước 3 (Chia): $\\frac{a}{b} : \\frac{c}{d} = \\frac{a}{b}\\cdot \\frac{d}{c}$ ($c \\ne 0$). Hỗn số dương $q\\frac{r}{b} = \\frac{q\\cdot b + r}{b}$.'
      ],
      conceptSection:
        '• **Số đối** của $\\frac{a}{b}$ là $-\\frac{a}{b}$ (tổng bằng $0$).\n• **Số nghịch đảo** của $\\frac{a}{b}$ ($a, b \\ne 0$) là $\\frac{b}{a}$ (tích bằng $1$).',
      formulaSection: {
        primaryFormula: '\\frac{a}{b}\\cdot\\frac{c}{d} = \\frac{ac}{bd}, \\qquad \\frac{a}{b}:\\frac{c}{d} = \\frac{a}{b}\\cdot\\frac{d}{c}',
        secondaryFormulas: ['\\frac{a}{m} + \\frac{b}{m} = \\frac{a + b}{m}'],
        variablesNote: '• Luôn rút gọn kết quả cuối cùng về phân số tối giản.'
      },
      deepDiveSection:
        '• **Sai lầm hay gặp**: Lấy tử cộng tử, mẫu cộng mẫu khi cộng phân số ($\\frac{1}{2} + \\frac{1}{3} = \\frac{2}{5}$ là SAI, đúng phải là $\\frac{5}{6}$).',
      teacherExplanation: 'Khi gặp hỗn số âm như $-2\\frac{1}{3}$, phải hiểu là $-\\left(2 + \\frac{1}{3}\\right) = -\\frac{7}{3}$, đừng quên dấu ngoặc!',
      workedExample: {
        problem: 'Tính hợp lí: $A = \\frac{5}{7}\\cdot \\frac{4}{9} + \\frac{5}{7}\\cdot \\frac{5}{9} - \\frac{5}{7}$.',
        steps: [
          'Đặt $\\frac{5}{7}$ làm thừa số chung: $A = \\frac{5}{7}\\cdot \\left(\\frac{4}{9} + \\frac{5}{9} - 1\\right)$.',
          'Tính trong ngoặc: $\\frac{9}{9} - 1 = 1 - 1 = 0 \\implies A = 0$.'
        ],
        answer: '$0$.'
      },
      keyTakeaway: 'Cộng/trừ phải quy đồng mẫu; nhân thẳng hàng; chia thì nhân nghịch đảo.',
      miniQuiz: [
        {
          id: 'm6b4-s2-q1',
          question: 'Số nghịch đảo của hỗn số $1\\frac{2}{3}$ là:',
          options: ['A. $-1\\frac{2}{3}$', 'B. $\\frac{5}{3}$', 'C. $\\frac{3}{5}$', 'D. $\\frac{-3}{5}$'],
          correctIndex: 2,
          explanation: '$1\\frac{2}{3} = \\frac{5}{3}$, nên số nghịch đảo là $\\frac{3}{5}$.'
        },
        {
          id: 'm6b4-s2-q2',
          question: 'Kết quả của phép tính $\\frac{-3}{4} : \\frac{9}{8}$ là:',
          options: ['A. $\\frac{-27}{32}$', 'B. $\\frac{-2}{3}$', 'C. $\\frac{2}{3}$', 'D. $\\frac{-3}{2}$'],
          correctIndex: 1,
          explanation: '$\\frac{-3}{4}\\cdot \\frac{8}{9} = \\frac{-24}{36} = \\frac{-2}{3}$.'
        }
      ],
      miniEssay: {
        id: 'm6b4-s2-e1',
        question: 'Tìm $x$ biết $\\frac{2}{3}x - \\frac{1}{2} = \\frac{5}{6}$.',
        hint: 'Chuyển $-\\frac{1}{2}$ sang vế phải thành $+\\frac{1}{2}$, sau đó chia cho $\\frac{2}{3}$.',
        rubricChecklist: ['Tính đúng $\\frac{2}{3}x = \\frac{5}{6} + \\frac{1}{2} = \\frac{4}{3}$.', 'Tìm đúng $x = \\frac{4}{3} : \\frac{2}{3} = 2$.'],
        sampleAnswer: '$\\frac{2}{3}x = \\frac{5}{6} + \\frac{3}{6} = \\frac{8}{6} = \\frac{4}{3} \\implies x = \\frac{4}{3} : \\frac{2}{3} = 2$.'
      }
    },
    {
      stepTitle: '3. Hai bài toán cơ bản về Phân số (Tìm giá trị phân số & Tìm số ban đầu)',
      stepType: 'example',
      quickIntuition:
        'Phân biệt cực dễ: Biết TỔNG $a$, tìm phần $\\frac{m}{n}$ của $a$ $\\to$ **NHÂN** ($a\\cdot\\frac{m}{n}$). Biết giá trị một phần là $b$ ứng với $\\frac{m}{n}$, tìm cả tổng ban đầu $\\to$ **CHIA** ($b : \\frac{m}{n}$).',
      stepByStepNotes: [
        'Bước 1: Đọc kỹ xem cái ĐÃ CHO là "toàn bộ" hay chỉ là "một phần" tương ứng phân số $\\frac{m}{n}$.',
        'Bước 2 (Bài toán thuận): Giá trị $\\frac{m}{n}$ của số $a$ là $a \\cdot \\frac{m}{n}$.',
        'Bước 3 (Bài toán ngược): Tìm một số biết $\\frac{m}{n}$ của nó bằng $b$ là $b : \\frac{m}{n}$.'
      ],
      conceptSection:
        '• **Bài toán 1 (Tìm phần của một số)**: Muốn tìm $\\frac{m}{n}$ của số $a$ cho trước, ta tính $a \\cdot \\frac{m}{n}$.\n• **Bài toán 2 (Tìm một số khi biết giá trị phân số)**: Muốn tìm một số biết $\\frac{m}{n}$ của nó bằng $b$, ta tính $b : \\frac{m}{n}$.',
      formulaSection: {
        primaryFormula: '\\text{Phần} = a \\cdot \\frac{m}{n}, \\qquad \\text{Toàn bộ} = b : \\frac{m}{n}',
        secondaryFormulas: ['\\text{Tỉ số phần trăm} = \\frac{a}{b}\\cdot 100\\%'],
        variablesNote: '• Cẩn thận đổi cùng đơn vị hoặc cùng đối tượng so sánh (phân số còn lại bằng $1 - \\frac{m}{n}$) trước khi chia!'
      },
      deepDiveSection:
        '• **Mẹo làm bài có phần còn lại**: Nếu đọc hết $\\frac{2}{5}$ quyển sách và còn lại $60$ trang, thì $60$ trang ứng với $1 - \\frac{2}{5} = \\frac{3}{5}$ quyển sách! Vậy số trang cả quyển $= 60 : \\frac{3}{5} = 100$ trang.',
      teacherExplanation: 'Tìm phần thì NHÂN, tìm gốc ban đầu thì CHIA — chỉ một câu thần chú đó thôi!',
      workedExample: {
        problem: 'Lớp 6A có $45$ học sinh, trong đó số học sinh giỏi chiếm $\\frac{2}{5}$ cả lớp. Còn lại là khá và đạt. Tính số học sinh giỏi và số học sinh còn lại.',
        steps: [
          'Tìm phần (biết tổng $45$): Số HS giỏi $= 45 \\cdot \\frac{2}{5} = 18$ (học sinh).',
          'Số HS còn lại: $45 - 18 = 27$ (học sinh).'
        ],
        answer: '$18$ học sinh giỏi; $27$ học sinh còn lại.'
      },
      keyTakeaway: 'Biết cả gốc tìm phần $\\to$ Nhân; biết phần tìm gốc $\\to$ Chia.',
      miniQuiz: [
        {
          id: 'm6b4-s3-q1',
          question: 'Biết $\\frac{3}{4}$ của một tấm vải dài $18\\text{ m}$. Chiều dài cả tấm vải là:',
          options: ['A. $13{,}5\\text{ m}$', 'B. $24\\text{ m}$', 'C. $27\\text{ m}$', 'D. $12\\text{ m}$'],
          correctIndex: 1,
          explanation: 'Biết phần tìm gốc $\\implies 18 : \\frac{3}{4} = 18\\cdot \\frac{4}{3} = 24\\text{ m}$.'
        },
        {
          id: 'm6b4-s3-q2',
          question: 'Bạn An đọc hết $\\frac{3}{7}$ quyển truyện thì còn $40$ trang nữa là xong. Quyển truyện dày bao nhiêu trang?',
          options: ['A. $70$ trang', 'B. $80$ trang', 'C. $100$ trang', 'D. $280$ trang'],
          correctIndex: 0,
          explanation: '$40$ trang ứng với $1 - \\frac{3}{7} = \\frac{4}{7}$ quyển $\\implies 40 : \\frac{4}{7} = 70$ trang.'
        }
      ],
      miniEssay: {
        id: 'm6b4-s3-e1',
        question: 'Một mảnh vườn có diện tích $120\\text{ m}^2$. Người ta dùng $\\frac{3}{8}$ diện tích để trồng hoa, phần còn lại để trồng rau. Tính diện tích trồng rau.',
        hint: 'Tìm diện tích trồng hoa bằng phép nhân hoặc tìm phân số chỉ phần trồng rau là $1 - \\frac{3}{8}$.',
        rubricChecklist: ['Tính diện tích trồng hoa $120\\cdot\\frac{3}{8} = 45\\text{ m}^2$.', 'Tính diện tích trồng rau $120 - 45 = 75\\text{ m}^2$.'],
        sampleAnswer: 'Diện tích trồng hoa là $120 \\cdot \\frac{3}{8} = 45\\ (\\text{m}^2)$. Diện tích trồng rau là $120 - 45 = 75\\ (\\text{m}^2)$.'
      }
    }
  ],

  'math-6-b5': [
    {
      stepTitle: '1. Tam giác đều, Hình vuông & Lục giác đều (Vẽ sẵn 2D tương tác)',
      stepType: 'concept',
      quickIntuition:
        'Ba hình phẳng đều đẹp nhất lớp 6: **Tam giác đều** ($3$ cạnh bằng nhau, $3$ góc $60^\\circ$), **Hình vuông** ($4$ cạnh bằng nhau, $4$ góc $90^\\circ$), **Lục giác đều** ($6$ cạnh bằng nhau ghép từ $6$ tam giác đều!). Hãy bấm 1-click đổi hình ngay trên bảng 2D bên dưới.',
      stepByStepNotes: [
        'Bước 1: Tam giác đều $ABC$ có $AB = BC = CA$ và $\\widehat{A} = \\widehat{B} = \\widehat{C} = 60^\\circ$.',
        'Bước 2: Hình vuông $ABCD$ có $4$ cạnh bằng nhau, $4$ góc vuông $90^\\circ$, hai đường chéo bằng nhau và vuông góc tại trung điểm mỗi đường.',
        'Bước 3: Lục giác đều $ABCDEF$ có $6$ cạnh bằng nhau, $6$ góc bằng $120^\\circ$, và $3$ đường chéo chính bằng nhau cắt nhau tại tâm $O$.'
      ],
      conceptSection:
        '• **Tam giác đều**: $3$ cạnh bằng nhau, $3$ góc bằng $60^\\circ$.\n• **Hình vuông**: $4$ cạnh bằng nhau, $4$ góc vuông ($90^\\circ$), hai đường chéo bằng nhau.\n• **Lục giác đều**: ghép khít từ $6$ tam giác đều chung đỉnh $O$, mỗi góc bằng $120^\\circ$, đường chéo chính gấp đôi độ dài cạnh ($d = 2a$).',
      formulaSection: {
        primaryFormula: 'C_{\\text{vuông}} = 4a, \\quad S_{\\text{vuông}} = a^2, \\qquad C_{\\text{lục giác đều}} = 6a',
        secondaryFormulas: ['\\widehat{\\Delta\\text{đều}} = 60^\\circ, \\quad \\widehat{\\text{vuông}} = 90^\\circ, \\quad \\widehat{\\text{lục giác đều}} = 120^\\circ'],
        variablesNote: '• Hãy nhấn nút **Δ Đều**, **H. Vuông**, **Lục giác đều** ở khung 2D bên dưới rồi kéo đỉnh để thấy cạnh và góc thay đổi trực tiếp!'
      },
      deepDiveSection:
        '• **Tính chất vàng của Lục giác đều**: Ba đường chéo chính $AD, BE, CF$ chia lục giác đều cạnh $a$ thành đúng $6$ tam giác đều cạnh $a$, nên $AD = BE = CF = 2a$ và diện tích lục giác đều bằng $6$ lần diện tích $1$ tam giác đều.',
      teacherExplanation: 'Mở bảng vẽ 2D bên dưới, bấm nút "Lục giác đều" rồi bật "Đường chéo" để thấy 6 tam giác đều hiện ra ngay!',
      workedExample: {
        problem: 'Một chiếc bàn hình lục giác đều có cạnh $a = 40\\text{ cm}$. Tính chu vi mặt bàn và độ dài đường chéo chính của mặt bàn.',
        steps: [
          'Chu vi lục giác đều: $C = 6 \\cdot a = 6 \\cdot 40 = 240\\text{ cm}$.',
          'Đường chéo chính của lục giác đều bằng $2a = 2 \\cdot 40 = 80\\text{ cm}$.'
        ],
        answer: 'Chu vi $240\\text{ cm}$, đường chéo chính $80\\text{ cm}$.'
      },
      keyTakeaway: 'Lục giác đều cạnh $a$ có $6$ góc $120^\\circ$ và đường chéo chính dài $2a$.',
      miniQuiz: [
        {
          id: 'm6b5-s1-q1',
          question: 'Mỗi góc của một hình lục giác đều có số đo bằng:',
          options: ['A. $60^\\circ$', 'B. $90^\\circ$', 'C. $120^\\circ$', 'D. $150^\\circ$'],
          correctIndex: 2,
          explanation: 'Mỗi góc lục giác đều bằng tổng hai góc tam giác đều: $60^\\circ + 60^\\circ = 120^\\circ$.'
        },
        {
          id: 'm6b5-s1-q2',
          question: 'Chu vi hình vuông có diện tích $49\\text{ cm}^2$ là:',
          options: ['A. $14\\text{ cm}$', 'B. $28\\text{ cm}$', 'C. $49\\text{ cm}$', 'D. $7\\text{ cm}$'],
          correctIndex: 1,
          explanation: '$a^2 = 49 \\implies a = 7\\text{ cm} \\implies C = 4\\cdot 7 = 28\\text{ cm}$.'
        }
      ],
      miniEssay: {
        id: 'm6b5-s1-e1',
        question: 'Một mảnh sân hình vuông có chu vi $36\\text{ m}$. Tính độ dài cạnh và diện tích mảnh sân.',
        hint: 'Tìm cạnh từ $a = C : 4$, sau đó tính $S = a^2$.',
        rubricChecklist: ['Tính đúng cạnh $a = 36 : 4 = 9\\text{ m}$.', 'Tính đúng diện tích $S = 9^2 = 81\\text{ m}^2$.'],
        sampleAnswer: 'Cạnh hình vuông là $a = 36 : 4 = 9\\text{ m}$. Diện tích mảnh sân là $S = 9^2 = 81\\text{ m}^2$.'
      }
    },
    {
      stepTitle: '2. Hình chữ nhật, Hình thoi, Hình bình hành & Hình thang cân',
      stepType: 'derivation',
      quickIntuition:
        'Bốn tứ giác trực quan này giống như "biến hình" từ hình chữ nhật: kéo nghiêng 2 cạnh song song thành **Hình bình hành**; làm $4$ cạnh bằng nhau thành **Hình thoi**; giữ 2 đáy song song và 2 cạnh bên bằng nhau thành **Hình thang cân**!',
      stepByStepNotes: [
        'Bước 1: **Hình chữ nhật** có $4$ góc vuông, các cạnh đối bằng nhau, $2$ đường chéo bằng nhau.',
        'Bước 2: **Hình thoi** có $4$ cạnh bằng nhau, $2$ đường chéo **vuông góc** tại trung điểm mỗi đường.',
        'Bước 3: **Hình bình hành** có các cạnh đối song song và bằng nhau; **Hình thang cân** có hai đáy song song, hai cạnh bên bằng nhau và hai đường chéo bằng nhau.'
      ],
      conceptSection:
        '• **Hình thoi**: $4$ cạnh bằng nhau, các cạnh đối song song, hai đường chéo vuông góc.\n• **Hình bình hành**: các cạnh đối bằng nhau và song song, các góc đối bằng nhau.\n• **Hình thang cân**: hai cạnh đáy song song, hai cạnh bên bằng nhau, hai góc kề một đáy bằng nhau và hai đường chéo bằng nhau.',
      formulaSection: {
        primaryFormula: 'S_{\\text{HCN}} = a\\cdot b, \\qquad S_{\\text{bình hành}} = a\\cdot h, \\qquad S_{\\text{thoi}} = \\frac{1}{2} d_1 d_2',
        secondaryFormulas: ['S_{\\text{thang}} = \\frac{(a + b)\\cdot h}{2}'],
        variablesNote: '• Hãy dùng thanh công cụ 1-click ở bảng vẽ 2D bên dưới: bấm **H. Chữ nhật**, **H. Thoi**, **H. Bình hành**, **H. Thang cân** và kéo thử các đỉnh để thấy ngay các đường chéo & diện tích!'
      },
      deepDiveSection:
        '• **Mẹo nhớ không nhầm**:\n  - Hình thoi nhớ $\\frac{1}{2} d_1 d_2$ (phải chia $2$ như tam giác).\n  - Hình bình hành nhớ $a \\cdot h$ (KHÔNG chia $2$, giống hình chữ nhật bị nghiêng).\n  - Hình thang nhớ $\\frac{(a + b)\\cdot h}{2}$ ("đáy lớn đáy nhỏ ta mang cộng vào, thế rồi nhân với chiều cao, chia đôi lấy nửa thế nào cũng ra").',
      teacherExplanation: 'Kéo thử điểm B trên Hình bình hành và Hình thang cân ở khung 2D bên dưới để thấy công thức diện tích tự cập nhật!',
      workedExample: {
        problem: 'Một mảnh đất hình thoi có độ dài hai đường chéo là $10\\text{ m}$ và $16\\text{ m}$. Tính diện tích mảnh đất.',
        steps: [
          'Áp dụng công thức diện tích hình thoi: $S = \\frac{1}{2} d_1 \\cdot d_2$.',
          'Thay số: $S = \\frac{1}{2}\\cdot 10\\cdot 16 = 80\\text{ m}^2$.'
        ],
        answer: '$80\\text{ m}^2$.'
      },
      keyTakeaway: 'Hình thoi: $S = \\frac{1}{2} d_1 d_2$; Bình hành: $S = a\\cdot h$; Hình thang: $S = \\frac{(a+b)h}{2}$.',
      miniQuiz: [
        {
          id: 'm6b5-s2-q1',
          question: 'Tứ giác nào sau đây luôn có hai đường chéo VUÔNG GÓC với nhau?',
          options: ['A. Hình chữ nhật', 'B. Hình bình hành', 'C. Hình thoi', 'D. Hình thang cân'],
          correctIndex: 2,
          explanation: 'Hình thoi (và hình vuông) luôn có hai đường chéo vuông góc nhau.'
        },
        {
          id: 'm6b5-s2-q2',
          question: 'Một hình bình hành có đáy $12\\text{ cm}$ và chiều cao tương ứng $5\\text{ cm}$. Diện tích của nó là:',
          options: ['A. $30\\text{ cm}^2$', 'B. $60\\text{ cm}^2$', 'C. $34\\text{ cm}^2$', 'D. $17\\text{ cm}^2$'],
          correctIndex: 1,
          explanation: '$S = a\\cdot h = 12\\cdot 5 = 60\\text{ cm}^2$.'
        }
      ],
      miniEssay: {
        id: 'm6b5-s2-e1',
        question: 'Một thửa ruộng hình thang cân có đáy nhỏ $14\\text{ m}$, đáy lớn $26\\text{ m}$ và chiều cao $10\\text{ m}$. Tính diện tích thửa ruộng.',
        hint: 'Dùng công thức $S = \\frac{(a+b)\\cdot h}{2}$.',
        rubricChecklist: ['Thay đúng $a=14, b=26, h=10$.', 'Tính ra $S = 200\\text{ m}^2$.'],
        sampleAnswer: 'Diện tích thửa ruộng hình thang là: $S = \\frac{(14 + 26)\\cdot 10}{2} = \\frac{40\\cdot 10}{2} = 200\\ (\\text{m}^2)$.'
      }
    },
    {
      stepTitle: '3. Tính Chu vi – Diện tích thực tế & Hình có Trục – Tâm đối xứng',
      stepType: 'example',
      quickIntuition:
        'Hình có **trục đối xứng** là hình mà khi gấp đôi theo đường thẳng $d$, hai nửa trùng khít nhau. Hình có **tâm đối xứng $O$** là hình mà khi xoay $180^\\circ$ quanh $O$, hình vẫn trùng khít vị trí cũ!',
      stepByStepNotes: [
        'Bước 1: Đếm trục đối xứng: Đoạn thẳng ($1$ trục ở giữa), Tam giác đều ($3$ trục), Hình chữ nhật ($2$ trục), Hình thoi ($2$ trục), Hình vuông ($4$ trục), Lục giác đều ($6$ trục), Hình tròn (vô số trục).',
        'Bước 2: Hình có tâm đối xứng: Đoạn thẳng, Hình bình hành, Hình chữ nhật, Hình thoi, Hình vuông, Lục giác đều, Hình tròn. (Chú ý: Tam giác đều và Hình thang cân KHÔNG có tâm đối xứng!).',
        'Bước 3: Tính diện tích hình ghép thực tế bằng cách chia thành hình chữ nhật/vuông/thang quen thuộc rồi cộng hoặc trừ phần khoét.'
      ],
      conceptSection:
        '• **Đối xứng trục**: Bướm, lá cây, chữ cái A, M, H, O.\n• **Đối xứng tâm**: Chong chóng, chữ cái N, S, Z, H, O.\n• Hình vừa có trục đối xứng vừa có tâm đối xứng: Hình chữ nhật, Hình thoi, Hình vuông, Lục giác đều, Hình tròn.',
      formulaSection: {
        primaryFormula: 'S_{\\text{hình ghép}} = \\sum S_{\\text{thành phần}}, \\qquad C_{\\text{hình phẳng}} = \\text{Tổng độ dài các cạnh bao quanh}',
        secondaryFormulas: ['\\text{Số trục đối xứng: } \\Delta\\text{đều}(3),\\; \\text{HCN}(2),\\; \\text{Thoi}(2),\\; \\text{Vuông}(4),\\; \\text{Lục giác đều}(6)'],
        variablesNote: '• Dùng nút **Đối xứng** trên bảng 2D bên dưới và kéo điểm $M$ để thấy $M\'$ đối xứng trục và $M\'\'$ đối xứng tâm!'
      },
      deepDiveSection:
        '• **Bẫy rất hay gặp**: Nhiều bạn tưởng Hình bình hành có trục đối xứng — SAI! Hình bình hành thường CHỈ có tâm đối xứng (giao điểm 2 đường chéo), KHÔNG có trục đối xứng. Ngược lại, Hình thang cân có $1$ trục đối xứng nhưng KHÔNG có tâm đối xứng.',
      teacherExplanation: 'Khi gập đôi trùng khít là trục đối xứng; xoay nửa vòng $180^\\circ$ trùng khít là tâm đối xứng.',
      workedExample: {
        problem: 'Một khu vườn hình chữ nhật dài $20\\text{ m}$, rộng $12\\text{ m}$. Ở giữa người ta làm một lối đi hình bình hành rộng $2\\text{ m}$ chạy dọc theo chiều rộng $12\\text{ m}$. Tính diện tích phần đất trồng cây còn lại.',
        steps: [
          'Diện tích cả khu vườn: $S_{\\text{vườn}} = 20 \\cdot 12 = 240\\text{ m}^2$.',
          'Diện tích lối đi hình bình hành (đáy $2\\text{ m}$, chiều cao $12\\text{ m}$): $S_{\\text{lối đi}} = 2 \\cdot 12 = 24\\text{ m}^2$.',
          'Diện tích trồng cây còn lại: $240 - 24 = 216\\text{ m}^2$.'
        ],
        answer: '$216\\text{ m}^2$.'
      },
      keyTakeaway: 'Hình bình hành có tâm đối xứng (không có trục); Tam giác đều & Thang cân có trục (không có tâm).',
      miniQuiz: [
        {
          id: 'm6b5-s3-q1',
          question: 'Hình nào dưới đây có trục đối xứng nhưng KHÔNG có tâm đối xứng?',
          options: ['A. Hình bình hành', 'B. Hình thoi', 'C. Hình thang cân', 'D. Hình lục giác đều'],
          correctIndex: 2,
          explanation: 'Hình thang cân có $1$ trục đối xứng đi qua trung điểm 2 đáy nhưng không có tâm đối xứng.'
        },
        {
          id: 'm6b5-s3-q2',
          question: 'Số trục đối xứng của hình vuông là:',
          options: ['A. $1$', 'B. $2$', 'C. $4$', 'D. Vô số'],
          correctIndex: 2,
          explanation: 'Hình vuông có $4$ trục đối xứng: $2$ đường thẳng nối trung điểm cạnh đối và $2$ đường chéo.'
        }
      ],
      miniEssay: {
        id: 'm6b5-s3-e1',
        question: 'Kể tên $2$ hình vừa có trục đối xứng vừa có tâm đối xứng, và $1$ hình chỉ có tâm đối xứng mà không có trục đối xứng.',
        hint: 'Hình vuông, chữ nhật, thoi có cả hai; hình bình hành chỉ có tâm.',
        rubricChecklist: ['Nêu đúng 2 hình có cả hai.', 'Nêu đúng hình bình hành chỉ có tâm đối xứng.'],
        sampleAnswer: '• Vừa có trục đối xứng vừa có tâm đối xứng: Hình vuông, Hình chữ nhật (hoặc Hình thoi, Lục giác đều).\n• Chỉ có tâm đối xứng, không có trục đối xứng: Hình bình hành.'
      }
    }
  ],

  'math-6-b6': [
    {
      stepTitle: '1. Số thập phân âm – dương & So sánh Số thập phân',
      stepType: 'concept',
      quickIntuition:
        'Số thập phân giống như phân số viết gọn bằng dấu phẩy (mẫu $10, 100, 1000\\dots$). Quy tắc dấu âm vẫn y hệt số nguyên: bỏ dấu trừ số nào lớn hơn thì mang dấu trừ sẽ bé hơn!',
      stepByStepNotes: [
        'Bước 1: Đọc đúng phần nguyên (trước dấu phẩy) và phần thập phân (sau dấu phẩy).',
        'Bước 2: So sánh hai số dương: so sánh phần nguyên trước, rồi so sánh từng hàng phần mười, phần trăm.',
        'Bước 3: So sánh hai số âm: $-3{,}5 < -3{,}12$ vì $3{,}5 > 3{,}12$ (nhớ viết $3{,}5 = 3{,}50$ cho dễ nhìn!).'
      ],
      conceptSection:
        '• **Số đối** của $2{,}75$ là $-2{,}75$. Tổng hai số đối nhau bằng $0$.\n• **Cộng, trừ, nhân, chia số thập phân âm**: Áp dụng quy tắc dấu giống hệt số nguyên (cùng dấu $\\to +$, trái dấu $\\to -$).',
      formulaSection: {
        primaryFormula: '\\frac{a}{10^n} \\leftrightarrow \\text{Số thập phân } n \\text{ chữ số sau dấu phẩy}',
        secondaryFormulas: ['(-a) \\cdot (-b) = a\\cdot b, \\qquad (-a) : b = -(a : b)'],
        variablesNote: '• Khi nhân hai số thập phân, đếm tổng số chữ số sau dấu phẩy của cả hai thừa số để đặt dấu phẩy ở tích.'
      },
      deepDiveSection:
        '• **Lỗi phổ biến**: Nghĩ $-3{,}12 < -3{,}5$ vì thấy $12 > 5$. Hãy thêm số $0$ ở cuối thành $-3{,}50$ để so sánh $50 > 12 \\implies -3{,}50 < -3{,}12$!',
      teacherExplanation: 'Thêm số $0$ vào tận cùng bên phải phần thập phân không làm đổi giá trị số và giúp so sánh không bao giờ nhầm!',
      workedExample: {
        problem: 'Tính hợp lí: $A = (-12{,}5) \\cdot 3{,}7 + (-12{,}5) \\cdot 6{,}3$.',
        steps: [
          'Đặt $(-12{,}5)$ làm nhân tử chung: $A = (-12{,}5)\\cdot (3{,}7 + 6{,}3)$.',
          'Tính trong ngoặc: $3{,}7 + 6{,}3 = 10 \\implies A = -125$.'
        ],
        answer: '$-125$.'
      },
      keyTakeaway: 'Thêm số $0$ vào cuối phần thập phân khi so sánh; quy tắc dấu âm hệt số nguyên.',
      miniQuiz: [
        {
          id: 'm6b6-s1-q1',
          question: 'Số nào nhỏ nhất trong các số $-1{,}25;\\ -1{,}3;\\ -0{,}99;\\ 0{,}1$?',
          options: ['A. $-1{,}25$', 'B. $-1{,}3$', 'C. $-0{,}99$', 'D. $0{,}1$'],
          correctIndex: 1,
          explanation: 'Vì $1{,}30 > 1{,}25 > 0{,}99$ nên $-1{,}3 < -1{,}25 < -0{,}99$.'
        },
        {
          id: 'm6b6-s1-q2',
          question: 'Kết quả phép tính $(-0{,}25) \\cdot (-4) + (-5{,}6)$ là:',
          options: ['A. $-4{,}6$', 'B. $6{,}6$', 'C. $-6{,}6$', 'D. $4{,}6$'],
          correctIndex: 0,
          explanation: '$(-0{,}25)\\cdot(-4) = 1$, suy ra $1 + (-5{,}6) = -4{,}6$.'
        }
      ],
      miniEssay: {
        id: 'm6b6-s1-e1',
        question: 'Tính nhanh biểu thức $M = 2{,}5\\cdot (-18{,}4) - 2{,}5\\cdot 1{,}6$.',
        hint: 'Đặt $2{,}5$ làm nhân tử chung, bên trong còn $(-18{,}4 - 1{,}6) = -20$.',
        rubricChecklist: ['Đặt đúng $2{,}5\\cdot (-18{,}4 - 1{,}6)$.', 'Ra kết quả $-50$.'],
        sampleAnswer: '$M = 2{,}5\\cdot (-18{,}4 - 1{,}6) = 2{,}5\\cdot (-20) = -50$.'
      }
    },
    {
      stepTitle: '2. Làm tròn số & Ước lượng kết quả',
      stepType: 'derivation',
      quickIntuition:
        'Làm tròn giống quy tắc "5 điểm lên lớp": nhìn chữ số đứng ngay **sau** hàng cần làm tròn — nếu bé hơn $5$ ($0..4$) thì giữ nguyên, từ $5$ trở lên ($5..9$) thì tăng thêm $1$!',
      stepByStepNotes: [
        'Bước 1: Gạch chân chữ số ở hàng cần làm tròn (hàng chục, hàng trăm, hàng phần mười...).',
        'Bước 2: Nhìn chữ số ngay bên phải chữ số gạch chân.',
        'Bước 3: Nếu $\\ge 5$ tăng chữ số gạch chân lên $1$; phần sau dấu phẩy bỏ đi, phần nguyên trước dấu phẩy thay bằng các chữ số $0$.'
      ],
      conceptSection:
        '• **Làm tròn phần thập phân** (ví dụ hàng phần mười): $3{,}472 \\approx 3{,}5$; $3{,}439 \\approx 3{,}4$.\n• **Làm tròn phần nguyên** (ví dụ hàng trăm): $1482 \\approx 1500$ (nhớ thay các chữ số hàng chục, đơn vị bằng $0$, tuyệt đối không xóa mất!).',
      formulaSection: {
        primaryFormula: '\\text{Chữ số kế tiếp } < 5 \\to \\text{Giữ nguyên}; \\quad \\ge 5 \\to \\text{Cộng } 1',
        secondaryFormulas: ['\\text{Ước lượng nhanh: làm tròn từng số rồi mới nhân/cộng}'],
        variablesNote: '• Hàng phần mười là chữ số thứ nhất sau dấu phẩy; hàng phần trăm là chữ số thứ hai.'
      },
      deepDiveSection:
        '• **Bẫy siêu hay gặp**: Làm tròn số $1248$ đến hàng chục, có bạn viết $125$ (quên mất số $0$ ở hàng đơn vị!). Đáp án đúng phải là $1250$.',
      teacherExplanation: 'Chỉ nhìn DUY NHẤT 1 chữ số đứng ngay bên phải hàng làm tròn, không nhìn dây chuyền nhiều chữ số!',
      workedExample: {
        problem: 'Làm tròn số $48{,}364$ đến hàng phần mười và làm tròn số $2749$ đến hàng trăm.',
        steps: [
          'Hàng phần mười của $48{,}364$ là $3$, chữ số ngay sau là $6 \\ge 5 \\implies 48{,}4$.',
          'Hàng trăm của $2749$ là $7$, chữ số ngay sau là $4 < 5 \\implies 2700$.'
        ],
        answer: '$48{,}4$ và $2700$.'
      },
      keyTakeaway: 'Sau hàng làm tròn $\\ge 5$ tăng $1$, $< 5$ giữ nguyên; phần nguyên phía sau thay bằng chữ số $0$.',
      miniQuiz: [
        {
          id: 'm6b6-s2-q1',
          question: 'Làm tròn số $17{,}482$ đến hàng phần mười ta được:',
          options: ['A. $17{,}4$', 'B. $17{,}5$', 'C. $17{,}48$', 'D. $18$'],
          correctIndex: 1,
          explanation: 'Chữ số hàng phần trăm là $8 \\ge 5$ nên tăng hàng phần mười $4 \\to 5$, được $17{,}5$.'
        },
        {
          id: 'm6b6-s2-q2',
          question: 'Làm tròn số $5638$ đến hàng trăm ta được:',
          options: ['A. $56$', 'B. $5700$', 'C. $5600$', 'D. $5640$'],
          correctIndex: 2,
          explanation: 'Hàng trăm là $6$, chữ số kế là $3 < 5$ nên giữ nguyên $6$ và thay $38$ bằng $00 \\implies 5600$.'
        }
      ],
      miniEssay: {
        id: 'm6b6-s2-e1',
        question: 'Ước lượng kết quả phép tính $49{,}2 \\cdot 20{,}8$ bằng cách làm tròn các số đến hàng chục.',
        hint: '$49{,}2 \\approx 50$ và $20{,}8 \\approx 20$.',
        rubricChecklist: ['Làm tròn $49{,}2 \\approx 50$ và $20{,}8 \\approx 20$.', 'Nhân ra kết quả ước lượng $1000$.'],
        sampleAnswer: 'Làm tròn đến hàng chục: $49{,}2 \\approx 50$ và $20{,}8 \\approx 20$. Kết quả ước lượng là $50 \\cdot 20 = 1000$.'
      }
    },
    {
      stepTitle: '3. Tỉ số, Tỉ số phần trăm & Bài toán Giảm giá – Lãi suất',
      stepType: 'example',
      quickIntuition:
        'Muốn biết $a$ chiếm bao nhiêu phần trăm của $b$, cứ lấy $\\frac{a}{b}$ nhân với $100$ rồi gắn kí hiệu $\\%$! Còn giảm giá $20\\%$ nghĩa là bạn chỉ phải trả $100\\% - 20\\% = 80\\%$ giá gốc.',
      stepByStepNotes: [
        'Bước 1: Tỉ số phần trăm của $a$ và $b$: $\\frac{a}{b}\\cdot 100\\%$.',
        'Bước 2: Tăng $p\\%$ $\\implies$ nhân với $(100\\% + p\\%)$; Giảm $p\\%$ $\\implies$ nhân với $(100\\% - p\\%)$.',
        'Bước 3: Tìm giá gốc trước khi giảm $p\\%$ $\\implies$ lấy giá sau giảm CHIA cho $(100\\% - p\\%)$.'
      ],
      conceptSection:
        '• **Tỉ số** của hai đại lượng cùng đơn vị là thương $a : b$ (hoặc $\\frac{a}{b}$).\n• **Bài toán mua sắm / ngân hàng**: Tiền lãi $= \\text{Vốn} \\times \\text{Lãi suất} \\times \\text{Số kì}$.',
      formulaSection: {
        primaryFormula: '\\text{Tỉ số } \\% = \\frac{a}{b}\\cdot 100\\%, \\qquad \\text{Giá mới} = \\text{Giá cũ}\\cdot(100\\% \\pm p\\%)',
        secondaryFormulas: ['\\text{Giá gốc} = \\text{Giá sau giảm} : (100\\% - p\\%)'],
        variablesNote: '• Nhớ đổi cùng đơn vị đo (ví dụ cm và m) trước khi lập tỉ số!'
      },
      deepDiveSection:
        '• **Bẫy giảm giá 2 lần**: Một chiếc áo giảm $10\\%$ rồi giảm tiếp $10\\%$ KHÔNG phải giảm $20\\%$! Giá mới $= 0{,}9 \\cdot 0{,}9 = 0{,}81 = 81\\%$ giá gốc (tức giảm $19\\%$).',
      teacherExplanation: 'Coi giá gốc là $100\\%$ mọi bài toán tăng/giảm phần trăm sẽ trở nên cực kì đơn giản!',
      workedExample: {
        problem: 'Một chiếc balo niêm yết $400\\,000$ đồng, nhân dịp khai giảng được giảm giá $15\\%$. Hỏi khách hàng phải trả bao nhiêu tiền?',
        steps: [
          'Phần trăm tiền phải trả: $100\\% - 15\\% = 85\\%$.',
          'Số tiền phải trả: $400\\,000 \\cdot \\frac{85}{100} = 340\\,000$ đồng.'
        ],
        answer: '$340\\,000$ đồng.'
      },
      keyTakeaway: 'Tỉ số phần trăm: $\\frac{a}{b}\\cdot 100\\%$; Giảm $p\\%$ còn $(100-p)\\%$.',
      miniQuiz: [
        {
          id: 'm6b6-s3-q1',
          question: 'Tỉ số phần trăm của $12$ và $40$ là:',
          options: ['A. $25\\%$', 'B. $30\\%$', 'C. $35\\%$', 'D. $40\\%$'],
          correctIndex: 1,
          explanation: '$\\frac{12}{40}\\cdot 100\\% = 0{,}3\\cdot 100\\% = 30\\%$.'
        },
        {
          id: 'm6b6-s3-q2',
          question: 'Sau khi giảm giá $20\\%$, một quyển sách có giá $64\\,000$ đồng. Giá ban đầu của quyển sách là:',
          options: ['A. $76\\,800$ đồng', 'B. $80\\,000$ đồng', 'C. $84\\,000$ đồng', 'D. $75\\,000$ đồng'],
          correctIndex: 1,
          explanation: '$64\\,000 : 80\\% = 64\\,000 : 0{,}8 = 80\\,000$ đồng.'
        }
      ],
      miniEssay: {
        id: 'm6b6-s3-e1',
        question: 'Bạn Nam gửi tiết kiệm $5\\,000\\,000$ đồng với lãi suất $6\\%$/năm. Sau $1$ năm, cả vốn lẫn lãi bạn Nam nhận được là bao nhiêu?',
        hint: 'Tiền lãi $= 5\\,000\\,000 \\cdot 6\\%$.',
        rubricChecklist: ['Tính đúng tiền lãi $300\\,000$ đồng.', 'Cộng vốn và lãi ra $5\\,300\\,000$ đồng.'],
        sampleAnswer: 'Tiền lãi sau 1 năm là: $5\\,000\\,000 \\cdot 6\\% = 300\\,000$ (đồng). Tổng số tiền nhận được là $5\\,000\\,000 + 300\\,000 = 5\\,300\\,000$ (đồng).'
      }
    }
  ],

  'math-6-b7': [
    {
      stepTitle: '1. Thu thập, Phân loại dữ liệu & Tính hợp lí của dữ liệu',
      stepType: 'concept',
      quickIntuition:
        'Dữ liệu chia làm 2 loại: **Số liệu** (cân nặng, điểm thi, chiều cao) và **Không phải số** (môn thể thao yêu thích, màu sắc). Luôn kiểm tra tính hợp lí để phát hiện số liệu vô lí như "chiều cao $-150\\text{ cm}$" hay "tỉ lệ $120\\%$ trên tổng số học sinh"!',
      stepByStepNotes: [
        'Bước 1: Xác định phương pháp thu thập: quan sát, làm thí nghiệm, lập bảng hỏi, hoặc tra cứu nguồn tin cậy.',
        'Bước 2: Phân loại: dữ liệu là số (định lượng) hay chữ/loại (định tính).',
        'Bước 3: Kiểm tra tính hợp lí: tổng các phần phải khớp tổng chung; giá trị phải nằm trong giới hạn thực tế.'
      ],
      conceptSection:
        '• **Dữ liệu thống kê**: phản ánh thông tin về đối tượng cần nghiên cứu.\n• **Kiểm tra hợp lí**: phát hiện dữ liệu bị nhập nhầm (ví dụ cân nặng học sinh lớp 6 ghi $450\\text{ kg}$, hoặc ngày sinh $30/02$).',
      formulaSection: {
        primaryFormula: '\\sum n_i = N \\quad (\\text{Tổng tần số từng nhóm bằng tổng số đối tượng})',
        secondaryFormulas: ['\\sum p_i = 100\\%'],
        variablesNote: '• $n_i$ là số lượng ở nhóm $i$, $N$ là tổng mẫu khảo sát.'
      },
      deepDiveSection:
        '• **Lưu ý**: Một bảng khảo sát không ghi rõ đơn vị đo (ví dụ chiều cao ghi $1{,}5$ và $155$ lẫn lộn) là bảng dữ liệu thiếu chuẩn hóa!',
      teacherExplanation: 'Khi đọc bảng thống kê, luôn cộng thử các cột hoặc các phần trăm xem có khớp $N$ hay $100\\%$ không.',
      workedExample: {
        problem: 'Khảo sát $40$ học sinh lớp 6B về môn học yêu thích thu được: Toán ($15$), Văn ($10$), Tiếng Anh ($12$), Khoa học ($5$). Tìm điểm chưa hợp lí.',
        steps: [
          'Cộng tổng số lượt chọn theo bảng: $15 + 10 + 12 + 5 = 42$ lượt.',
          'Vì tổng $42 \\ne 40$ (nếu mỗi bạn chỉ chọn 1 môn) nên số liệu bị thừa $2$ lượt hoặc cần ghi chú cho phép chọn nhiều môn.'
        ],
        answer: 'Tổng số học sinh cộng lại bằng $42 \\ne 40$.'
      },
      keyTakeaway: 'Phân biệt dữ liệu số vs chữ và kiểm tra tổng cộng các nhóm khớp tổng $N$.',
      miniQuiz: [
        {
          id: 'm6b7-s1-q1',
          question: 'Dữ liệu nào sau đây là dữ liệu SỐ (định lượng)?',
          options: ['A. Tên các tỉnh thành', 'B. Màu áo đồng phục', 'C. Chiều cao (cm) của học sinh', 'D. Xếp loại Hạnh kiểm'],
          correctIndex: 2,
          explanation: 'Chiều cao (cm) biểu thị bằng con số đo đạc được.'
        },
        {
          id: 'm6b7-s1-q2',
          question: 'Lớp có $35$ học sinh, nhưng bảng thống kê loại học lực ghi: Tốt ($12$), Khá ($15$), Đạt ($10$), Chưa đạt ($2$). Điểm bất hợp lí là:',
          options: ['A. Số HS Khá nhiều hơn Tốt', 'B. Tổng $12+15+10+2 = 39 \\ne 35$', 'C. Có $2$ bạn Chưa đạt', 'D. Không có điểm bất hợp lí'],
          correctIndex: 1,
          explanation: 'Tổng số học sinh ở các mức phải đúng bằng sĩ số $35$.'
        }
      ],
      miniEssay: {
        id: 'm6b7-s1-e1',
        question: 'Nêu $2$ ví dụ dữ liệu hợp lí và $1$ ví dụ dữ liệu KHÔNG hợp lí khi thu thập thông tin về $1$ lớp học.',
        hint: 'Ví dụ không hợp lí: cân nặng $500\\text{ kg}$ hoặc số buổi nghỉ $-2$ buổi.',
        rubricChecklist: ['Nêu đủ 2 ví dụ hợp lí.', 'Chỉ ra 1 ví dụ vô lí và giải thích ngắn gọn.'],
        sampleAnswer: '• Hợp lí: Chiều cao $152\\text{ cm}$, số anh chị em trong nhà là $2$.\n• Không hợp lí: Số học sinh đi học bằng $-3$ bạn (số lượng đếm không thể âm).'
      }
    },
    {
      stepTitle: '2. Biểu đồ tranh, Biểu đồ cột & Biểu đồ cột kép',
      stepType: 'derivation',
      quickIntuition:
        'Biểu đồ tranh dùng hình vẽ sinh động (1 hình $= k$ đơn vị); biểu đồ cột dùng chiều cao cột để so sánh nhanh; còn **biểu đồ cột kép** đặt 2 cột cạnh nhau để so sánh 2 nhóm (như Nam vs Nữ, Năm 2024 vs 2025)!',
      stepByStepNotes: [
        'Bước 1: Đọc chú giải (1 biểu tượng bằng bao nhiêu đơn vị, màu nào là nhóm A, màu nào là nhóm B).',
        'Bước 2: Nếu có nửa biểu tượng trên biểu đồ tranh thì tính bằng $\\frac{1}{2} k$.',
        'Bước 3: Khi đọc biểu đồ cột kép, so sánh chiều cao 2 cột trong cùng một mục để tìm độ chênh lệch.'
      ],
      conceptSection:
        '• **Biểu đồ tranh**: Trực quan, hấp dẫn; cần chú ý quy ước tỉ lệ (ví dụ $\\bigstar = 10$ học sinh).\n• **Biểu đồ cột / cột kép**: Trục ngang ghi đối tượng, trục đứng ghi số liệu chia đều nhau từ $0$.',
      formulaSection: {
        primaryFormula: '\\text{Giá trị thật} = \\text{Số biểu tượng} \\times \\text{Quy ước 1 biểu tượng}',
        secondaryFormulas: ['\\text{Độ chênh lệch} = |\\text{Cột A} - \\text{Cột B}|'],
        variablesNote: '• Trên bảng 2D thống kê bên dưới, kéo thử tham số để thấy chiều cao cột và tỉ lệ phần trăm thay đổi!'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Quên nhân với hệ số quy ước của biểu đồ tranh (đếm thấy $4$ quyển sách nhưng quên chú thích $1$ hình $= 5$ quyển $\\to$ đáp số đúng là $20$ quyển!).',
      teacherExplanation: 'Đọc biểu đồ luôn nhìn **Chú thích** và **Đơn vị trục đứng** đầu tiên!',
      workedExample: {
        problem: 'Biểu đồ tranh quy ước $1$ hình ngôi sao $= 4$ điểm $10$. Tổ 1 có $3$ ngôi sao rưỡi. Tính số điểm $10$ của Tổ 1.',
        steps: [
          'Số hình ngôi sao là $3{,}5$.',
          'Số điểm $10$: $3{,}5 \\cdot 4 = 14$ (điểm $10$).'
        ],
        answer: '$14$ điểm $10$.'
      },
      keyTakeaway: 'Luôn kiểm tra quy ước 1 biểu tượng và chia đều vạch trục đứng từ 0.',
      miniQuiz: [
        {
          id: 'm6b7-s2-q1',
          question: 'Biểu đồ nào thích hợp nhất để so sánh số học sinh Nam và Nữ tham gia các câu lạc bộ?',
          options: ['A. Biểu đồ tranh', 'B. Biểu đồ cột kép', 'C. Bảng chữ', 'D. Tia số'],
          correctIndex: 1,
          explanation: 'Biểu đồ cột kép so sánh trực tiếp 2 dãy số liệu (Nam và Nữ) trên cùng một đối tượng.'
        },
        {
          id: 'm6b7-s2-q2',
          question: 'Trên biểu đồ tranh, mỗi biểu tượng chiếc xe biểu diễn $20$ chiếc xe bán được. Để biểu diễn $50$ chiếc xe cần vẽ:',
          options: ['A. $2$ biểu tượng', 'B. $2{,}5$ biểu tượng', 'C. $3$ biểu tượng', 'D. $5$ biểu tượng'],
          correctIndex: 1,
          explanation: '$50 : 20 = 2{,}5$ biểu tượng.'
        }
      ],
      miniEssay: {
        id: 'm6b7-s2-e1',
        question: 'Trong biểu đồ cột kép, quý I cửa hàng A bán được $120$ sản phẩm, cửa hàng B bán $95$ sản phẩm. Quý II, A bán $110$ và B bán $135$. Tính tổng sản phẩm mỗi cửa hàng bán trong 2 quý.',
        hint: 'Cộng từng màu cột của A và của B.',
        rubricChecklist: ['Tính đúng A $= 120 + 110 = 230$.', 'Tính đúng B $= 95 + 135 = 230$.'],
        sampleAnswer: 'Cửa hàng A bán: $120 + 110 = 230$ sản phẩm. Cửa hàng B bán: $95 + 135 = 230$ sản phẩm.'
      }
    },
    {
      stepTitle: '3. Phép thử nghiệm & Xác suất Thực nghiệm',
      stepType: 'example',
      quickIntuition:
        'Tung đồng xu $50$ lần thấy xuất hiện $27$ lần mặt Ngửa $\\to$ **Xác suất thực nghiệm** xuất hiện mặt Ngửa là $\\frac{27}{50} = 0{,}54 = 54\\%$. Càng tung nhiều lần, tỉ số này càng sát mức lí thuyết $50\\%$!',
      stepByStepNotes: [
        'Bước 1: Xác định tổng số lần thực hiện phép thử $n$ (mẫu số).',
        'Bước 2: Đếm số lần sự kiện $A$ xảy ra là $k$ (tử số, luôn $0 \\le k \\le n$).',
        'Bước 3: Tính xác suất thực nghiệm $P(A) = \\frac{k}{n}$ (rút gọn phân số hoặc đổi ra $\\%$).'
      ],
      conceptSection:
        '• **Phép thử nghiệm**: trò chơi hoặc thí nghiệm mà ta không đoán trước được kết quả cụ thể (tung đồng xu, gieo xúc xắc, rút thẻ).\n• **Xác suất thực nghiệm**: luôn nằm từ $0$ đến $1$ ($0\\%$ đến $100\\%$).',
      formulaSection: {
        primaryFormula: 'P_n(A) = \\frac{k}{n} \\qquad (0 \\le k \\le n)',
        secondaryFormulas: ['P_n(\\text{không } A) = 1 - P_n(A) = \\frac{n - k}{n}'],
        variablesNote: '• Tăng số phép thử $n$ trên đồ thị mô phỏng 2D bên dưới để quan sát đường xác suất thực nghiệm hội tụ về đường chuẩn!'
      },
      deepDiveSection:
        '• **Lưu ý**: Nếu gieo đồng xu 2 lần ra cả 2 lần Sấp thì xác suất thực nghiệm của Sấp lúc đó là $\\frac{2}{2} = 1$, nhưng đó là do $n$ còn nhỏ. Khi $n = 200$, tỉ số sẽ tiến sát về $\\frac{1}{2}$.',
      teacherExplanation: 'Xác suất thực nghiệm luôn lấy (Số lần sự kiện xảy ra) chia cho (Tổng số lần thử).',
      workedExample: {
        problem: 'Gieo một con xúc xắc $6$ mặt cân đối $80$ lần, thấy mặt $6$ chấm xuất hiện $12$ lần. Tính xác suất thực nghiệm xuất hiện mặt $6$ chấm.',
        steps: [
          'Tổng số lần gieo: $n = 80$. Số lần ra mặt $6$: $k = 12$.',
          'Xác suất thực nghiệm: $\\frac{12}{80} = \\frac{3}{20} = 0{,}15 = 15\\%$.'
        ],
        answer: '$\\frac{3}{20}$ (hay $15\\%$).'
      },
      keyTakeaway: 'Xác suất thực nghiệm $= \\frac{k}{n}$ với $0 \\le \\frac{k}{n} \\le 1$.',
      miniQuiz: [
        {
          id: 'm6b7-s3-q1',
          question: 'Trong hộp có bi xanh và bi đỏ. An lấy ngẫu nhiên $1$ viên rồi trả lại, lặp lại $40$ lần thấy có $16$ lần ra bi đỏ. Xác suất thực nghiệm lấy được bi xanh là:',
          options: ['A. $\\frac{2}{5}$', 'B. $\\frac{3}{5}$', 'C. $\\frac{1}{4}$', 'D. $\\frac{16}{40}$'],
          correctIndex: 1,
          explanation: 'Số lần ra bi xanh là $40 - 16 = 24 \\implies \\frac{24}{40} = \\frac{3}{5}$.'
        },
        {
          id: 'm6b7-s3-q2',
          question: 'Xác suất thực nghiệm của một sự kiện KHÔNG THỂ nhận giá trị nào?',
          options: ['A. $0$', 'B. $0{,}5$', 'C. $1$', 'D. $1{,}2$'],
          correctIndex: 3,
          explanation: 'Vì $0 \\le k \\le n$ nên $0 \\le \\frac{k}{n} \\le 1$, không bao giờ vượt quá $1$.'
        }
      ],
      miniEssay: {
        id: 'm6b7-s3-e1',
        question: 'Tung đồng xu $50$ lần thì có $22$ lần xuất hiện mặt Ngửa. Tính xác suất thực nghiệm xuất hiện mặt Sấp.',
        hint: 'Tìm số lần mặt Sấp $= 50 - 22 = 28$.',
        rubricChecklist: ['Tính đúng số lần mặt Sấp $28$.', 'Chia cho $50$ ra $\\frac{14}{25} = 56\\%$.'],
        sampleAnswer: 'Số lần xuất hiện mặt Sấp là $50 - 22 = 28$ (lần). Xác suất thực nghiệm xuất hiện mặt Sấp là $\\frac{28}{50} = \\frac{14}{25} = 56\\%$.'
      }
    }
  ],

  'math-6-b8': [
    {
      stepTitle: '1. Điểm, Đường thẳng, Ba điểm thẳng hàng & Tia (Mô phỏng 2D)',
      stepType: 'concept',
      quickIntuition:
        'Điểm là chấm nhỏ (tên chữ IN HOA: $A, B, M$); đường thẳng kéo dài vô tận hai phía (tên chữ thường: $d, a, b$); còn **Tia** giống như ánh sáng từ đèn pin $O$ chiếu thẳng về 1 phía vô tận!',
      stepByStepNotes: [
        'Bước 1: Hai điểm phân biệt chỉ vẽ được **duy nhất 1 đường thẳng** đi qua chúng.',
        'Bước 2: Ba điểm thẳng hàng cùng nằm trên $1$ đường thẳng; trong $3$ điểm thẳng hàng có **duy nhất $1$ điểm nằm giữa** hai điểm còn lại.',
        'Bước 3: Hai tia chung gốc tạo thành 1 đường thẳng gọi là **hai tia đối nhau** (như $Ox$ và $Oy$).'
      ],
      conceptSection:
        '• **Quan hệ thuộc**: $A \\in d$ (điểm $A$ nằm trên đường thẳng $d$), $B \\notin d$.\n• **Hai đường thẳng**: có $3$ vị trí — cắt nhau ($1$ điểm chung), song song ($0$ điểm chung), trùng nhau.\n• **Tia gốc $O$**: đọc tên phải đọc GỐC trước, hướng sau (tia $Ox$ khác hoàn toàn tia $xO$!).',
      formulaSection: {
        primaryFormula: '\\text{Số đường thẳng qua } n \\text{ điểm (không 3 điểm nào thẳng hàng)} = \\frac{n(n-1)}{2}',
        secondaryFormulas: ['\\text{Hai tia } Ox, Oy \\text{ đối nhau} \\iff O \\text{ nằm giữa } x \\text{ và } y'],
        variablesNote: '• Hãy thử chế độ **Kéo vẽ đoạn + Ghim hình** ngay ở bảng vẽ 2D bên dưới để tự tay chấm điểm, kéo vẽ đường nối hai điểm!'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Hai tia $AB$ và $BA$ KHÔNG đối nhau mà chỉ nằm trên cùng đường thẳng và có phần chung là đoạn $AB$! Hai tia đối nhau bắt buộc phải **chung gốc** (như $Ax$ và $Ay$).',
      teacherExplanation: 'Tia nào thì gọi tên chữ cái GỐC trước tiên — tia $AB$ có gốc là $A$, tia $BA$ có gốc là $B$!',
      workedExample: {
        problem: 'Lấy $4$ điểm $A, B, C, D$ trong đó không có $3$ điểm nào thẳng hàng. Vẽ được tất cả bao nhiêu đường thẳng đi qua từng cặp điểm?',
        steps: [
          'Áp dụng công thức $\\frac{n(n-1)}{2}$ với $n = 4$.',
          'Số đường thẳng: $\\frac{4\\cdot 3}{2} = 6$ đường thẳng ($AB, AC, AD, BC, BD, CD$).'
        ],
        answer: '$6$ đường thẳng.'
      },
      keyTakeaway: 'Qua $2$ điểm phân biệt có đúng $1$ đường thẳng; hai tia đối nhau phải chung gốc và tạo thành đường thẳng.',
      miniQuiz: [
        {
          id: 'm6b8-s1-q1',
          question: 'Cho điểm $M$ nằm giữa hai điểm $A$ và $B$. Hai tia nào sau đây ĐỐI NHAU?',
          options: ['A. Tia $AM$ và tia $BM$', 'B. Tia $MA$ và tia $MB$', 'C. Tia $MA$ và tia $AB$', 'D. Tia $MB$ và tia $AB$'],
          correctIndex: 1,
          explanation: 'Hai tia $MA$ và $MB$ chung gốc $M$ và hướng về hai phía ngược nhau tạo thành đường thẳng $AB$.'
        },
        {
          id: 'm6b8-s1-q2',
          question: 'Qua $5$ điểm phân biệt không có $3$ điểm nào thẳng hàng, vẽ được bao nhiêu đường thẳng?',
          options: ['A. $5$', 'B. $10$', 'C. $15$', 'D. $20$'],
          correctIndex: 1,
          explanation: '$\\frac{5\\cdot 4}{2} = 10$ đường thẳng.'
        }
      ],
      miniEssay: {
        id: 'm6b8-s1-e1',
        question: 'Lấy điểm $O$ nằm trên đường thẳng $xy$. Kể tên hai tia đối nhau trên hình và cho biết điểm $A$ thuộc tia $Ox$ thì nằm bên nào của $O$ so với điểm $B$ thuộc tia $Oy$?',
        hint: 'Hai tia đối nhau nằm về hai phía ngược nhau của gốc $O$.',
        rubricChecklist: ['Nêu đúng hai tia đối nhau là $Ox$ và $Oy$.', 'Giải thích $O$ nằm giữa $A$ và $B$.'],
        sampleAnswer: 'Hai tia đối nhau là tia $Ox$ và tia $Oy$. Vì $A \\in Ox$ và $B \\in Oy$ nằm về hai phía đối nhau của $O$, nên điểm $O$ nằm giữa hai điểm $A$ và $B$.'
      }
    },
    {
      stepTitle: '2. Đoạn thẳng AB, Độ dài & Trung điểm của Đoạn thẳng',
      stepType: 'derivation',
      quickIntuition:
        '**Đoạn thẳng $AB$** bị chặn bởi hai đầu mút $A$ và $B$ nên đo được độ dài bằng $\\text{cm}$. **Trung điểm $M$** đứng đúng chính giữa chia $AB$ làm hai nửa bằng nhau: $MA = MB = \\frac{AB}{2}$. Hãy kéo hai điểm $A, B$ ở bảng vẽ 2D ngay dưới!',
      stepByStepNotes: [
        'Bước 1: Cộng độ dài khi điểm $M$ nằm giữa $A$ và $B$: $AM + MB = AB$.',
        'Bước 2: Để chứng minh $M$ là trung điểm $AB$, cần đủ **2 điều kiện**: (1) $M$ nằm giữa $A, B$ ($AM + MB = AB$) và (2) $AM = MB$.',
        'Bước 3: Khi đó tính nhanh $MA = MB = \\frac{AB}{2}$.'
      ],
      conceptSection:
        '• **Trung điểm** chia đoạn thẳng thành hai đoạn bằng nhau.\n• Trên bảng 2D bên dưới, hãy kéo thả đầu mút $A$ và $B$ để thay đổi độ dài đoạn $AB$, quan sát điểm $M$ luôn tự động giữ $MA = MB = AB/2$!',
      formulaSection: {
        primaryFormula: 'AM + MB = AB \\quad (M \\text{ nằm giữa } A, B); \\qquad M \\text{ là trung điểm } \\iff MA = MB = \\frac{AB}{2}',
        secondaryFormulas: ['\\text{Trên tia } Ox: OM < ON \\implies M \\text{ nằm giữa } O \\text{ và } N'],
        variablesNote: '• Hãy thử bật mode **Kéo vẽ đoạn** trên bảng 2D để tự vẽ thêm một đoạn thẳng dài $6\\text{ cm}$ và xem điểm giữa!'
      },
      deepDiveSection:
        '• **Cạm bẫy kinh điển**: Chỉ có $MA = MB$ thì $M$ CHƯA CHẮC là trung điểm của $AB$! (Ví dụ tam giác cân $MAB$ có $MA = MB$ nhưng $M$ không nằm trên đoạn $AB$). Phải kèm điều kiện $M$ nằm giữa $A$ và $B$!',
      teacherExplanation: 'Thiếu điều kiện "$M$ nằm giữa $A, B$" là thiếu nửa số điểm phần trung điểm!',
      workedExample: {
        problem: 'Trên tia $Ox$ lấy $OA = 3\\text{ cm}$, $OB = 6\\text{ cm}$. Điểm $A$ có là trung điểm của đoạn $OB$ không? Vì sao?',
        steps: [
          'Trên tia $Ox$ có $OA = 3\\text{ cm} < OB = 6\\text{ cm}$ nên $A$ nằm giữa $O$ và $B$.',
          'Tính $AB = OB - OA = 6 - 3 = 3\\text{ cm}$.',
          'Vì $A$ nằm giữa $O, B$ và $OA = AB = 3\\text{ cm}$ nên $A$ là trung điểm của $OB$.'
        ],
        answer: 'Có, $A$ là trung điểm của $OB$.'
      },
      keyTakeaway: 'Trung điểm $M$ của $AB$: phải vừa **nằm giữa** vừa **cách đều** ($MA = MB = AB/2$).',
      miniQuiz: [
        {
          id: 'm6b8-s2-q1',
          question: 'Cho $I$ là trung điểm của đoạn thẳng $MN$ dài $14\\text{ cm}$. Độ dài đoạn $IM$ là:',
          options: ['A. $28\\text{ cm}$', 'B. $7\\text{ cm}$', 'C. $14\\text{ cm}$', 'D. $6\\text{ cm}$'],
          correctIndex: 1,
          explanation: '$IM = IN = \\frac{MN}{2} = \\frac{14}{2} = 7\\text{ cm}$.'
        },
        {
          id: 'm6b8-s2-q2',
          question: 'Trên tia $Ax$ lấy hai điểm $B, C$ sao cho $AB = 4\\text{ cm}$, $AC = 9\\text{ cm}$. Độ dài đoạn $BC$ bằng:',
          options: ['A. $13\\text{ cm}$', 'B. $5\\text{ cm}$', 'C. $4{,}5\\text{ cm}$', 'D. $6{,}5\\text{ cm}$'],
          correctIndex: 1,
          explanation: 'Vì $AB < AC$ nên $B$ nằm giữa $A$ và $C \\implies BC = 9 - 4 = 5\\text{ cm}$.'
        }
      ],
      miniEssay: {
        id: 'm6b8-s2-e1',
        question: 'Cho đoạn thẳng $AB = 8\\text{ cm}$. Gọi $M$ là trung điểm của $AB$, và $N$ là trung điểm của $MB$. Tính độ dài $AN$.',
        hint: 'Tính $AM = MB = 4\\text{ cm}$, rồi $MN = 2\\text{ cm}$, suy ra $AN = AM + MN$.',
        rubricChecklist: ['Tính đúng $AM = MB = 4\\text{ cm}$ và $MN = 2\\text{ cm}$.', 'Tính đúng $AN = 4 + 2 = 6\\text{ cm}$.'],
        sampleAnswer: 'Vì $M$ là trung điểm $AB$ nên $AM = MB = 8 : 2 = 4\\text{ cm}$. Vì $N$ là trung điểm $MB$ nên $MN = 4 : 2 = 2\\text{ cm}$. Do $M$ nằm giữa $A$ và $N$, $AN = AM + MN = 4 + 2 = 6\\text{ cm}$.'
      }
    },
    {
      stepTitle: '3. Số đo Góc & Phân loại Góc Nhọn – Vuông – Tù – Bẹt',
      stepType: 'example',
      quickIntuition:
        'Góc tạo bởi hai tia chung gốc $Ox, Oy$ đo bằng độ ($^\\circ$) với **Thước đo độ $180^\\circ$**: $< 90^\\circ$ là góc nhọn, $= 90^\\circ$ là góc vuông, $> 90^\\circ$ là góc tù, và $= 180^\\circ$ là góc bẹt thẳng tắp!',
      stepByStepNotes: [
        'Bước 1: Đặt tâm thước đo độ trùng với đỉnh $O$, cạnh thước đi qua $0^\\circ$ trùng với tia $Ox$.',
        'Bước 2: Đọc vạch mà tia $Oy$ đi qua (chú ý đọc đúng vòng $0^\\circ$ bắt đầu từ tia $Ox$).',
        'Bước 3: Phân loại góc: Nhọn ($0^\\circ < \\alpha < 90^\\circ$), Vuông ($90^\\circ$), Tù ($90^\\circ < \\alpha < 180^\\circ$), Bẹt ($180^\\circ$).'
      ],
      conceptSection:
        '• **Góc $\\widehat{xOy}$**: đỉnh $O$, hai cạnh $Ox$ và $Oy$.\n• **Trên bảng 2D bên dưới**: Bấm nút **Góc + P.giác** rồi kéo tia $Oy$ hoặc kéo **Thước đo góc $180^\\circ$** đặt lên đỉnh $O$ để tự đo số đo góc thực tế!',
      formulaSection: {
        primaryFormula: '0^\\circ < \\text{Nhọn} < 90^\\circ = \\text{Vuông} < \\text{Tù} < 180^\\circ = \\text{Bẹt}',
        secondaryFormulas: ['\\widehat{xOz} + \\widehat{zOy} = \\widehat{xOy} \\quad (\\text{tia } Oz \\text{ nằm trong } \\widehat{xOy})'],
        variablesNote: '• Hãy bật **Thước đo góc 180°** ngay trong khung 2D bên dưới để tập đặt tâm thước vào đỉnh $O$!'
      },
      deepDiveSection:
        '• **Lỗi hay gặp**: Đọc nhầm vòng trong và vòng ngoài của thước đo góc! Nếu $Ox$ chỉ vạch $0^\\circ$ vòng trong thì phải đọc kết quả theo vòng trong (ví dụ phân biệt góc nhọn $60^\\circ$ với góc tù $120^\\circ$).',
      teacherExplanation: 'Nhìn nhanh hình dáng góc: khép nhỏ hơn góc vuông là nhọn, mở rộng hơn góc vuông là tù!',
      workedExample: {
        problem: 'Cho hai góc sau: $\\widehat{A} = 45^\\circ$, $\\widehat{B} = 90^\\circ$, $\\widehat{C} = 135^\\circ$, $\\widehat{D} = 180^\\circ$. Phân loại từng góc và tính $\\widehat{A} + \\widehat{C}$.',
        steps: [
          '$\\widehat{A} = 45^\\circ$: góc nhọn; $\\widehat{B} = 90^\\circ$: góc vuông; $\\widehat{C} = 135^\\circ$: góc tù; $\\widehat{D} = 180^\\circ$: góc bẹt.',
          '$\\widehat{A} + \\widehat{C} = 45^\\circ + 135^\\circ = 180^\\circ$.'
        ],
        answer: 'Nhọn, Vuông, Tù, Bẹt; tổng $180^\\circ$.'
      },
      keyTakeaway: 'Đặt tâm thước trùng đỉnh, vạch $0^\\circ$ trùng cạnh; góc nhọn $< 90^\\circ <$ góc tù $< 180^\\circ$.',
      miniQuiz: [
        {
          id: 'm6b8-s3-q1',
          question: 'Lúc $3$ giờ đúng (hoặc $9$ giờ đúng), kim giờ và kim phút đồng hồ tạo thành góc gì?',
          options: ['A. Góc nhọn', 'B. Góc vuông ($90^\\circ$)', 'C. Góc tù', 'D. Góc bẹt'],
          correctIndex: 1,
          explanation: 'Mỗi giờ ứng với $360^\\circ : 12 = 30^\\circ$, nên $3$ giờ tạo thành $3\\cdot 30^\\circ = 90^\\circ$ (góc vuông).'
        },
        {
          id: 'm6b8-s3-q2',
          question: 'Góc có số đo $115^\\circ$ là loại góc nào?',
          options: ['A. Góc nhọn', 'B. Góc vuông', 'C. Góc tù', 'D. Góc bẹt'],
          correctIndex: 2,
          explanation: '$90^\\circ < 115^\\circ < 180^\\circ$ nên là góc tù.'
        }
      ],
      miniEssay: {
        id: 'm6b8-s3-e1',
        question: 'Lúc $5$ giờ đúng, kim giờ và kim phút tạo với nhau một góc bằng bao nhiêu độ? Đó là góc nhọn, vuông hay tù?',
        hint: 'Mỗi khoảng số trên mặt đồng hồ tương ứng $30^\\circ$.',
        rubricChecklist: ['Tính đúng $5\\cdot 30^\\circ = 150^\\circ$.', 'Kết luận là góc tù.'],
        sampleAnswer: 'Mỗi giờ ứng với $360^\\circ : 12 = 30^\\circ$. Lúc $5$ giờ đúng, góc giữa kim giờ và kim phút là $5 \\cdot 30^\\circ = 150^\\circ$. Vì $90^\\circ < 150^\\circ < 180^\\circ$ nên đây là góc tù.'
      }
    }
  ],

  'math-6-b9': [
    {
      stepTitle: '1. Hình có Trục đối xứng & Cách nhận biết trực quan',
      stepType: 'concept',
      quickIntuition:
        'Nếu ta vẽ một đường thẳng $d$ chia hình thành hai phần mà khi gấp tờ giấy theo đường $d$, hai phần úp khít lên nhau thì $d$ chính là **trục đối xứng**!',
      stepByStepNotes: [
        'Bước 1: Kẻ đường thẳng $d$ qua giữa hình và thử tưởng tượng gấp đôi theo đường $d$.',
        'Bước 2: Kiểm tra mọi điểm $M$ ở bên này đều có ảnh $M\'$ đối diện vuông góc và cách đều $d$.',
        'Bước 3: Đếm đủ tất cả các trục đối xứng ngang, dọc và chéo của hình.'
      ],
      conceptSection:
        '• **Các hình quen thuộc**: Đoạn thẳng ($1$ trục là trung trực), Tam giác cân ($1$ trục), Tam giác đều ($3$ trục), Hình chữ nhật ($2$ trục), Hình thoi ($2$ trục), Hình vuông ($4$ trục), Lục giác đều ($6$ trục).\n• **Trên bảng 2D bên dưới**: Kéo điểm $M$ để quan sát điểm ảnh $M\'$ luôn cách đều trục đối xứng $d$!',
      formulaSection: {
        primaryFormula: 'M\' \\text{ đối xứng } M \\text{ qua } d \\iff d \\text{ là đường trung trực của } MM\'',
        secondaryFormulas: ['d(M, d) = d(M\', d)'],
        variablesNote: '• Trong bảng 2D bên dưới, bật **Trục đối xứng** và bấm đổi sang **H. Vuông**, **Lục giác đều**, **H. Thang cân** để đếm từng đường nét đứt!'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Đường chéo của Hình chữ nhật KHÔNG phải là trục đối xứng! Nếu gấp tờ giấy A4 theo đường chéo, hai nửa bị lệch nhau chứ không trùng khít.',
      teacherExplanation: 'Đường chéo hình thoi/vuông là trục đối xứng, nhưng đường chéo hình chữ nhật thì KHÔNG!',
      workedExample: {
        problem: 'Trong các chữ cái in hoa: A, B, C, H, N, S — chữ cái nào có trục đối xứng?',
        steps: [
          'Chữ A có $1$ trục dọc; B và C có $1$ trục ngang; H có $2$ trục (ngang và dọc).',
          'Chữ N và S không thể gấp đôi trùng khít nên không có trục đối xứng (chúng chỉ có tâm đối xứng).'
        ],
        answer: 'A, B, C, H có trục đối xứng.'
      },
      keyTakeaway: 'Trục đối xứng là trung trực nối mọi cặp điểm đối xứng; đường chéo hình chữ nhật không phải trục đối xứng.',
      miniQuiz: [
        {
          id: 'm6b9-s1-q1',
          question: 'Hình chữ nhật có tất cả bao nhiêu trục đối xứng?',
          options: ['A. $1$', 'B. $2$', 'C. $4$', 'D. $0$'],
          correctIndex: 1,
          explanation: 'Hình chữ nhật có $2$ trục đối xứng đi qua trung điểm hai cặp cạnh đối diện.'
        },
        {
          id: 'm6b9-s1-q2',
          question: 'Chữ cái in hoa nào sau đây có ĐÚNG $1$ trục đối xứng thẳng đứng?',
          options: ['A. H', 'B. M', 'C. N', 'D. O'],
          correctIndex: 1,
          explanation: 'Chữ M có $1$ trục đối xứng thẳng đứng đi qua đỉnh giữa.'
        }
      ],
      miniEssay: {
        id: 'm6b9-s1-e1',
        question: 'Giải thích vì sao đường chéo của hình chữ nhật (không phải hình vuông) KHÔNG phải là trục đối xứng của nó.',
        hint: 'Gấp thử tờ giấy hình chữ nhật theo đường chéo, hai góc nhọn/đỉnh đối diện có trùng nhau không?',
        rubricChecklist: ['Chỉ ra hai đỉnh đối nhau không đối xứng vuông góc qua đường chéo.', 'Kết luận khi gấp theo đường chéo hai nửa không trùng khít.'],
        sampleAnswer: 'Trong hình chữ nhật $ABCD$ có $AB \\ne BC$, đường chéo $AC$ không vuông góc với $BD$. Nếu gấp theo $AC$, điểm $B$ sẽ không trùng vào điểm $D$, hai nửa không trùng khít nhau nên $AC$ không phải trục đối xứng.'
      }
    },
    {
      stepTitle: '2. Hình có Tâm đối xứng & Phép quay nửa vòng $180^\\circ$',
      stepType: 'derivation',
      quickIntuition:
        'Cắm một chiếc đinh ghim tại tâm $O$ rồi xoay hình đúng nửa vòng ($180^\\circ$): nếu hình mới nằm khít lên hình cũ thì $O$ chính là **tâm đối xứng**!',
      stepByStepNotes: [
        'Bước 1: Xác định tâm $O$ (thường là giao điểm hai đường chéo của tứ giác hoặc trung điểm đoạn thẳng).',
        'Bước 2: Mọi điểm $M$ nối qua $O$ kéo dài một đoạn bằng đúng $OM$ phải chạm đúng điểm $M\'\'$ nằm trên hình.',
        'Bước 3: Nhớ các hình có tâm đối xứng: Đoạn thẳng, Hình bình hành, Hình chữ nhật, Hình thoi, Hình vuông, Lục giác đều, Hình tròn.'
      ],
      conceptSection:
        '• **Điểm đối xứng qua tâm $O$**: $O$ là trung điểm của đoạn thẳng $MM\'\'$.\n• **Các hình KHÔNG có tâm đối xứng**: Tam giác đều, Hình thang cân, Ngũ giác đều (vì số cạnh lẻ hoặc hai đáy không bằng nhau!).',
      formulaSection: {
        primaryFormula: 'M\'\' \\text{ đối xứng } M \\text{ qua tâm } O \\iff O \\text{ là trung điểm } MM\'\'',
        secondaryFormulas: ['OM = OM\'\' \\text{ và } M, O, M\'\' \\text{ thẳng hàng}'],
        variablesNote: '• Kéo điểm $M$ trên bảng 2D bên dưới để xem đoạn $MM\'\'$ luôn đi qua $O$ và chia đôi tại $O$!'
      },
      deepDiveSection:
        '• **Mẹo nhớ nhanh**: Đa giác đều có số cạnh CHẴN ($4, 6, 8\\dots$) thì CÓ tâm đối xứng; đa giác đều có số cạnh LẺ ($3, 5, 7\\dots$) thì KHÔNG có tâm đối xứng!',
      teacherExplanation: 'Tâm đối xứng luôn là trung điểm của mọi đoạn nối hai điểm tương ứng!',
      workedExample: {
        problem: 'Cho hình bình hành $ABCD$ có hai đường chéo $AC, BD$ cắt nhau tại $O$. Tâm đối xứng của hình bình hành là điểm nào?',
        steps: [
          'Hai đường chéo hình bình hành cắt nhau tại trung điểm $O$ của mỗi đường.',
          'Do đó $A$ đối xứng $C$ qua $O$, $B$ đối xứng $D$ qua $O$.'
        ],
        answer: 'Giao điểm $O$ của hai đường chéo.'
      },
      keyTakeaway: '$O$ là tâm đối xứng $\\iff O$ là trung điểm mọi cặp điểm đối xứng; tam giác đều không có tâm đối xứng.',
      miniQuiz: [
        {
          id: 'm6b9-s2-q1',
          question: 'Hình nào sau đây KHÔNG có tâm đối xứng?',
          options: ['A. Hình bình hành', 'B. Hình thoi', 'C. Tam giác đều', 'D. Hình lục giác đều'],
          correctIndex: 2,
          explanation: 'Tam giác đều có $3$ trục đối xứng nhưng không có tâm đối xứng.'
        },
        {
          id: 'm6b9-s2-q2',
          question: 'Trong các biển báo hoặc chữ cái: chữ N, chữ S, chữ A, chữ Z — chữ nào KHÔNG có tâm đối xứng?',
          options: ['A. Chữ N', 'B. Chữ S', 'C. Chữ A', 'D. Chữ Z'],
          correctIndex: 2,
          explanation: 'Khi xoay chữ A $180^\\circ$ sẽ bị lộn ngược, còn N, S, Z giữ nguyên hình dạng.'
        }
      ],
      miniEssay: {
        id: 'm6b9-s2-e1',
        question: 'Giải thích vì sao một bông hoa $5$ cánh đều có $5$ trục đối xứng nhưng lại không có tâm đối xứng.',
        hint: 'Nếu xoay $180^\\circ$, cánh ở đỉnh hướng lên trên sẽ quay xuống dưới giữa hai cánh đáy.',
        rubricChecklist: ['Chỉ ra số cánh lẻ ($5$ cánh) nên xoay $180^\\circ$ không trùng khít.', 'Khẳng định có $5$ trục đối xứng đi qua từng cánh.'],
        sampleAnswer: 'Bông hoa $5$ cánh đều có $5$ trục đối xứng đi qua tâm và đỉnh mỗi cánh. Tuy nhiên vì số cánh là số lẻ ($5$), khi quay nửa vòng $180^\\circ$ quanh tâm, cánh hướng thẳng lên sẽ quay thẳng xuống khe giữa hai cánh đối diện nên không trùng khít — do đó không có tâm đối xứng.'
      }
    },
    {
      stepTitle: '3. Vai trò Đối xứng trong Tự nhiên, Kiến trúc & Nghệ thuật',
      stepType: 'example',
      quickIntuition:
        'Từ cánh bướm, bông tuyết $6$ cánh (đối xứng lục giác đều), tổ ong cho đến hoa văn trống đồng hay mặt tiền chùa Một Cột — đối xứng tạo nên sự cân bằng vững chắc và vẻ đẹp hài hòa!',
      stepByStepNotes: [
        'Bước 1: Quan sát tự nhiên: lá cây, con bướm (đối xứng trục), hoa tuyết $6$ cánh (vừa có $6$ trục vừa có tâm đối xứng).',
        'Bước 2: Ứng dụng kỹ thuật: máy bay, tàu thủy đối xứng qua trục dọc giúp cân bằng khí động học.',
        'Bước 3: Thực hành vẽ họa tiết đối xứng bằng cách gấp giấy hoặc dùng lưới $0{,}5\\text{ cm}$ trên bảng vẽ 2D.'
      ],
      conceptSection:
        '• **Cân bằng sinh học**: Cơ thể người và động vật đối xứng hai bên giúp di chuyển thẳng và giữ thăng bằng.\n• **Nghệ thuật cắt giấy**: Gấp đôi hoặc gấp tư tờ giấy rồi cắt sẽ tạo ngay hoa văn có $1$ hoặc $2$ trục đối xứng.',
      formulaSection: {
        primaryFormula: '\\text{Gấp } k \\text{ lần đối xứng} \\implies \\text{Tạo họa tiết } 2^k \\text{ phần cân xứng}',
        secondaryFormulas: ['\\text{Góc quay đối xứng } n \\text{ cánh} = \\frac{360^\\circ}{n}'],
        variablesNote: '• Dùng bảng vẽ 2D bên dưới, chuyển sang **Lục giác đều** hoặc **Đối xứng** để khám phá vẻ đẹp hình học!'
      },
      deepDiveSection:
        '• **Kết nối liên môn**: Tinh thể muối ăn (lập phương) hay bông tuyết (lục giác đều $60^\\circ$) tuân theo quy luật đối xứng của tinh thể học trong Hóa học & Vật lí!',
      teacherExplanation: 'Thiên nhiên chính là nhà hình học vĩ đại nhất — từ tổ ong lục giác đều đến vỏ ốc xoắn ốc.',
      workedExample: {
        problem: 'Một bông hoa trang trí có $6$ cánh đều giống hệt nhau xếp quanh tâm $O$. Hỏi bông hoa đó có bao nhiêu trục đối xứng và có tâm đối xứng không?',
        steps: [
          'Bông hoa $6$ cánh đều giống cấu trúc lục giác đều nên có $6$ trục đối xứng ($3$ trục qua đỉnh cánh, $3$ trục qua khe cánh).',
          'Vì $6$ là số chẵn nên khi quay $180^\\circ$ quanh tâm $O$ hình trùng khít $\\implies$ có tâm đối xứng $O$.'
        ],
        answer: 'Có $6$ trục đối xứng và $1$ tâm đối xứng $O$.'
      },
      keyTakeaway: 'Đối xứng trục & tâm tạo tính cân bằng bền vững trong tự nhiên và mỹ thuật.',
      miniQuiz: [
        {
          id: 'm6b9-s3-q1',
          question: 'Tổ ong tự nhiên thường có các ô hình gì giúp tiết kiệm sáp ong nhất và có $6$ trục đối xứng?',
          options: ['A. Hình tròn', 'B. Hình vuông', 'C. Hình lục giác đều', 'D. Hình tam giác cân'],
          correctIndex: 2,
          explanation: 'Lục giác đều lát kín mặt phẳng không kẽ hở và tối ưu chu vi nhất.'
        },
        {
          id: 'm6b9-s3-q2',
          question: 'Một hình bông tuyết $6$ cánh đều vừa có trục đối xứng vừa có tâm đối xứng. Số trục đối xứng của nó là:',
          options: ['A. $2$', 'B. $3$', 'C. $6$', 'D. $12$'],
          correctIndex: 2,
          explanation: 'Gồm $3$ trục nối 2 đỉnh cánh đối nhau và $3$ trục nối 2 khe đối nhau $\\implies 6$ trục.'
        }
      ],
      miniEssay: {
        id: 'm6b9-s3-e1',
        question: 'Hãy nêu $2$ ví dụ trong đời sống hoặc kiến trúc sử dụng đối xứng trục và giải thích lợi ích của sự đối xứng đó.',
        hint: 'Ví dụ: đôi cánh máy bay, chiếc cầu vòm, họa tiết cửa sổ.',
        rubricChecklist: ['Nêu đủ 2 ví dụ thực tế đúng đối xứng trục.', 'Giải thích được lợi ích cân bằng / thẩm mỹ.'],
        sampleAnswer: '1. Hai cánh máy bay đối xứng nhau qua trục thân giúp lực nâng cân bằng hai bên khi bay.\n2. Mặt tiền công trình kiến trúc (cổng, cầu vòm) đối xứng giúp phân bố lực đều và tạo cảm giác hài hòa, trang trọng.'
      }
    }
  ],

  'math-6-b10': [
    {
      stepTitle: '1. Ôn tập Đo & Vẽ Góc Nhọn – Vuông – Tù – Bẹt bằng Thước đo góc',
      stepType: 'concept',
      quickIntuition:
        'Trên bảng 2D bên dưới đã bật sẵn **Góc + Tia phân giác** và **Thước đo góc $180^\\circ$**. Hãy kéo tia $Oy$ và xoay thước đo độ để cảm nhận trực tiếp độ mở từng loại góc!',
      stepByStepNotes: [
        'Bước 1: Xác định góc nhọn ($< 90^\\circ$), góc vuông ($= 90^\\circ$), góc tù ($> 90^\\circ$), góc bẹt ($= 180^\\circ$).',
        'Bước 2: Hai góc kề bù có tổng bằng $180^\\circ$; hai góc phụ nhau có tổng bằng $90^\\circ$.',
        'Bước 3: Để vẽ góc $\\widehat{xOy} = \\alpha^\\circ$, vẽ tia $Ox$, đặt tâm thước trùng $O$, đánh dấu vạch $\\alpha^\\circ$ rồi nối $O$ qua dấu đó.'
      ],
      conceptSection:
        '• **Góc bẹt** là góc có hai cạnh là hai tia đối nhau, số đo bằng $180^\\circ$.\n• **Góc vuông** bằng một nửa góc bẹt ($90^\\circ$).',
      formulaSection: {
        primaryFormula: '\\text{Hai góc kề bù: } \\widehat{A} + \\widehat{B} = 180^\\circ; \\qquad \\text{Phụ nhau: } \\widehat{A} + \\widehat{B} = 90^\\circ',
        secondaryFormulas: ['1^\\circ = 60\' \\text{ (phút)}'],
        variablesNote: '• Kéo thanh số đo góc $\\alpha$ ở bảng 2D bên dưới để quan sát góc chuyển từ nhọn sang vuông, tù và bẹt!'
      },
      deepDiveSection:
        '• **Mẹo ước lượng góc bằng mắt**: So sánh góc cần đo với góc vuông ở góc bàn hoặc quyển vở ($90^\\circ$), hoặc nửa góc vuông ($45^\\circ$).',
      teacherExplanation: 'Thực hành kéo thước đo góc trực tiếp trên bảng 2D giúp nhớ ngay vị trí $30^\\circ, 45^\\circ, 60^\\circ, 90^\\circ, 120^\\circ$.',
      workedExample: {
        problem: 'Cho $\\widehat{xOy} = 55^\\circ$ và $\\widehat{yOz}$ là góc kề bù với $\\widehat{xOy}$. Tính $\\widehat{yOz}$ và phân loại.',
        steps: [
          'Hai góc kề bù có tổng $180^\\circ$: $\\widehat{xOy} + \\widehat{yOz} = 180^\\circ$.',
          '$\\widehat{yOz} = 180^\\circ - 55^\\circ = 125^\\circ$ (góc tù).'
        ],
        answer: '$125^\\circ$ (góc tù).'
      },
      keyTakeaway: 'Kề bù tổng $180^\\circ$, phụ nhau tổng $90^\\circ$.',
      miniQuiz: [
        {
          id: 'm6b10-s1-q1',
          question: 'Hai góc phụ nhau, biết một góc bằng $32^\\circ$. Góc còn lại bằng:',
          options: ['A. $148^\\circ$', 'B. $58^\\circ$', 'C. $68^\\circ$', 'D. $48^\\circ$'],
          correctIndex: 1,
          explanation: 'Hai góc phụ nhau có tổng $90^\\circ \\implies 90^\\circ - 32^\\circ = 58^\\circ$.'
        },
        {
          id: 'm6b10-s1-q2',
          question: 'Góc nào sau đây là góc nhọn?',
          options: ['A. $89^\\circ$', 'B. $90^\\circ$', 'C. $91^\\circ$', 'D. $180^\\circ$'],
          correctIndex: 0,
          explanation: '$0^\\circ < 89^\\circ < 90^\\circ$ là góc nhọn.'
        }
      ],
      miniEssay: {
        id: 'm6b10-s1-e1',
        question: 'Trên đường thẳng $xy$ lấy điểm $O$, vẽ tia $Oz$ sao cho $\\widehat{xOz} = 70^\\circ$. Tính $\\widehat{zOy}$.',
        hint: 'Hai góc $\\widehat{xOz}$ và $\\widehat{zOy}$ kề bù.',
        rubricChecklist: ['Nhận diện hai góc kề bù tổng $180^\\circ$.', 'Tính đúng $\\widehat{zOy} = 110^\\circ$.'],
        sampleAnswer: 'Vì $O$ nằm trên đường thẳng $xy$ nên $\\widehat{xOz}$ và $\\widehat{zOy}$ kề bù: $\\widehat{xOz} + \\widehat{zOy} = 180^\\circ \\implies \\widehat{zOy} = 180^\\circ - 70^\\circ = 110^\\circ$.'
      }
    },
    {
      stepTitle: '2. Tia nằm giữa hai tia & Tia phân giác của Góc',
      stepType: 'derivation',
      quickIntuition:
        'Tia phân giác $Oz$ đứng giữa góc $\\widehat{xOy}$ và chẻ đôi góc thành hai phần bằng hệt nhau: $\\widehat{xOz} = \\widehat{zOy} = \\frac{1}{2}\\widehat{xOy}$.',
      stepByStepNotes: [
        'Bước 1: Kiểm tra tia $Oz$ nằm giữa hai tia $Ox, Oy$ (bằng góc $\\widehat{xOz} < \\widehat{xOy}$ trên cùng nửa mặt phẳng).',
        'Bước 2: Áp dụng cộng số đo góc: $\\widehat{xOz} + \\widehat{zOy} = \\widehat{xOy}$.',
        'Bước 3: Nếu có thêm $\\widehat{xOz} = \\widehat{zOy}$ thì $Oz$ là **tia phân giác** của $\\widehat{xOy}$.'
      ],
      conceptSection:
        '• Mỗi góc (khác góc bẹt) chỉ có duy nhất một tia phân giác.\n• Trên bảng vẽ 2D bên dưới, tia $Oz$ màu xanh lá tự động chia đôi mọi góc $\\widehat{xOy}$ khi bạn kéo tay cầm tia $Oy$!',
      formulaSection: {
        primaryFormula: 'Oz \\text{ phân giác } \\widehat{xOy} \\iff \\widehat{xOz} = \\widehat{zOy} = \\frac{\\widehat{xOy}}{2}',
        secondaryFormulas: ['\\text{Hai tia phân giác của 2 góc kề bù vuông góc nhau } (90^\\circ)'],
        variablesNote: '• Tính chất "hai phân giác của hai góc kề bù tạo góc $90^\\circ$" rất hay xuất hiện trong đề kiểm tra!'
      },
      deepDiveSection:
        '• **Chứng minh gọn**: Muốn tính góc giữa hai tia phân giác của $\\widehat{xOz}$ và $\\widehat{zOy}$ kề bù: $\\frac{\\widehat{xOz}}{2} + \\frac{\\widehat{zOy}}{2} = \\frac{180^\\circ}{2} = 90^\\circ$!',
      teacherExplanation: 'Phân giác chia đôi góc — vừa nhớ chia đôi số đo, vừa nhớ tia đó phải nằm trong góc!',
      workedExample: {
        problem: 'Cho $\\widehat{xOy} = 120^\\circ$, tia $Om$ là phân giác của $\\widehat{xOy}$. Tính $\\widehat{xOm}$.',
        steps: [
          'Vì $Om$ là phân giác $\\widehat{xOy}$ nên $\\widehat{xOm} = \\widehat{mOy} = \\frac{\\widehat{xOy}}{2}$.',
          'Thay số: $\\widehat{xOm} = \\frac{120^\\circ}{2} = 60^\\circ$.'
        ],
        answer: '$60^\\circ$.'
      },
      keyTakeaway: 'Phân giác $Oz$ chia góc $\\widehat{xOy}$ thành hai góc bằng nhau $\\frac{1}{2}\\widehat{xOy}$.',
      miniQuiz: [
        {
          id: 'm6b10-s2-q1',
          question: 'Tia $Ot$ là tia phân giác của góc vuông $\\widehat{xOy}$. Số đo $\\widehat{xOt}$ là:',
          options: ['A. $30^\\circ$', 'B. $45^\\circ$', 'C. $60^\\circ$', 'D. $90^\\circ$'],
          correctIndex: 1,
          explanation: '$90^\\circ : 2 = 45^\\circ$.'
        },
        {
          id: 'm6b10-s2-q2',
          question: 'Biết $Oz$ là tia phân giác $\\widehat{xOy}$ và $\\widehat{xOz} = 35^\\circ$. Số đo $\\widehat{xOy}$ là:',
          options: ['A. $17{,}5^\\circ$', 'B. $35^\\circ$', 'C. $70^\\circ$', 'D. $145^\\circ$'],
          correctIndex: 2,
          explanation: '$\\widehat{xOy} = 2\\cdot \\widehat{xOz} = 2\\cdot 35^\\circ = 70^\\circ$.'
        }
      ],
      miniEssay: {
        id: 'm6b10-s2-e1',
        question: 'Cho hai góc kề bù $\\widehat{AOB} = 80^\\circ$ và $\\widehat{BOC}$. Gọi $OM, ON$ lần lượt là phân giác của $\\widehat{AOB}$ và $\\widehat{BOC}$. Tính góc $\\widehat{MON}$.',
        hint: '$\\widehat{MOB} = 40^\\circ$, $\\widehat{BON} = 50^\\circ$.',
        rubricChecklist: ['Tính đúng $\\widehat{BOC} = 100^\\circ$, $\\widehat{MOB} = 40^\\circ$, $\\widehat{BON} = 50^\\circ$.', 'Cộng ra $\\widehat{MON} = 90^\\circ$.'],
        sampleAnswer: 'Ta có $\\widehat{BOC} = 180^\\circ - 80^\\circ = 100^\\circ$. Vì $OM, ON$ là phân giác nên $\\widehat{MOB} = 40^\\circ$ và $\\widehat{BON} = 50^\\circ$. Tia $OB$ nằm giữa $OM, ON$ nên $\\widehat{MON} = 40^\\circ + 50^\\circ = 90^\\circ$.'
      }
    },
    {
      stepTitle: '3. Thực hành Xác suất Thực nghiệm qua Trò chơi & Phép thử',
      stepType: 'example',
      quickIntuition:
        'Kết hợp kiến thức Thước đo góc và Xác suất thực nghiệm: khi quay kim trên đĩa tròn chia các cung góc không đều nhau, xác suất rơi vào vùng nào tỉ lệ thuận với **góc ở tâm** của vùng đó!',
      stepByStepNotes: [
        'Bước 1: Đo góc ở tâm từng vùng trên vòng quay may mắn (tổng là $360^\\circ$).',
        'Bước 2: Ghi lại số lần kim dừng ở vùng màu mong muốn sau $n$ lượt quay ($k$ lần).',
        'Bước 3: So sánh xác suất thực nghiệm $\\frac{k}{n}$ với tỉ lệ góc $\\frac{\\alpha}{360^\\circ}$.'
      ],
      conceptSection:
        '• Vòng quay chia $4$ góc bằng $90^\\circ$ thì mỗi ô có cơ hội $\\frac{90^\\circ}{360^\\circ} = \\frac{1}{4} = 25\\%$.\n• Nếu ô thưởng chỉ chiếm $60^\\circ$ thì cơ hội lí thuyết là $\\frac{60}{360} = \\frac{1}{6}$.',
      formulaSection: {
        primaryFormula: 'P_n(A) = \\frac{k}{n}, \\qquad P_{\\text{vòng quay}} \\approx \\frac{\\alpha}{360^\\circ}',
        secondaryFormulas: ['\\sum \\alpha_i = 360^\\circ'],
        variablesNote: '• $\\alpha$ là số đo góc của hình quạt (tính bằng độ).'
      },
      deepDiveSection:
        '• **Liên kết liên môn**: Góc càng lớn thì diện tích hình quạt càng lớn và khả năng kim dừng lại càng cao.',
      teacherExplanation: 'Tổng các góc quanh một điểm (tâm vòng quay) luôn đúng bằng $360^\\circ$.',
      workedExample: {
        problem: 'Quay vòng quay $50$ lần, kim dừng ở ô "Quà đặc biệt" $8$ lần. Tính xác suất thực nghiệm nhận được quà đặc biệt.',
        steps: [
          'Áp dụng công thức $P_n = \\frac{k}{n}$ với $k = 8, n = 50$.',
          '$P = \\frac{8}{50} = \\frac{4}{25} = 16\\%$.'
        ],
        answer: '$\\frac{4}{25}$ ($16\\%$).'
      },
      keyTakeaway: 'Xác suất thực nghiệm $= k/n$; tỉ lệ vùng trên vòng tròn tỉ lệ với góc $\\alpha / 360^\\circ$.',
      miniQuiz: [
        {
          id: 'm6b10-s3-q1',
          question: 'Rút ngẫu nhiên $1$ thẻ từ hộp kín $25$ lần, được $10$ lần thẻ số chẵn. Xác suất thực nghiệm rút được thẻ số lẻ là:',
          options: ['A. $40\\%$', 'B. $50\\%$', 'C. $60\\%$', 'D. $65\\%$'],
          correctIndex: 2,
          explanation: 'Số lần ra thẻ lẻ $= 25 - 10 = 15 \\implies \\frac{15}{25} = 60\\%$.'
        },
        {
          id: 'm6b10-s3-q2',
          question: 'Trên đĩa tròn chia $3$ quạt bằng nhau, mỗi quạt có góc ở tâm bằng bao nhiêu độ?',
          options: ['A. $90^\\circ$', 'B. $100^\\circ$', 'C. $120^\\circ$', 'D. $180^\\circ$'],
          correctIndex: 2,
          explanation: '$360^\\circ : 3 = 120^\\circ$.'
        }
      ],
      miniEssay: {
        id: 'm6b10-s3-e1',
        question: 'An tung đồng xu $30$ lần được $18$ lần Ngửa; Bình tung $40$ lần được $22$ lần Ngửa. Ai có xác suất thực nghiệm mặt Ngửa cao hơn?',
        hint: 'Tính và so sánh $\\frac{18}{30} = 60\\%$ và $\\frac{22}{40} = 55\\%$.',
        rubricChecklist: ['Tính đúng của An là $60\\%$ và của Bình là $55\\%$.', 'Kết luận của An cao hơn.'],
        sampleAnswer: 'Xác suất thực nghiệm mặt Ngửa của An là $\\frac{18}{30} = 60\\%$; của Bình là $\\frac{22}{40} = 55\\%$. Vậy xác suất thực nghiệm của An cao hơn ($60\\% > 55\\%$).'
      }
    }
  ]
};

// ============================================================================
// CHƯƠNG TRÌNH TOÁN LỚP 6 — SGK 2006 (9 BÀI: math-2006-6-1 .. math-2006-6-9)
// ============================================================================
function cloneLessonSteps(sourceId: string, overrideFirstTitle?: string): LectureStep[] {
  const base = MATH_CUSTOM_LECTURE_STEPS_MIDDLE_6[sourceId] || [];
  return base.map((st, idx) => ({
    ...st,
    stepTitle: idx === 0 && overrideFirstTitle ? overrideFirstTitle : st.stepTitle,
    miniQuiz: st.miniQuiz?.map((q, qi) => ({ ...q, id: `${sourceId}-clone-${idx}-${qi}-${overrideFirstTitle?.length || 0}` })),
    miniEssay: st.miniEssay ? { ...st.miniEssay, id: `${sourceId}-clone-e-${idx}-${overrideFirstTitle?.length || 0}` } : undefined
  }));
}

export const MATH_CUSTOM_LECTURE_STEPS_MIDDLE_6_ALL: Record<string, LectureStep[]> = {
  ...MATH_CUSTOM_LECTURE_STEPS_MIDDLE_6,
  'math-2006-6-1': cloneLessonSteps('math-6-b1', '1. Tập hợp $\\mathbb{N}$, Phép tính & Lũy thừa (SGK 2006)'),
  'math-2006-6-2': cloneLessonSteps('math-6-b2', '1. Dấu hiệu chia hết 2–3–5–9, Số nguyên tố & ƯCLN – BCNN (SGK 2006)'),
  'math-2006-6-3': cloneLessonSteps('math-6-b3', '1. Tập $\\mathbb{Z}$, Giá trị tuyệt đối & Quy tắc dấu ngoặc (SGK 2006)'),
  'math-2006-6-4': cloneLessonSteps('math-6-b4', '1. Phân số bằng nhau, Quy đồng & Tính toán phân số (SGK 2006)'),
  'math-2006-6-5': [
    MATH_CUSTOM_LECTURE_STEPS_MIDDLE_6['math-6-b8'][0],
    MATH_CUSTOM_LECTURE_STEPS_MIDDLE_6['math-6-b8'][1],
    {
      stepTitle: '3. Thực hành Dựng Đoạn thẳng, Cộng độ dài & Vẽ Trung điểm 2D',
      stepType: 'example',
      quickIntuition:
        'Trên tia $Ox$ đặt $OM = a, ON = b$: hễ $a < b$ thì $M$ nằm giữa $O$ và $N$, suy ra $MN = b - a$. Kéo trực tiếp đầu mút trên bảng 2D bên dưới để kiểm chứng!',
      stepByStepNotes: [
        'Bước 1: Kiểm tra xem hai điểm $M, N$ có cùng nằm trên một tia gốc $O$ không.',
        'Bước 2: So sánh $OM$ và $ON$ để xác định điểm nào nằm giữa.',
        'Bước 3: Muốn $M$ là trung điểm của $ON$ thì $OM$ phải bằng đúng nửa $ON$.'
      ],
      conceptSection:
        '• **Nhận biết điểm nằm giữa**: Nếu $A, B$ nằm trên hai tia đối nhau gốc $O$ thì $O$ nằm giữa $A, B$ ($AB = OA + OB$). Nếu $M, N$ cùng thuộc tia $Ox$ và $OM < ON$ thì $M$ nằm giữa $O, N$ ($MN = ON - OM$).',
      formulaSection: {
        primaryFormula: 'OM < ON \\text{ (cùng tia } Ox) \\implies OM + MN = ON',
        secondaryFormulas: ['A \\in Ox, B \\in Oy \\text{ (đối nhau)} \\implies OA + OB = AB'],
        variablesNote: '• Chú ý phân biệt "cùng tia" (lấy hiệu) với "hai tia đối nhau" (lấy tổng)!'
      },
      deepDiveSection:
        '• **Lỗi hay gặp**: Không vẽ hình nháp dẫn đến nhầm hai điểm nằm trên hai tia đối nhau thành cùng tia.',
      teacherExplanation: 'Luôn vẽ phác trục thẳng $xy$, chấm gốc $O$ trước khi đặt $A, B$ để không bao giờ nhầm tổng với hiệu!',
      workedExample: {
        problem: 'Trên đường thẳng $xy$ lấy $O$. Lấy $A \\in Ox$ với $OA = 4\\text{ cm}$, $B \\in Oy$ với $OB = 6\\text{ cm}$. Tính $AB$.',
        steps: [
          'Vì $Ox, Oy$ là hai tia đối nhau nên $O$ nằm giữa $A$ và $B$.',
          '$AB = OA + OB = 4 + 6 = 10\\text{ cm}$.'
        ],
        answer: '$10\\text{ cm}$.'
      },
      keyTakeaway: 'Cùng tia $\\to$ lấy hiệu; hai tia đối nhau $\\to$ lấy tổng.',
      miniQuiz: [
        {
          id: 'm2006-6-5-s3-q1',
          question: 'Trên tia $Ox$ lấy $OA = 3\\text{ cm}, OB = 8\\text{ cm}$. Độ dài $AB$ là:',
          options: ['A. $11\\text{ cm}$', 'B. $5\\text{ cm}$', 'C. $4\\text{ cm}$', 'D. $24\\text{ cm}$'],
          correctIndex: 1,
          explanation: '$A, B$ cùng thuộc tia $Ox$ và $OA < OB \\implies AB = 8 - 3 = 5\\text{ cm}$.'
        },
        {
          id: 'm2006-6-5-s3-q2',
          question: 'Nếu $M$ nằm giữa hai điểm $P$ và $Q$, biết $PM = 5\\text{ cm}, PQ = 12\\text{ cm}$, thì $MQ$ bằng:',
          options: ['A. $17\\text{ cm}$', 'B. $7\\text{ cm}$', 'C. $6\\text{ cm}$', 'D. $8\\text{ cm}$'],
          correctIndex: 1,
          explanation: '$MQ = PQ - PM = 12 - 5 = 7\\text{ cm}$.'
        }
      ],
      miniEssay: {
        id: 'm2006-6-5-s3-e1',
        question: 'Cho đoạn $AB = 10\\text{ cm}$. Trên tia $AB$ lấy $C$ sao cho $AC = 4\\text{ cm}$. Gọi $M$ là trung điểm $CB$. Tính $CM$ và $AM$.',
        hint: '$CB = 10 - 4 = 6\\text{ cm} \\implies CM = 3\\text{ cm}$.',
        rubricChecklist: ['Tính $CB = 6\\text{ cm}$ và $CM = 3\\text{ cm}$.', 'Tính $AM = AC + CM = 7\\text{ cm}$.'],
        sampleAnswer: 'Trên tia $AB$ có $AC < AB$ nên $C$ nằm giữa $A, B \\implies CB = 10 - 4 = 6\\text{ cm}$. Trung điểm $M$ của $CB$ cho $CM = 3\\text{ cm}$. Vậy $AM = AC + CM = 4 + 3 = 7\\text{ cm}$.'
      }
    }
  ],
  'math-2006-6-6': [
    MATH_CUSTOM_LECTURE_STEPS_MIDDLE_6['math-6-b10'][0],
    MATH_CUSTOM_LECTURE_STEPS_MIDDLE_6['math-6-b10'][1],
    {
      stepTitle: '3. Đường tròn $(O; R)$, Hình tròn & Tam giác $ABC$',
      stepType: 'example',
      quickIntuition:
        '**Đường tròn $(O; R)$** chỉ là đường viền xung quanh gồm các điểm cách $O$ đúng bằng $R$, còn **Hình tròn** gồm cả đường viền lẫn phần mặt phẳng nằm bên trong! Hãy bấm nút **Đường tròn** trên bảng vẽ 2D bên dưới để kéo bán kính $R$!',
      stepByStepNotes: [
        'Bước 1: Kí hiệu đường tròn tâm $O$, bán kính $R$ là $(O; R)$. Đường kính $d = 2R$.',
        'Bước 2: Vị trí điểm $M$ với $(O; R)$: $OM = R$ (trên đường tròn), $OM < R$ (bên trong), $OM > R$ (bên ngoài).',
        'Bước 3: Dựng tam giác $ABC$ biết $3$ cạnh bằng compa và thước thẳng.'
      ],
      conceptSection:
        '• **Dây cung** nối hai điểm trên đường tròn; dây cung đi qua tâm $O$ gọi là **đường kính** (dây cung lớn nhất!).\n• **Tam giác $ABC$**: có $3$ đỉnh $A, B, C$, $3$ cạnh $AB, BC, CA$ và $3$ góc.',
      formulaSection: {
        primaryFormula: 'd = 2R, \\qquad M \\in (O; R) \\iff OM = R',
        secondaryFormulas: ['C = 2\\pi R = \\pi d, \\qquad S = \\pi R^2'],
        variablesNote: '• Hãy kéo điểm $R$ trên bảng vẽ 2D bên dưới để quan sát chu vi $C$ và diện tích $S$ của hình tròn thay đổi!'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Dựng tam giác với $3$ đoạn thẳng chỉ dựng được khi tổng hai cạnh bất kỳ lớn hơn cạnh thứ ba (ví dụ $2, 3, 6\\text{ cm}$ KHÔNG thể tạo thành tam giác vì $2 + 3 < 6$!).',
      teacherExplanation: 'Đường tròn là viền rỗng bên ngoài, Hình tròn là chiếc bánh đặc cả bên trong!',
      workedExample: {
        problem: 'Cho đường tròn $(O; 5\\text{ cm})$. Điểm $M$ có $OM = 3\\text{ cm}$, điểm $N$ có $ON = 5\\text{ cm}$, điểm $P$ có $OP = 7\\text{ cm}$. Nêu vị trí từng điểm.',
        steps: [
          'So sánh với bán kính $R = 5\\text{ cm}$:',
          '$OM = 3 < 5 \\implies M$ nằm trong; $ON = 5 = R \\implies N$ nằm trên đường tròn; $OP = 7 > 5 \\implies P$ nằm ngoài.'
        ],
        answer: '$M$ trong, $N$ trên, $P$ ngoài $(O; 5\\text{ cm})$.'
      },
      keyTakeaway: 'Đường kính $d = 2R$ là dây cung lớn nhất; $OM = R \\iff M$ thuộc đường tròn.',
      miniQuiz: [
        {
          id: 'm2006-6-6-s3-q1',
          question: 'Đường tròn $(O; 4\\text{ cm})$ có đường kính dài bao nhiêu?',
          options: ['A. $2\\text{ cm}$', 'B. $4\\text{ cm}$', 'C. $8\\text{ cm}$', 'D. $16\\text{ cm}$'],
          correctIndex: 2,
          explanation: '$d = 2R = 2\\cdot 4 = 8\\text{ cm}$.'
        },
        {
          id: 'm2006-6-6-s3-q2',
          question: 'Cho $OM = 6\\text{ cm}$ và đường tròn $(O; 5\\text{ cm})$. Điểm $M$ nằm ở đâu?',
          options: ['A. Trên đường tròn', 'B. Trong đường tròn', 'C. Ngoài đường tròn', 'D. Trùng tâm $O$'],
          correctIndex: 2,
          explanation: '$OM = 6 > R = 5 \\implies M$ nằm ngoài đường tròn.'
        }
      ],
      miniEssay: {
        id: 'm2006-6-6-s3-e1',
        question: 'Nêu cách dùng compa và thước thẳng dựng tam giác $ABC$ có $BC = 5\\text{ cm}, AB = 3\\text{ cm}, AC = 4\\text{ cm}$.',
        hint: 'Vẽ đoạn $BC = 5\\text{ cm}$, vẽ hai cung tròn $(B; 3\\text{ cm})$ và $(C; 4\\text{ cm})$ cắt nhau tại $A$.',
        rubricChecklist: ['Vẽ đoạn $BC = 5\\text{ cm}$.', 'Quay hai cung bán kính $3\\text{ cm}$ và $4\\text{ cm}$ cắt nhau tại $A$ rồi nối $AB, AC$.'],
        sampleAnswer: 'Bước 1: Vẽ đoạn $BC = 5\\text{ cm}$.\nBước 2: Vẽ cung tròn tâm $B$ bán kính $3\\text{ cm}$ và cung tròn tâm $C$ bán kính $4\\text{ cm}$, hai cung cắt nhau tại $A$.\nBước 3: Nối $AB$ và $AC$ ta được tam giác $ABC$ cần dựng.'
      }
    }
  ],
  'math-2006-6-7': cloneLessonSteps('math-6-b3', '1. Quy tắc Dấu ngoặc, Chuyển vế & Nhân số nguyên (SGK 2006)'),
  'math-2006-6-8': cloneLessonSteps('math-6-b4', '1. Ba bài toán Phân số, Hỗn số & Tỉ số phần trăm (SGK 2006)'),
  'math-2006-6-9': [
    MATH_CUSTOM_LECTURE_STEPS_MIDDLE_6['math-6-b10'][0],
    MATH_CUSTOM_LECTURE_STEPS_MIDDLE_6['math-6-b10'][1],
    {
      stepTitle: '3. Đường tròn $(O; R)$ & Tam giác trực quan (SGK 2006)',
      stepType: 'example',
      quickIntuition:
        'Thực hành vẽ Đường tròn $(O; R)$, Tam giác đều / Tam giác vuông và đo trực tiếp các góc bằng thước đo độ $180^\\circ$ trên bảng vẽ 2D bên dưới!',
      stepByStepNotes: [
        'Bước 1: Dùng compa quay cung tròn tâm $O$ bán kính $R$ để tìm giao điểm cách đều.',
        'Bước 2: Kiểm tra dây cung lớn nhất là đường kính $d = 2R$.',
        'Bước 3: Trong tam giác vuông có $1$ góc $90^\\circ$, tổng hai góc nhọn còn lại bằng $90^\\circ$.'
      ],
      conceptSection:
        '• **Đường tròn $(O; R)$**: Tập hợp các điểm cách $O$ một khoảng $R$.\n• **Tam giác $ABC$**: Khi biết độ dài $3$ cạnh thỏa mãn bất đẳng thức tam giác, hình dạng tam giác hoàn toàn xác định.',
      formulaSection: {
        primaryFormula: 'd = 2R, \\qquad \\widehat{A} + \\widehat{B} + \\widehat{C} = 180^\\circ',
        secondaryFormulas: ['\\widehat{xOz} = \\widehat{zOy} = \\frac{1}{2}\\widehat{xOy}'],
        variablesNote: '• Hãy bấm nút **Đường tròn** hoặc **Δ Đều** trên bảng 2D bên dưới và kéo để tự kiểm chứng!'
      },
      deepDiveSection:
        '• **Ghi nhớ**: Hai góc kề bù có tổng $180^\\circ$, hai tia phân giác của chúng vuông góc với nhau.',
      teacherExplanation: 'Luôn kiểm tra bằng thước đo độ ảo khi thực hành vẽ góc và tam giác!',
      workedExample: {
        problem: 'Cho $\\widehat{xOy} = 80^\\circ$, tia $Oz$ nằm giữa sao cho $\\widehat{xOz} = 30^\\circ$. Tính $\\widehat{zOy}$.',
        steps: [
          'Vì $Oz$ nằm giữa $Ox, Oy$: $\\widehat{xOz} + \\widehat{zOy} = \\widehat{xOy}$.',
          '$\\widehat{zOy} = 80^\\circ - 30^\\circ = 50^\\circ$.'
        ],
        answer: '$50^\\circ$.'
      },
      keyTakeaway: 'Đường kính $d = 2R$; tia nằm giữa cho phép cộng số đo hai góc kề nhau.',
      miniQuiz: [
        {
          id: 'm2006-6-9-s3-q1',
          question: 'Cho đường tròn tâm $O$ bán kính $3{,}5\\text{ cm}$. Đường kính của đường tròn bằng:',
          options: ['A. $3{,}5\\text{ cm}$', 'B. $7\\text{ cm}$', 'C. $1{,}75\\text{ cm}$', 'D. $10{,}5\\text{ cm}$'],
          correctIndex: 1,
          explanation: '$d = 2R = 2 \\cdot 3{,}5 = 7\\text{ cm}$.'
        },
        {
          id: 'm2006-6-9-s3-q2',
          question: 'Tia $Om$ là phân giác của góc bẹt $\\widehat{xOy}$. Khi đó $\\widehat{xOm}$ bằng:',
          options: ['A. $45^\\circ$', 'B. $60^\\circ$', 'C. $90^\\circ$', 'D. $180^\\circ$'],
          correctIndex: 2,
          explanation: 'Góc bẹt $180^\\circ$, phân giác chia đôi thành hai góc vuông $90^\\circ$.'
        }
      ],
      miniEssay: {
        id: 'm2006-6-9-s3-e1',
        question: 'Cho đường tròn $(O; 6\\text{ cm})$ và đường thẳng $AB$ đi qua $O$ cắt đường tròn tại $A, B$. Tính độ dài đoạn $AB$.',
        hint: 'Đoạn thẳng nối hai điểm trên đường tròn đi qua tâm $O$ chính là đường kính.',
        rubricChecklist: ['Nhận ra $AB$ là đường kính.', 'Tính đúng $AB = 2\\cdot 6 = 12\\text{ cm}$.'],
        sampleAnswer: 'Vì $A, B$ thuộc $(O; 6\\text{ cm})$ và $AB$ đi qua tâm $O$ nên $AB$ là đường kính của đường tròn. Suy ra $AB = 2R = 2\\cdot 6 = 12\\text{ cm}$.'
      }
    }
  ]
};
