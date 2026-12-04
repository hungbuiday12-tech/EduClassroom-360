import { LectureStep } from '../types';

export const MATH_CUSTOM_LECTURE_STEPS_MIDDLE_7: Record<string, LectureStep[]> = {
  'math-7-b1': [
    {
      stepTitle: '1. Số hữu tỉ $\\mathbb{Q}$, Biểu diễn trên Trục số & Phép tính',
      stepType: 'concept',
      quickIntuition:
        'Số hữu tỉ là mọi số viết được dưới dạng phân số $\\frac{a}{b}$ ($a, b \\in \\mathbb{Z}, b \\neq 0$): gồm cả số nguyên, phân số âm–dương, hỗn số và số thập phân hữu hạn hoặc vô hạn tuần hoàn.',
      stepByStepNotes: [
        'Bước 1: Đưa hỗn số, số thập phân về phân số tối giản cùng mẫu dương trước khi tính.',
        'Bước 2: Quy tắc cộng–trừ–nhân–chia và quy tắc chuyển vế đổi dấu giống hệt số nguyên $\\mathbb{Z}$.',
        'Bước 3: Số đối của $x$ là $-x$; hai số đối nhau có tổng bằng $0$ và cách đều điểm $0$ trên trục số.'
      ],
      conceptSection:
        '• **Quan hệ bao hàm**: $\\mathbb{N} \\subset \\mathbb{Z} \\subset \\mathbb{Q}$.\n• **Biểu diễn $\\frac{a}{b}$ trên trục số**: Chia đoạn đơn vị $[0; 1]$ thành $b$ phần bằng nhau rồi lấy $a$ phần (sang phải nếu dương, sang trái nếu âm).\n• **Quy tắc chuyển vế**: Khi chuyển một số hạng từ vế này sang vế kia của đẳng thức, ta phải đổi dấu: $a + b = c \\implies a = c - b$.',
      formulaSection: {
        primaryFormula: '\\mathbb{Q} = \\left\\{\\frac{a}{b} \\,\\middle|\\, a, b \\in \\mathbb{Z},\\ b \\neq 0\\right\\}',
        secondaryFormulas: [
          '\\frac{a}{m} \\pm \\frac{b}{m} = \\frac{a \\pm b}{m}, \\qquad \\frac{a}{b} : \\frac{c}{d} = \\frac{a}{b} \\cdot \\frac{d}{c}'
        ],
        variablesNote: '• $a$ là tử số, $b$ là mẫu số ($b \\neq 0$); nên đưa mẫu âm thành mẫu dương trước khi quy đồng.'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Quên đổi dấu tất cả các số hạng trong ngoặc khi bỏ ngoặc có dấu trừ đứng trước: $-(a - b + c) = -a + b - c$.',
      teacherExplanation:
        'Hãy coi trục số như thước kẻ dài vô tận hai phía: đi sang phải là lớn hơn, đi sang trái là nhỏ hơn!',
      workedExample: {
        problem: 'Tìm $x$ biết: $x + \\frac{2}{3} = -\\frac{1}{6}$.',
        steps: [
          'Áp dụng quy tắc chuyển vế: chuyển $+\\frac{2}{3}$ sang vế phải thành $-\\frac{2}{3}$.',
          '$x = -\\frac{1}{6} - \\frac{2}{3} = -\\frac{1}{6} - \\frac{4}{6} = -\\frac{5}{6}$.'
        ],
        answer: '$x = -\\frac{5}{6}$.'
      },
      keyTakeaway: 'Mọi phân số, hỗn số và số thập phân hữu hạn đều thuộc $\\mathbb{Q}$; chuyển vế phải đổi dấu.',
      miniQuiz: [
        {
          id: 'm7b1-s1-q1',
          question: 'Khẳng định nào sau đây là SAI?',
          options: ['A. $-3 \\in \\mathbb{Q}$', 'B. $0{,}25 \\in \\mathbb{Q}$', 'C. $\\frac{-4}{0} \\in \\mathbb{Q}$', 'D. $-1\\frac{1}{2} \\in \\mathbb{Q}$'],
          correctIndex: 2,
          explanation: 'Mẫu số của số hữu tỉ bắt buộc phải khác $0$, nên $\\frac{-4}{0}$ không xác định.'
        },
        {
          id: 'm7b1-s1-q2',
          question: 'Giá trị của biểu thức $\\frac{3}{4} - \\left(\\frac{3}{4} - \\frac{1}{5}\\right)$ là:',
          options: ['A. $-\\frac{1}{5}$', 'B. $\\frac{1}{5}$', 'C. $\\frac{3}{2} - \\frac{1}{5}$', 'D. $\\frac{7}{5}$'],
          correctIndex: 1,
          explanation: 'Bỏ ngoặc có dấu trừ: $\\frac{3}{4} - \\frac{3}{4} + \\frac{1}{5} = \\frac{1}{5}$.'
        }
      ],
      miniEssay: {
        id: 'm7b1-s1-e1',
        question: 'Tính hợp lí: $A = -\\frac{5}{13} + \\frac{7}{11} - \\frac{8}{13} + \\frac{4}{11}$.',
        hint: 'Nhóm các phân số cùng mẫu $13$ và cùng mẫu $11$ lại với nhau.',
        rubricChecklist: ['Nhóm đúng $(-\\frac{5}{13} - \\frac{8}{13}) + (\\frac{7}{11} + \\frac{4}{11})$.', 'Tính ra $-1 + 1 = 0$.'],
        sampleAnswer: '$A = \\left(-\\frac{5}{13} - \\frac{8}{13}\\right) + \\left(\\frac{7}{11} + \\frac{4}{11}\\right) = -\\frac{13}{13} + \\frac{11}{11} = -1 + 1 = 0$.'
      }
    },
    {
      stepTitle: '2. Lũy thừa của Số hữu tỉ & Quy tắc Lũy thừa của Lũy thừa',
      stepType: 'derivation',
      quickIntuition:
        'Ngoài hai công thức nhân–chia cùng cơ số đã học ở lớp 6, lớp 7 bổ sung 3 công thức cực mạnh: $(x^m)^n = x^{m\\cdot n}$, $(x\\cdot y)^n = x^n\\cdot y^n$ và $\\left(\\frac{x}{y}\\right)^n = \\frac{x^n}{y^n}$.',
      stepByStepNotes: [
        'Bước 1: Chú ý dấu khi cơ số âm: $(-a)^{\\text{chẵn}} > 0$ còn $(-a)^{\\text{lẻ}} < 0$.',
        'Bước 2: Gặp phân số lũy thừa với số mũ giống nhau, hãy gộp chung lại: $\\frac{a^n}{b^n} = \\left(\\frac{a}{b}\\right)^n$.',
        'Bước 3: Đưa các số về cùng cơ số nguyên tố nhỏ nhất ($4 = 2^2, 8 = 2^3, 9 = 3^2, 27 = 3^3$) để rút gọn.'
      ],
      conceptSection:
        '• **Lũy thừa của lũy thừa**: $(x^m)^n = x^{m\\cdot n}$ (khác với $x^m \\cdot x^n = x^{m+n}$!).\n• **Lũy thừa một tích / thương**: Tách hoặc gộp số mũ chung $n$ để triệt tiêu nhanh phân số.',
      formulaSection: {
        primaryFormula: '(x^m)^n = x^{m \\cdot n}, \\qquad (x \\cdot y)^n = x^n \\cdot y^n',
        secondaryFormulas: [
          '\\left(\\frac{x}{y}\\right)^n = \\frac{x^n}{y^n} \\ (y \\neq 0), \\qquad x^0 = 1 \\ (x \\neq 0)'
        ],
        variablesNote: '• Phân biệt thật kỹ: $(-2)^4 = 16$ (có ngoặc), còn $-2^4 = -(2^4) = -16$ (không ngoặc).'
      },
      deepDiveSection:
        '• **Lỗi hay gặp**: Nhầm $(2^3)^2 = 2^{3+2} = 2^5$ (SAI! Đúng là $2^{3\\cdot 2} = 2^6 = 64$).',
      teacherExplanation: 'Hễ thấy số $4, 8, 9, 16, 25, 27$ trong bài lũy thừa, hãy lập tức đổi thành $2^2, 2^3, 3^2, 2^4, 5^2, 3^3$!',
      workedExample: {
        problem: 'Tính giá trị biểu thức: $M = \\frac{4^5 \\cdot 9^4}{2^9 \\cdot 27^2}$.',
        steps: [
          'Đổi về cơ số $2$ và $3$: $4^5 = (2^2)^5 = 2^{10}$, $9^4 = (3^2)^4 = 3^8$, $27^2 = (3^3)^2 = 3^6$.',
          'Thay vào: $M = \\frac{2^{10} \\cdot 3^8}{2^9 \\cdot 3^6} = 2^{10-9} \\cdot 3^{8-6} = 2^1 \\cdot 3^2 = 18$.'
        ],
        answer: '$M = 18$.'
      },
      keyTakeaway: '$(x^m)^n = x^{m\\cdot n}$; đưa về cơ số $2, 3, 5$ giúp rút gọn tức thì mọi phân thức lũy thừa.',
      miniQuiz: [
        {
          id: 'm7b1-s2-q1',
          question: 'Kết quả của $\\left[\\left(-\\frac{1}{2}\\right)^2\\right]^3$ là:',
          options: ['A. $-\\frac{1}{64}$', 'B. $\\frac{1}{64}$', 'C. $\\frac{1}{32}$', 'D. $-\\frac{1}{32}$'],
          correctIndex: 1,
          explanation: 'Số mũ tích $2 \\cdot 3 = 6$ (chẵn), nên $\\left(-\\frac{1}{2}\\right)^6 = \\frac{1}{64}$.'
        },
        {
          id: 'm7b1-s2-q2',
          question: 'Rút gọn $\\frac{15^6}{5^6}$ ta được:',
          options: ['A. $3$', 'B. $3^6$', 'C. $10^6$', 'D. $5^6$'],
          correctIndex: 1,
          explanation: '$\\frac{15^6}{5^6} = \\left(\\frac{15}{5}\\right)^6 = 3^6$.'
        }
      ],
      miniEssay: {
        id: 'm7b1-s2-e1',
        question: 'Tìm số tự nhiên $n$ biết $\\frac{8^n}{2^4} = 2^5$.',
        hint: 'Đổi $8^n = (2^3)^n = 2^{3n}$, rồi dùng quy tắc chia lũy thừa cùng cơ số.',
        rubricChecklist: ['Viết $8^n = 2^{3n}$.', 'Giải $3n - 4 = 5 \\implies n = 3$.'],
        sampleAnswer: 'Ta có $\\frac{8^n}{2^4} = \\frac{(2^3)^n}{2^4} = 2^{3n-4}$. Vì $2^{3n-4} = 2^5$ nên $3n - 4 = 5 \\implies 3n = 9 \\implies n = 3$.'
      }
    },
    {
      stepTitle: '3. Căn bậc hai số học ($\\sqrt{a}$) & Tập hợp Số thực $\\mathbb{R}$',
      stepType: 'example',
      quickIntuition:
        'Số hữu tỉ thôi chưa đủ lấp đầy trục số vì còn những số dài vô tận không lặp lại như $\\sqrt{2} \\approx 1{,}4142\\dots$ hay $\\pi \\approx 3{,}14159\\dots$ — ghép chúng lại tạo nên tập Số thực $\\mathbb{R}$ lấp kín 100% trục số!',
      stepByStepNotes: [
        'Bước 1: Với $a \\ge 0$, $\\sqrt{a}$ là số KHÔNG ÂM $x$ sao cho $x^2 = a$.',
        'Bước 2: Phân biệt số thập phân hữu hạn, vô hạn tuần hoàn (thuộc $\\mathbb{Q}$) và vô hạn không tuần hoàn (thuộc $\\mathbb{I}$ — số vô tỉ).',
        'Bước 3: Giá trị tuyệt đối $|x|$ là khoảng cách từ điểm $x$ đến điểm $0$ trên trục số thực, nên luôn $\\ge 0$.'
      ],
      conceptSection:
        '• **Số thực $\\mathbb{R}$**: $\\mathbb{R} = \\mathbb{Q} \\cup \\mathbb{I}$ (hợp của số hữu tỉ và số vô tỉ).\n• **Giá trị tuyệt đối**: $|x| = x$ nếu $x \\ge 0$; $|x| = -x$ nếu $x < 0$.',
      formulaSection: {
        primaryFormula: 'x = \\sqrt{a} \\iff \\begin{cases} x \\ge 0 \\\\ x^2 = a \\end{cases} \\qquad (a \\ge 0)',
        secondaryFormulas: ['\\sqrt{a^2} = |a|, \\qquad |-x| = |x| \\ge 0'],
        variablesNote: '• Không có căn bậc hai của số âm trong tập số thực $\\mathbb{R}$ ($\\sqrt{-4}$ không tồn tại).'
      },
      deepDiveSection:
        '• **Cạm bẫy kinh điển**: Viết $\\sqrt{9} = \\pm 3$ là SAI! Kí hiệu $\\sqrt{9}$ chỉ nhận giá trị dương là $3$; còn phương trình $x^2 = 9$ mới có hai nghiệm $x = \\pm 3$.',
      teacherExplanation: '$\\sqrt{a}$ luôn không âm ($\\ge 0$), đừng bao giờ viết $\\sqrt{25} = \\pm 5$ nhé!',
      workedExample: {
        problem: 'Tính giá trị: $K = \\sqrt{49} - 2\\sqrt{\\frac{9}{4}} + |-3{,}5|$.',
        steps: [
          'Tính từng thành phần: $\\sqrt{49} = 7$; $\\sqrt{\\frac{9}{4}} = \\frac{3}{2}$; $|-3{,}5| = 3{,}5$.',
          'Thay vào: $K = 7 - 2 \\cdot \\frac{3}{2} + 3{,}5 = 7 - 3 + 3{,}5 = 7{,}5$.'
        ],
        answer: '$K = 7{,}5$.'
      },
      keyTakeaway: '$\\sqrt{a} \\ge 0$ với $a \\ge 0$; tập $\\mathbb{R}$ lấp đầy trục số và $|x| \\ge 0$ với mọi $x \\in \\mathbb{R}$.',
      miniQuiz: [
        {
          id: 'm7b1-s3-q1',
          question: 'Giá trị của $\\sqrt{144} - \\sqrt{81}$ bằng:',
          options: ['A. $\\pm 3$', 'B. $3$', 'C. $21$', 'D. $\\sqrt{63}$'],
          correctIndex: 1,
          explanation: '$\\sqrt{144} = 12$, $\\sqrt{81} = 9 \\implies 12 - 9 = 3$.'
        },
        {
          id: 'm7b1-s3-q2',
          question: 'Số nào dưới đây là số vô tỉ?',
          options: ['A. $0{,}(3)$', 'B. $\\sqrt{25}$', 'C. $\\sqrt{7}$', 'D. $-\\frac{11}{4}$'],
          correctIndex: 2,
          explanation: '$7$ không phải số chính phương nên $\\sqrt{7}$ viết dưới dạng thập phân vô hạn không tuần hoàn.'
        }
      ],
      miniEssay: {
        id: 'm7b1-s3-e1',
        question: 'Tìm tất cả số thực $x$ thỏa mãn $|x - 2| = 5$.',
        hint: 'Khoảng cách từ $x$ đến $2$ bằng $5$ cho 2 trường hợp: $x - 2 = 5$ hoặc $x - 2 = -5$.',
        rubricChecklist: ['Chia đúng 2 trường hợp $x - 2 = 5$ và $x - 2 = -5$.', 'Kết luận $x = 7$ hoặc $x = -3$.'],
        sampleAnswer: 'Từ $|x - 2| = 5$ suy ra $x - 2 = 5$ hoặc $x - 2 = -5$. Giải ra được $x = 7$ hoặc $x = -3$.'
      }
    }
  ],

  'math-7-b2': [
    {
      stepTitle: '1. Tỉ lệ thức & Tính chất Tích chéo',
      stepType: 'concept',
      quickIntuition:
        'Tỉ lệ thức $\\frac{a}{b} = \\frac{c}{d}$ đơn giản là hai tỉ số bằng nhau. Vũ khí số 1 là **nhân chéo**: hai tích đường chéo $a\\cdot d$ và $b\\cdot c$ luôn bằng nhau!',
      stepByStepNotes: [
        'Bước 1: Kiểm tra xem hai tỉ số có rút gọn về cùng một phân số không để lập tỉ lệ thức.',
        'Bước 2: Muốn tìm $x$ trong $\\frac{x}{b} = \\frac{c}{d}$, nhân chéo $x\\cdot d = b\\cdot c \\implies x = \\frac{b\\cdot c}{d}$.',
        'Bước 3: Từ một đẳng thức tích $a\\cdot d = b\\cdot c$ ($a,b,c,d \\neq 0$), ta hoán đổi vị trí để viết được đúng $4$ tỉ lệ thức.'
      ],
      conceptSection:
        '• **Định nghĩa**: Đẳng thức $\\frac{a}{b} = \\frac{c}{d}$ (hay $a:b = c:d$) gọi là tỉ lệ thức.\n• **4 tỉ lệ thức suy ra từ $a\\cdot d = b\\cdot c$**: Giữ chéo $a, d$ hoặc giữ chéo $b, c$ rồi đổi chỗ hai số còn lại.',
      formulaSection: {
        primaryFormula: '\\frac{a}{b} = \\frac{c}{d} \\iff a \\cdot d = b \\cdot c \\quad (b, d \\neq 0)',
        secondaryFormulas: ['\\frac{a}{c} = \\frac{b}{d}, \\qquad \\frac{d}{b} = \\frac{c}{a}, \\qquad \\frac{d}{c} = \\frac{b}{a}'],
        variablesNote: '• $a, d$ gọi là ngoại tỉ (nằm ngoài), $b, c$ gọi là trung tỉ (nằm giữa).'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Khi viết $x^2 = 16$ từ tỉ lệ thức $\\frac{x}{4} = \\frac{4}{x}$, nhớ lấy CẢ hai nghiệm $x = 4$ và $x = -4$!',
      teacherExplanation: 'Nhân chéo $\\frac{a}{b} = \\frac{c}{d} \\implies a\\cdot d = b\\cdot c$ là phản xạ nhanh nhất khi gặp tỉ lệ thức!',
      workedExample: {
        problem: 'Tìm $x$ biết $\\frac{x - 1}{6} = \\frac{5}{2}$.',
        steps: [
          'Áp dụng tích chéo: $2(x - 1) = 6 \\cdot 5 = 30$.',
          'Suy ra $x - 1 = 15 \\implies x = 16$.'
        ],
        answer: '$x = 16$.'
      },
      keyTakeaway: 'Tích ngoại tỉ bằng tích trung tỉ: $\\frac{a}{b} = \\frac{c}{d} \\iff a\\cdot d = b\\cdot c$.',
      miniQuiz: [
        {
          id: 'm7b2-s1-q1',
          question: 'Tìm $x$ biết $\\frac{x}{12} = \\frac{-3}{4}$:',
          options: ['A. $x = -9$', 'B. $x = 9$', 'C. $x = -16$', 'D. $x = -4$'],
          correctIndex: 0,
          explanation: '$x = \\frac{12 \\cdot (-3)}{4} = -9$.'
        },
        {
          id: 'm7b2-s1-q2',
          question: 'Từ đẳng thức $3 \\cdot 8 = 4 \\cdot 6$, tỉ lệ thức nào sau đây ĐÚNG?',
          options: ['A. $\\frac{3}{4} = \\frac{8}{6}$', 'B. $\\frac{3}{6} = \\frac{4}{8}$', 'C. $\\frac{4}{3} = \\frac{6}{8}$', 'D. $\\frac{3}{8} = \\frac{4}{6}$'],
          correctIndex: 1,
          explanation: 'Kiểm tra tích chéo ở B: $3\\cdot 8 = 6\\cdot 4 = 24$ (đúng).'
        }
      ],
      miniEssay: {
        id: 'm7b2-s1-e1',
        question: 'Tìm $x$ biết $\\frac{x}{9} = \\frac{4}{x}$.',
        hint: 'Nhân chéo $x^2 = 36$, chú ý $x$ có thể âm hoặc dương.',
        rubricChecklist: ['Nhân chéo ra $x^2 = 36$.', 'Kết luận đủ 2 giá trị $x = 6$ hoặc $x = -6$.'],
        sampleAnswer: 'Từ $\\frac{x}{9} = \\frac{4}{x}$ ($x \\neq 0$), nhân chéo ta được $x^2 = 36 \\implies x = 6$ hoặc $x = -6$.'
      }
    },
    {
      stepTitle: '2. Tính chất Dãy tỉ số bằng nhau',
      stepType: 'derivation',
      quickIntuition:
        'Khi nhiều tỉ số cùng bằng một hằng số $k$, ta được quyền **cộng (hoặc trừ) tử với tử, mẫu với mẫu** — miễn là phép tính dưới mẫu khớp hoàn toàn với phép tính trên tử và mẫu kết quả khác $0$!',
      stepByStepNotes: [
        'Bước 1: Đưa giả thiết về dãy tỉ số dạng chuẩn $\\frac{x}{a} = \\frac{y}{b} = \\frac{z}{c}$.',
        'Bước 2: Nhân cả tử và mẫu nếu trong giả thiết có hệ số $2x, 3y$ (ví dụ $\\frac{x}{3} = \\frac{2x}{6}$).',
        'Bước 3: Áp dụng dãy tỉ số bằng nhau, ghép đúng với tổng hoặc hiệu đề bài cho để tìm $k$, rồi suy ra $x, y, z$.'
      ],
      conceptSection:
        '• **Cho 2 tỉ số**: $\\frac{a}{b} = \\frac{c}{d} = \\frac{a+c}{b+d} = \\frac{a-c}{b-d}$.\n• **Cho 3 tỉ số**: $\\frac{x}{a} = \\frac{y}{b} = \\frac{z}{c} = \\frac{x + y - z}{a + b - c}$.',
      formulaSection: {
        primaryFormula: '\\frac{x}{a} = \\frac{y}{b} = \\frac{z}{c} = \\frac{x + y + z}{a + b + c} = \\frac{k_1 x + k_2 y}{k_1 a + k_2 b}',
        secondaryFormulas: ['2x = 3y \\implies \\frac{x}{3} = \\frac{y}{2}'],
        variablesNote: '• Luôn kiểm tra mẫu mới $a + b + c \\neq 0$ trước khi chia.'
      },
      deepDiveSection:
        '• **Lỗi hay gặp**: Gặp $2x = 3y$ lại viết $\\frac{x}{2} = \\frac{y}{3}$ (SAI!). Hãy chia hai vế cho $6 = 2\\cdot 3$ để thấy ngay $\\frac{x}{3} = \\frac{y}{2}$.',
      teacherExplanation: 'Mẹo nhớ đổi $ax = by$: chia cả hai vế cho $a\\cdot b$ sẽ tự động ra đúng $\\frac{x}{b} = \\frac{y}{a}$ không bao giờ nhầm!',
      workedExample: {
        problem: 'Tìm $x, y$ biết $\\frac{x}{3} = \\frac{y}{5}$ và $2x + y = 33$.',
        steps: [
          'Viết lại $\\frac{x}{3} = \\frac{2x}{6} = \\frac{y}{5}$.',
          'Áp dụng dãy tỉ số bằng nhau: $\\frac{2x}{6} = \\frac{y}{5} = \\frac{2x + y}{6 + 5} = \\frac{33}{11} = 3$.',
          'Suy ra $x = 3 \\cdot 3 = 9$ và $y = 5 \\cdot 3 = 15$.'
        ],
        answer: '$x = 9, y = 15$.'
      },
      keyTakeaway: 'Cộng/trừ tương ứng tử với tử, mẫu với mẫu để tận dụng đúng tổng hoặc hiệu đề cho.',
      miniQuiz: [
        {
          id: 'm7b2-s2-q1',
          question: 'Biết $\\frac{x}{2} = \\frac{y}{7}$ và $x + y = 27$. Giá trị của $x$ và $y$ là:',
          options: ['A. $x = 6, y = 21$', 'B. $x = 21, y = 6$', 'C. $x = 9, y = 18$', 'D. $x = 3, y = 24$'],
          correctIndex: 0,
          explanation: '$\\frac{x}{2} = \\frac{y}{7} = \\frac{27}{9} = 3 \\implies x = 6, y = 21$.'
        },
        {
          id: 'm7b2-s2-q2',
          question: 'Từ đẳng thức $5a = 7b$ ($a, b \\neq 0$), suy ra dãy tỉ số nào đúng?',
          options: ['A. $\\frac{a}{5} = \\frac{b}{7}$', 'B. $\\frac{a}{7} = \\frac{b}{5}$', 'C. $\\frac{a}{b} = \\frac{5}{7}$', 'D. $a + b = 12$'],
          correctIndex: 1,
          explanation: 'Chia cả hai vế $5a = 7b$ cho $35$ được $\\frac{a}{7} = \\frac{b}{5}$.'
        }
      ],
      miniEssay: {
        id: 'm7b2-s2-e1',
        question: 'Số đo ba góc của một tam giác tỉ lệ với $2; 3; 4$. Tính số đo mỗi góc.',
        hint: 'Tổng ba góc của tam giác bằng $180^\\circ$. Đặt $\\frac{A}{2} = \\frac{B}{3} = \\frac{C}{4}$.',
        rubricChecklist: ['Lập $\\frac{A}{2} = \\frac{B}{3} = \\frac{C}{4} = \\frac{180^\\circ}{9} = 20^\\circ$.', 'Kết luận $40^\\circ, 60^\\circ, 80^\\circ$.'],
        sampleAnswer: 'Gọi số đo ba góc là $A, B, C$. Ta có $\\frac{A}{2} = \\frac{B}{3} = \\frac{C}{4} = \\frac{A+B+C}{2+3+4} = \\frac{180^\\circ}{9} = 20^\\circ$. Vậy $A = 40^\\circ, B = 60^\\circ, C = 80^\\circ$.'
      }
    },
    {
      stepTitle: '3. Đại lượng Tỉ lệ thuận & Đại lượng Tỉ lệ nghịch',
      stepType: 'example',
      quickIntuition:
        '**Tỉ lệ thuận** ($y = k\\cdot x$): cùng tăng hoặc cùng giảm (mua càng nhiều vở càng tốn tiền). **Tỉ lệ nghịch** ($x\\cdot y = a$): cái này tăng thì cái kia giảm để tích giữ nguyên (càng nhiều thợ làm thì thời gian hoàn thành càng ít!).',
      stepByStepNotes: [
        'Bước 1: Đọc đề phân biệt rõ hai đại lượng tỉ lệ thuận ($\\frac{y}{x} = k$) hay nghịch ($x\\cdot y = a$).',
        'Bước 2: Với tỉ lệ thuận: tỉ số hai giá trị tương ứng không đổi $\\frac{y_1}{x_1} = \\frac{y_2}{x_2}$.',
        'Bước 3: Với tỉ lệ nghịch: tích hai giá trị tương ứng không đổi $x_1 y_1 = x_2 y_2$.'
      ],
      conceptSection:
        '• **Tỉ lệ thuận**: $y = kx$ ($k \\neq 0$) $\\implies$ đại lượng $x$ tăng $m$ lần thì $y$ tăng $m$ lần.\n• **Tỉ lệ nghịch**: $y = \\frac{a}{x}$ ($a \\neq 0$) $\\implies$ đại lượng $x$ tăng $m$ lần thì $y$ giảm $m$ lần.',
      formulaSection: {
        primaryFormula: '\\text{Thuận: } y = kx \\implies \\frac{y_1}{x_1} = \\frac{y_2}{x_2}; \\qquad \\text{Nghịch: } x\\cdot y = a \\implies x_1 y_1 = x_2 y_2',
        secondaryFormulas: ['\\text{Nghịch: } x_1 y_1 = x_2 y_2 \\iff \\frac{x_1}{x_2} = \\frac{y_2}{y_1}'],
        variablesNote: '• Trong bài toán năng suất/chuyển động: Quãng đường không đổi $\\implies$ vận tốc và thời gian tỉ lệ nghịch!'
      },
      deepDiveSection:
        '• **Lỗi hay gặp**: Trong bài "12 công nhân làm xong trong 6 ngày, hỏi 8 công nhân làm trong bao lâu?", nếu lập tỉ lệ thuận $\\frac{12}{6} = \\frac{8}{t}$ là SAI hoàn toàn! Phải dùng tích không đổi $12\\cdot 6 = 8\\cdot t \\implies t = 9$ ngày.',
      teacherExplanation: 'Trước khi đặt phép tính, tự hỏi: "Nếu gấp đôi đại lượng thứ nhất, đại lượng thứ hai tăng gấp đôi (thuận) hay giảm một nửa (nghịch)?"',
      workedExample: {
        problem: 'Một ô tô đi từ A đến B với vận tốc $60\\text{ km/h}$ hết $4\\text{ giờ}$. Nếu đi với vận tốc $48\\text{ km/h}$ thì hết bao nhiêu giờ?',
        steps: [
          'Cùng quãng đường $AB$ nên vận tốc $v$ và thời gian $t$ là hai đại lượng tỉ lệ nghịch.',
          'Ta có $60 \\cdot 4 = 48 \\cdot t \\implies t = \\frac{240}{48} = 5$ (giờ).'
        ],
        answer: '$5\\text{ giờ}$.'
      },
      keyTakeaway: 'Thuận thì tỉ số không đổi ($y_1/x_1 = y_2/x_2$); Nghịch thì tích không đổi ($x_1 y_1 = x_2 y_2$).',
      miniQuiz: [
        {
          id: 'm7b2-s3-q1',
          question: 'Biết $y$ tỉ lệ nghịch với $x$ theo hệ số tỉ lệ $a = 24$. Khi $x = -6$ thì $y$ bằng:',
          options: ['A. $4$', 'B. $-4$', 'C. $-144$', 'D. $18$'],
          correctIndex: 1,
          explanation: '$y = \\frac{24}{-6} = -4$.'
        },
        {
          id: 'm7b2-s3-q2',
          question: '10 máy cày xong một cánh đồng hết 6 giờ. Hỏi 15 máy (cùng năng suất) cày xong cánh đồng đó hết bao lâu?',
          options: ['A. $9\\text{ giờ}$', 'B. $4\\text{ giờ}$', 'C. $5\\text{ giờ}$', 'D. $3\\text{ giờ}$'],
          correctIndex: 1,
          explanation: 'Số máy và thời gian tỉ lệ nghịch: $10 \\cdot 6 = 15 \\cdot t \\implies t = 4$ giờ.'
        }
      ],
      miniEssay: {
        id: 'm7b2-s3-e1',
        question: 'Ba đội máy san đất làm ba khối lượng công việc như nhau. Đội 1 hoàn thành trong 4 ngày, đội 2 trong 6 ngày, đội 3 trong 8 ngày. Tổng số máy của ba đội là 26 máy (cùng năng suất). Tính số máy mỗi đội.',
        hint: 'Số máy và số ngày tỉ lệ nghịch: $4x = 6y = 8z$, chia cho $\\text{BCNN}(4,6,8) = 24$.',
        rubricChecklist: ['Nêu số máy tỉ lệ nghịch số ngày: $4x = 6y = 8z$.', 'Đổi thành $\\frac{x}{6} = \\frac{y}{4} = \\frac{z}{3} = 2$ và ra $12, 8, 6$ máy.'],
        sampleAnswer: 'Gọi số máy 3 đội là $x, y, z$. Vì cùng khối lượng việc nên số máy tỉ lệ nghịch số ngày: $4x = 6y = 8z \\implies \\frac{x}{6} = \\frac{y}{4} = \\frac{z}{3} = \\frac{x+y+z}{6+4+3} = \\frac{26}{13} = 2$. Vậy 3 đội có $12, 8$ và $6$ máy.'
      }
    }
  ],

  'math-7-b3': [
    {
      stepTitle: '1. Biểu thức Đại số, Đơn thức & Đa thức một biến thu gọn',
      stepType: 'concept',
      quickIntuition:
        'Đa thức một biến $P(x)$ giống như một đoàn tàu gồm nhiều toa (đơn thức) xếp theo lũy thừa giảm dần của $x$: bậc của $P(x)$ chính là số mũ **lớn nhất** sau khi đã thu gọn!',
      stepByStepNotes: [
        'Bước 1: Cộng/trừ các hạng tử cùng bậc (đồng dạng) bằng cách giữ nguyên $x^k$ và cộng hệ số.',
        'Bước 2: Sắp xếp các hạng tử theo bậc giảm dần ($x^3 \\to x^2 \\to x \\to \\text{số}$).',
        'Bước 3: Đọc bậc (mũ cao nhất có hệ số khác $0$), hệ số cao nhất và hệ số tự do.'
      ],
      conceptSection:
        '• **Đơn thức một biến**: Có dạng $a\\cdot x^k$ ($a \\neq 0, k \\in \\mathbb{N}$).\n• **Bậc của đa thức**: Số mũ lớn nhất của biến trong dạng thu gọn của đa thức khác $0$.',
      formulaSection: {
        primaryFormula: 'P(x) = a_n x^n + a_{n-1} x^{n-1} + \\dots + a_1 x + a_0 \\quad (a_n \\neq 0)',
        secondaryFormulas: ['\\text{Bậc } P(x) = n, \\quad \\text{Hệ số cao nhất } = a_n, \\quad \\text{Hệ số tự do } = a_0'],
        variablesNote: '• Đa thức $0$ không có bậc. Nhớ thu gọn hết các hạng tử cùng bậc trước khi kết luận bậc!'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Cho $P(x) = 3x^4 - 3x^4 + 2x^2 - 1$. Nếu không thu gọn sẽ tưởng bậc là $4$ — thực ra $3x^4 - 3x^4 = 0$ nên bậc đúng là $2$!',
      teacherExplanation: 'Luôn THU GỌN rồi mới SẮP XẾP, sau đó mới đọc BẬC và HỆ SỐ CAO NHẤT!',
      workedExample: {
        problem: 'Thu gọn, sắp xếp giảm dần và tìm bậc của $P(x) = 2x^3 - 5x + 4x^3 + 7 - 6x^3 + x^2$.',
        steps: [
          'Nhóm cùng bậc: $P(x) = (2 + 4 - 6)x^3 + x^2 - 5x + 7 = x^2 - 5x + 7$.',
          'Bậc của $P(x)$ là $2$, hệ số cao nhất là $1$, hệ số tự do là $7$.'
        ],
        answer: '$P(x) = x^2 - 5x + 7$; bậc $2$.'
      },
      keyTakeaway: 'Thu gọn đa thức trước khi xác định bậc; giữ nguyên phần biến, chỉ cộng trừ hệ số.',
      miniQuiz: [
        {
          id: 'm7b3-s1-q1',
          question: 'Bậc của đa thức $Q(x) = 5x^3 - 2x^4 + 2x^4 - 7x + 1$ là:',
          options: ['A. $4$', 'B. $3$', 'C. $1$', 'D. $0$'],
          correctIndex: 1,
          explanation: '$-2x^4 + 2x^4 = 0 \\implies Q(x) = 5x^3 - 7x + 1$, số mũ cao nhất là $3$.'
        },
        {
          id: 'm7b3-s1-q2',
          question: 'Hệ số tự do của đa thức $A(x) = -4x^2 + 3x - 9$ là:',
          options: ['A. $-4$', 'B. $3$', 'C. $-9$', 'D. $9$'],
          correctIndex: 2,
          explanation: 'Hệ số tự do là hạng tử không chứa biến $x$, tức $-9$.'
        }
      ],
      miniEssay: {
        id: 'm7b3-s1-e1',
        question: 'Tính giá trị của đa thức $P(x) = 2x^2 - 3x + 5$ tại $x = -2$.',
        hint: 'Thay $x = -2$ vào cẩn thận dấu ngoặc: $2\\cdot(-2)^2 - 3\\cdot(-2) + 5$.',
        rubricChecklist: ['Thay đúng $x = -2$.', 'Tính ra $8 + 6 + 5 = 19$.'],
        sampleAnswer: 'Tại $x = -2$, ta có $P(-2) = 2\\cdot(-2)^2 - 3\\cdot(-2) + 5 = 2\\cdot 4 + 6 + 5 = 19$.'
      }
    },
    {
      stepTitle: '2. Cộng – Trừ – Nhân – Chia Đa thức một biến',
      stepType: 'derivation',
      quickIntuition:
        'Cộng/trừ đa thức giống xếp hàng thẳng cột theo từng bậc $x^3, x^2, x$; nhân đa thức dùng phân phối từng hạng tử; chia đa thức một biến tương tự phép chia số tự nhiên đặt cột dọc!',
      stepByStepNotes: [
        'Bước 1 (Cộng/Trừ): Khi tính $A(x) - B(x)$, đặt $B(x)$ trong ngoặc rồi đổi dấu TẤT CẢ hạng tử của $B(x)$.',
        'Bước 2 (Nhân): Lấy từng hạng tử đa thức này nhân với từng hạng tử đa thức kia rồi thu gọn.',
        'Bước 3 (Chia): Sắp xếp cả số bị chia và số chia giảm dần theo $x$; chia hạng tử bậc cao nhất ở mỗi lượt đến khi bậc số dư nhỏ hơn bậc số chia.'
      ],
      conceptSection:
        '• **Phép nhân**: $(A + B)(C + D) = AC + AD + BC + BD$.\n• **Phép chia có dư**: $A(x) = B(x)\\cdot Q(x) + R(x)$ với $\\text{bậc } R(x) < \\text{bậc } B(x)$ (hoặc $R(x) = 0$ là chia hết).',
      formulaSection: {
        primaryFormula: 'A(x) = B(x) \\cdot Q(x) + R(x) \\quad (\\text{bậc } R < \\text{bậc } B)',
        secondaryFormulas: ['a x^m \\cdot b x^n = (a\\cdot b) x^{m+n}, \\qquad (x + a)(x + b) = x^2 + (a+b)x + ab'],
        variablesNote: '• Khi đặt tính chia, chừa chỗ trống cho các bậc bị khuyết (hệ số $0$) để không bị lệch cột!'
      },
      deepDiveSection:
        '• **Lỗi hay gặp**: Khi trừ kết quả trong phép chia đa thức theo cột dọc, học sinh hay quên đổi dấu hạng tử thứ hai dẫn đến sai dấu phần dư.',
      teacherExplanation: 'Khi chia đa thức đặt tính dọc, luôn viết nháp phép trừ sang bên cạnh để chắc chắn không nhầm dấu!',
      workedExample: {
        problem: 'Thực hiện phép chia $(2x^2 + 5x - 3) : (x + 3)$.',
        steps: [
          'Lượt 1: $2x^2 : x = 2x$. Nhân ngược $2x(x + 3) = 2x^2 + 6x$. Lấy $(2x^2 + 5x) - (2x^2 + 6x) = -x$.',
          'Hạ $-3$ được $-x - 3$. Lượt 2: $(-x) : x = -1$. Nhân ngược $-1(x + 3) = -x - 3$, trừ đi còn dư $0$.'
        ],
        answer: 'Thương $2x - 1$, dư $0$ (chia hết).'
      },
      keyTakeaway: 'Nhân phân phối từng cặp hạng tử; chia đặt cột dọc đến khi bậc dư nhỏ hơn bậc số chia.',
      miniQuiz: [
        {
          id: 'm7b3-s2-q1',
          question: 'Tích $(x - 2)(x + 5)$ rút gọn bằng:',
          options: ['A. $x^2 + 3x - 10$', 'B. $x^2 - 3x - 10$', 'C. $x^2 + 7x - 10$', 'D. $x^2 - 10$'],
          correctIndex: 0,
          explanation: '$x^2 + 5x - 2x - 10 = x^2 + 3x - 10$.'
        },
        {
          id: 'm7b3-s2-q2',
          question: 'Cho $P(x) = 3x^2 - x + 4$ và $Q(x) = x^2 - 2x + 1$. Khi đó $P(x) - Q(x)$ là:',
          options: ['A. $2x^2 - 3x + 3$', 'B. $2x^2 + x + 3$', 'C. $4x^2 - 3x + 5$', 'D. $2x^2 + x + 5$'],
          correctIndex: 1,
          explanation: '$(3-1)x^2 + (-1 - (-2))x + (4 - 1) = 2x^2 + x + 3$.'
        }
      ],
      miniEssay: {
        id: 'm7b3-s2-e1',
        question: 'Tìm $a$ để đa thức $x^2 - 5x + a$ chia hết cho $x - 2$.',
        hint: 'Đặt chia $(x^2 - 5x + a) : (x - 2)$ tìm dư theo $a$, rồi cho dư $= 0$.',
        rubricChecklist: ['Chia được thương $x - 3$ và số dư $a - 6$.', 'Cho $a - 6 = 0 \\implies a = 6$.'],
        sampleAnswer: 'Đặt chia $x^2 - 5x + a$ cho $x - 2$: được thương $x - 3$ và dư $a - 6$. Để chia hết thì $a - 6 = 0 \\implies a = 6$.'
      }
    },
    {
      stepTitle: '3. Nghiệm của Đa thức một biến',
      stepType: 'example',
      quickIntuition:
        'Số $x = a$ là **nghiệm** của đa thức $P(x)$ nếu khi thay $x = a$ vào thì đa thức "bị triệt tiêu" về đúng số $0$: $P(a) = 0$. Trên đồ thị, nghiệm chính là giao điểm với trục hoành $Ox$!',
      stepByStepNotes: [
        'Bước 1 (Kiểm tra nghiệm): Tính $P(a)$; nếu $P(a) = 0$ thì $a$ là nghiệm, nếu $P(a) \\neq 0$ thì không.',
        'Bước 2 (Tìm nghiệm bậc nhất $ax + b = 0$): Chuyển $b$ sang vế phải $\\implies x = -\\frac{b}{a}$.',
        'Bước 3 (Đa thức tích): $A(x)\\cdot B(x) = 0 \\iff A(x) = 0$ hoặc $B(x) = 0$.'
      ],
      conceptSection:
        '• **Số nghiệm tối đa**: Đa thức khác $0$ bậc $n$ có **nhiều nhất $n$ nghiệm**.\n• **Đa thức vô nghiệm**: Ví dụ $P(x) = x^2 + 1 \\ge 1 > 0$ với mọi $x \\in \\mathbb{R}$ nên không có nghiệm thực.',
      formulaSection: {
        primaryFormula: 'x = a \\text{ là nghiệm của } P(x) \\iff P(a) = 0',
        secondaryFormulas: ['ax + b = 0 \\ (a \\neq 0) \\implies x = -\\frac{b}{a}'],
        variablesNote: '• Mẹo nhanh: Nếu tổng các hệ số $P(1) = 0$ thì $x = 1$ chắc chắn là một nghiệm của $P(x)$!'
      },
      deepDiveSection:
        '• **Lỗi hay gặp**: Gặp $x^2 - 9 = 0$ chỉ ghi $x = 3$ mà quên $x = -3$, hoặc tưởng $x^2 + 4 = 0$ có nghiệm $x = -2$.',
      teacherExplanation: 'Hễ thấy $x^2 + \\text{số dương}$ thì chắc chắn đa thức đó luôn dương và VÔ NGHIỆM!',
      workedExample: {
        problem: 'Tìm tất cả các nghiệm của đa thức $M(x) = (2x - 6)(x^2 - 16)$.',
        steps: [
          'Cho $M(x) = 0 \\implies 2x - 6 = 0$ hoặc $x^2 - 16 = 0$.',
          '$2x - 6 = 0 \\implies x = 3$; $x^2 = 16 \\implies x = 4$ hoặc $x = -4$.'
        ],
        answer: 'Tập nghiệm là $\\{-4; 3; 4\\}$.'
      },
      keyTakeaway: 'Thay $x = a$ thấy $P(a) = 0$ thì $a$ là nghiệm; đa thức dạng $x^2 + c$ ($c > 0$) luôn vô nghiệm.',
      miniQuiz: [
        {
          id: 'm7b3-s3-q1',
          question: 'Nghiệm của đa thức $P(x) = 3x + 12$ là:',
          options: ['A. $x = 4$', 'B. $x = -4$', 'C. $x = -9$', 'D. $x = 9$'],
          correctIndex: 1,
          explanation: '$3x + 12 = 0 \\implies 3x = -12 \\implies x = -4$.'
        },
        {
          id: 'm7b3-s3-q2',
          question: 'Đa thức nào sau đây KHÔNG có nghiệm thực?',
          options: ['A. $x^2 - 1$', 'B. $2x - 6$', 'C. $x^2 + 9$', 'D. $x(x - 1)$'],
          correctIndex: 2,
          explanation: 'Vì $x^2 \\ge 0$ với mọi $x$, suy ra $x^2 + 9 \\ge 9 > 0$ không thể bằng $0$.'
        }
      ],
      miniEssay: {
        id: 'm7b3-s3-e1',
        question: 'Chứng tỏ rằng $x = -1$ là nghiệm của $P(x) = x^3 + 3x^2 - 2x - 4$.',
        hint: 'Tính giá trị $P(-1)$ rồi so sánh với $0$.',
        rubricChecklist: ['Tính đúng $P(-1) = (-1)^3 + 3(-1)^2 - 2(-1) - 4$.', 'Kết luận $P(-1) = 0$ nên $-1$ là nghiệm.'],
        sampleAnswer: 'Ta có $P(-1) = (-1)^3 + 3(-1)^2 - 2(-1) - 4 = -1 + 3 + 2 - 4 = 0$. Vậy $x = -1$ là một nghiệm của $P(x)$.'
      }
    }
  ],

  'math-7-b4': [
    {
      stepTitle: '1. Góc ở vị trí đặc biệt & Cặp góc So le trong – Đồng vị ($a // b$)',
      stepType: 'concept',
      quickIntuition:
        'Khi một đường thẳng $c$ cắt hai đường thẳng song song $a // b$, các góc tạo thành khớp nhau như đúc khuôn: **so le trong** (hình chữ Z) bằng nhau, **đồng vị** (hình chữ F) bằng nhau, còn **trong cùng phía** (hình chữ U) bù nhau ($180^\\circ$). Hãy kéo cát tuyến trên bảng 2D bên dưới!',
      stepByStepNotes: [
        'Bước 1: Nhận diện cặp góc kề bù (tổng $180^\\circ$) và cặp góc đối đỉnh (bằng nhau).',
        'Bước 2: Nhìn hình chữ Z để tìm góc **so le trong**, nhìn hình chữ F để tìm góc **đồng vị**.',
        'Bước 3: Nếu hai đường song song $a // b$, từ $1$ góc biết số đo ta tính ngay được cả $7$ góc còn lại!'
      ],
      conceptSection:
        '• **Góc đối đỉnh**: Hai cạnh tia này là tia đối hai cạnh tia kia $\\implies$ luôn bằng nhau.\n• **Dấu hiệu nhận biết $a // b$**: Chỉ cần có MỘT cặp góc so le trong bằng nhau, HOẶC một cặp đồng vị bằng nhau, HOẶC cặp trong cùng phía có tổng $180^\\circ$.',
      formulaSection: {
        primaryFormula: 'a // b \\iff \\widehat{A_{\\text{so le}}} = \\widehat{B_{\\text{so le}}} \\iff \\widehat{A_{\\text{đồng vị}}} = \\widehat{B_{\\text{đồng vị}}}',
        secondaryFormulas: ['\\widehat{A_{\\text{trong}}} + \\widehat{B_{\\text{trong}}} = 180^\\circ \\quad (\\text{trong cùng phía})'],
        variablesNote: '• Hãy bật bảng vẽ **Song song $a // b$** bên dưới và kéo góc cắt để xem $8$ góc tự động đổi màu và cập nhật số đo!'
      },
      deepDiveSection:
        '• **Lỗi hay gặp**: Nhầm "hai góc trong cùng phía bằng nhau" — SAI! Trong cùng phía khi $a // b$ có tổng bằng $180^\\circ$ (bù nhau), chỉ bằng nhau khi cả hai đều là $90^\\circ$.',
      teacherExplanation: 'Nhớ mẹo chữ cái: **Z** là So le trong, **F** là Đồng vị, **U** là Trong cùng phía bù nhau!',
      workedExample: {
        problem: 'Cho $a // b$ bị cắt bởi đường thẳng $c$ tại $A$ và $B$, biết góc $\\widehat{A_1} = 65^\\circ$. Tính góc so le trong và góc trong cùng phía với $\\widehat{A_1}$.',
        steps: [
          'Vì $a // b$, góc so le trong với $\\widehat{A_1}$ bằng chính $\\widehat{A_1} = 65^\\circ$.',
          'Góc trong cùng phía với $\\widehat{A_1}$ bù với nó nên bằng $180^\\circ - 65^\\circ = 115^\\circ$.'
        ],
        answer: '$65^\\circ$ và $115^\\circ$.'
      },
      keyTakeaway: 'Song song $a // b \\iff$ so le trong bằng nhau (Z) $\\iff$ đồng vị bằng nhau (F) $\\iff$ trong cùng phía tổng $180^\\circ$ (U).',
      miniQuiz: [
        {
          id: 'm7b4-s1-q1',
          question: 'Hai góc kề bù có tổng số đo bằng:',
          options: ['A. $90^\\circ$', 'B. $180^\\circ$', 'C. $360^\\circ$', 'D. $100^\\circ$'],
          correctIndex: 1,
          explanation: 'Hai góc vừa kề nhau vừa có hai cạnh ngoài là tia đối tạo góc bẹt $180^\\circ$.'
        },
        {
          id: 'm7b4-s1-q2',
          question: 'Nếu $a // b$ và một cặp góc trong cùng phía có một góc bằng $55^\\circ$ thì góc còn lại bằng:',
          options: ['A. $55^\\circ$', 'B. $35^\\circ$', 'C. $125^\\circ$', 'D. $135^\\circ$'],
          correctIndex: 2,
          explanation: 'Hai góc trong cùng phía bù nhau: $180^\\circ - 55^\\circ = 125^\\circ$.'
        }
      ],
      miniEssay: {
        id: 'm7b4-s1-e1',
        question: 'Cho hai đường thẳng $xx\'$ và $yy\'$ cắt nhau tại $O$, biết $\\widehat{xOy} = 42^\\circ$. Tính số đo $\\widehat{x\'Oy\'}$ và $\\widehat{xOy\'}$.',
        hint: '$\\widehat{x\'Oy\'}$ đối đỉnh với $\\widehat{xOy}$, còn $\\widehat{xOy\'}$ kề bù với $\\widehat{xOy}$.',
        rubricChecklist: ['Nêu $\\widehat{x\'Oy\'} = 42^\\circ$ (đối đỉnh).', 'Nêu $\\widehat{xOy\'} = 180^\\circ - 42^\\circ = 138^\\circ$ (kề bù).'],
        sampleAnswer: 'Ta có $\\widehat{x\'Oy\'} = \\widehat{xOy} = 42^\\circ$ (hai góc đối đỉnh). Vì $\\widehat{xOy\'}$ và $\\widehat{xOy}$ kề bù nên $\\widehat{xOy\'} = 180^\\circ - 42^\\circ = 138^\\circ$.'
      }
    },
    {
      stepTitle: '2. Tiên đề Euclid, Từ Vuông góc đến Song song & Tổng 3 góc Tam giác',
      stepType: 'derivation',
      quickIntuition:
        'Qua một điểm nằm ngoài đường thẳng $a$, chỉ có **duy nhất** một đường thẳng song song với $a$ (Tiên đề Euclid). Từ đó suy ra bí mật nổi tiếng: tổng 3 góc trong mọi tam giác phẳng luôn bằng $180^\\circ$!',
      stepByStepNotes: [
        'Bước 1: Hai đường cùng vuông góc với đường thứ ba ($a \\perp c, b \\perp c$) thì song song với nhau ($a // b$).',
        'Bước 2: Hai đường cùng song song với đường thứ ba thì song song với nhau.',
        'Bước 3: Trong tam giác $ABC$, vẽ $xy // BC$ qua $A$ sẽ thấy ngay $\\widehat{A} + \\widehat{B} + \\widehat{C} = 180^\\circ$.'
      ],
      conceptSection:
        '• **Tiên đề Euclid**: Qua điểm $M \\notin a$, chỉ có MỘT đường thẳng đi qua $M$ và song song với $a$.\n• **Góc ngoài tam giác**: Góc ngoài tại một đỉnh bằng **tổng hai góc trong không kề với nó**.',
      formulaSection: {
        primaryFormula: '\\widehat{A} + \\widehat{B} + \\widehat{C} = 180^\\circ',
        secondaryFormulas: ['\\begin{cases} a \\perp c \\\\ b \\perp c \\end{cases} \\implies a // b, \\qquad \\widehat{\\text{ngoài tại } C} = \\widehat{A} + \\widehat{B}'],
        variablesNote: '• Trong tam giác vuông tại $A$, hai góc nhọn phụ nhau: $\\widehat{B} + \\widehat{C} = 90^\\circ$.'
      },
      deepDiveSection:
        '• **Liên hệ thực tế**: Các song cửa sổ cùng vuông góc với khung ngang dưới thì tự động song song đều tăm tắp với nhau!',
      teacherExplanation: 'Nhờ Tiên đề Euclid ta chứng minh được tổng 3 góc mọi tam giác luôn tròn $180^\\circ$!',
      workedExample: {
        problem: 'Cho $\\triangle ABC$ có $\\widehat{A} = 50^\\circ, \\widehat{B} = 70^\\circ$. Tính $\\widehat{C}$ và góc ngoài tại đỉnh $C$.',
        steps: [
          '$\\widehat{C} = 180^\\circ - (50^\\circ + 70^\\circ) = 60^\\circ$.',
          'Góc ngoài tại $C$ bằng $\\widehat{A} + \\widehat{B} = 50^\\circ + 70^\\circ = 120^\\circ$ (hoặc $180^\\circ - 60^\\circ$).'
        ],
        answer: '$\\widehat{C} = 60^\\circ$, góc ngoài tại $C$ bằng $120^\\circ$.'
      },
      keyTakeaway: 'Tổng 3 góc tam giác $= 180^\\circ$; hai đường cùng vuông góc đường thứ ba thì song song.',
      miniQuiz: [
        {
          id: 'm7b4-s2-q1',
          question: 'Tam giác vuông có một góc nhọn bằng $34^\\circ$. Góc nhọn còn lại bằng:',
          options: ['A. $56^\\circ$', 'B. $146^\\circ$', 'C. $66^\\circ$', 'D. $46^\\circ$'],
          correctIndex: 0,
          explanation: '$90^\\circ - 34^\\circ = 56^\\circ$.'
        },
        {
          id: 'm7b4-s2-q2',
          question: 'Cho ba đường thẳng phân biệt $a, b, c$ thỏa $a // b$ và $c \\perp a$. Quan hệ giữa $c$ và $b$ là:',
          options: ['A. $c // b$', 'B. $c \\perp b$', 'C. $c$ trùng $b$', 'D. Không kết luận được'],
          correctIndex: 1,
          explanation: 'Đường thẳng vuông góc với một trong hai đường song song thì cũng vuông góc với đường còn lại.'
        }
      ],
      miniEssay: {
        id: 'm7b4-s2-e1',
        question: 'Tam giác $ABC$ có $\\widehat{A} = 40^\\circ$ và $\\widehat{B} = 2\\widehat{C}$. Tính số đo các góc $B$ và $C$.',
        hint: '$\\widehat{B} + \\widehat{C} = 180^\\circ - 40^\\circ = 140^\\circ$, thay $\\widehat{B} = 2\\widehat{C}$.',
        rubricChecklist: ['Tính $\\widehat{B} + \\widehat{C} = 140^\\circ$.', 'Giải ra $3\\widehat{C} = 140^\\circ$ hoặc chia 3 phần ra $\\widehat{C} = \\frac{140^\\circ}{3}, \\widehat{B} = \\frac{280^\\circ}{3}$.'],
        sampleAnswer: 'Ta có $\\widehat{B} + \\widehat{C} = 180^\\circ - 40^\\circ = 140^\\circ$. Vì $\\widehat{B} = 2\\widehat{C}$ nên $3\\widehat{C} = 140^\\circ \\implies \\widehat{C} = \\frac{140^\\circ}{3} \\approx 46{,}67^\\circ$ và $\\widehat{B} = \\frac{280^\\circ}{3} \\approx 93{,}33^\\circ$.'
      }
    },
    {
      stepTitle: '3. Hai Tam giác bằng nhau & Tam giác cân trên Bảng vẽ 2D',
      stepType: 'example',
      quickIntuition:
        'Hai tam giác bằng nhau là hai "bản sao" đặt khít lên nhau từng đỉnh, từng cạnh, từng góc. Còn **tam giác cân** giống chiếc mái nhà đối xứng: hai cạnh bên bằng nhau và hai góc ở đáy bằng nhau!',
      stepByStepNotes: [
        'Bước 1: Đọc kỹ thứ tự đỉnh tương ứng khi viết $\\triangle ABC = \\triangle DEF$ ($A \\leftrightarrow D, B \\leftrightarrow E, C \\leftrightarrow F$).',
        'Bước 2: Chọn 1 trong 3 trường hợp: c.c.c, c.g.c (góc xen giữa hai cạnh), hoặc g.c.g (cạnh xen giữa hai góc).',
        'Bước 3: Bấm nút **Δ Cân** trên bảng 2D bên dưới, kéo đỉnh $A$ hoặc đáy $BC$ để kiểm chứng góc ở đáy luôn bằng nhau!'
      ],
      conceptSection:
        '• **Tam giác cân tại $A$**: $AB = AC \\iff \\widehat{B} = \\widehat{C}$.\n• **Tam giác đều**: $3$ cạnh bằng nhau $\\iff 3$ góc cùng bằng $60^\\circ$.',
      formulaSection: {
        primaryFormula: '\\triangle ABC \\text{ cân tại } A \\iff AB = AC \\iff \\widehat{B} = \\widehat{C}',
        secondaryFormulas: ['\\widehat{A} = 180^\\circ - 2\\widehat{B}, \\qquad \\widehat{B} = \\frac{180^\\circ - \\widehat{A}}{2}'],
        variablesNote: '• Tam giác cân có 1 góc bằng $60^\\circ$ tự động trở thành **tam giác đều**!'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Trường hợp $c.g.c$ bắt buộc góc phải **xen giữa** hai cạnh! Hai tam giác có 2 cạnh và 1 góc không xen giữa bằng nhau (c.c.g) KHÔNG chắc bằng nhau.',
      teacherExplanation: 'Khi viết kí hiệu bằng nhau $\\triangle ABC = \\triangle MNP$, kiểm tra ngay đỉnh 1 khớp đỉnh 1, đỉnh 2 khớp đỉnh 2!',
      workedExample: {
        problem: 'Cho $\\triangle ABC$ cân tại $A$ có $\\widehat{A} = 50^\\circ$. Tính $\\widehat{B}$ và $\\widehat{C}$.',
        steps: [
          'Vì $\\triangle ABC$ cân tại $A$ nên $\\widehat{B} = \\widehat{C}$.',
          'Ta có $\\widehat{B} = \\widehat{C} = \\frac{180^\\circ - 50^\\circ}{2} = \\frac{130^\\circ}{2} = 65^\\circ$.'
        ],
        answer: '$\\widehat{B} = \\widehat{C} = 65^\\circ$.'
      },
      keyTakeaway: 'Tam giác cân có 2 cạnh bên bằng nhau và 2 góc đáy bằng nhau; c.g.c cần góc xen giữa.',
      miniQuiz: [
        {
          id: 'm7b4-s3-q1',
          question: 'Cho $\\triangle ABC$ cân tại $B$ biết $\\widehat{A} = 70^\\circ$. Số đo góc ở đỉnh $\\widehat{B}$ là:',
          options: ['A. $70^\\circ$', 'B. $55^\\circ$', 'C. $40^\\circ$', 'D. $110^\\circ$'],
          correctIndex: 2,
          explanation: 'Cân tại $B$ nên $\\widehat{A} = \\widehat{C} = 70^\\circ \\implies \\widehat{B} = 180^\\circ - 140^\\circ = 40^\\circ$.'
        },
        {
          id: 'm7b4-s3-q2',
          question: 'Cho $\\triangle MNP = \\triangle HIK$, biết $MN = 4\\text{ cm}, MP = 6\\text{ cm}, \\widehat{I} = 50^\\circ$. Độ dài $HK$ và góc $\\widehat{N}$ là:',
          options: ['A. $HK = 4\\text{ cm}, \\widehat{N} = 50^\\circ$', 'B. $HK = 6\\text{ cm}, \\widehat{N} = 50^\\circ$', 'C. $HK = 6\\text{ cm}, \\widehat{N} = 60^\\circ$', 'D. $HK = 4\\text{ cm}, \\widehat{N} = 70^\\circ$'],
          correctIndex: 1,
          explanation: 'Theo đúng thứ tự đỉnh: $HK = MP = 6\\text{ cm}$ và $\\widehat{N} = \\widehat{I} = 50^\\circ$.'
        }
      ],
      miniEssay: {
        id: 'm7b4-s3-e1',
        question: 'Cho $\\triangle ABC$ cân tại $A$. Gọi $M$ là trung điểm $BC$. Chứng minh $\\triangle ABM = \\triangle ACM$ và $AM \\perp BC$.',
        hint: 'Xét hai tam giác có $AB = AC$, $MB = MC$, $AM$ chung (c.c.c).',
        rubricChecklist: ['Chứng minh $\\triangle ABM = \\triangle ACM$ (c.c.c).', 'Suy ra $\\widehat{AMB} = \\widehat{AMC}$ mà kề bù $\\implies 90^\\circ \\implies AM \\perp BC$.'],
        sampleAnswer: 'Xét $\\triangle ABM$ và $\\triangle ACM$ có: $AB = AC$ (cân tại $A$), $BM = CM$ ($M$ trung điểm), $AM$ chung. Vậy $\\triangle ABM = \\triangle ACM$ (c.c.c). Suy ra $\\widehat{AMB} = \\widehat{AMC}$, lại là hai góc kề bù nên $\\widehat{AMB} = \\widehat{AMC} = 90^\\circ \\implies AM \\perp BC$.'
      }
    }
  ],

  'math-7-b5': [
    {
      stepTitle: '1. Quan hệ Góc–Cạnh đối diện & Bất đẳng thức Tam giác',
      stepType: 'concept',
      quickIntuition:
        'Trong cùng một tam giác, miệng mở càng rộng (góc càng lớn) thì cây gậy chống đối diện càng dài (cạnh đối diện càng lớn)! Đồng thời, đi thẳng từ $B$ tới $C$ bao giờ cũng ngắn hơn đi vòng qua $A$: $AB + AC > BC$.',
      stepByStepNotes: [
        'Bước 1: Đọc góc đối diện với từng cạnh: đối diện cạnh $BC$ là $\\widehat{A}$, đối diện $AC$ là $\\widehat{B}$, đối diện $AB$ là $\\widehat{C}$.',
        'Bước 2: So sánh 3 cạnh để suy ra thứ tự 3 góc và ngược lại.',
        'Bước 3: Muốn kiểm tra 3 đoạn $a, b, c$ có dựng được tam giác không, chỉ cần lấy **2 cạnh nhỏ cộng lại so với cạnh lớn nhất**!'
      ],
      conceptSection:
        '• **Góc & Cạnh đối diện**: $AC > AB \\iff \\widehat{B} > \\widehat{C}$.\n• **Đường vuông góc & Đường xiên**: Từ điểm $A$ ngoài đường thẳng $d$, đường vuông góc $AH$ luôn **ngắn nhất** so với mọi đường xiên $AM$.\n• **Bất đẳng thức tam giác**: $|b - c| < a < b + c$.',
      formulaSection: {
        primaryFormula: '|b - c| < a < b + c',
        secondaryFormulas: ['BC > AC > AB \\iff \\widehat{A} > \\widehat{B} > \\widehat{C}'],
        variablesNote: '• Hãy mở bảng vẽ **4 Đường $\\Delta$** bên dưới và kéo đỉnh $A$ để quan sát cạnh lớn nhất luôn đối diện góc lớn nhất!'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Gặp bài "Tam giác cân có 2 cạnh là $3\\text{ cm}$ và $7\\text{ cm}$, tính chu vi": không thể chọn cạnh bên là $3\\text{ cm}$ vì $3 + 3 = 6 < 7$ (vi phạm bất đẳng thức tam giác!). Vậy cạnh bên bắt buộc là $7\\text{ cm}$.',
      teacherExplanation: 'Kiểm tra tam giác nhanh nhất: cộng hai số nhỏ nhất lại, phải LỚN HƠN HẲN số lớn nhất!',
      workedExample: {
        problem: 'Bộ ba đoạn thẳng nào tạo được tam giác: (1) $3; 4; 7$ cm hay (2) $5; 6; 9$ cm?',
        steps: [
          'Với (1): $3 + 4 = 7$ (bằng cạnh lớn nhất, không lớn hơn) $\\implies$ KHÔNG tạo được tam giác.',
          'Với (2): $5 + 6 = 11 > 9 \\implies$ TẠO ĐƯỢC tam giác.'
        ],
        answer: 'Bộ $(5\\text{ cm}; 6\\text{ cm}; 9\\text{ cm})$.'
      },
      keyTakeaway: 'Góc lớn hơn $\\iff$ cạnh đối diện lớn hơn; tổng 2 cạnh bất kì phải lớn hơn hẳn cạnh thứ 3.',
      miniQuiz: [
        {
          id: 'm7b5-s1-q1',
          question: 'Tam giác $ABC$ có $AB = 5\\text{ cm}, BC = 8\\text{ cm}, AC = 6\\text{ cm}$. So sánh đúng ba góc là:',
          options: ['A. $\\widehat{A} > \\widehat{B} > \\widehat{C}$', 'B. $\\widehat{C} > \\widehat{B} > \\widehat{A}$', 'C. $\\widehat{A} > \\widehat{C} > \\widehat{B}$', 'D. $\\widehat{B} > \\widehat{A} > \\widehat{C}$'],
          correctIndex: 0,
          explanation: 'Vì $BC (8) > AC (6) > AB (5)$ nên các góc đối diện tương ứng $\\widehat{A} > \\widehat{B} > \\widehat{C}$.'
        },
        {
          id: 'm7b5-s1-q2',
          question: 'Tam giác có độ dài hai cạnh là $4\\text{ cm}$ và $9\\text{ cm}$. Cạnh thứ ba có thể bằng:',
          options: ['A. $4\\text{ cm}$', 'B. $5\\text{ cm}$', 'C. $10\\text{ cm}$', 'D. $13\\text{ cm}$'],
          correctIndex: 2,
          explanation: '$9 - 4 < c < 9 + 4 \\implies 5 < c < 13$, chỉ có $10\\text{ cm}$ thỏa mãn.'
        }
      ],
      miniEssay: {
        id: 'm7b5-s1-e1',
        question: 'Một tam giác cân có độ dài hai cạnh là $4\\text{ cm}$ và $9\\text{ cm}$. Tính chu vi tam giác đó.',
        hint: 'Xét hai trường hợp cạnh đáy là $4$ hoặc $9$ rồi kiểm tra bất đẳng thức tam giác.',
        rubricChecklist: ['Loại trường hợp $4; 4; 9$ vì $4 + 4 < 9$.', 'Nhận $9; 9; 4$ và tính chu vi $22\\text{ cm}$.'],
        sampleAnswer: 'Nếu 3 cạnh là $4; 4; 9$ thì $4 + 4 = 8 < 9$ (vô lí). Do đó ba cạnh phải là $9\\text{ cm}, 9\\text{ cm}, 4\\text{ cm}$. Chu vi tam giác là $9 + 9 + 4 = 22\\text{ cm}$.'
      }
    },
    {
      stepTitle: '2. Đường Trung tuyến, Phân giác, Trung trực & Đường cao (4 Đường đồng quy)',
      stepType: 'derivation',
      quickIntuition:
        'Mỗi tam giác có $4$ bộ $3$ đường đặc biệt, và kì diệu là cả $3$ đường trong mỗi bộ đều đi qua **một điểm duy nhất (đồng quy)**: Trọng tâm $G$, Tâm nội tiếp $I$, Tâm ngoại tiếp $O$ và Trực tâm $H$!',
      stepByStepNotes: [
        'Bước 1 (**Trung tuyến** — nối đỉnh với trung điểm cạnh đối): đồng quy tại **Trọng tâm $G$**, chia mỗi trung tuyến theo tỉ lệ $GA = \\frac{2}{3}AM$.',
        'Bước 2 (**Phân giác** — chia đôi góc ở đỉnh): đồng quy tại $I$ **cách đều 3 cạnh**.',
        'Bước 3 (**Trung trực** — vuông góc tại trung điểm cạnh): đồng quy tại $O$ **cách đều 3 đỉnh**; (**Đường cao** — hạ vuông góc từ đỉnh): đồng quy tại **Trực tâm $H$**.'
      ],
      conceptSection:
        '• **Trọng tâm $G$**: Điểm cân bằng trọng lực của miếng bìa tam giác ($AG = 2GM$).\n• **Tâm đường tròn ngoại tiếp $O$**: Giao 3 đường trung trực ($OA = OB = OC$).\n• **Tâm đường tròn nội tiếp $I$**: Giao 3 đường phân giác (cách đều 3 cạnh $AB, BC, CA$).',
      formulaSection: {
        primaryFormula: 'GA = \\frac{2}{3}AM, \\quad GM = \\frac{1}{3}AM \\implies GA = 2GM',
        secondaryFormulas: ['OA = OB = OC \\text{ (Trung trực)}, \\qquad d(I, AB) = d(I, BC) = d(I, CA) \\text{ (Phân giác)}'],
        variablesNote: '• Hãy bật bảng **4 Đường $\\Delta$** bên dưới và chuyển đổi các lớp **Trọng tâm $G$**, **Trực tâm $H$** để quan sát trực tiếp!'
      },
      deepDiveSection:
        '• **Đặc biệt ở Tam giác cân $ABC$ tại $A$**: Đường trung tuyến, phân giác, đường cao xuất phát từ đỉnh $A$ và đường trung trực ứng với đáy $BC$ **trùng làm MỘT đường duy nhất**!',
      teacherExplanation: 'Mẹo nhớ khỏi nhầm: Trọng tâm $G$ thì tỉ lệ $\\frac{2}{3}$ từ ĐỈNH xuống; Trung trực cách đều 3 ĐỈNH; Phân giác cách đều 3 CẠNH!',
      workedExample: {
        problem: 'Cho $\\triangle ABC$ có trung tuyến $AM = 12\\text{ cm}$ và trọng tâm $G$. Tính độ dài $AG$ và $GM$.',
        steps: [
          'Theo tính chất trọng tâm, $AG = \\frac{2}{3} AM = \\frac{2}{3} \\cdot 12 = 8\\text{ cm}$.',
          '$GM = AM - AG = 12 - 8 = 4\\text{ cm}$.'
        ],
        answer: '$AG = 8\\text{ cm}, GM = 4\\text{ cm}$.'
      },
      keyTakeaway: 'Trọng tâm $G$ cách đỉnh $\\frac{2}{3}$ trung tuyến; Trung trực cách đều 3 đỉnh; Phân giác cách đều 3 cạnh.',
      miniQuiz: [
        {
          id: 'm7b5-s2-q1',
          question: 'Trong $\\triangle ABC$, $G$ là trọng tâm, $M$ là trung điểm $BC$. Biết $GM = 3\\text{ cm}$, độ dài $AM$ là:',
          options: ['A. $6\\text{ cm}$', 'B. $9\\text{ cm}$', 'C. $4{,}5\\text{ cm}$', 'D. $12\\text{ cm}$'],
          correctIndex: 1,
          explanation: '$GM = \\frac{1}{3} AM \\implies AM = 3 \\cdot 3 = 9\\text{ cm}$.'
        },
        {
          id: 'm7b5-s2-q2',
          question: 'Điểm cách đều ba đỉnh của một tam giác là giao điểm của ba đường nào?',
          options: ['A. Ba đường trung tuyến', 'B. Ba đường phân giác', 'C. Ba đường trung trực', 'D. Ba đường cao'],
          correctIndex: 2,
          explanation: 'Mọi điểm trên trung trực đoạn $AB$ đều cách đều $A, B$, nên giao 3 trung trực cách đều $A, B, C$.'
        }
      ],
      miniEssay: {
        id: 'm7b5-s2-e1',
        question: 'Trong tam giác vuông $ABC$ vuông tại $A$, trực tâm $H$ và tâm ngoại tiếp $O$ nằm ở đâu?',
        hint: 'Hai cạnh góc vuông $AB, AC$ tự đóng vai trò hai đường cao.',
        rubricChecklist: ['Nêu trực tâm $H \\equiv A$.', 'Nêu tâm ngoại tiếp $O$ là trung điểm cạnh huyền $BC$.'],
        sampleAnswer: 'Trong $\\triangle ABC$ vuông tại $A$: $AB \\perp AC$ nên $AB, AC$ chính là hai đường cao cắt nhau tại $A$, suy ra trực tâm $H \\equiv A$. Tâm ngoại tiếp $O$ (cách đều $A, B, C$) chính là trung điểm cạnh huyền $BC$.'
      }
    },
    {
      stepTitle: '3. Thực hành Dựng Trọng tâm, Đường cao & Khám phá trên Bảng 2D',
      stepType: 'example',
      quickIntuition:
        'Trên bảng mô phỏng 2D bên dưới, hãy thử kéo đỉnh $A$ từ tam giác nhọn sang tam giác tù: bạn sẽ thấy **Trọng tâm $G$** luôn ngoan ngoãn nằm bên trong, còn **Trực tâm $H$** lại nhảy ra ngoài tam giác tù!',
      stepByStepNotes: [
        'Bước 1: Chạm vào đỉnh $A$ trên bảng 2D và kéo sang trái/phải để biến tam giác thành nhọn, vuông hoặc tù.',
        'Bước 2: Quan sát tỉ số $AG / GM$ luôn giữ nguyên đúng bằng $2{,}00$ bất kể hình dạng tam giác thay đổi thế nào!',
        'Bước 3: Dùng công cụ **Kéo vẽ đoạn** đo kiểm khoảng cách từ tâm ngoại tiếp $O$ tới $3$ đỉnh $A, B, C$.'
      ],
      conceptSection:
        '• **Tam giác nhọn**: Trực tâm $H$ và tâm ngoại tiếp $O$ đều nằm bên TRONG tam giác.\n• **Tam giác tù**: Cả trực tâm $H$ và tâm ngoại tiếp $O$ đều nằm bên NGOÀI tam giác.\n• **Tam giác đều**: Cả $4$ điểm $G \\equiv I \\equiv O \\equiv H$ trùng khít tại một điểm!',
      formulaSection: {
        primaryFormula: '\\triangle ABC \\text{ đều} \\implies G \\equiv I \\equiv O \\equiv H',
        secondaryFormulas: ['\\triangle ABC \\text{ vuông tại } A \\implies H \\equiv A,\\quad O = \\text{trung điểm } BC'],
        variablesNote: '• Diện tích $\\triangle GBC = \\triangle GCA = \\triangle GAB = \\frac{1}{3} S_{ABC}$.'
      },
      deepDiveSection:
        '• **Ứng dụng hay**: Muốn cắt một tấm gỗ hình tam giác đều cân bằng trên mũi nhọn, chỉ cần treo đúng tại **Trọng tâm $G$**!',
      teacherExplanation: 'Kéo đỉnh $A$ trên bảng vẽ 2D ngay dưới để nhìn trực tâm $H$ chạy ra ngoài khi góc $A > 90^\\circ$!',
      workedExample: {
        problem: 'Cho $\\triangle ABC$ đều cạnh $6\\text{ cm}$, trung tuyến $AM \\approx 5{,}2\\text{ cm}$. Tính khoảng cách từ tâm $O$ tới đỉnh $A$.',
        steps: [
          'Vì $\\triangle ABC$ đều nên tâm ngoại tiếp $O$ trùng trọng tâm $G$.',
          '$OA = AG = \\frac{2}{3} AM \\approx \\frac{2}{3} \\cdot 5{,}2 \\approx 3{,}47\\text{ cm}$.'
        ],
        answer: '$\\approx 3{,}47\\text{ cm}$.'
      },
      keyTakeaway: 'Trọng tâm $G$ luôn ở trong tam giác; với tam giác đều thì cả $4$ tâm $G, I, O, H$ trùng nhau.',
      miniQuiz: [
        {
          id: 'm7b5-s3-q1',
          question: 'Khi tam giác $ABC$ là tam giác tù thì trực tâm $H$ nằm ở đâu?',
          options: ['A. Bên trong tam giác', 'B. Trên một cạnh', 'C. Bên ngoài tam giác', 'D. Trùng một đỉnh'],
          correctIndex: 2,
          explanation: 'Các đường cao hạ xuống phần kéo dài của cạnh cắt nhau ở ngoài tam giác tù.'
        },
        {
          id: 'm7b5-s3-q2',
          question: 'Loại tam giác nào có cả trọng tâm, trực tâm, tâm nội tiếp và tâm ngoại tiếp trùng nhau?',
          options: ['A. Tam giác vuông', 'B. Tam giác cân', 'C. Tam giác đều', 'D. Tam giác tù'],
          correctIndex: 2,
          explanation: 'Ở tam giác đều, tại mọi đỉnh đường trung tuyến đồng thời là đường cao, phân giác, trung trực.'
        }
      ],
      miniEssay: {
        id: 'm7b5-s3-e1',
        question: 'Cho $\\triangle ABC$ có diện tích $36\\text{ cm}^2$ và trọng tâm $G$. Tính diện tích $\\triangle GBC$.',
        hint: 'Đường cao từ $G$ xuống $BC$ bằng $\\frac{1}{3}$ đường cao từ $A$ xuống $BC$ vì $GM = \\frac{1}{3}AM$.',
        rubricChecklist: ['Chỉ ra tỉ số đường cao là $\\frac{1}{3}$.', 'Tính đúng $S_{GBC} = \\frac{1}{3} \\cdot 36 = 12\\text{ cm}^2$.'],
        sampleAnswer: 'Vì $GM = \\frac{1}{3} AM$ nên khoảng cách từ $G$ đến $BC$ bằng $\\frac{1}{3}$ khoảng cách từ $A$ đến $BC$, cùng chung đáy $BC$. Do đó $S_{GBC} = \\frac{1}{3} S_{ABC} = \\frac{36}{3} = 12\\text{ cm}^2$.'
      }
    }
  ],

  'math-7-b6': [
    {
      stepTitle: '1. Hình hộp chữ nhật & Hình lập phương: Yếu tố – Diện tích – Thể tích',
      stepType: 'concept',
      quickIntuition:
        'Hình hộp chữ nhật giống chiếc hộp giày ($6$ mặt chữ nhật, $8$ đỉnh, $12$ cạnh); khi cả $3$ kích thước dài – rộng – cao bằng nhau ta được Hình lập phương (viên xúc xắc)!',
      stepByStepNotes: [
        'Bước 1: Đếm nhanh: cả Hình hộp chữ nhật và Hình lập phương đều có $6$ mặt, $8$ đỉnh, $12$ cạnh, $4$ đường chéo.',
        'Bước 2: **Diện tích xung quanh** $= \\text{Chu vi đáy} \\times \\text{chiều cao} = 2(a + b)h$.',
        'Bước 3: **Thể tích** $= \\text{Diện tích đáy} \\times \\text{chiều cao} = a\\cdot b\\cdot h$.'
      ],
      conceptSection:
        '• **Hình hộp chữ nhật** ($a, b, h$): $6$ mặt đều là hình chữ nhật; $4$ cạnh bên song song và bằng $h$.\n• **Hình lập phương** (cạnh $a$): $6$ mặt đều là hình vuông cạnh $a$.',
      formulaSection: {
        primaryFormula: 'S_{xq} = 2(a + b)h, \\qquad V = a \\cdot b \\cdot h',
        secondaryFormulas: ['\\text{Lập phương cạnh } a: \\quad S_{xq} = 4a^2,\\quad S_{tp} = 6a^2,\\quad V = a^3'],
        variablesNote: '• $a, b$ là hai kích thước mặt đáy, $h$ là chiều cao (nhớ đổi cùng đơn vị đo trước khi tính!).'
      },
      deepDiveSection:
        '• **Cạm bẫy thực tế**: Khi sơn một bể cá KHÔNG CÓ NẮP hoặc quét vôi 4 bức tường và trần nhà, chỉ cộng **1 đáy** ($S_{xq} + S_{\\text{đáy}}$), đừng cộng cả 2 đáy!',
      teacherExplanation: 'Nhớ câu thần chú chung cho mọi hình hộp & lăng trụ đứng: "$S_{xq}$ bằng chu vi đáy nhân cao, $V$ bằng diện tích đáy nhân cao"!',
      workedExample: {
        problem: 'Một bể nước hình hộp chữ nhật dài $1{,}5\\text{ m}$, rộng $1{,}2\\text{ m}$, cao $0{,}8\\text{ m}$. Tính thể tích bể theo lít ($1\\text{ dm}^3 = 1\\text{ lít}$).',
        steps: [
          'Tính thể tích theo $\\text{m}^3$: $V = 1{,}5 \\cdot 1{,}2 \\cdot 0{,}8 = 1{,}44\\text{ m}^3$.',
          'Đổi đơn vị: $1\\text{ m}^3 = 1000\\text{ dm}^3 \\implies V = 1440\\text{ lít}$.'
        ],
        answer: '$1440\\text{ lít}$.'
      },
      keyTakeaway: 'Hình hộp/Lập phương có $6$ mặt, $8$ đỉnh, $12$ cạnh; $S_{xq} = C_{\\text{đáy}}\\cdot h$, $V = S_{\\text{đáy}}\\cdot h$.',
      miniQuiz: [
        {
          id: 'm7b6-s1-q1',
          question: 'Hình lập phương cạnh $4\\text{ cm}$ có diện tích toàn phần và thể tích là:',
          options: ['A. $64\\text{ cm}^2$ và $64\\text{ cm}^3$', 'B. $96\\text{ cm}^2$ và $64\\text{ cm}^3$', 'C. $96\\text{ cm}^2$ và $16\\text{ cm}^3$', 'D. $48\\text{ cm}^2$ và $64\\text{ cm}^3$'],
          correctIndex: 1,
          explanation: '$S_{tp} = 6 \\cdot 4^2 = 96\\text{ cm}^2$, $V = 4^3 = 64\\text{ cm}^3$.'
        },
        {
          id: 'm7b6-s1-q2',
          question: 'Một hình hộp chữ nhật có bao nhiêu cạnh?',
          options: ['A. $6$', 'B. $8$', 'C. $12$', 'D. $16$'],
          correctIndex: 2,
          explanation: 'Gồm $4$ cạnh đáy dưới, $4$ cạnh đáy trên và $4$ cạnh bên $\\implies 12$ cạnh.'
        }
      ],
      miniEssay: {
        id: 'm7b6-s1-e1',
        question: 'Một hộp đựng quà hình hộp chữ nhật (có nắp) kích thước $30\\text{ cm} \\times 20\\text{ cm} \\times 10\\text{ cm}$. Tính diện tích giấy cần dùng tối thiểu để bọc kín hộp.',
        hint: 'Tính diện tích toàn phần $S_{tp} = S_{xq} + 2S_{\\text{đáy}}$.',
        rubricChecklist: ['Tính $S_{xq} = 2(30+20)\\cdot 10 = 1000\\text{ cm}^2$.', 'Cộng $2\\cdot 30\\cdot 20 = 1200$ ra $2200\\text{ cm}^2$.'],
        sampleAnswer: 'Diện tích xung quanh: $S_{xq} = 2(30 + 20)\\cdot 10 = 1000\\text{ cm}^2$. Diện tích hai đáy: $2\\cdot 30\\cdot 20 = 1200\\text{ cm}^2$. Tổng diện tích giấy: $S_{tp} = 1000 + 1200 = 2200\\text{ cm}^2$.'
      }
    },
    {
      stepTitle: '2. Hình Lăng trụ đứng Tam giác & Lăng trụ đứng Tứ giác',
      stepType: 'derivation',
      quickIntuition:
        'Lăng trụ đứng tam giác giống chiếc lều cắm trại đặt đứng hoặc thỏi sô-cô-la lăng kính: có $2$ đáy song song bằng nhau, còn tất cả các mặt bên đều là **hình chữ nhật** đứng thẳng vuông góc với đáy!',
      stepByStepNotes: [
        'Bước 1: Xác định đúng mặt nào là **đáy** (hai mặt song song, có thể là tam giác hoặc tứ giác), không nhầm với mặt bên chữ nhật!',
        'Bước 2: Chu vi đáy $C_{\\text{đáy}}$ = tổng độ dài các cạnh của $1$ mặt đáy.',
        'Bước 3: Áp dụng cùng công thức tổng quát: $S_{xq} = C_{\\text{đáy}} \\cdot h$ và $V = S_{\\text{đáy}} \\cdot h$.'
      ],
      conceptSection:
        '• **Lăng trụ đứng tam giác**: $5$ mặt ($2$ đáy tam giác + $3$ mặt bên chữ nhật), $6$ đỉnh, $9$ cạnh.\n• **Lăng trụ đứng tứ giác**: $6$ mặt ($2$ đáy tứ giác + $4$ mặt bên chữ nhật), $8$ đỉnh, $12$ cạnh.',
      formulaSection: {
        primaryFormula: 'S_{xq} = C_{\\text{đáy}} \\cdot h, \\qquad V = S_{\\text{đáy}} \\cdot h',
        secondaryFormulas: ['\\text{Đáy tam giác vuông } a, b: \\quad S_{\\text{đáy}} = \\frac{1}{2}a\\cdot b'],
        variablesNote: '• Khi lăng trụ tam giác nằm ngang (như cái nêm), chiều cao $h$ chính là độ dài **cạnh bên** vuông góc với mặt tam giác!'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Học sinh thường nhầm mặt chữ nhật nằm dưới đất là "đáy", nhưng với lăng trụ tam giác thì $2$ mặt tam giác mới là $2$ đáy để tính $S_{\\text{đáy}}$!',
      teacherExplanation: 'Hai mặt song song giống hệt nhau (hình tam giác hoặc hình thang...) mới là ĐÁY của lăng trụ đứng!',
      workedExample: {
        problem: 'Cho lăng trụ đứng tam giác có đáy là tam giác vuông cạnh góc vuông $3\\text{ cm}, 4\\text{ cm}$, cạnh huyền $5\\text{ cm}$, chiều cao lăng trụ $h = 10\\text{ cm}$. Tính $S_{xq}$ và $V$.',
        steps: [
          'Chu vi đáy: $C_{\\text{đáy}} = 3 + 4 + 5 = 12\\text{ cm} \\implies S_{xq} = 12 \\cdot 10 = 120\\text{ cm}^2$.',
          'Diện tích đáy: $S_{\\text{đáy}} = \\frac{1}{2}\\cdot 3\\cdot 4 = 6\\text{ cm}^2 \\implies V = 6 \\cdot 10 = 60\\text{ cm}^3$.'
        ],
        answer: '$S_{xq} = 120\\text{ cm}^2$, $V = 60\\text{ cm}^3$.'
      },
      keyTakeaway: 'Lăng trụ đứng luôn có mặt bên là hình chữ nhật; $S_{xq} = C_{\\text{đáy}}\\cdot h$, $V = S_{\\text{đáy}}\\cdot h$.',
      miniQuiz: [
        {
          id: 'm7b6-s2-q1',
          question: 'Hình lăng trụ đứng tam giác có tổng số mặt, đỉnh, cạnh lần lượt là:',
          options: ['A. $5$ mặt, $6$ đỉnh, $9$ cạnh', 'B. $6$ mặt, $8$ đỉnh, $12$ cạnh', 'C. $4$ mặt, $4$ đỉnh, $6$ cạnh', 'D. $5$ mặt, $5$ đỉnh, $8$ cạnh'],
          correctIndex: 0,
          explanation: 'Gồm $2$ đáy tam giác + $3$ mặt bên ($5$ mặt); $3+3=6$ đỉnh; $3+3+3=9$ cạnh.'
        },
        {
          id: 'm7b6-s2-q2',
          question: 'Lăng trụ đứng có diện tích đáy $15\\text{ cm}^2$ và chiều cao $8\\text{ cm}$ có thể tích là:',
          options: ['A. $40\\text{ cm}^3$', 'B. $120\\text{ cm}^3$', 'C. $60\\text{ cm}^3$', 'D. $23\\text{ cm}^3$'],
          correctIndex: 1,
          explanation: '$V = S_{\\text{đáy}} \\cdot h = 15 \\cdot 8 = 120\\text{ cm}^3$.'
        }
      ],
      miniEssay: {
        id: 'm7b6-s2-e1',
        question: 'Một cái nêm gỗ hình lăng trụ đứng tam giác có đáy là tam giác vuông hai cạnh $6\\text{ cm}$ và $8\\text{ cm}$, chiều dài nêm là $15\\text{ cm}$. Tính thể tích gỗ của cái nêm.',
        hint: 'Đáy là tam giác vuông $6\\text{ cm} \\times 8\\text{ cm}$, chiều cao lăng trụ $h = 15\\text{ cm}$.',
        rubricChecklist: ['Tính $S_{\\text{đáy}} = \\frac{1}{2}\\cdot 6\\cdot 8 = 24\\text{ cm}^2$.', 'Tính $V = 24\\cdot 15 = 360\\text{ cm}^3$.'],
        sampleAnswer: 'Diện tích mặt đáy tam giác vuông: $S_{\\text{đáy}} = \\frac{1}{2}\\cdot 6\\cdot 8 = 24\\text{ cm}^2$. Thể tích cái nêm: $V = S_{\\text{đáy}}\\cdot h = 24\\cdot 15 = 360\\text{ cm}^3$.'
      }
    },
    {
      stepTitle: '3. Thực hành Khai triển 2D thành Khối hộp & Lăng trụ trên Mô phỏng',
      stepType: 'example',
      quickIntuition:
        'Cắt dọc các cạnh của một chiếc hộp giấy rồi trải phẳng ra bàn ta được **hình khai triển 2D**. Hãy xem lưới khai triển 2D bên dưới và chuyển qua tab 3D để kéo thanh **gập khối** trực tiếp!',
      stepByStepNotes: [
        'Bước 1: Quan sát lưới chữ thập $6$ ô vuông (khai triển lập phương) trên bảng 2D bên dưới.',
        'Bước 2: Kéo kích thước cạnh để thấy ngay diện tích toàn phần bằng tổng diện tích tất cả các mảnh trên lưới 2D.',
        'Bước 3: Chuyển sang chế độ 3D để xem lưới 2D từ từ gập vuông góc $90^\\circ$ thành khối hộp hoàn chỉnh!'
      ],
      conceptSection:
        '• **Ý nghĩa khai triển**: Diện tích toàn phần của khối 3D bằng CHÍNH XÁC tổng diện tích hình phẳng khai triển 2D.\n• Một hình lập phương có đúng **$11$ kiểu khai triển 2D** khác nhau (dạng chữ thập, dạng chữ T, dạng bậc thang...).',
      formulaSection: {
        primaryFormula: 'S_{\\text{toàn phần}} = S_{xq} + 2 S_{\\text{đáy}} = \\sum S_{\\text{mảnh 2D}}',
        secondaryFormulas: ['\\text{Hộp không nắp: } S = S_{xq} + S_{\\text{đáy}}'],
        variablesNote: '• Kiểm tra xem khi gập lại các mặt đối diện có bị chồng đè lên nhau không!'
      },
      deepDiveSection:
        '• **Bài tập tư duy không gian**: Lưới gồm $4$ hình vuông thẳng hàng kèm $2$ hình vuông ở CÙNG một bên thì KHÔNG gập được thành lập phương (vì 2 nắp đập vào cùng phía). Phải có 1 nắp bên trái và 1 nắp bên phải!',
      teacherExplanation: 'Nhìn lưới 2D trải phẳng chính là cách dễ hiểu nhất cho công thức $S_{\\text{toàn phần}}$!',
      workedExample: {
        problem: 'Một tấm bìa khai triển thành hình hộp lập phương có tổng diện tích cả $6$ ô vuông là $150\\text{ cm}^2$. Tính cạnh và thể tích hộp.',
        steps: [
          'Diện tích 1 mặt vuông: $a^2 = 150 : 6 = 25\\text{ cm}^2 \\implies a = 5\\text{ cm}$.',
          'Thể tích hộp khi gập lại: $V = 5^3 = 125\\text{ cm}^3$.'
        ],
        answer: 'Cạnh $5\\text{ cm}$, thể tích $125\\text{ cm}^3$.'
      },
      keyTakeaway: 'Khai triển 2D có tổng diện tích bằng $S_{tp}$; hai nắp đáy phải nằm hai phía dải mặt bên.',
      miniQuiz: [
        {
          id: 'm7b6-s3-q1',
          question: 'Mặt xung quanh khi trải phẳng của một hình lăng trụ đứng bất kỳ ghép lại tạo thành hình gì?',
          options: ['A. Hình tam giác', 'B. Một hình chữ nhật lớn chiều rộng $h$ và chiều dài $C_{\\text{đáy}}$', 'C. Hình tròn', 'D. Hình thang cân'],
          correctIndex: 1,
          explanation: 'Các mặt bên chữ nhật nối liên tiếp nhau tạo thành 1 dải chữ nhật kích thước $C_{\\text{đáy}} \\times h$.'
        },
        {
          id: 'm7b6-s3-q2',
          question: 'Để tạo thành hình lập phương, một dải gồm $4$ ô vuông liên tiếp cần thêm $2$ ô vuông nữa đặt ở vị trí nào?',
          options: ['A. Cùng một phía dải $4$ ô', 'B. Hai phía khác nhau của dải $4$ ô', 'C. Nối tiếp thành dải $6$ ô', 'D. Chỉ cần thêm $1$ ô'],
          correctIndex: 1,
          explanation: 'Một ô gập làm đáy trên, một ô gập làm đáy dưới nên phải nằm ở hai phía dải $4$ ô.'
        }
      ],
      miniEssay: {
        id: 'm7b6-s3-e1',
        question: 'Một hình hộp chữ nhật có đáy vuông cạnh $6\\text{ cm}$, chiều cao $10\\text{ cm}$. Tính diện tích bìa tối thiểu làm thành chiếc hộp không nắp.',
        hint: 'Hộp không nắp gồm $4$ mặt bên chữ nhật và $1$ mặt đáy vuông.',
        rubricChecklist: ['Tính $S_{xq} = 4\\cdot 6\\cdot 10 = 240\\text{ cm}^2$.', 'Cộng $1$ đáy $36\\text{ cm}^2$ ra $276\\text{ cm}^2$.'],
        sampleAnswer: 'Diện tích xung quanh: $S_{xq} = 4\\cdot 6\\cdot 10 = 240\\text{ cm}^2$. Diện tích đáy dưới: $6^2 = 36\\text{ cm}^2$. Tổng diện tích bìa hộp không nắp: $240 + 36 = 276\\text{ cm}^2$.'
      }
    }
  ],

  'math-7-b7': [
    {
      stepTitle: '1. Biểu đồ Hình quạt tròn: Đọc tỉ lệ % & Đổi sang Góc ở tâm',
      stepType: 'concept',
      quickIntuition:
        'Biểu đồ hình quạt tròn dùng cả hình tròn tượng trưng cho $100\\%$ (tương ứng $360^\\circ$). Mỗi $1\\%$ chiếm đúng $3{,}6^\\circ$ ở tâm!',
      stepByStepNotes: [
        'Bước 1: Cộng tất cả các tỉ lệ % trên các hình quạt để kiểm tra tổng phải đúng $100\\%$.',
        'Bước 2: Số lượng mỗi phần $= \\text{Tổng số} \\times \\text{Tỉ lệ \\%}$.',
        'Bước 3: Đổi sang góc vẽ: $\\alpha^\\circ = \\text{Tỉ lệ \\%} \\times 3{,}6^\\circ$.'
      ],
      conceptSection:
        '• **Công dụng**: Biểu diễn cơ cấu, tỉ trọng thành phần trong một tổng thể (ví dụ tỉ lệ học lực, chi tiêu ngân sách).\n• **So sánh trực quan**: Hình quạt càng rộng thì tỉ trọng càng lớn.',
      formulaSection: {
        primaryFormula: '\\text{Số lượng } A = N \\cdot p_A\\%, \\qquad \\alpha_A = p_A \\cdot 3{,}6^\\circ',
        secondaryFormulas: ['\\sum p_i = 100\\%, \\qquad \\sum \\alpha_i = 360^\\circ'],
        variablesNote: '• $N$ là tổng số lượng toàn bộ mẫu thống kê; $p_A$ là phần trăm của thành phần $A$.'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Không thể dùng biểu đồ quạt tròn nếu tổng các thành phần không cộng thành $100\\%$ hoặc một đối tượng được chọn nhiều phương án cùng lúc.',
      teacherExplanation: 'Nhớ nhanh: $25\\% = \\frac{1}{4}$ hình tròn ($90^\\circ$), $50\\% = \\frac{1}{2}$ hình tròn ($180^\\circ$), $10\\% = 36^\\circ$!',
      workedExample: {
        problem: 'Khảo sát $200$ học sinh khối 7 về môn thể thao yêu thích: Bóng đá $45\\%$, Cầu lông $25\\%$, Bơi lội $20\\%$, Cờ vua $10\\%$. Tính số học sinh thích Bóng đá và góc ở tâm của quạt Bóng đá.',
        steps: [
          'Số học sinh thích Bóng đá: $200 \\cdot 45\\% = 90$ (học sinh).',
          'Góc ở tâm quạt Bóng đá: $45 \\cdot 3{,}6^\\circ = 162^\\circ$.'
        ],
        answer: '$90$ học sinh; góc $162^\\circ$.'
      },
      keyTakeaway: 'Tổng quạt tròn $= 100\\% = 360^\\circ$; mỗi $1\\%$ ứng với $3{,}6^\\circ$.',
      miniQuiz: [
        {
          id: 'm7b7-s1-q1',
          question: 'Trên biểu đồ quạt tròn, thành phần chiếm $35\\%$ ứng với góc ở tâm bằng:',
          options: ['A. $105^\\circ$', 'B. $126^\\circ$', 'C. $140^\\circ$', 'D. $70^\\circ$'],
          correctIndex: 1,
          explanation: '$35 \\cdot 3{,}6^\\circ = 126^\\circ$.'
        },
        {
          id: 'm7b7-s1-q2',
          question: 'Khảo sát $160$ bạn, có $25\\%$ chọn đọc truyện tranh. Số bạn chọn đọc truyện tranh là:',
          options: ['A. $25$', 'B. $40$', 'C. $50$', 'D. $64$'],
          correctIndex: 1,
          explanation: '$160 \\cdot 25\\% = 160 : 4 = 40$ bạn.'
        }
      ],
      miniEssay: {
        id: 'm7b7-s1-e1',
        question: 'Chi tiêu tháng của một gia đình gồm: Ăn uống $40\\%$, Học tập $25\\%$, Tiết kiệm $20\\%$, Khác $x\\%$. Tìm $x$ và số tiền tiết kiệm nếu tổng thu nhập là $20\\text{ triệu đồng}$.',
        hint: '$x = 100 - (40 + 25 + 20)$.',
        rubricChecklist: ['Tính đúng $x = 15\\%$.', 'Tính số tiền tiết kiệm $20 \\cdot 20\\% = 4$ triệu đồng.'],
        sampleAnswer: 'Ta có $x = 100 - (40 + 25 + 20) = 15\\%$. Số tiền tiết kiệm hằng tháng là $20 \\cdot 20\\% = 4$ (triệu đồng).'
      }
    },
    {
      stepTitle: '2. Biểu đồ Đoạn thẳng & Phân tích Xu hướng theo Thời gian',
      stepType: 'derivation',
      quickIntuition:
        'Biểu đồ đoạn thẳng giống đường nhịp tim trên màn hình: dùng để nhìn cực nhanh sự **tăng, giảm hay giữ nguyên** của một đại lượng qua các mốc thời gian (giờ, ngày, tháng, năm).',
      stepByStepNotes: [
        'Bước 1: Đọc kỹ trục ngang (thời gian) và trục đứng (giá trị kèm đơn vị đo).',
        'Bước 2: Đoạn thẳng đi lên = tăng trưởng; đi xuống = giảm sút; nằm ngang = không đổi.',
        'Bước 3: Độ dốc càng dựng đứng thì tốc độ tăng/giảm trong khoảng đó càng mạnh!'
      ],
      conceptSection:
        '• **Cấu tạo**: Trục ngang ghi các mốc thời gian đều nhau, trục đứng ghi số liệu; nối các điểm $(t_i, y_i)$ liên tiếp bằng đoạn thẳng.\n• **Sai lệch trực quan**: Chú ý gốc trục đứng — nếu trục đứng không bắt đầu từ $0$, đoạn chênh lệch nhỏ nhìn sẽ có cảm giác dốc hơn thực tế.',
      formulaSection: {
        primaryFormula: '\\text{Tốc độ thay đổi } = \\frac{y_2 - y_1}{t_2 - t_1}, \\qquad \\%\,\\text{tăng} = \\frac{y_2 - y_1}{y_1} \\cdot 100\\%',
        secondaryFormulas: ['\\overline{y} = \\frac{y_1 + y_2 + \\dots + y_n}{n}'],
        variablesNote: '• Luôn đọc đơn vị (triệu đồng, $^\\circ\\text{C}$, mm...) trên đầu trục đứng trước khi kết luận!'
      },
      deepDiveSection:
        '• **Phân biệt loại biểu đồ**: Cần so sánh **cơ cấu phần trăm** $\\to$ Quạt tròn; Cần so sánh **số lượng từng nhóm** $\\to$ Biểu đồ cột; Cần theo dõi **xu hướng theo thời gian** $\\to$ Biểu đồ đoạn thẳng.',
      teacherExplanation: 'Thấy chữ "qua các năm / qua các tháng / trong ngày" là nghĩ ngay đến Biểu đồ đoạn thẳng!',
      workedExample: {
        problem: 'Nhiệt độ lúc $6\\text{h}, 9\\text{h}, 12\\text{h}, 15\\text{h}$ lần lượt là $22^\\circ\\text{C}, 26^\\circ\\text{C}, 33^\\circ\\text{C}, 31^\\circ\\text{C}$. Khoảng thời gian nào nhiệt độ tăng mạnh nhất?',
        steps: [
          'Từ $6\\text{h} \\to 9\\text{h}$: tăng $26 - 22 = +4^\\circ\\text{C}$.',
          'Từ $9\\text{h} \\to 12\\text{h}$: tăng $33 - 26 = +7^\\circ\\text{C}$.',
          'Từ $12\\text{h} \\to 15\\text{h}$: giảm $2^\\circ\\text{C}$.'
        ],
        answer: 'Tăng mạnh nhất trong khoảng $9\\text{h}$ đến $12\\text{h}$ ($+7^\\circ\\text{C}$).'
      },
      keyTakeaway: 'Biểu đồ đoạn thẳng phản ánh xu hướng tăng/giảm theo thời gian; đoạn càng dốc biến động càng nhanh.',
      miniQuiz: [
        {
          id: 'm7b7-s2-q1',
          question: 'Biểu đồ đoạn thẳng thích hợp nhất để biểu diễn dữ liệu nào sau đây?',
          options: ['A. Tỉ lệ % các dân tộc Việt Nam', 'B. Doanh thu của cửa hàng qua $12$ tháng trong năm', 'C. Chiều cao của $5$ bạn trong tổ', 'D. Cơ cấu chi tiêu hộ gia đình'],
          correctIndex: 1,
          explanation: 'Doanh thu thay đổi liên tục theo mốc thời gian $12$ tháng phù hợp nhất với biểu đồ đoạn thẳng.'
        },
        {
          id: 'm7b7-s2-q2',
          question: 'Lượng mưa tháng 7 là $200\\text{ mm}$, tháng 8 là $250\\text{ mm}$. Tháng 8 tăng bao nhiêu phần trăm so với tháng 7?',
          options: ['A. $20\\%$', 'B. $25\\%$', 'C. $50\\%$', 'D. $80\\%$'],
          correctIndex: 1,
          explanation: '$\\frac{250 - 200}{200} \\cdot 100\\% = 25\\%$.'
        }
      ],
      miniEssay: {
        id: 'm7b7-s2-e1',
        question: 'Số sách thư viện cho mượn trong 4 tuần lần lượt là $120, 150, 150, 180$ quyển. Mô tả xu hướng và tính trung bình mỗi tuần.',
        hint: 'Tuần 1–2 tăng, tuần 2–3 giữ nguyên, tuần 3–4 tăng; cộng 4 số chia 4.',
        rubricChecklist: ['Mô tả đúng xu hướng từng giai đoạn.', 'Tính đúng trung bình $(120+150+150+180)/4 = 150$ quyển.'],
        sampleAnswer: 'Lượng sách tăng từ tuần 1 đến tuần 2 ($+30$), giữ ổn định ở tuần 2–3 ($150$ quyển) và tiếp tục tăng ở tuần 4 ($180$ quyển). Trung bình mỗi tuần thư viện cho mượn $(120+150+150+180):4 = 150$ quyển.'
      }
    },
    {
      stepTitle: '3. Biến cố Ngẫu nhiên, Chắc chắn, Không thể & Xác suất sơ khai',
      stepType: 'example',
      quickIntuition:
        'Mọi sự kiện trong phép thử đều rơi vào 1 trong 3 rổ: **Chắc chắn** (luôn xảy ra, xác suất $= 1$), **Không thể** (không bao giờ xảy ra, xác suất $= 0$) và **Ngẫu nhiên** (có thể xảy ra hoặc không, xác suất nằm giữa $0$ và $1$).',
      stepByStepNotes: [
        'Bước 1: Đọc kĩ tập hợp tất cả các kết quả có thể xảy ra (không gian mẫu).',
        'Bước 2: Nếu mọi kết quả đều thỏa mãn $\\to$ **Biến cố chắc chắn** ($P = 1$); không có kết quả nào thỏa $\\to$ **Biến cố không thể** ($P = 0$).',
        'Bước 3: Khi các kết quả có khả năng như nhau (đồng khả năng), $P(A) = \\frac{\\text{Số kết quả thuận lợi}}{\\text{Tổng số kết quả}}$.'
      ],
      conceptSection:
        '• **Ví dụ tung xúc xắc $6$ mặt**:\n  - "Ra mặt có số chấm nhỏ hơn $7$" $\\to$ Chắc chắn ($P = 1$).\n  - "Ra mặt $8$ chấm" $\\to$ Không thể ($P = 0$).\n  - "Ra mặt chẵn" $\\to$ Ngẫu nhiên ($P = \\frac{3}{6} = \\frac{1}{2}$).',
      formulaSection: {
        primaryFormula: '0 \\le P(A) \\le 1, \\qquad P_{\\text{đồng khả năng}}(A) = \\frac{n(A)}{n(\\Omega)}',
        secondaryFormulas: ['P(\\text{Chắc chắn}) = 1, \\qquad P(\\text{Không thể}) = 0'],
        variablesNote: '• Xác suất càng gần $1$ thì biến cố càng dễ xảy ra, càng gần $0$ càng khó xảy ra!'
      },
      deepDiveSection:
        '• **Lỗi hay gặp**: Gieo 1 con xúc xắc, lấy xác suất ra số lớn hơn $1$ là $\\frac{5}{6}$, nhiều bạn nhầm đếm cả $1$ thành $\\frac{6}{6}$. Phải đọc rõ "lớn hơn" hay "lớn hơn hoặc bằng"!',
      teacherExplanation: 'Xác suất của mọi biến cố luôn kẹp giữa $0$ và $1$ — không bao giờ âm và không bao giờ vượt quá $100\\%$!',
      workedExample: {
        problem: 'Trong hộp có $5$ thẻ ghi số $1, 2, 3, 4, 5$. Rút ngẫu nhiên $1$ thẻ. Tính xác suất rút được số nguyên tố.',
        steps: [
          'Tổng số kết quả có thể là $5$ (gồm $1, 2, 3, 4, 5$).',
          'Các số nguyên tố trong đó là $2, 3, 5$ ($3$ kết quả thuận lợi).',
          'Xác suất: $P = \\frac{3}{5} = 0{,}6$.'
        ],
        answer: '$\\frac{3}{5}$ ($60\\%$).'
      },
      keyTakeaway: 'Chắc chắn $P = 1$, Không thể $P = 0$, Ngẫu nhiên $0 < P < 1$ và $P(A) = n(A)/n(\\Omega)$.',
      miniQuiz: [
        {
          id: 'm7b7-s3-q1',
          question: 'Gieo một con xúc xắc $6$ mặt cân đối. Biến cố "Số chấm xuất hiện lớn hơn $6$" là:',
          options: ['A. Biến cố chắc chắn', 'B. Biến cố không thể', 'C. Biến cố ngẫu nhiên', 'D. Có xác suất $\\frac{1}{6}$'],
          correctIndex: 1,
          explanation: 'Xúc xắc chỉ có tối đa $6$ chấm nên biến cố không thể xảy ra ($P = 0$).'
        },
        {
          id: 'm7b7-s3-q2',
          question: 'Chọn ngẫu nhiên một số tự nhiên có $1$ chữ số khác $0$ ($1..9$). Xác suất chọn được số chia hết cho $3$ là:',
          options: ['A. $\\frac{1}{9}$', 'B. $\\frac{1}{3}$', 'C. $\\frac{4}{9}$', 'D. $\\frac{2}{3}$'],
          correctIndex: 1,
          explanation: 'Có $3$ số chia hết cho $3$ là $3, 6, 9$ trên tổng $9$ số $\\implies P = \\frac{3}{9} = \\frac{1}{3}$.'
        }
      ],
      miniEssay: {
        id: 'm7b7-s3-e1',
        question: 'Một hộp chứa $4$ viên bi đỏ, $3$ viên bi xanh và $3$ viên bi vàng có kích thước giống nhau. Lấy ngẫu nhiên $1$ viên. Tính xác suất lấy được viên bi KHÔNG phải màu đỏ.',
        hint: 'Số kết quả không phải bi đỏ là $3 + 3 = 6$ trên tổng $10$ viên bi.',
        rubricChecklist: ['Tính tổng số bi $10$ và số bi không đỏ $6$.', 'Ra xác suất $\\frac{6}{10} = \\frac{3}{5}$.'],
        sampleAnswer: 'Tổng số viên bi là $4 + 3 + 3 = 10$. Số bi không phải màu đỏ gồm $3$ xanh $+ 3$ vàng $= 6$ viên. Xác suất lấy được bi không phải màu đỏ là $\\frac{6}{10} = \\frac{3}{5}$.'
      }
    }
  ],

  'math-7-b8': [
    {
      stepTitle: '1. Số thập phân vô hạn tuần hoàn & Số vô tỉ',
      stepType: 'concept',
      quickIntuition:
        'Mọi phân số $\\frac{a}{b}$ khi chia ra đều dừng lại (hữu hạn) hoặc lặp theo chu kì (vô hạn tuần hoàn, ví dụ $\\frac{1}{3} = 0{,}(3)$). Còn những số dài bất tận **không lặp chu kì** như $\\sqrt{2}, \\sqrt{3}, \\pi$ là **Số vô tỉ**!',
      stepByStepNotes: [
        'Bước 1: Phân số tối giản có mẫu chỉ chứa ước nguyên tố $2$ và $5$ $\\to$ thập phân **hữu hạn**.',
        'Bước 2: Nếu mẫu còn ước nguyên tố khác $2$ và $5$ (như $3, 7, 11$) $\\to$ thập phân **vô hạn tuần hoàn**.',
        'Bước 3: Mọi số thập phân hữu hạn và vô hạn tuần hoàn đều là **Số hữu tỉ $\\mathbb{Q}$**; chỉ vô hạn KHÔNG tuần hoàn mới là **Số vô tỉ $\\mathbb{I}$**.'
      ],
      conceptSection:
        '• **Chu kì viết trong ngoặc**: $\\frac{5}{12} = 0{,}41666\\dots = 0{,}41(6)$.\n• **Đổi tuần hoàn về phân số**: $0{,}(a) = \\frac{a}{9}$, $0{,}(ab) = \\frac{ab}{99}$.',
      formulaSection: {
        primaryFormula: '0{,}(1) = \\frac{1}{9}, \\qquad 0{,}(ab) = \\frac{\\overline{ab}}{99}',
        secondaryFormulas: ['\\mathbb{R} = \\mathbb{Q} \\cup \\mathbb{I}, \\qquad \\mathbb{Q} \\cap \\mathbb{I} = \\varnothing'],
        variablesNote: '• Nhớ rút gọn phân số về TỐI GIẢN trước khi xét mẫu theo thừa số nguyên tố $2$ và $5$!'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Phân số $\\frac{6}{15}$ nhìn mẫu $15 = 3\\cdot 5$ tưởng vô hạn tuần hoàn, nhưng rút gọn thành $\\frac{2}{5} = 0{,}4$ lại là **hữu hạn**!',
      teacherExplanation: 'Luôn RÚT GỌN TỐI GIẢN phân số trước rồi mới nhìn mẫu xét $2$ và $5$!',
      workedExample: {
        problem: 'Viết số $0{,}(45)$ dưới dạng phân số tối giản.',
        steps: [
          'Áp dụng quy tắc $2$ chữ số chu kì chia $99$: $0{,}(45) = \\frac{45}{99}$.',
          'Rút gọn cả tử và mẫu cho $9$: $\\frac{45}{99} = \\frac{5}{11}$.'
        ],
        answer: '$\\frac{5}{11}$.'
      },
      keyTakeaway: 'Mẫu tối giản chỉ có $2, 5$ $\\to$ hữu hạn; có ước nguyên tố khác $\\to$ vô hạn tuần hoàn; không tuần hoàn $\\to$ vô tỉ.',
      miniQuiz: [
        {
          id: 'm7b8-s1-q1',
          question: 'Phân số nào viết được dưới dạng số thập phân hữu hạn?',
          options: ['A. $\\frac{5}{12}$', 'B. $\\frac{9}{14}$', 'C. $\\frac{7}{20}$', 'D. $\\frac{4}{15}$'],
          correctIndex: 2,
          explanation: 'Mẫu $20 = 2^2 \\cdot 5$ chỉ chứa thừa số $2$ và $5$, nên $\\frac{7}{20} = 0{,}35$.'
        },
        {
          id: 'm7b8-s1-q2',
          question: 'Phân số tối giản của $0{,}(7)$ là:',
          options: ['A. $\\frac{7}{10}$', 'B. $\\frac{7}{9}$', 'C. $\\frac{7}{99}$', 'D. $\\frac{1}{7}$'],
          correctIndex: 1,
          explanation: '$0{,}(7) = \\frac{7}{9}$.'
        }
      ],
      miniEssay: {
        id: 'm7b8-s1-e1',
        question: 'Giải thích vì sao phân số $\\frac{21}{75}$ viết được dưới dạng số thập phân hữu hạn dù mẫu $75$ chia hết cho $3$.',
        hint: 'Rút gọn $\\frac{21}{75}$ cho $3$ trước.',
        rubricChecklist: ['Rút gọn $\\frac{21}{75} = \\frac{7}{25}$.', 'Chỉ ra mẫu $25 = 5^2$ chỉ chứa ước nguyên tố $5$.'],
        sampleAnswer: 'Ta rút gọn phân số về tối giản: $\\frac{21}{75} = \\frac{7}{25}$. Mẫu $25 = 5^2$ chỉ có ước nguyên tố $5$ nên $\\frac{21}{75} = 0{,}28$ là số thập phân hữu hạn.'
      }
    },
    {
      stepTitle: '2. Căn bậc hai số học ($\\sqrt{a}$) & Ước lượng gần đúng',
      stepType: 'derivation',
      quickIntuition:
        'Hình vuông có diện tích $S$ thì cạnh đúng bằng $\\sqrt{S}$. Khi $S$ không phải số chính phương (như $S = 10\\text{ cm}^2$), ta kẹp giữa hai số chính phương gần nhất ($9 < 10 < 16 \\implies 3 < \\sqrt{10} < 4$) để ước lượng cực nhanh!',
      stepByStepNotes: [
        'Bước 1: Thuộc lòng bảng bình phương từ $1^2$ đến $15^2$ ($11^2=121, 12^2=144, 13^2=169, 14^2=196, 15^2=225$).',
        'Bước 2: So sánh hai căn: với $a, b \\ge 0$, $a < b \\iff \\sqrt{a} < \\sqrt{b}$.',
        'Bước 3: Đưa thừa số hoặc cộng hằng số khi so sánh (ví dụ so sánh $\\sqrt{20}$ với $4{,}5$ bằng cách bình phương cả hai vế!).'
      ],
      conceptSection:
        '• **Tính chất đơn điệu**: $0 \\le a < b \\iff \\sqrt{a} < \\sqrt{b}$.\n• **Mẹo so sánh không cần máy tính**: Bình phương hai số dương cần so sánh rồi đối chiếu!',
      formulaSection: {
        primaryFormula: '0 \\le a < b \\iff \\sqrt{a} < \\sqrt{b}',
        secondaryFormulas: ['(\\sqrt{a})^2 = a \\quad (a \\ge 0), \\qquad \\sqrt{a^2} = |a|'],
        variablesNote: '• Chỉ được bình phương hai vế so sánh khi CẢ HAI VẾ đều không âm!'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Phép cộng KHÔNG tách được căn! $\\sqrt{9 + 16} = \\sqrt{25} = 5$, tuyệt đối KHÔNG phải $\\sqrt{9} + \\sqrt{16} = 3 + 4 = 7$.',
      teacherExplanation: 'Nhớ kĩ: $\\sqrt{a + b} \\neq \\sqrt{a} + \\sqrt{b}$! Phải tính xong trong dấu căn rồi mới khai căn!',
      workedExample: {
        problem: 'So sánh hai số $3\\sqrt{2}$ (tức $\\sqrt{18}$) và $4{,}2$.',
        steps: [
          'Bình phương $4{,}2$: $4{,}2^2 = 17{,}64$.',
          'Bình phương $\\sqrt{18}$: $(\\sqrt{18})^2 = 18$.',
          'Vì $18 > 17{,}64$ và cả hai số đều dương nên $\\sqrt{18} > 4{,}2$.'
        ],
        answer: '$\\sqrt{18} > 4{,}2$.'
      },
      keyTakeaway: 'So sánh số dương chứa căn bằng cách bình phương; tuyệt đối không tách căn của một tổng.',
      miniQuiz: [
        {
          id: 'm7b8-s2-q1',
          question: 'Số $\\sqrt{29}$ nằm giữa hai số nguyên liên tiếp nào?',
          options: ['A. $4$ và $5$', 'B. $5$ và $6$', 'C. $6$ và $7$', 'D. $14$ và $15$'],
          correctIndex: 1,
          explanation: 'Vì $25 < 29 < 36 \\implies \\sqrt{25} < \\sqrt{29} < \\sqrt{36} \\implies 5 < \\sqrt{29} < 6$.'
        },
        {
          id: 'm7b8-s2-q2',
          question: 'Giá trị của $\\sqrt{3^2 + 4^2}$ bằng:',
          options: ['A. $7$', 'B. $5$', 'C. $25$', 'D. $12$'],
          correctIndex: 1,
          explanation: '$\\sqrt{9 + 16} = \\sqrt{25} = 5$.'
        }
      ],
      miniEssay: {
        id: 'm7b8-s2-e1',
        question: 'Một mảnh vườn hình vuông có diện tích $196\\text{ m}^2$. Tính độ dài cạnh mảnh vườn và chu vi hàng rào bao quanh.',
        hint: 'Cạnh $a = \\sqrt{196}$.',
        rubricChecklist: ['Tính đúng cạnh $a = \\sqrt{196} = 14\\text{ m}$.', 'Tính chu vi $4 \\cdot 14 = 56\\text{ m}$.'],
        sampleAnswer: 'Độ dài cạnh hình vuông là $a = \\sqrt{196} = 14\\text{ m}$. Chu vi hàng rào là $4 \\cdot 14 = 56\\text{ m}$.'
      }
    },
    {
      stepTitle: '3. Tập hợp Số thực $\\mathbb{R}$, Giá trị tuyệt đối & Làm tròn với Độ chính xác $d$',
      stepType: 'example',
      quickIntuition:
        'Làm tròn số với độ chính xác $d$ (ví dụ $d = 0{,}005$) nghĩa là kết quả sau khi làm tròn cách số thật **không quá $d$**. Mẹo siêu dễ: lấy $d \\times 2$ xem nó ở hàng nào rồi làm tròn đến ĐÚNG hàng đó!',
      stepByStepNotes: [
        'Bước 1: Gặp yêu cầu độ chính xác $d = 0{,}05$, nhân $2 \\implies 0{,}1$ (hàng phần mười) $\\to$ làm tròn đến hàng phần mười!',
        'Bước 2: Quy tắc làm tròn: chữ số ngay sau hàng làm tròn $\\ge 5$ thì cộng thêm $1$ (làm tròn lên); $< 5$ thì giữ nguyên.',
        'Bước 3: So sánh trên trục số thực: số đối lớn hơn hay nhỏ hơn phụ thuộc dấu âm ($-3{,}5 < -3{,}1$).'
      ],
      conceptSection:
        '• **Bảng quy đổi nhanh độ chính xác $d$**:\n  - $d = 50 \\to$ làm tròn hàng trăm ($100$).\n  - $d = 0{,}5 \\to$ làm tròn hàng đơn vị ($1$).\n  - $d = 0{,}05 \\to$ làm tròn hàng phần mười ($0{,}1$).\n  - $d = 0{,}005 \\to$ làm tròn hàng phần trăm ($0{,}01$).',
      formulaSection: {
        primaryFormula: '\\text{Hàng làm tròn} = 2d, \\qquad |x - x_{\\text{tròn}}| \\le d',
        secondaryFormulas: ['|-a| = a \\ (a \\ge 0), \\qquad a < b \\implies -a > -b'],
        variablesNote: '• Ví dụ $\\pi \\approx 3{,}14159\\dots$ làm tròn với độ chính xác $d = 0{,}005$ là $3{,}14$ (hàng phần trăm).'
      },
      deepDiveSection:
        '• **Cạm bẫy**: So sánh số âm: nhiều bạn thấy $5 > 2$ nên ghi $-\\sqrt{5} > -\\sqrt{2}$ (SAI!). Số âm nào có giá trị tuyệt đối lớn hơn thì nằm xa về bên trái hơn nên NHỎ HƠN ($-\\sqrt{5} < -\\sqrt{2}$).',
      teacherExplanation: 'Nhớ mẹo $2d$: $d = 0{,}005 \\xrightarrow{\\times 2} 0{,}01$ tức là làm tròn đến hàng phần trăm (2 chữ số thập phân)!',
      workedExample: {
        problem: 'Làm tròn số $12{,}3468$ với độ chính xác $d = 0{,}005$.',
        steps: [
          'Hàng làm tròn là $2\\cdot 0{,}005 = 0{,}01$ (hàng phần trăm — chữ số $4$).',
          'Chữ số đứng ngay sau số $4$ là $6 \\ge 5$, nên tăng $4$ lên $5$.'
        ],
        answer: '$12{,}35$.'
      },
      keyTakeaway: 'Muốn làm tròn với độ chính xác $d$, chỉ cần làm tròn đến hàng $2d$; số âm càng to dấu thì giá trị càng nhỏ.',
      miniQuiz: [
        {
          id: 'm7b8-s3-q1',
          question: 'Làm tròn số $\\sqrt{2} \\approx 1{,}41421$ với độ chính xác $d = 0{,}005$ ta được:',
          options: ['A. $1{,}4$', 'B. $1{,}41$', 'C. $1{,}414$', 'D. $1{,}42$'],
          correctIndex: 1,
          explanation: '$2d = 0{,}01$ (hàng phần trăm). Sau chữ số $1$ là $4 < 5$ nên giữ nguyên $1{,}41$.'
        },
        {
          id: 'm7b8-s3-q2',
          question: 'Sắp xếp các số $-\\sqrt{5};\\ -2;\\ 0;\\ \\sqrt{3}$ theo thứ tự tăng dần:',
          options: ['A. $-2 < -\\sqrt{5} < 0 < \\sqrt{3}$', 'B. $-\\sqrt{5} < -2 < 0 < \\sqrt{3}$', 'C. $0 < \\sqrt{3} < -2 < -\\sqrt{5}$', 'D. $-\\sqrt{5} < 0 < -2 < \\sqrt{3}$'],
          correctIndex: 1,
          explanation: 'Vì $\\sqrt{5} > \\sqrt{4} = 2$ nên khi lấy dấu trừ thì $-\\sqrt{5} < -2$.'
        }
      ],
      miniEssay: {
        id: 'm7b8-s3-e1',
        question: 'Dân số một tỉnh là $1\\,482\\,600$ người. Hãy làm tròn số này với độ chính xác $d = 5000$.',
        hint: 'Hàng làm tròn là $2d = 10\\,000$ (hàng chục nghìn).',
        rubricChecklist: ['Xác định hàng chục nghìn (chữ số $8$).', 'Làm tròn lên thành $1\\,480\\,000$ vì sau $8$ là $2 < 5$.'],
        sampleAnswer: 'Với $d = 5000$, hàng làm tròn là $2\\cdot 5000 = 10\\,000$ (hàng chục nghìn, chữ số $8$). Chữ số hàng nghìn kế bên là $2 < 5$ nên làm tròn thành $1\\,480\\,000$ người.'
      }
    }
  ],

  'math-7-b9': [
    {
      stepTitle: '1. Trường hợp Bằng nhau Cạnh–Cạnh–Cạnh (c.c.c) & Cạnh–Góc–Cạnh (c.g.c)',
      stepType: 'concept',
      quickIntuition:
        'Để kiểm tra hai chiếc móc áo tam giác có giống hệt nhau không, ta không cần đo đủ cả 6 yếu tố: chỉ cần **3 cạnh bằng nhau (c.c.c)** hoặc **2 cạnh và góc kẹp giữa bằng nhau (c.g.c)** là đủ khẳng định bằng nhau 100%!',
      stepByStepNotes: [
        'Bước 1: Đọc giả thiết đánh dấu sẵn các cạnh bằng nhau ($1$ gạch, $2$ gạch) và góc bằng nhau trên hình.',
        'Bước 2: Quan sát thêm "giả thiết ẩn" trên hình: cạnh chung, hai góc đối đỉnh, hoặc góc so le trong do song song.',
        'Bước 3: Với $c.g.c$, kiểm tra bắt buộc góc phải nằm **xen giữa** hai cặp cạnh bằng nhau.'
      ],
      conceptSection:
        '• **Trường hợp c.c.c**: $AB = A\'B\', AC = A\'C\', BC = B\'C\' \\implies \\triangle ABC = \\triangle A\'B\'C\'$.\n• **Trường hợp c.g.c**: $AB = A\'B\', \\widehat{B} = \\widehat{B\'}, BC = B\'C\' \\implies \\triangle ABC = \\triangle A\'B\'C\'$.',
      formulaSection: {
        primaryFormula: '\\text{c.c.c} \\quad \\text{và} \\quad \\text{c.g.c (góc xen giữa hai cạnh)}',
        secondaryFormulas: ['\\triangle ABC = \\triangle DEF \\implies \\text{các cạnh và góc tương ứng còn lại đều bằng nhau}'],
        variablesNote: '• Thứ tự trình bày: "Xét $\\triangle ABC$ và $\\triangle DEF$ có: ... (đủ 3 điều kiện) $\\implies$ Bằng nhau (c.g.c)".'
      },
      deepDiveSection:
        '• **Mục đích chứng minh 2 tam giác bằng nhau**: Dùng để suy ra **2 đoạn thẳng bằng nhau** hoặc **2 góc bằng nhau** (làm cầu nối chứng minh vuông góc, song song, phân giác).',
      teacherExplanation: 'Khi nhìn hình tìm 2 tam giác bằng nhau, luôn săn tìm ngay "cạnh chung" và "cặp góc đối đỉnh" trước tiên!',
      workedExample: {
        problem: 'Hai đoạn thẳng $AC$ và $BD$ cắt nhau tại trung điểm $O$ của mỗi đoạn. Chứng minh $\\triangle OAB = \\triangle OCD$ và $AB = CD$.',
        steps: [
          'Xét $\\triangle OAB$ và $\\triangle OCD$ có: $OA = OC$ (gt), $\\widehat{AOB} = \\widehat{COD}$ (đối đỉnh), $OB = OD$ (gt).',
          'Suy ra $\\triangle OAB = \\triangle OCD$ (c.g.c) $\\implies AB = CD$ (hai cạnh tương ứng).'
        ],
        answer: '$\\triangle OAB = \\triangle OCD$ (c.g.c) và $AB = CD$.'
      },
      keyTakeaway: 'Săn giả thiết ẩn (cạnh chung, đối đỉnh) và giữ đúng điều kiện góc xen giữa trong $c.g.c$.',
      miniQuiz: [
        {
          id: 'm7b9-s1-q1',
          question: 'Để $\\triangle ABC = \\triangle DEF$ theo trường hợp $c.g.c$ khi đã có $AB = DE$ và $BC = EF$, ta cần thêm điều kiện nào?',
          options: ['A. $\\widehat{A} = \\widehat{D}$', 'B. $\\widehat{B} = \\widehat{E}$', 'C. $\\widehat{C} = \\widehat{F}$', 'D. $\\widehat{A} = \\widehat{E}$'],
          correctIndex: 1,
          explanation: 'Góc xen giữa hai cạnh $AB, BC$ là $\\widehat{B}$, tương ứng với $\\widehat{E}$.'
        },
        {
          id: 'm7b9-s1-q2',
          question: 'Cho $\\triangle ABC$ và $\\triangle MNP$ có $AB = MN, BC = NP, AC = MP$. Khẳng định nào ĐÚNG?',
          options: ['A. $\\triangle ABC = \\triangle NPM$', 'B. $\\triangle ABC = \\triangle MNP$', 'C. $\\triangle ABC = \\triangle PNM$', 'D. Chưa đủ kết luận'],
          correctIndex: 1,
          explanation: 'Đỉnh $A\\leftrightarrow M$, $B\\leftrightarrow N$, $C\\leftrightarrow P$ khớp đúng theo trường hợp c.c.c.'
        }
      ],
      miniEssay: {
        id: 'm7b9-s1-e1',
        question: 'Cho $\\triangle ABC$ có $AB = AC$. Tia phân giác góc $\\widehat{A}$ cắt $BC$ tại $D$. Chứng minh $\\triangle ABD = \\triangle ACD$ và $DB = DC$.',
        hint: 'Dùng trường hợp $c.g.c$ với $AD$ là cạnh chung và $\\widehat{BAD} = \\widehat{CAD}$.',
        rubricChecklist: ['Liệt kê đủ 3 ý: $AB = AC$, $\\widehat{BAD} = \\widehat{CAD}$, $AD$ chung.', 'Kết luận bằng nhau (c.g.c) và $DB = DC$.'],
        sampleAnswer: 'Xét $\\triangle ABD$ và $\\triangle ACD$ có: $AB = AC$ (gt), $\\widehat{BAD} = \\widehat{CAD}$ ($AD$ là phân giác), $AD$ chung. Suy ra $\\triangle ABD = \\triangle ACD$ (c.g.c) $\\implies DB = DC$.'
      }
    },
    {
      stepTitle: '2. Trường hợp Góc–Cạnh–Góc (g.c.g) & Các trường hợp Tam giác vuông',
      stepType: 'derivation',
      quickIntuition:
        'Nếu biết một cạnh đáy $BC$ và hướng nhìn của hai góc kề đáy $\\widehat{B}, \\widehat{C}$, hai tia còn lại chỉ cắt nhau tại đúng 1 điểm $A$ — đó là trường hợp **g.c.g**. Với **tam giác vuông**, vì có sẵn góc $90^\\circ$ nên chỉ cần thêm **cạnh huyền – góc nhọn** hoặc **cạnh huyền – cạnh góc vuông**!',
      stepByStepNotes: [
        'Bước 1: Với $g.c.g$, kiểm tra 2 góc nằm ở hai đầu mút của đúng đoạn thẳng đang xét.',
        'Bước 2: Với **tam giác vuông**, ưu tiên kiểm tra trước 2 trường hợp đặc biệt: Cạnh huyền – Góc nhọn và Cạnh huyền – Cạnh góc vuông.',
        'Bước 3: Hai cạnh góc vuông tương ứng bằng nhau thực chất là trường hợp $c.g.c$ (góc vuông xen giữa).'
      ],
      conceptSection:
        '• **Trường hợp g.c.g**: $BC = B\'C\', \\widehat{B} = \\widehat{B\'}, \\widehat{C} = \\widehat{C\'} \\implies \\triangle ABC = \\triangle A\'B\'C\'$.\n• **4 trường hợp cho $\\triangle$ vuông**: (1) 2 cạnh góc vuông; (2) 1 cạnh góc vuông – góc nhọn kề; (3) Cạnh huyền – góc nhọn; (4) Cạnh huyền – cạnh góc vuông.',
      formulaSection: {
        primaryFormula: '\\text{g.c.g}, \\qquad \\text{CH–GN (Cạnh huyền – Góc nhọn)}, \\qquad \\text{CH–CGV}',
        secondaryFormulas: ['\\widehat{A} = \\widehat{D} = 90^\\circ,\\ BC = EF,\\ AB = DE \\implies \\triangle ABC = \\triangle DEF'],
        variablesNote: '• Trường hợp g.g.g (chỉ có 3 góc bằng nhau) KHÔNG suy ra hai tam giác bằng nhau (chỉ đồng dạng)!'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Không có trường hợp "Cạnh – Cạnh – Góc" cho tam giác thường, NHƯNG khi góc đó là $90^\\circ$ (góc đối diện cạnh huyền) thì lại ĐÚNG — chính là **Cạnh huyền – Cạnh góc vuông**!',
      teacherExplanation: 'Gặp hai tam giác vuông có chung cạnh huyền là nghĩ ngay tới "Cạnh huyền – Góc nhọn" hoặc "Cạnh huyền – Cạnh góc vuông"!',
      workedExample: {
        problem: 'Cho $\\widehat{xOy}$ và tia phân giác $Oz$. Từ điểm $M \\in Oz$ kẻ $MA \\perp Ox, MB \\perp Oy$. Chứng minh $MA = MB$.',
        steps: [
          'Xét hai tam giác vuông $\\triangle OAM$ và $\\triangle OBM$ ($\\widehat{A} = \\widehat{B} = 90^\\circ$).',
          'Có $OM$ là cạnh huyền chung và $\\widehat{AOM} = \\widehat{BOM}$ ($Oz$ phân giác).',
          'Vậy $\\triangle OAM = \\triangle OBM$ (cạnh huyền – góc nhọn) $\\implies MA = MB$.'
        ],
        answer: '$MA = MB$.'
      },
      keyTakeaway: 'Tam giác vuông có vũ khí cực mạnh: Cạnh huyền–Góc nhọn và Cạnh huyền–Cạnh góc vuông.',
      miniQuiz: [
        {
          id: 'm7b9-s2-q1',
          question: 'Hai tam giác vuông $\\triangle ABC$ ($\\widehat{A} = 90^\\circ$) và $\\triangle DEF$ ($\\widehat{D} = 90^\\circ$) có $BC = EF$ và $AC = DF$. Chúng bằng nhau theo trường hợp:',
          options: ['A. Cạnh góc vuông – góc nhọn', 'B. Cạnh huyền – cạnh góc vuông', 'C. Cạnh huyền – góc nhọn', 'D. g.c.g'],
          correctIndex: 1,
          explanation: '$BC, EF$ là cạnh huyền; $AC, DF$ là hai cạnh góc vuông.'
        },
        {
          id: 'm7b9-s2-q2',
          question: 'Cho $AB // CD$ và $AB = CD$ ($AC, BD$ cắt nhau tại $O$). Hai tam giác $\\triangle OAB$ và $\\triangle OCD$ bằng nhau theo trường hợp nào?',
          options: ['A. c.c.c', 'B. g.c.g', 'C. Cạnh huyền – góc nhọn', 'D. Không bằng nhau'],
          correctIndex: 1,
          explanation: 'Do $AB // CD$ nên $\\widehat{OAB} = \\widehat{OCD}$ và $\\widehat{OBA} = \\widehat{ODC}$ (so le trong), kết hợp $AB = CD$ $\\implies$ g.c.g.'
        }
      ],
      miniEssay: {
        id: 'm7b9-s2-e1',
        question: 'Cho $\\triangle ABC$ cân tại $A$. Kẻ $BH \\perp AC$ và $CK \\perp AB$. Chứng minh $BH = CK$.',
        hint: 'Xét hai tam giác vuông $\\triangle BHC$ và $\\triangle CKB$ chung cạnh huyền $BC$.',
        rubricChecklist: ['Nhận ra $BC$ chung và $\\widehat{HBC}$ hay $\\widehat{B} = \\widehat{C}$ ở $\\triangle BHC, \\triangle CKB$.', 'Kết luận bằng nhau theo cạnh huyền – góc nhọn $\\implies BH = CK$.'],
        sampleAnswer: 'Xét hai tam giác vuông $\\triangle BHC$ ($\\widehat{H}=90^\\circ$) và $\\triangle CKB$ ($\\widehat{K}=90^\\circ$): có cạnh huyền $BC$ chung và $\\widehat{HCB} = \\widehat{KBC}$ (vì $\\triangle ABC$ cân tại $A$). Suy ra $\\triangle BHC = \\triangle CKB$ (cạnh huyền – góc nhọn), suy ra $BH = CK$.'
      }
    },
    {
      stepTitle: '3. Chiến lược Chứng minh & Thực hành Đo đạc Tam giác trên Bảng 2D',
      stepType: 'example',
      quickIntuition:
        'Trên bảng vẽ 2D bên dưới, hãy dùng **Kéo vẽ đoạn** hoặc chọn sẵn **Δ Cân / Δ Vuông** để tự dựng hai tam giác bằng nhau: đo độ dài $3$ cạnh và dùng thước đo độ $180^\\circ$ kiểm tra kết quả chứng minh!',
      stepByStepNotes: [
        'Bước 1 (Sơ đồ suy ngược): Muốn chứng minh $MA = MB$, tìm hai tam giác chứa $MA$ và $MB$ (thường chọn có cạnh chung hoặc cạnh bằng nhau sẵn).',
        'Bước 2: Kiểm tra xem đã đủ 3 điều kiện chưa; nếu thiếu 1 điều kiện, quay sang cặp tam giác phụ làm cầu nối.',
        'Bước 3: Ứng dụng thực tế đo khoảng cách qua sông/hồ bằng cách dựng tam giác bằng nhau ở trên bờ ($g.c.g$).'
      ],
      conceptSection:
        '• **Dấu hiệu nhận biết Tam giác cân**: (1) Có 2 cạnh bằng nhau; (2) Có 2 góc bằng nhau; (3) Đường cao đồng thời là trung tuyến hoặc phân giác.\n• **Tính chất Tam giác vuông cân**: Cân tại $A$ và $\\widehat{A} = 90^\\circ \\implies \\widehat{B} = \\widehat{C} = 45^\\circ$.',
      formulaSection: {
        primaryFormula: 'AB = AC \\iff \\widehat{B} = \\widehat{C}, \\qquad \\text{Vuông cân} \\implies \\widehat{B} = \\widehat{C} = 45^\\circ',
        secondaryFormulas: ['\\triangle ABC \\text{ cân có } 1 \\text{ góc } 60^\\circ \\implies \\triangle ABC \\text{ đều}'],
        variablesNote: '• Bấm **Δ Đều** hoặc **Δ Vuông** trên bảng 2D bên dưới, kéo các đỉnh để kiểm chứng ngay các góc!'
      },
      deepDiveSection:
        '• **Mẹo dựng tam giác phụ**: Gặp bài toán có trung điểm $M$ của $BC$ mà thiếu dữ kiện, hãy thử kéo dài trung tuyến $AM$ một đoạn $MD = MA$ để tạo cặp tam giác đối đỉnh bằng nhau ($c.g.c$)!',
      teacherExplanation: 'Khi bí đường ở bài có trung điểm, nhớ tuyệt chiêu "nhân đôi đường trung tuyến" tạo hai tam giác bằng nhau đối đỉnh!',
      workedExample: {
        problem: 'Để đo bề rộng $AB$ của một khúc sông mà không cần sang bờ bên kia, bác An dựng điểm $C$ trên bờ rồi kéo dài tia đối lấy $D$ sao cho $CD = CB$, chọn góc vuông tương ứng tại $B$ và $D$ để xác định $E$ thẳng hàng với $A, C$. Chứng minh $AB = DE$.',
        steps: [
          'Xét hai tam giác vuông $\\triangle ABC$ ($\\widehat{B} = 90^\\circ$) và $\\triangle EDC$ ($\\widehat{D} = 90^\\circ$).',
          'Có $CB = CD$ (theo cách đo) và $\\widehat{ACB} = \\widehat{ECD}$ (đối đỉnh).',
          'Suy ra $\\triangle ABC = \\triangle EDC$ (g.c.g) $\\implies AB = DE$ (đo $DE$ trên bờ là ra bề rộng sông!).'
        ],
        answer: '$AB = DE$.'
      },
      keyTakeaway: 'Phân tích ngược từ điều phải chứng minh; chứng minh hai tam giác bằng nhau để bắc cầu sang cạnh/góc.',
      miniQuiz: [
        {
          id: 'm7b9-s3-q1',
          question: 'Tam giác vuông cân có mỗi góc nhọn bằng bao nhiêu độ?',
          options: ['A. $30^\\circ$', 'B. $45^\\circ$', 'C. $60^\\circ$', 'D. $90^\\circ$'],
          correctIndex: 1,
          explanation: '$(180^\\circ - 90^\\circ) : 2 = 45^\\circ$.'
        },
        {
          id: 'm7b9-s3-q2',
          question: 'Điều kiện nào KHÔNG đủ để khẳng định $\\triangle ABC$ là tam giác đều?',
          options: ['A. $AB = BC = CA$', 'B. $\\widehat{A} = \\widehat{B} = 60^\\circ$', 'C. $AB = AC$ và $\\widehat{C} = 60^\\circ$', 'D. $\\widehat{A} = 60^\\circ$ và $BC = 5\\text{ cm}$'],
          correctIndex: 3,
          explanation: 'Chỉ biết $\\widehat{A} = 60^\\circ$ và $BC = 5\\text{ cm}$ thì $\\widehat{B}$ và $\\widehat{C}$ vẫn có thể khác $60^\\circ$ (ví dụ $50^\\circ$ và $70^\\circ$).'
        }
      ],
      miniEssay: {
        id: 'm7b9-s3-e1',
        question: 'Cho $\\triangle ABC$ có trung tuyến $AM$. Trên tia đối tia $MA$ lấy $D$ sao cho $MD = MA$. Chứng minh $AC = BD$ và $AC // BD$.',
        hint: 'Chứng minh $\\triangle AMC = \\triangle DMB$ (c.g.c), suy ra $AC = BD$ và góc so le trong bằng nhau.',
        rubricChecklist: ['Chứng minh $\\triangle AMC = \\triangle DMB$ (c.g.c).', 'Suy ra $AC = BD$ và $\\widehat{MAC} = \\widehat{MDB} \\implies AC // BD$.'],
        sampleAnswer: 'Xét $\\triangle AMC$ và $\\triangle DMB$: $MA = MD$, $\\widehat{AMC} = \\widehat{DMB}$ (đối đỉnh), $MC = MB$. Vậy $\\triangle AMC = \\triangle DMB$ (c.g.c) $\\implies AC = BD$ và $\\widehat{MAC} = \\widehat{MDB}$. Hai góc này ở vị trí so le trong nên $AC // BD$.'
      }
    }
  ],

  'math-7-b10': [
    {
      stepTitle: '1. Làm quen Biến cố Ngẫu nhiên & Không gian mẫu',
      stepType: 'concept',
      quickIntuition:
        'Phép thử ngẫu nhiên giống như nhắm mắt rút một lá thăm: ta không biết trước lá nào sẽ ra, nhưng ta liệt kê được **toàn bộ** tập hợp các khả năng có thể xảy ra (Không gian mẫu $\\Omega$).',
      stepByStepNotes: [
        'Bước 1: Đọc kỹ phép thử là tung đồng xu, gieo xúc xắc hay chọn số/rút thẻ.',
        'Bước 2: Liệt kê đủ không thiếu, không trùng mọi kết quả có thể vào tập $\\Omega$.',
        'Bước 3: Đếm số kết quả thuận lợi $n(A)$ cho biến cố $A$ cần xét.'
      ],
      conceptSection:
        '• **3 loại biến cố**: Chắc chắn (luôn đúng với mọi kết quả trong $\\Omega$), Không thể (không có kết quả nào trong $\\Omega$), Ngẫu nhiên (đúng với một phần $\\Omega$).',
      formulaSection: {
        primaryFormula: 'n(\\Omega) = \\text{Tổng số kết quả có thể}',
        secondaryFormulas: ['A = \\varnothing \\implies \\text{Không thể}; \\qquad A = \\Omega \\implies \\text{Chắc chắn}'],
        variablesNote: '• Hãy viết liệt kê rõ ràng từng phần tử (ví dụ $\\Omega = \\{1, 2, 3, 4, 5, 6\\}$) để không đếm sót!'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Rút một tấm thẻ từ hộp ghi các số từ $10$ đến $20$ có bao nhiêu thẻ? Là $(20 - 10) + 1 = 11$ thẻ, không phải $10$ thẻ!',
      teacherExplanation: 'Luôn kiểm tra công thức $(b - a) + 1$ khi đếm số lượng thẻ hoặc số tự nhiên từ $a$ đến $b$!',
      workedExample: {
        problem: 'Viết không gian mẫu khi quay một mũi tên trên đĩa tròn chia $8$ phần đánh số $1$ đến $8$. Biến cố "Kim chỉ số chia hết cho $3$" gồm những kết quả nào?',
        steps: [
          'Không gian mẫu: $\\Omega = \\{1; 2; 3; 4; 5; 6; 7; 8\\}$, có $n(\\Omega) = 8$.',
          'Các số chia hết cho $3$ trong $\\Omega$ là $A = \\{3; 6\\}$ ($2$ kết quả).'
        ],
        answer: '$\\Omega = \\{1..8\\}$, biến cố $A = \\{3; 6\\}$.'
      },
      keyTakeaway: 'Liệt kê đầy đủ không gian mẫu $\\Omega$ là bước đầu tiên quyết định tính đúng xác suất.',
      miniQuiz: [
        {
          id: 'm7b10-s1-q1',
          question: 'Viết ngẫu nhiên một số tự nhiên có hai chữ số nhỏ hơn $15$. Tập $\\Omega$ có bao nhiêu phần tử?',
          options: ['A. $4$', 'B. $5$', 'C. $6$', 'D. $14$'],
          correctIndex: 1,
          explanation: 'Các số có hai chữ số nhỏ hơn $15$ là $10, 11, 12, 13, 14$ ($5$ số).'
        },
        {
          id: 'm7b10-s1-q2',
          question: 'Trong hộp chỉ có $5$ viên bi màu xanh. Biến cố "Lấy được một viên bi đỏ" là:',
          options: ['A. Biến cố ngẫu nhiên', 'B. Biến cố chắc chắn', 'C. Biến cố không thể', 'D. Đồng khả năng'],
          correctIndex: 2,
          explanation: 'Trong hộp hoàn toàn không có bi đỏ nên không bao giờ lấy được.'
        }
      ],
      miniEssay: {
        id: 'm7b10-s1-e1',
        question: 'Liệt kê các kết quả thuận lợi cho biến cố "Chọn được số là bội của $4$" từ tập các số tự nhiên từ $1$ đến $20$.',
        hint: 'Tìm các số chia hết cho $4$ nằm trong đoạn $[1; 20]$.',
        rubricChecklist: ['Liệt kê đủ $4, 8, 12, 16, 20$.', 'Đếm đúng $5$ kết quả thuận lợi.'],
        sampleAnswer: 'Các số từ $1$ đến $20$ là bội của $4$ gồm $A = \\{4; 8; 12; 16; 20\\}$, gồm $5$ kết quả thuận lợi.'
      }
    },
    {
      stepTitle: '2. Mô hình Xác suất Đồng khả năng & Tính Xác suất $P(A)$',
      stepType: 'derivation',
      quickIntuition:
        'Khi mọi lá thăm/mặt xúc xắc đều công bằng như nhau (đồng khả năng), xác suất của biến cố $A$ chỉ đơn giản là **tỉ số giữa số trường hợp thắng và tổng số trường hợp**!',
      stepByStepNotes: [
        'Bước 1: Đảm bảo các kết quả đều công bằng (đồng xu cân đối, thẻ kích thước giống nhau, quay đều).',
        'Bước 2: Đếm tổng số khả năng $n(\\Omega)$ và số khả năng thuận lợi $n(A)$.',
        'Bước 3: Chia $P(A) = \\frac{n(A)}{n(\\Omega)}$ rồi rút gọn phân số tối giản.'
      ],
      conceptSection:
        '• **Tính chất**: $0 \\le P(A) \\le 1$.\n• **Biến cố đối**: Nếu tổng xác suất của biến cố $A$ và "không phải $A$" bằng $1$ thì $P(\\text{không } A) = 1 - P(A)$.',
      formulaSection: {
        primaryFormula: 'P(A) = \\frac{\\text{Số kết quả thuận lợi cho } A}{\\text{Tổng số kết quả có thể}} = \\frac{n(A)}{n(\\Omega)}',
        secondaryFormulas: ['P(\\overline{A}) = 1 - P(A)'],
        variablesNote: '• Nếu đề cho đồ vật không đồng đều (ví dụ con xúc xắc bị gắn chì lệch), không được dùng công thức đồng khả năng!'
      },
      deepDiveSection:
        '• **Mẹo nhanh**: Khi đề hỏi "xác suất lấy được bi KHÔNG phải màu vàng" hoặc "lấy được ít nhất $1$...", dùng công thức $1 - P(\\text{ngược lại})$ thường ngắn hơn một nửa!',
      teacherExplanation: 'Khi đếm thấy dài quá, hãy thử đếm phần BÙ (ngược lại) rồi lấy $1$ trừ đi!',
      workedExample: {
        problem: 'Một túi đựng $20$ tấm thẻ đánh số từ $1$ đến $20$. Rút ngẫu nhiên $1$ thẻ. Tính xác suất rút được số chia hết cho $5$.',
        steps: [
          'Tổng số kết quả: $n(\\Omega) = 20$.',
          'Các số chia hết cho $5$: $\\{5; 10; 15; 20\\} \\implies n(A) = 4$.',
          'Xác suất: $P(A) = \\frac{4}{20} = \\frac{1}{5} = 20\\%$.'
        ],
        answer: '$\\frac{1}{5}$ ($0{,}2$).'
      },
      keyTakeaway: 'Công thức vàng đồng khả năng: $P(A) = n(A)/n(\\Omega)$ và $P(\\overline{A}) = 1 - P(A)$.',
      miniQuiz: [
        {
          id: 'm7b10-s2-q1',
          question: 'Chọn ngẫu nhiên $1$ chữ cái trong từ "TOANHOC". Xác suất chọn được chữ cái "O" là:',
          options: ['A. $\\frac{1}{7}$', 'B. $\\frac{2}{7}$', 'C. $\\frac{2}{6}$', 'D. $\\frac{3}{7}$'],
          correctIndex: 1,
          explanation: 'Từ "TOANHOC" có $7$ chữ cái, trong đó chữ "O" xuất hiện $2$ lần $\\implies \\frac{2}{7}$.'
        },
        {
          id: 'm7b10-s2-q2',
          question: 'Xác suất để ngày mai trời mưa là $0{,}35$. Xác suất để ngày mai trời KHÔNG mưa là:',
          options: ['A. $0{,}35$', 'B. $0{,}55$', 'C. $0{,}65$', 'D. $0{,}75$'],
          correctIndex: 2,
          explanation: '$1 - 0{,}35 = 0{,}65$.'
        }
      ],
      miniEssay: {
        id: 'm7b10-s2-e1',
        question: 'Gieo một con xúc xắc cân đối $6$ mặt. Tính xác suất để số chấm xuất hiện là ước của $6$.',
        hint: 'Các ước dương của $6$ là $1, 2, 3, 6$.',
        rubricChecklist: ['Liệt kê đúng $4$ ước là $1, 2, 3, 6$.', 'Tính $P = \\frac{4}{6} = \\frac{2}{3}$.'],
        sampleAnswer: 'Không gian mẫu có $6$ kết quả $\\{1..6\\}$. Các ước của $6$ trong đó là $\\{1; 2; 3; 6\\}$ ($4$ kết quả). Vậy xác suất cần tìm là $P = \\frac{4}{6} = \\frac{2}{3}$.'
      }
    },
    {
      stepTitle: '3. So sánh Xác suất Lí thuyết & Thực nghiệm trên Phép thử lặp',
      stepType: 'example',
      quickIntuition:
        'Lí thuyết nói tung đồng xu xác suất mặt Ngửa là $\\frac{1}{2} = 50\\%$, nhưng tung $10$ lần có khi chỉ ra $4$ lần Ngửa ($40\\%$). Khi bạn tung càng nhiều ($1000, 10\\,000$ lần), xác suất thực nghiệm sẽ tiến sát về đúng $50\\%$!',
      stepByStepNotes: [
        'Bước 1: Tính xác suất lí thuyết $P(A) = \\frac{n(A)}{n(\\Omega)}$.',
        'Bước 2: Nếu thực hiện phép thử $N$ lần, số lần kì vọng biến cố $A$ xuất hiện xấp xỉ $N \\cdot P(A)$.',
        'Bước 3: Đọc biểu đồ tần suất để rút ra quy luật hội tụ khi $N$ lớn.'
      ],
      conceptSection:
        '• **Luật số lớn (ý nghĩa trực quan)**: Số lần thử $N$ càng lớn thì xác suất thực nghiệm $\\frac{k}{N}$ càng ổn định gần xác suất lí thuyết $P(A)$.\n• **Ước lượng tổng thể**: Từ tỉ lệ mẫu thử có thể dự đoán số lượng vật thật (ví dụ ước lượng số cá trong hồ).',
      formulaSection: {
        primaryFormula: 'k_{\\text{kì vọng}} \\approx N \\cdot P(A), \\qquad \\lim_{N\\to\\infty} \\frac{k}{N} = P(A)',
        secondaryFormulas: ['P_{\\text{TN}} = \\frac{k}{N}'],
        variablesNote: '• $k$ là số lần quan sát thấy sự kiện khi lặp lại $N$ lần thử độc lập.'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Tưởng rằng "nếu tung đồng xu $5$ lần liên tiếp ra Sấp thì lần thứ $6$ CHẮC CHẮN ra Ngửa" — SAI! Đồng xu không có trí nhớ, mỗi lần tung vẫn có xác suất Ngửa đúng $50\\%$!',
      teacherExplanation: 'Mỗi lần tung là độc lập nhau: tung $1000$ lần thì tỉ lệ tổng thể gần $50\\%$, chứ ván sau không "bù" cho ván trước đâu nhé!',
      workedExample: {
        problem: 'Kiểm tra $500$ bóng đèn thấy có $15$ bóng hỏng. Ước lượng trong lô hàng $4000$ bóng cùng loại có khoảng bao nhiêu bóng đạt chuẩn?',
        steps: [
          'Xác suất thực nghiệm bóng hỏng là $\\frac{15}{500} = 0{,}03 = 3\\% \\implies$ tỉ lệ bóng đạt chuẩn là $97\\%$.',
          'Số bóng đạt chuẩn ước tính trong $4000$ bóng: $4000 \\cdot 97\\% = 3880$ bóng.'
        ],
        answer: 'Khoảng $3880$ bóng đạt chuẩn.'
      },
      keyTakeaway: 'Phép thử lặp càng nhiều, xác suất thực nghiệm càng tiệm cận xác suất lí thuyết.',
      miniQuiz: [
        {
          id: 'm7b10-s3-q1',
          question: 'Gieo một con xúc xắc cân đối $600$ lần. Theo lí thuyết, mặt $6$ chấm xuất hiện khoảng bao nhiêu lần?',
          options: ['A. $60$ lần', 'B. $100$ lần', 'C. $300$ lần', 'D. $6$ lần'],
          correctIndex: 1,
          explanation: '$600 \\cdot \\frac{1}{6} = 100$ lần.'
        },
        {
          id: 'm7b10-s3-q2',
          question: 'Tung một đồng xu cân đối $3$ lần đầu đều ra Sấp. Xác suất để lần tung thứ $4$ ra Ngửa là:',
          options: ['A. $\\frac{3}{4}$', 'B. $\\frac{1}{2}$', 'C. $\\frac{7}{8}$', 'D. $1$'],
          correctIndex: 1,
          explanation: 'Các lần tung độc lập nhau nên lần thứ $4$ vẫn là $\\frac{1}{2}$.'
        }
      ],
      miniEssay: {
        id: 'm7b10-s3-e1',
        question: 'Một xạ thủ bắn $200$ viên đạn vào bia, trúng tâm $176$ viên. Hãy ước lượng số viên trúng tâm nếu xạ thủ đó bắn $50$ viên với phong độ tương tự.',
        hint: 'Tính tỉ lệ trúng $\\frac{176}{200} = 88\\%$, rồi nhân $50$.',
        rubricChecklist: ['Tính được tỉ lệ trúng $0{,}88$ ($88\\%$).', 'Ước lượng $50 \\cdot 0{,}88 = 44$ viên.'],
        sampleAnswer: 'Xác suất thực nghiệm bắn trúng tâm là $P = \\frac{176}{200} = 0{,}88$. Khi bắn $50$ viên, số viên trúng tâm dự kiến khoảng $50 \\cdot 0{,}88 = 44$ viên.'
      }
    }
  ]
};

// ============================================================================
// CHƯƠNG TRÌNH TOÁN LỚP 7 — SGK 2006 (9 BÀI: math-2006-7-1 .. math-2006-7-9)
// ============================================================================
function clone7(targetId: string, sourceId: string, overrideFirstTitle?: string): LectureStep[] {
  const base = MATH_CUSTOM_LECTURE_STEPS_MIDDLE_7[sourceId] || [];
  return base.map((st, idx) => ({
    ...st,
    stepTitle: idx === 0 && overrideFirstTitle ? overrideFirstTitle : st.stepTitle,
    miniQuiz: st.miniQuiz?.map((q, qi) => ({ ...q, id: `${targetId}-s${idx}-q${qi}` })),
    miniEssay: st.miniEssay ? { ...st.miniEssay, id: `${targetId}-s${idx}-e1` } : undefined
  }));
}

export const MATH_CUSTOM_LECTURE_STEPS_MIDDLE_7_ALL: Record<string, LectureStep[]> = {
  ...MATH_CUSTOM_LECTURE_STEPS_MIDDLE_7,
  'math-2006-7-1': clone7('math-2006-7-1', 'math-7-b1', '1. Số hữu tỉ $\\mathbb{Q}$, Lũy thừa & Tỉ lệ thức – Số thực (SGK 2006)'),
  'math-2006-7-2': [
    MATH_CUSTOM_LECTURE_STEPS_MIDDLE_7['math-7-b2'][0],
    MATH_CUSTOM_LECTURE_STEPS_MIDDLE_7['math-7-b2'][2],
    {
      stepTitle: '3. Mặt phẳng tọa độ $Oxy$ & Đồ thị Hàm số $y = ax$ ($a \\neq 0$)',
      stepType: 'example',
      quickIntuition:
        'Mặt phẳng $Oxy$ giống lưới bàn cờ hai chiều: hoành độ $x$ đi ngang, tung độ $y$ đi dọc! Còn đồ thị hàm số $y = ax$ ($a \\neq 0$) luôn là một **đường thẳng đi qua gốc tọa độ $O(0; 0)$**.',
      stepByStepNotes: [
        'Bước 1: Đọc tọa độ điểm $M(x_0; y_0)$ — luôn viết HOÀNH ĐỘ $x_0$ trước, TUNG ĐỘ $y_0$ sau!',
        'Bước 2: Để vẽ đồ thị $y = ax$, chỉ cần lấy thêm $1$ điểm $A(1; a)$ khác gốc $O(0; 0)$ rồi kẻ đường thẳng qua $O$ và $A$.',
        'Bước 3: Muốn kiểm tra điểm $M(x_0; y_0)$ có thuộc đồ thị không, thay $x = x_0$ vào tính xem có ra đúng $y_0$ không.'
      ],
      conceptSection:
        '• **4 góc phần tư**: Góc I ($x>0, y>0$); Góc II ($x<0, y>0$); Góc III ($x<0, y<0$); Góc IV ($x>0, y<0$).\n• **Hình dạng $y = ax$**: Nếu $a > 0$ đường đi lên ở góc I & III; nếu $a < 0$ đường đi xuống ở góc II & IV.',
      formulaSection: {
        primaryFormula: 'y = ax \\ (a \\neq 0) \\implies M(x_0; y_0) \\in (d) \\iff y_0 = a x_0',
        secondaryFormulas: ['O(0; 0) \\in (d), \\qquad A(1; a) \\in (d)'],
        variablesNote: '• Điểm nằm trên trục hoành $Ox$ có tung độ $y = 0$; điểm nằm trên trục tung $Oy$ có hoành độ $x = 0$.'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Viết ngược tọa độ thành $(y; x)$! Nhớ câu: "Hoành trước, Tung sau" — chữ H đứng trước chữ T trong bảng chữ cái.',
      teacherExplanation: 'Đồ thị $y = ax$ ($a \\neq 0$) chỉ cần $2$ điểm: gốc $O(0; 0)$ và $A(1; a)$ là vẽ chính xác tuyệt đối!',
      workedExample: {
        problem: 'Đồ thị hàm số $y = ax$ đi qua điểm $A(2; -6)$. Tìm hệ số $a$ và xét xem $B(-1; 3)$ có thuộc đồ thị không.',
        steps: [
          'Thay $x = 2, y = -6$ vào $y = ax \\implies -6 = 2a \\implies a = -3$. Vậy $y = -3x$.',
          'Thay $x = -1$ vào $y = -3x \\implies y = (-3)(-1) = 3$ (đúng bằng tung độ $B$). Vậy $B \\in$ đồ thị.'
        ],
        answer: '$a = -3$; $B(-1; 3)$ thuộc đồ thị.'
      },
      keyTakeaway: 'Tọa độ viết $(x; y)$; đồ thị $y = ax$ là đường thẳng đi qua gốc $O(0; 0)$ và $A(1; a)$.',
      miniQuiz: [
        {
          id: 'm2006-7-2-s3-q1',
          question: 'Điểm nào sau đây thuộc đồ thị hàm số $y = -2x$?',
          options: ['A. $(2; 4)$', 'B. $(-2; 4)$', 'C. $(1; 2)$', 'D. $(-1; -2)$'],
          correctIndex: 1,
          explanation: 'Thay $x = -2 \\implies y = (-2)(-2) = 4$ (khớp B).'
        },
        {
          id: 'm2006-7-2-s3-q2',
          question: 'Điểm $M(0; -5)$ nằm ở vị trí nào trên mặt phẳng tọa độ $Oxy$?',
          options: ['A. Trên trục hoành $Ox$', 'B. Trên trục tung $Oy$', 'C. Góc phần tư II', 'D. Góc phần tư IV'],
          correctIndex: 1,
          explanation: 'Hoành độ $x = 0$ nên $M$ nằm trên trục tung $Oy$.'
        }
      ],
      miniEssay: {
        id: 'm2006-7-2-s3-e1',
        question: 'Nêu cách vẽ đồ thị hàm số $y = 3x$ trên mặt phẳng tọa độ $Oxy$ và cho biết đồ thị nằm ở những góc phần tư nào.',
        hint: 'Lấy $O(0; 0)$ và $A(1; 3)$; vì $a = 3 > 0$ nên nằm ở góc I và III.',
        rubricChecklist: ['Chọn đúng $O(0;0)$ và $A(1;3)$ (hoặc điểm tương đương).', 'Xác định đúng góc phần tư I và III.'],
        sampleAnswer: 'Đồ thị hàm số $y = 3x$ là đường thẳng đi qua gốc $O(0; 0)$ và điểm $A(1; 3)$. Vì $a = 3 > 0$, đường thẳng nằm ở góc phần tư thứ I và thứ III.'
      }
    }
  ],
  'math-2006-7-3': [
    MATH_CUSTOM_LECTURE_STEPS_MIDDLE_7['math-7-b7'][1],
    {
      stepTitle: '1. Bảng Tần số ($n$) & Số Trung bình cộng ($\\overline{X}$), Mốt ($M_0$) (SGK 2006)',
      stepType: 'concept',
      quickIntuition:
        'Thay vì liệt kê $40$ con điểm lộn xộn, ta gom các giá trị giống nhau $x_i$ và đếm số lần xuất hiện $n_i$ (tần số) vào một **Bảng tần số** gọn gàng, rồi tính ngay điểm trung bình $\\overline{X}$ và giá trị phổ biến nhất $M_0$!',
      stepByStepNotes: [
        'Bước 1: Lập bảng hai dòng (hoặc hai cột): Giá trị ($x$) và Tần số ($n$). Tổng các tần số phải đúng bằng $N$.',
        'Bước 2: Nhân từng cặp $x_i \\cdot n_i$, cộng tất cả lại rồi chia cho $N$ để ra **Số trung bình cộng $\\overline{X}$**.',
        'Bước 3: Tìm cột có tần số $n_i$ **lớn nhất** $\\implies$ giá trị $x_i$ của cột đó chính là **Mốt $M_0$**!'
      ],
      conceptSection:
        '• **Dấu hiệu ($X$)**: Vấn đề quan tâm điều tra (ví dụ: điểm kiểm tra 15 phút của lớp 7A).\n• **Mốt ($M_0$)**: Giá trị có tần số lớn nhất trong bảng tần số (có thể có nhiều hơn một Mốt).',
      formulaSection: {
        primaryFormula: '\\overline{X} = \\frac{x_1 n_1 + x_2 n_2 + \\dots + x_k n_k}{N}',
        secondaryFormulas: ['N = n_1 + n_2 + \\dots + n_k, \\qquad M_0 = x_i \\text{ ứng với } \\max(n_i)'],
        variablesNote: '• $x_i$ là giá trị khác nhau của dấu hiệu, $n_i$ là tần số tương ứng, $N$ là số các giá trị.'
      },
      deepDiveSection:
        '• **Cạm bẫy kinh điển**: Khi hỏi "Mốt $M_0$ là bao nhiêu?", học sinh hay trả lời nhầm sang **tần số lớn nhất $n_{\\max}$** thay vì **giá trị $x_i$** tương ứng!',
      teacherExplanation: 'Mốt $M_0$ là **GIÁ TRỊ $x$** xuất hiện nhiều lần nhất, KHÔNG phải số lần xuất hiện $n$!',
      workedExample: {
        problem: 'Điểm kiểm tra của $10$ bạn gồm: bốn điểm $8$, ba điểm $7$, hai điểm $9$, một điểm $6$. Tính $\\overline{X}$ và tìm $M_0$.',
        steps: [
          'Tính tổng điểm: $8\\cdot 4 + 7\\cdot 3 + 9\\cdot 2 + 6\\cdot 1 = 32 + 21 + 18 + 6 = 77$.',
          'Số trung bình cộng: $\\overline{X} = \\frac{77}{10} = 7{,}7$.',
          'Tần số lớn nhất là $4$ (ứng với điểm $8$) $\\implies M_0 = 8$.'
        ],
        answer: '$\\overline{X} = 7{,}7$; $M_0 = 8$.'
      },
      keyTakeaway: '$\\overline{X} = \\frac{\\sum x_i n_i}{N}$; Mốt $M_0$ là giá trị $x_i$ có tần số $n_i$ lớn nhất.',
      miniQuiz: [
        {
          id: 'm2006-7-3-s2-q1',
          question: 'Cỡ giày bán được trong ngày: cỡ 38 ($5$ đôi), cỡ 39 ($12$ đôi), cỡ 40 ($8$ đôi). Mốt $M_0$ của dấu hiệu là:',
          options: ['A. $12$', 'B. $39$', 'C. $40$', 'D. $25$'],
          correctIndex: 1,
          explanation: 'Tần số lớn nhất là $12$ đôi, ứng với giá trị cỡ giày $M_0 = 39$.'
        },
        {
          id: 'm2006-7-3-s2-q2',
          question: 'Mẫu số liệu $4; 6; 6; 8; 6$ có số trung bình cộng bằng:',
          options: ['A. $5$', 'B. $6$', 'C. $6{,}4$', 'D. $30$'],
          correctIndex: 1,
          explanation: '$(4 + 6\\cdot 3 + 8) : 5 = 30 : 5 = 6$.'
        }
      ],
      miniEssay: {
        id: 'm2006-7-3-e1',
        question: 'Điểm trung bình $4$ bài kiểm tra là $7{,}5$. Hỏi bài thứ $5$ cần đạt bao nhiêu điểm để trung bình cả $5$ bài đạt đúng $8{,}0$?',
        hint: 'Tổng điểm $4$ bài đầu $= 4\\cdot 7{,}5 = 30$; tổng $5$ bài cần đạt $= 5\\cdot 8 = 40$.',
        rubricChecklist: ['Tính tổng $4$ bài là $30$, tổng $5$ bài mong muốn là $40$.', 'Suy ra bài thứ $5$ cần $40 - 30 = 10$ điểm.'],
        sampleAnswer: 'Tổng điểm $4$ bài đầu là $4 \\cdot 7{,}5 = 30$. Để trung bình $5$ bài là $8{,}0$, tổng điểm $5$ bài phải bằng $5 \\cdot 8{,}0 = 40$. Vậy bài thứ $5$ cần đạt $40 - 30 = 10$ điểm.'
      }
    },
    MATH_CUSTOM_LECTURE_STEPS_MIDDLE_7['math-7-b7'][2]
  ],
  'math-2006-7-4': clone7('math-2006-7-4', 'math-7-b3', '1. Đơn thức, Đơn thức đồng dạng & Đa thức (SGK 2006)'),
  'math-2006-7-5': [
    MATH_CUSTOM_LECTURE_STEPS_MIDDLE_7['math-7-b4'][0],
    MATH_CUSTOM_LECTURE_STEPS_MIDDLE_7['math-7-b4'][2],
    {
      stepTitle: '3. Định lí Py-ta-go thuận – đảo trong Tam giác vuông (SGK 2006)',
      stepType: 'example',
      quickIntuition:
        'Trong mọi tam giác vuông, diện tích hình vuông dựng trên cạnh huyền bằng ĐÚNG tổng diện tích hai hình vuông dựng trên hai cạnh góc vuông: $BC^2 = AB^2 + AC^2$! Kéo hai cạnh trên bảng vẽ **Δ Vuông** bên dưới để thấy ngay $3^2 + 4^2 = 5^2$!',
      stepByStepNotes: [
        'Bước 1 (Py-ta-go thuận): Xác định đâu là **cạnh huyền** (cạnh đối diện góc $90^\\circ$, dài nhất) đặt một mình ở một vế.',
        'Bước 2 (Tính cạnh góc vuông): Chuyển vế trừ $b^2 = c^2 - a^2$, rồi khai căn $b = \\sqrt{c^2 - a^2}$.',
        'Bước 3 (Py-ta-go đảo): Tính $a^2 + b^2$ và $c^2$ ($c$ lớn nhất); nếu bằng nhau thì tam giác đó VUÔNG tại đỉnh đối diện $c$!'
      ],
      conceptSection:
        '• **Các bộ ba Py-ta-go siêu phổ biến**: $(3; 4; 5)$, $(6; 8; 10)$, $(5; 12; 13)$, $(8; 15; 17)$.\n• **Py-ta-go đảo**: Dùng để chứng minh hai đoạn thẳng vuông góc khi biết đủ độ dài $3$ cạnh!',
      formulaSection: {
        primaryFormula: '\\triangle ABC \\text{ vuông tại } A \\iff BC^2 = AB^2 + AC^2',
        secondaryFormulas: ['AB = \\sqrt{BC^2 - AC^2}, \\qquad \\text{Đường chéo hình vuông cạnh } a: d = a\\sqrt{2}'],
        variablesNote: '• Bấm **Δ Vuông** trên bảng 2D bên dưới và kéo đỉnh $B$ hoặc $C$ để thử các bộ ba Py-ta-go!'
      },
      deepDiveSection:
        '• **Cạm bẫy**: Quên khai căn ở bước cuối (ghi $BC = 25$ thay vì $\\sqrt{25} = 5$) hoặc đặt nhầm cạnh góc vuông đứng một mình bên vế trái!',
      teacherExplanation: 'Cạnh HUYỀN luôn đứng một mình ở một vế: $\\text{Huyền}^2 = \\text{Góc vuông}_1^2 + \\text{Góc vuông}_2^2$!',
      workedExample: {
        problem: 'Cho $\\triangle MNP$ có $MN = 5\\text{ cm}, MP = 12\\text{ cm}, NP = 13\\text{ cm}$. $\\triangle MNP$ có vuông không? Vuông tại đâu?',
        steps: [
          'Cạnh dài nhất là $NP = 13\\text{ cm}$ với $NP^2 = 13^2 = 169$.',
          'Tổng bình phương hai cạnh kia: $MN^2 + MP^2 = 5^2 + 12^2 = 25 + 144 = 169$.',
          'Vì $NP^2 = MN^2 + MP^2$ nên theo Py-ta-go đảo, $\\triangle MNP$ vuông tại đỉnh đối diện $NP$ là đỉnh $M$.'
        ],
        answer: 'Vuông tại $M$.'
      },
      keyTakeaway: 'Vuông tại $A \\iff BC^2 = AB^2 + AC^2$; dùng Py-ta-go đảo kiểm tra góc vuông qua $3$ cạnh.',
      miniQuiz: [
        {
          id: 'm2006-7-5-s3-q1',
          question: 'Tam giác vuông có cạnh huyền $10\\text{ cm}$ và một cạnh góc vuông $6\\text{ cm}$. Cạnh góc vuông còn lại bằng:',
          options: ['A. $4\\text{ cm}$', 'B. $8\\text{ cm}$', 'C. $\\sqrt{136}\\text{ cm}$', 'D. $64\\text{ cm}$'],
          correctIndex: 1,
          explanation: '$\\sqrt{10^2 - 6^2} = \\sqrt{100 - 36} = \\sqrt{64} = 8\\text{ cm}$.'
        },
        {
          id: 'm2006-7-5-s3-q2',
          question: 'Tam giác có ba cạnh nào sau đây là tam giác vuông?',
          options: ['A. $4; 5; 6$', 'B. $6; 8; 10$', 'C. $5; 7; 9$', 'D. $2; 3; 4$'],
          correctIndex: 1,
          explanation: '$6^2 + 8^2 = 36 + 64 = 100 = 10^2$.'
        }
      ],
      miniEssay: {
        id: 'm2006-7-5-e1',
        question: 'Một chiếc thang dài $5\\text{ m}$ tựa vào tường, chân thang cách chân tường $3\\text{ m}$. Tính độ cao từ mặt đất lên đến đầu thang.',
        hint: 'Thang, tường và mặt đất tạo thành tam giác vuông cạnh huyền $5\\text{ m}$, cạnh đáy $3\\text{ m}$.',
        rubricChecklist: ['Áp dụng $h^2 = 5^2 - 3^2 = 16$.', 'Kết luận đầu thang cao $\\sqrt{16} = 4\\text{ m}$.'],
        sampleAnswer: 'Áp dụng định lí Py-ta-go cho tam giác vuông tạo bởi thang, tường và mặt đất: $h = \\sqrt{5^2 - 3^2} = \\sqrt{25 - 9} = \\sqrt{16} = 4\\text{ m}$.'
      }
    }
  ],
  'math-2006-7-6': clone7('math-2006-7-6', 'math-7-b5', '1. Quan hệ Góc–Cạnh, Đường Vuông góc – Đường Xiên & Bất đẳng thức Tam giác (SGK 2006)'),
  'math-2006-7-7': [
    MATH_CUSTOM_LECTURE_STEPS_MIDDLE_7['math-7-b8'][0],
    MATH_CUSTOM_LECTURE_STEPS_MIDDLE_7['math-7-b8'][1],
    {
      stepTitle: '3. Số thực $\\mathbb{R}$ & Đồ thị $y = ax$ trong Hệ tọa độ $Oxy$ (SGK 2006)',
      stepType: 'example',
      quickIntuition:
        'Kết hợp Số thực $\\mathbb{R}$ với Hệ tọa độ $Oxy$: mỗi điểm trên trục $Ox$ và $Oy$ ứng với một số thực duy nhất, giúp vẽ liên tục đường thẳng $y = ax$ qua gốc $O(0; 0)$!',
      stepByStepNotes: [
        'Bước 1: Biết tìm giá trị hàm số $y = f(x)$ tại một số thực $x_0$ bất kì (kể cả số vô tỉ như $\\sqrt{2}$).',
        'Bước 2: Xác định điểm $A(1; a)$ và nối với gốc $O(0; 0)$ để vẽ đường thẳng $y = ax$.',
        'Bước 3: Tìm giao điểm hay kiểm tra điểm thuộc đồ thị bằng phép thế $y_0 = ax_0$.'
      ],
      conceptSection:
        '• **Hàm số $y = f(x)$**: Với mỗi giá trị của $x$ ta xác định được **chỉ một** giá trị tương ứng của $y$.\n• **Độ dốc đường thẳng $y = ax$**: $|a|$ càng lớn đường càng dốc đứng.',
      formulaSection: {
        primaryFormula: 'y = ax \\ (a \\neq 0), \\qquad A(x_0; y_0) \\in (d) \\iff y_0 = ax_0',
        secondaryFormulas: ['f(x_0) \\text{ là giá trị hàm số tại } x = x_0'],
        variablesNote: '• Điểm $M(x_0; ax_0)$ luôn nằm trên đồ thị $y = ax$.'
      },
      deepDiveSection:
        '• **Lưu ý**: Đường tròn hay hình chữ nhật không phải đồ thị một hàm số $y = f(x)$ vì ứng với $1$ hoành độ $x$ có thể có $2$ tung độ $y$ khác nhau.',
      teacherExplanation: 'Với mỗi $x$ chỉ sinh ra duy nhất $1$ giá trị $y$ thì đó mới gọi là hàm số!',
      workedExample: {
        problem: 'Cho hàm số $y = f(x) = 2x^2 - 1$. Tính $f(\\sqrt{3})$ và $f(-2)$.',
        steps: [
          '$f(\\sqrt{3}) = 2(\\sqrt{3})^2 - 1 = 2\\cdot 3 - 1 = 5$.',
          '$f(-2) = 2(-2)^2 - 1 = 2\\cdot 4 - 1 = 7$.'
        ],
        answer: '$f(\\sqrt{3}) = 5$, $f(-2) = 7$.'
      },
      keyTakeaway: 'Mỗi $x$ chỉ cho một $y$; thay $x_0$ kiểm tra $y_0 = ax_0$ để xét điểm thuộc đồ thị $y = ax$.',
      miniQuiz: [
        {
          id: 'm2006-7-7-s3-q1',
          question: 'Cho hàm số $y = f(x) = -\\frac{1}{2}x + 3$. Giá trị $f(-4)$ bằng:',
          options: ['A. $1$', 'B. $5$', 'C. $-5$', 'D. $2$'],
          correctIndex: 1,
          explanation: '$f(-4) = -\\frac{1}{2}(-4) + 3 = 2 + 3 = 5$.'
        },
        {
          id: 'm2006-7-7-s3-q2',
          question: 'Tìm $m$ để điểm $M(2; m)$ thuộc đồ thị hàm số $y = -3{,}5x$:',
          options: ['A. $m = -7$', 'B. $m = 7$', 'C. $m = -1{,}75$', 'D. $m = 5$'],
          correctIndex: 0,
          explanation: '$m = -3{,}5 \\cdot 2 = -7$.'
        }
      ],
      miniEssay: {
        id: 'm2006-7-7-e1',
        question: 'Cho hàm số $y = \\frac{1}{2}x$. Tìm tọa độ điểm $A$ nằm trên đồ thị có hoành độ $x = -6$, và điểm $B$ nằm trên đồ thị có tung độ $y = 4$.',
        hint: 'Thay $x = -6$ tìm $y_A$; thay $y = 4$ giải $4 = \\frac{1}{2}x_B$.',
        rubricChecklist: ['Tính đúng $A(-6; -3)$.', 'Tính đúng $B(8; 4)$.'],
        sampleAnswer: 'Với $x = -6 \\implies y = \\frac{1}{2}(-6) = -3$, vậy $A(-6; -3)$. Với $y = 4 \\implies 4 = \\frac{1}{2}x \\implies x = 8$, vậy $B(8; 4)$.'
      }
    }
  ],
  'math-2006-7-8': clone7('math-2006-7-8', 'math-7-b3', '1. Đa thức một biến sắp xếp, Cộng trừ & Nghiệm (SGK 2006)'),
  'math-2006-7-9': [
    {
      stepTitle: '1. Định lí Py-ta-go & Ứng dụng tính Độ dài trên Δ Vuông',
      stepType: 'concept',
      quickIntuition:
        'Mở bảng vẽ **Δ Vuông** bên dưới và bật tỉ lệ $3-4-5$ hay $5-12-13$: hai bình phương cạnh góc vuông cộng lại luôn vừa khít bằng bình phương cạnh huyền!',
      stepByStepNotes: [
        'Bước 1: Xác định đỉnh góc vuông để gọi tên đúng cạnh huyền.',
        'Bước 2: Nếu tính cạnh huyền thì CỘNG ($c = \\sqrt{a^2 + b^2}$); nếu tính cạnh góc vuông thì TRỪ ($a = \\sqrt{c^2 - b^2}$).',
        'Bước 3: Áp dụng Py-ta-go đảo để nhận biết tam giác vuông từ độ dài $3$ cạnh.'
      ],
      conceptSection:
        '• **Thuận**: $\\triangle ABC$ vuông tại $A \\implies BC^2 = AB^2 + AC^2$.\n• **Đảo**: $BC^2 = AB^2 + AC^2 \\implies \\triangle ABC$ vuông tại $A$.',
      formulaSection: {
        primaryFormula: 'c^2 = a^2 + b^2 \\quad (\\text{cạnh huyền } c)',
        secondaryFormulas: ['a = \\sqrt{c^2 - b^2}, \\qquad \\text{Đường cao } \\triangle \\text{ đều cạnh } a: h = \\frac{a\\sqrt{3}}{2}'],
        variablesNote: '• Hãy kéo trực tiếp các đỉnh tam giác vuông trên bảng 2D bên dưới để xem $a^2 + b^2$ và $c^2$ khớp từng milimét!'
      },
      deepDiveSection:
        '• **Mẹo giải nhanh**: Với tam giác cân $ABC$ tại $A$, hạ đường cao $AH$ xuống đáy $BC$ sẽ chia đáy làm đôi ($HB = HC = \\frac{BC}{2}$), tạo ra hai tam giác vuông áp dụng được Py-ta-go!',
      teacherExplanation: 'Gặp tam giác cân biết $3$ cạnh muốn tìm đường cao? Hạ $AH \\perp BC$ chia đôi đáy rồi dùng Py-ta-go ngay!',
      workedExample: {
        problem: 'Cho $\\triangle ABC$ cân tại $A$ có $AB = AC = 10\\text{ cm}$, đáy $BC = 12\\text{ cm}$. Tính đường cao $AH$.',
        steps: [
          'Trong tam giác cân, đường cao $AH$ đồng thời là trung tuyến nên $HB = HC = 12 : 2 = 6\\text{ cm}$.',
          'Trong $\\triangle AHB$ vuông tại $H$: $AH = \\sqrt{AB^2 - HB^2} = \\sqrt{10^2 - 6^2} = \\sqrt{64} = 8\\text{ cm}$.'
        ],
        answer: '$AH = 8\\text{ cm}$.'
      },
      keyTakeaway: 'Tính huyền cộng bình phương, tính cạnh góc vuông trừ bình phương; cân hạ cao chia đôi đáy.',
      miniQuiz: [
        {
          id: 'm2006-7-9-s1-q1',
          question: 'Đường chéo của một hình chữ nhật kích thước $9\\text{ cm} \\times 12\\text{ cm}$ bằng:',
          options: ['A. $15\\text{ cm}$', 'B. $21\\text{ cm}$', 'C. $14\\text{ cm}$', 'D. $\\sqrt{63}\\text{ cm}$'],
          correctIndex: 0,
          explanation: '$d = \\sqrt{9^2 + 12^2} = \\sqrt{81 + 144} = \\sqrt{225} = 15\\text{ cm}$.'
        },
        {
          id: 'm2006-7-9-s1-q2',
          question: 'Cho $\\triangle ABC$ vuông cân tại $A$ có $AB = 3\\text{ cm}$. Bình phương cạnh huyền $BC^2$ bằng:',
          options: ['A. $9$', 'B. $18$', 'C. $6$', 'D. $12$'],
          correctIndex: 1,
          explanation: '$BC^2 = 3^2 + 3^2 = 18$.'
        }
      ],
      miniEssay: {
        id: 'm2006-7-9-s1-e1',
        question: 'Tính chiều cao của tam giác đều $ABC$ có cạnh bằng $6\\text{ cm}$ (giữ nguyên căn thức nếu cần).',
        hint: 'Hạ $AH \\perp BC \\implies BH = 3\\text{ cm}$, áp dụng Py-ta-go cho $\\triangle ABH$.',
        rubricChecklist: ['Chỉ ra $BH = 3\\text{ cm}$.', 'Tính $AH = \\sqrt{6^2 - 3^2} = \\sqrt{27} = 3\\sqrt{3}\\text{ cm}$.'],
        sampleAnswer: 'Hạ đường cao $AH$ xuống $BC$, ta có $BH = \\frac{6}{2} = 3\\text{ cm}$. Theo định lí Py-ta-go: $AH = \\sqrt{6^2 - 3^2} = \\sqrt{36 - 9} = \\sqrt{27} \\approx 5{,}2\\text{ cm}$.'
      }
    },
    MATH_CUSTOM_LECTURE_STEPS_MIDDLE_7['math-7-b5'][1],
    MATH_CUSTOM_LECTURE_STEPS_MIDDLE_7['math-7-b5'][2]
  ]
};
