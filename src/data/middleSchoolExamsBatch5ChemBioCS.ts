import { ExamPaper, ExamQuestion } from '../types';
import { safeExamSnippet } from './examSnippetHelper';

const THCS_SCHOOLS_B = [
  'Trường THCS Đoàn Thị Điểm (Hà Nội)',
  'Trường THCS Nghĩa Tân (Cầu Giấy)',
  'Trường THCS Nguyễn Tất Thành (ĐHSP Hà Nội)',
  'Trường THCS Colette (Quận 3, TP.HCM)',
  'Trường THCS Lê Văn Tám (Bình Thạnh, TP.HCM)',
  'Trường THCS Nguyễn Du (TP.HCM)',
  'Trường THCS Tây Sơn (Đà Nẵng)',
  'Trường THCS Nguyễn Tri Phương (Huế)',
  'Trường THCS Đặng Thai Mai (Vinh)',
  'Trường THCS Trần Mai Ninh (Thanh Hóa)',
  'Trường THCS Lê Ngọc Hân (Hai Bà Trưng)',
  'Trường THCS Bình Chuẩn (Bình Dương)',
  'Trường THCS Vĩnh Phúc (Bến Tre)',
  'Trường THCS Nam Từ Liêm (Hà Nội)',
  'Trường THCS Thực Nghiệm Victory'
];

type Grade68 = 'Lớp 6' | 'Lớp 7' | 'Lớp 8';
type TermKind = 'giua_ki' | 'cuoi_ki';

interface ThcsSpec {
  grade: Grade68;
  term: TermKind;
  variant: number; // 0..14
}

function buildChemistryThcsQuestions(spec: ThcsSpec): {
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

  if (grade === 'Lớp 6') {
    const oxyVol = (a + 2) * 100; // 400..800 L
    const questions: ExamQuestion[] = [
      {
        number: 'Câu 1 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: term === 'giua_ki'
          ? `Quá trình nước lỏng trong ấm đun chuyển thành hơi nước khi sôi được gọi là sự:\nA. Bay hơi / Hóa hơi   B. Ngưng tụ   C. Đông đặc   D. Nóng chảy`
          : `Phương pháp thích hợp nhất để tách cát lẫn trong nước biển (nước muối) là:\nA. Lọc qua giấy lọc   B. Chiết bằng phễu chiết   C. Dùng nam châm   D. Chưng cất trực tiếp không qua lọc`,
        solution: `**Đáp án đúng: A.**\n${
          term === 'giua_ki'
            ? 'Chất chuyển từ thể lỏng sang thể khí gọi là sự hóa hơi (bay hơi/sôi).'
            : 'Cát không tan bị giữ lại trên giấy lọc, nước muối đi qua phễu lọc.'
        }`,
        keyFormulasOrHints: [term === 'giua_ki' ? 'Các quá trình chuyển thể' : 'Lọc tách chất rắn không tan khỏi chất lỏng'],
        simulationLink: {
          type: 'chemistry',
          targetId: term === 'giua_ki' ? 'states_of_matter_2d' : 'mixture_separation_2d',
          label: term === 'giua_ki' ? 'Mô phỏng Ba thể của chất 2D' : 'Mô phỏng Tách chất 2D'
        }
      },
      {
        number: 'Câu 2 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Trong không khí khô sạch, khí nitrogen ($N_2$) và khí oxygen ($O_2$) chiếm tỉ lệ thể tích lần lượt xấp xỉ là:\nA. $78\\%$ và $21\\%$   B. $21\\%$ và $78\\%$   C. $50\\%$ và $50\\%$   D. $80\\%$ và $10\\%$`,
        solution: `**Đáp án đúng: A.**\nKhông khí gồm khoảng $78\\%$ nitrogen, $21\\%$ oxygen và $1\\%$ khí khác ($CO_2$, hơi nước, khí hiếm).`,
        keyFormulasOrHints: ['V_O2 ≈ 21% V_không khí']
      },
      {
        number: 'Câu 3 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: term === 'giua_ki'
          ? `Để đo thể tích $45\\text{ mL}$ nước cất trong phòng thí nghiệm KHTN 6 một cách chính xác nhất, ta dùng dụng cụ nào?\nA. Ống đong chia độ   B. Cân đồng hồ   C. Nhiệt kế thủy ngân   D. Kính lúp`
          : `Hỗn hợp đồng nhất của hai hay nhiều chất (trong đó chất tan phân bố đều vào dung môi) được gọi là:\nA. Dung dịch   B. Huyền phù   C. Nhũ tương   D. Chất tinh khiết`,
        solution: `**Đáp án đúng: A.**\n${
          term === 'giua_ki'
            ? 'Ống đong hoặc pipet dùng để đo thể tích chất lỏng.'
            : 'Dung dịch là hỗn hợp đồng nhất giữa dung môi và chất tan (VD: nước muối, nước đường).'
        }`,
        keyFormulasOrHints: [term === 'giua_ki' ? 'Dụng cụ đo thể tích chất lỏng' : 'Phân biệt dung dịch, huyền phù, nhũ tương']
      },
      {
        number: 'Câu 4 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Nhóm vật liệu nào sau đây dẫn điện và dẫn nhiệt tốt, thường dùng làm dây điện và xoong nồi?\nA. Kim loại (đồng, nhôm)   B. Nhựa PVC   C. Thủy tinh   D. Cao su tự nhiên`,
        solution: `**Đáp án đúng: A.**\nKim loại đồng, nhôm có độ dẫn điện, dẫn nhiệt cao; nhựa và cao su cách điện.`,
        keyFormulasOrHints: ['Tính chất vật liệu thông dụng']
      },
      {
        number: 'Câu 5 (Đúng / Sai)',
        points: '1.5 điểm',
        content: `Xét tính đúng sai (Hóa học KHTN 6 – ${termLabel}):\na) Nước tinh khiết sôi ở $100^\\circ\\text{C}$ và đông đặc ở $0^\\circ\\text{C}$ (áp suất $1\\text{ atm}$).\nb) Khi ngọn lửa dầu ăn trên chảo bùng cháy, ta nên dội thật nhiều nước lạnh trực tiếp vào chảo.\nc) Đá vôi (thành phần chính là $CaCO_3$) là nguyên liệu sản xuất xi măng và vôi sống.\nd) Phương pháp chiết dùng để tách hai chất lỏng không tan vào nhau như dầu ăn và nước.`,
        solution: `a) **Đúng**.\nb) **Sai** (nước nặng hơn dầu sẽ làm dầu bắn tung tóe và cháy lan; cần đậy vung kín hoặc dùng bình chữa cháy để cắt nguồn oxygen).\nc) **Đúng**.\nd) **Đúng**.`,
        keyFormulasOrHints: ['An toàn dập tắt đám cháy dầu mỡ', 'Chiết tách chất lỏng không trộn lẫn']
      },
      {
        number: 'Bài 6 (Tự luận)',
        points: '2.0 điểm',
        content: `Một phòng học có thể tích không khí chứa lượng khí oxygen khoảng $${oxyVol}\\text{ L}$ (chiếm $21\\%$ thể tích không khí).\na) Tính tổng thể tích không khí có trong phòng (làm tròn 1 chữ số thập phân).\nb) Nêu $3$ biện pháp thiết thực để giữ bầu không khí quanh trường học luôn trong sạch.`,
        solution: `a) Thể tích không khí: $V_{\\text{kk}} = \\frac{${oxyVol} \\cdot 100}{21} \\approx ${(oxyVol * 100 / 21).toFixed(1)}\\text{ L}$.\nb) Trồng nhiều cây xanh; thu gom rác thải đúng nơi quy định và không đốt rác nhựa; đi xe đạp hoặc phương tiện công cộng hạn chế khí thải.`,
        keyFormulasOrHints: ['V_O2 = 0,21 · V_kk']
      },
      {
        number: 'Bài 7 (Tự luận Thực hành Tách chất)',
        points: '2.5 điểm',
        content: `Có một hỗn hợp gồm muối ăn, bột sắt và nước. Hãy trình bày quy trình từng bước để tách riêng từng chất ra khỏi hỗn hợp trên.`,
        solution: `Bước 1: Dùng nam châm rà vào hỗn hợp (hoặc lọc lấy phần rắn trước rồi dùng nam châm) để hút hết **bột sắt** ra ngoài.\nBước 2: Phần còn lại là dung dịch nước muối (muối tan trong nước) đem cô cạn (đun nóng cho nước bay hơi hết), thu được **muối ăn** kết tinh; nếu dùng bộ chưng cất có ống sinh hàn sẽ thu hồi được cả **nước tinh khiết**.`,
        keyFormulasOrHints: ['Nam châm tách Fe -> Cô cạn/chưng cất tách muối và nước']
      }
    ];
    return {
      questions,
      topics: ['# Ba thể & Chuyển thể', '# Oxygen & Không khí', '# Vật liệu – Nhiên liệu', '# Tách chất khỏi hỗn hợp'],
      termLabel
    };
  }

  if (grade === 'Lớp 7') {
    const atomSet = [
      { sym: 'Na', name: 'Sodium (Natri)', p: 11, n: 12, period: 3, grp: 'IA', val: 'I' },
      { sym: 'Mg', name: 'Magnesium (Magie)', p: 12, n: 12, period: 3, grp: 'IIA', val: 'II' },
      { sym: 'Al', name: 'Aluminium (Nhôm)', p: 13, n: 14, period: 3, grp: 'IIIA', val: 'III' },
      { sym: 'C', name: 'Carbon', p: 6, n: 6, period: 2, grp: 'IVA', val: 'IV' },
      { sym: 'O', name: 'Oxygen', p: 8, n: 8, period: 2, grp: 'VIA', val: 'II' },
      { sym: 'Ca', name: 'Calcium', p: 20, n: 20, period: 4, grp: 'IIA', val: 'II' }
    ][variant % 6];
    const massAmu = atomSet.p + atomSet.n;
    const questions: ExamQuestion[] = [
      {
        number: 'Câu 1 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Nguyên tử nguyên tố ${atomSet.name} (${atomSet.sym}) có $p = ${atomSet.p}$ proton và $n = ${atomSet.n}$ neutron. Số electron và khối lượng nguyên tử xấp xỉ (tính theo amu) lần lượt là:\nA. $${atomSet.p}\\text{ electron}$ và $${massAmu}\\text{ amu}$   B. $${atomSet.n}\\text{ electron}$ và $${atomSet.p}\\text{ amu}$   C. $${massAmu}\\text{ electron}$ và $${atomSet.p}\\text{ amu}$   D. $${atomSet.p * 2}\\text{ electron}$ và $${massAmu}\\text{ amu}$`,
        solution: `**Đáp án đúng: A.**\nNguyên tử trung hòa điện nên $e = p = ${atomSet.p}$. Khối lượng nguyên tử tập trung ở hạt nhân $\\approx p + n = ${atomSet.p} + ${atomSet.n} = ${massAmu}\\text{ amu}$.`,
        keyFormulasOrHints: ['Số e = Số p', 'M_nguyên tử ≈ p + n (amu)'],
        simulationLink: { type: 'chemistry', targetId: 'bohr_shells_2d', label: 'Mô phỏng Vỏ Electron Bohr 2D' }
      },
      {
        number: 'Câu 2 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Trong bảng tuần hoàn các nguyên tố hóa học, các nguyên tố cùng một **chu kì** có đặc điểm chung nào?\nA. Có cùng số lớp electron   B. Có cùng số electron lớp ngoài cùng   C. Có cùng số neutron   D. Đều là khí hiếm`,
        solution: `**Đáp án đúng: A.**\nSố thứ tự chu kì bằng số lớp electron trong nguyên tử.`,
        keyFormulasOrHints: ['Số thứ tự chu kì = số lớp electron']
      },
      {
        number: 'Câu 3 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Liên kết trong phân tử muối ăn ($NaCl$) được hình thành do sự cho – nhận electron giữa nguyên tử kim loại $Na$ và phi kim $Cl$ thuộc loại liên kết nào?\nA. Liên kết ion   B. Liên kết cộng hóa trị   C. Liên kết kim loại   D. Liên kết hydrogen`,
        solution: `**Đáp án đúng: A.**\n$Na$ nhường $1e$ tạo ion $Na^+$, $Cl$ nhận $1e$ tạo ion $Cl^-$, hai ion trái dấu hút nhau tạo liên kết ion.`,
        keyFormulasOrHints: ['Kim loại + Phi kim điển hình => Liên kết ion'],
        simulationLink: { type: 'chemistry', targetId: 'vsepr_bonding_2d', label: 'Mô phỏng Liên kết Hóa học 2D' }
      },
      {
        number: 'Câu 4 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Biết $Al$ có hóa trị $III$ và $O$ có hóa trị $II$. Công thức hóa học đúng của aluminium oxide là:\nA. $Al_2O_3$   B. $AlO$   C. $Al_3O_2$   D. $AlO_2$`,
        solution: `**Đáp án đúng: A.**\nTheo quy tắc hóa trị: $x \\cdot III = y \\cdot II \\implies \\frac{x}{y} = \\frac{2}{3} \\implies Al_2O_3$.`,
        keyFormulasOrHints: ['Quy tắc hóa trị: a · x = b · y']
      },
      {
        number: 'Câu 5 (Đúng / Sai)',
        points: '1.5 điểm',
        content: `Xét tính đúng sai (Hóa học KHTN 7 – ${termLabel}):\na) Đơn chất là chất tạo nên từ một nguyên tố hóa học.\nb) Khí $CO_2$ có liên kết cộng hóa trị.\nc) Hợp chất $CaCO_3$ có khối lượng phân tử bằng $100\\text{ amu}$ (với $Ca=40, C=12, O=16$).\nd) Nguyên tố ở nhóm VIIIA (khí hiếm) rất dễ tham gia phản ứng hóa học ở điều kiện thường.`,
        solution: `a) **Đúng**.\nb) **Đúng**.\nc) **Đúng** ($40 + 12 + 3 \\cdot 16 = 100$).\nd) **Sai** (khí hiếm có lớp vỏ electron ngoài cùng bền vững, rất trơ về mặt hóa học).`,
        keyFormulasOrHints: ['Tính khối lượng phân tử theo amu', 'Tính bền của khí hiếm']
      },
      {
        number: 'Bài 6 (Tự luận)',
        points: '2.0 điểm',
        content: `Nguyên tử ${atomSet.sym} có $${atomSet.p}$ proton và thuộc chu kì $${atomSet.period}$, nhóm $${atomSet.grp}$ trong bảng tuần hoàn.\na) Vẽ/mô tả sự phân bố electron trên các lớp vỏ của nguyên tử ${atomSet.sym}.\nb) Tính khối lượng phân tử của hợp chất tạo bởi ${atomSet.sym} (hóa trị ${atomSet.val}) và nguyên tố $O$ (hóa trị $II$) (biết $O = 16\\text{ amu}$, $Na=23, Mg=24, Al=27, C=12, Ca=40$).`,
        solution: `a) Tổng số $e = ${atomSet.p}$ phân bố vào $${atomSet.period}$ lớp (lớp 1 tối đa $2e$, lớp 2 tối đa $8e$, ...).\nb) Áp dụng quy tắc hóa trị lập công thức oxide của ${atomSet.sym}$ với oxygen rồi cộng khối lượng phân tử các nguyên tử có trong phân tử theo $\\text{amu}$.`,
        keyFormulasOrHints: ['Lớp 1: max 2e; Lớp 2: max 8e']
      },
      {
        number: 'Bài 7 (Tự luận Hóa trị & Thành phần phần trăm)',
        points: '2.5 điểm',
        content: `Cho hợp chất iron(III) oxide có công thức $Fe_2O_3$ (biết $Fe = 56\\text{ amu}, O = 16\\text{ amu}$).\na) Tính khối lượng phân tử của $Fe_2O_3$.\nb) Tính phần trăm khối lượng của nguyên tố sắt ($Fe$) và nguyên tố oxygen ($O$) trong hợp chất trên.`,
        solution: `a) $M_{Fe_2O_3} = 2 \\cdot 56 + 3 \\cdot 16 = 112 + 48 = 160\\text{ amu}$.\nb) $\\%m_{Fe} = \\frac{112}{160} \\cdot 100\\% = 70\\%$; $\\%m_{O} = 100\\% - 70\\% = 30\\%$.`,
        keyFormulasOrHints: ['%m_A = (n_A · M_A / M_hợp chất) · 100%']
      }
    ];
    return {
      questions,
      topics: ['# Nguyên tử & Hạt cơ bản', '# Bảng tuần hoàn', '# Liên kết ion & Cộng hóa trị', '# Hóa trị & % Khối lượng'],
      termLabel
    };
  }

  // Hóa 8
  const molMg = (a * 0.1).toFixed(1);
  const massMg = (a * 0.1 * 24).toFixed(1);
  const volH2 = (a * 0.1 * 24.79).toFixed(3);
  const solConc = 10 + (variant % 4) * 5;
  const questions: ExamQuestion[] = [
    {
      number: 'Câu 1 (Trắc nghiệm)',
      points: '1.0 điểm',
      content: `Đốt cháy hoàn toàn $${massMg}\\text{ g}$ Magnesium ($Mg = 24$) trong khí oxygen dư thu được $${(a * 0.1 * 40).toFixed(1)}\\text{ g}$ $MgO$. Khối lượng khí oxygen đã phản ứng là:\nA. $${(a * 0.1 * 16).toFixed(1)}\\text{ g}$   B. $${(a * 0.1 * 32).toFixed(1)}\\text{ g}$   C. $${massMg}\\text{ g}$   D. $${(a * 0.1 * 40).toFixed(1)}\\text{ g}$`,
      solution: `**Đáp án đúng: A.**\nTheo Định luật bảo toàn khối lượng: $m_{Mg} + m_{O_2} = m_{MgO} \\implies m_{O_2} = ${(a * 0.1 * 40).toFixed(1)} - ${massMg} = ${(a * 0.1 * 16).toFixed(1)}\\text{ g}$.`,
      keyFormulasOrHints: ['ĐLBTKL: m_tham gia = m_sản phẩm'],
      simulationLink: { type: 'chemistry', targetId: 'mass_conservation_2d', label: 'Mô phỏng Bảo toàn Khối lượng 2D' }
    },
    {
      number: 'Câu 2 (Trắc nghiệm)',
      points: '1.0 điểm',
      content: `Thể tích của $${molMg}\\text{ mol}$ khí $H_2$ ở điều kiện chuẩn ($25^\\circ\\text{C}, 1\\text{ bar}$, $V_m = 24{,}79\\text{ L/mol}$) bằng:\nA. $${volH2}\\text{ L}$   B. $${(a * 0.1 * 22.4).toFixed(2)}\\text{ L}$   C. $${(a * 0.1 * 2).toFixed(1)}\\text{ L}$   D. $24{,}79\\text{ L}$`,
      solution: `**Đáp án đúng: A.**\n$V = n \\cdot 24{,}79 = ${molMg} \\cdot 24{,}79 = ${volH2}\\text{ L}$.`,
      keyFormulasOrHints: ['V_đkc = n · 24,79 (L)']
    },
    {
      number: 'Câu 3 (Trắc nghiệm)',
      points: '1.0 điểm',
      content: term === 'giua_ki'
        ? `Tỉ khối của khí $CO_2$ ($M = 44$) so với không khí ($M_{\\text{kk}} \\approx 29$) là:\nA. $\\approx 1{,}52$ (nặng hơn không khí)   B. $\\approx 0{,}66$ (nhẹ hơn không khí)   C. $2{,}0$   D. $1{,}0$`
        : `Dung dịch có $pH < 7$ làm giấy quỳ tím chuyển sang màu gì?\nA. Đỏ   B. Xanh   C. Không đổi màu   D. Vàng`,
      solution: term === 'giua_ki'
        ? `**Đáp án đúng: A.**\n$d_{CO_2/\\text{kk}} = \\frac{44}{29} \\approx 1{,}52 > 1$, nên khí $CO_2$ nặng hơn không khí.`
        : `**Đáp án đúng: A.**\nMôi trường acid ($pH < 7$) làm quỳ tím hóa đỏ; môi trường base ($pH > 7$) làm quỳ tím hóa xanh.`,
      keyFormulasOrHints: [term === 'giua_ki' ? 'd_A/kk = M_A / 29' : 'Acid: pH < 7 (quỳ đỏ); Base: pH > 7 (quỳ xanh)'],
      simulationLink: term === 'cuoi_ki'
        ? { type: 'chemistry', targetId: 'acid_base_oxide_2d', label: 'Mô phỏng Acid – Base – pH 2D' }
        : undefined
    },
    {
      number: 'Câu 4 (Trắc nghiệm)',
      points: '1.0 điểm',
      content: `Hòa tan hết $${b * 5}\\text{ g}$ đường vào nước thu được $200\\text{ g}$ dung dịch. Nồng độ phần trăm ($C\\%$) của dung dịch thu được là:\nA. $${((b * 5 * 100) / 200).toFixed(1)}\\%$   B. $${solConc}\\%$   C. $5\\%$   D. $25\\%$`,
      solution: `**Đáp án đúng: A.**\n$C\\% = \\frac{m_{ct}}{m_{dd}} \\cdot 100\\% = \\frac{${b * 5}}{200} \\cdot 100\\% = ${((b * 5 * 100) / 200).toFixed(1)}\\%$.`,
      keyFormulasOrHints: ['C% = (m_ct / m_dd) · 100%'],
      simulationLink: { type: 'chemistry', targetId: 'solution_solubility_2d', label: 'Mô phỏng Nồng độ & Độ tan 2D' }
    },
    {
      number: 'Câu 5 (Đúng / Sai)',
      points: '1.5 điểm',
      content: `Xét tính đúng sai (Hóa học KHTN 8 – ${termLabel}):\na) Phản ứng hóa học chỉ làm thay đổi liên kết giữa các nguyên tử, số lượng nguyên tử mỗi nguyên tố được bảo toàn.\nb) Tăng diện tích tiếp xúc chất rắn giúp tốc độ phản ứng xảy ra nhanh hơn.\nc) Oxide base (như $CuO, Fe_2O_3$) tác dụng được với dung dịch acid tạo muối và nước.\nd) Chất xúc tác bị tiêu hao hết sau khi phản ứng hóa học kết thúc.`,
      solution: `a) **Đúng**.\nb) **Đúng**.\nc) **Đúng**.\nd) **Sai** (chất xúc tác làm tăng tốc độ phản ứng nhưng còn nguyên về lượng và chất sau phản ứng).`,
      keyFormulasOrHints: ['Bản chất phản ứng hóa học', 'Vai trò chất xúc tác']
    },
    {
      number: 'Bài 6 (Tự luận Phương trình Hóa học)',
      points: '2.0 điểm',
      content: `Cân bằng các phương trình hóa học sau và cho biết tỉ lệ số nguyên tử/phân tử các chất:\na) $Fe + O_2 \\xrightarrow{t^\\circ} Fe_3O_4$\nb) $Al + HCl \\to AlCl_3 + H_2\\uparrow$\nc) $NaOH + H_2SO_4 \\to Na_2SO_4 + H_2O$.`,
      solution: `a) $3Fe + 2O_2 \\xrightarrow{t^\\circ} Fe_3O_4$ (tỉ lệ $3:2:1$).\nb) $2Al + 6HCl \\to 2AlCl_3 + 3H_2\\uparrow$ (tỉ lệ $2:6:2:3$).\nc) $2NaOH + H_2SO_4 \\to Na_2SO_4 + 2H_2O$ (tỉ lệ $2:1:1:2$).`,
      keyFormulasOrHints: ['Cân bằng số nguyên tử mỗi nguyên tố ở hai vế']
    },
    {
      number: 'Bài 7 (Tự luận Tính theo Phương trình Hóa học)',
      points: '2.5 điểm',
      content: `Cho $${massMg}\\text{ g}$ kim loại Magnesium ($Mg = 24$) tác dụng hoàn toàn với $200\\text{ mL}$ dung dịch hydrochloric acid ($HCl$) vừa đủ theo phương trình: $Mg + 2HCl \\to MgCl_2 + H_2\\uparrow$.\na) Tính số mol $Mg$ đã phản ứng và thể tích khí $H_2$ thu được ở điều kiện chuẩn ($24{,}79\\text{ L/mol}$).\nb) Tính nồng độ mol ($C_M$) của dung dịch $HCl$ đã dùng.`,
      solution: `a) $n_{Mg} = \\frac{${massMg}}{24} = ${molMg}\\text{ mol}$. Theo PTHH: $n_{H_2} = n_{Mg} = ${molMg}\\text{ mol} \\implies V_{H_2} = ${molMg} \\cdot 24{,}79 = ${volH2}\\text{ L}$.\nb) $n_{HCl} = 2 n_{Mg} = ${(a * 0.2).toFixed(1)}\\text{ mol}$. Đổi $200\\text{ mL} = 0{,}2\\text{ L} \\implies C_M(HCl) = \\frac{${(a * 0.2).toFixed(1)}}{0{,}2} = ${a}\\text{ M}$.`,
      keyFormulasOrHints: ['n = m / M', 'C_M = n / V (lít)']
    }
  ];
  return {
    questions,
    topics: ['# Bảo toàn khối lượng', '# Mol & Tỉ khối khí', '# Nồng độ dung dịch', '# Acid – Base – pH – Oxide'],
    termLabel
  };
}

function buildBiologyThcsQuestions(spec: ThcsSpec): {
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

  const a = (variant % 4) + 2; // 2..5
  const eyeMag = [10, 10, 15, 16][variant % 4];
  const objMag = [10, 40, 20, 40][variant % 4];

  if (grade === 'Lớp 6') {
    const questions: ExamQuestion[] = [
      {
        number: 'Câu 1 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Kính hiển vi quang học có thị kính ghi $10\\times$ và vật kính ghi $${objMag}\\times$. Độ phóng đại tổng cộng của mẫu vật quan sát là:\nA. $${10 * objMag}$ lần   B. $${10 + objMag}$ lần   C. $${objMag}$ lần   D. $10$ lần`,
        solution: `**Đáp án đúng: A.**\nĐộ phóng đại $=$ độ phóng đại thị kính $\\times$ độ phóng đại vật kính $= 10 \\cdot ${objMag} = ${10 * objMag}$ lần.`,
        keyFormulasOrHints: ['Độ phóng đại = Thị kính × Vật kính'],
        simulationLink: { type: 'biology', targetId: 'microscope_cell_compare_2d', label: 'Mô phỏng Kính hiển vi & Tế bào 2D' }
      },
      {
        number: 'Câu 2 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Bào quan nào có ở **tế bào thực vật** nhưng **không có** ở tế bào động vật, giúp thực vật thực hiện quang hợp?\nA. Lục lạp (và thành cellulose)   B. Nhân tế bào   C. Ti thể   D. Màng tế bào`,
        solution: `**Đáp án đúng: A.**\nTế bào thực vật có thành tế bào cellulose, lục lạp chứa diệp lục và không bào trung tâm lớn.`,
        keyFormulasOrHints: ['Điểm khác biệt: Thành cellulose & Lục lạp']
      },
      {
        number: 'Câu 3 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: term === 'giua_ki'
          ? `Từ $1$ tế bào ban đầu trải qua $${a}$ lần phân chia liên tiếp (nguyên phân), số tế bào con tạo thành là:\nA. $${Math.pow(2, a)}$ tế bào   B. $${2 * a}$ tế bào   C. $${a + 2}$ tế bào   D. $${Math.pow(2, a - 1)}$ tế bào`
          : `Nhóm thực vật nào sau đây đã có mạch dẫn nhưng chưa có hoa và hạt, sinh sản bằng bào tử?\nA. Dương xỉ   B. Rêu   C. Hạt trần (Thông)   D. Hạt kín`,
        solution: term === 'giua_ki'
          ? `**Đáp án đúng: A.**\nSau $n$ lần sinh sản phân đôi, $1$ tế bào tạo ra $2^n = 2^{${a}} = ${Math.pow(2, a)}$ tế bào con.`
          : `**Đáp án đúng: A.**\nDương xỉ có rễ, thân, lá thật và hệ mạch dẫn, sinh sản bằng bào tử ở mặt dưới lá.`,
        keyFormulasOrHints: [term === 'giua_ki' ? 'Số tế bào = 2^n' : 'Rêu (chưa có mạch) -> Dương xỉ -> Hạt trần -> Hạt kín']
      },
      {
        number: 'Câu 4 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Bệnh nào sau đây do **virus** gây ra (không điều trị khỏi bằng thuốc kháng sinh thông thường)?\nA. Cúm mùa / Sốt xuất huyết / COVID-19   B. Lao phổi   C. Tả do phẩy khuẩn   D. Uốn ván`,
        solution: `**Đáp án đúng: A.**\nCúm, sốt xuất huyết do virus gây ra; lao, tả, uốn ván do vi khuẩn gây ra.`,
        keyFormulasOrHints: ['Phân biệt bệnh do Virus và Vi khuẩn']
      },
      {
        number: 'Câu 5 (Đúng / Sai)',
        points: '1.5 điểm',
        content: `Xét tính đúng sai (Sinh học KHTN 6 – ${termLabel}):\na) Mọi cơ thể sống đều được cấu tạo từ tế bào.\nb) Tế bào nhân sơ (vi khuẩn) chưa có màng nhân bao bọc vật chất di truyền.\nc) Nấm thuộc giới Thực vật vì sống cố định và có khả năng quang hợp.\nd) Giun đất, ốc sên, châu chấu thuộc nhóm Động vật không xương sống.`,
        solution: `a) **Đúng**.\nb) **Đúng**.\nc) **Sai** (Nấm thuộc giới Nấm, sống dị dưỡng, không có lục lạp quang hợp).\nd) **Đúng**.`,
        keyFormulasOrHints: ['5 giới sinh vật', 'Tế bào nhân sơ vs nhân thực']
      },
      {
        number: 'Bài 6 (Tự luận)',
        points: '2.0 điểm',
        content: `Hãy trình bày cấu tạo 3 thành phần chính của một tế bào nhân thực và nêu sự khác nhau cơ bản giữa cấp độ tổ chức **mô**, **cơ quan** và **hệ cơ quan** ở cơ thể đa bào (lấy ví dụ minh họa ở cây xanh hoặc cơ thể người).`,
        solution: `Ba thành phần chính: màng tế bào (trao đổi chất), tế bào chất (chứa các bào quan, nơi diễn ra hoạt động sống) và nhân (chứa vật chất di truyền, điều khiển hoạt động tế bào).\n- **Mô**: tập hợp các tế bào giống nhau cùng thực hiện một chức năng (VD: mô cơ).\n- **Cơ quan**: nhiều mô phối hợp (VD: dạ dày, lá cây).\n- **Hệ cơ quan**: nhiều cơ quan phối hợp (VD: hệ tiêu hóa).`,
        keyFormulasOrHints: ['Tế bào -> Mô -> Cơ quan -> Hệ cơ quan -> Cơ thể']
      },
      {
        number: 'Bài 7 (Tự luận Phân loại & Đa dạng sinh học)',
        points: '2.5 điểm',
        content: `Dựa vào các đặc điểm: có cánh/không cánh, có xương sống/không xương sống, sống dưới nước/trên cạn, hãy lập khóa lưỡng phân đơn giản để phân loại $4$ loài: **Cá chép, Chim bồ câu, Châu chấu, Mèo** và nêu $2$ vai trò của đa dạng sinh học đối với tự nhiên.`,
        solution: `Khóa lưỡng phân:\n1a. Có xương sống -> đi đến bước 2.\n1b. Không có xương sống -> **Châu chấu**.\n2a. Có cánh, cơ thể phủ lông vũ -> **Chim bồ câu**.\n2b. Không có cánh -> đi đến bước 3.\n3a. Thở bằng mang, sống dưới nước -> **Cá chép**.\n3b. Thở bằng phổi, có lông mao -> **Mèo**.\nVai trò: duy trì cân bằng hệ sinh thái, cung cấp lương thực, dược liệu và bảo vệ đất/nước.`,
        keyFormulasOrHints: ['Nguyên tắc khóa lưỡng phân: chia đôi theo cặp đặc điểm đối lập']
      }
    ];
    return {
      questions,
      topics: ['# Kính hiển vi & Tế bào', '# Virus & Vi khuẩn', '# Phân loại 5 giới', '# Đa dạng Thực vật & Động vật'],
      termLabel
    };
  }

  if (grade === 'Lớp 7') {
    const questions: ExamQuestion[] = [
      {
        number: 'Câu 1 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Nguyên liệu đầu vào của quá trình **quang hợp** ở thực vật gồm:\nA. Khí $CO_2$, nước ($H_2O$) với năng lượng ánh sáng và lục lạp   B. Glucose và khí $O_2$   C. Khí $O_2$ và hơi nước   D. Muối khoáng và tinh bột`,
        solution: `**Đáp án đúng: A.**\nPhương trình chữ quang hợp: Nước + Carbon dioxide $\\xrightarrow{\\text{Ánh sáng, Diệp lục}}$ Chất hữu cơ (Glucose/Tinh bột) + Oxygen.`,
        keyFormulasOrHints: ['6CO2 + 6H2O -> C6H12O6 + 6O2'],
        simulationLink: { type: 'biology', targetId: 'photosynthesis_calvin_2d', label: 'Mô phỏng Quang hợp 2D' }
      },
      {
        number: 'Câu 2 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Bộ phận nào trên bề mặt lá đóng vai trò chính trong sự **trao đổi khí** ($CO_2, O_2$) và thoát hơi nước?\nA. Khí khổng (tế bào hạt đậu)   B. Mạch gỗ   C. Chóp rễ   D. Lông hút`,
        solution: `**Đáp án đúng: A.**\nKhí khổng đóng mở linh hoạt giúp trao đổi khí và điều tiết lượng hơi nước thoát ra ngoài.`,
        keyFormulasOrHints: ['Khí khổng mở -> CO2 vào, O2 & H2O ra']
      },
      {
        number: 'Câu 3 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Trong thân cây hai lá mầm, nước và muối khoáng được vận chuyển chủ yếu từ rễ lên lá theo đường nào?\nA. Mạch gỗ (Xylem)   B. Mạch rây (Phloem)   C. Tầng biểu bì   D. Khí khổng`,
        solution: `**Đáp án đúng: A.**\nMạch gỗ vận chuyển dòng đi lên (nước và muối khoáng); mạch rây vận chuyển chất hữu cơ từ lá xuống các cơ quan.`,
        keyFormulasOrHints: ['Mạch gỗ: lên (Nước + Khoáng); Mạch rây: xuống (Chất hữu cơ)']
      },
      {
        number: 'Câu 4 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Hiện tượng ngọn cây non đặt cạnh cửa sổ luôn uốn cong hướng về phía có ánh nắng là biểu hiện của hình thức cảm ứng nào?\nA. Tính hướng sáng dương   B. Tính hướng đất dương   C. Tập tính học được   D. Sinh sản vô tính`,
        solution: `**Đáp án đúng: A.**\nThân và ngọn cây có tính hướng sáng dương (về phía ánh sáng) để tối ưu quang hợp.`,
        keyFormulasOrHints: ['Thân: hướng sáng dương; Rễ: hướng trọng lực & hướng nước dương']
      },
      {
        number: 'Câu 5 (Đúng / Sai)',
        points: '1.5 điểm',
        content: `Xét tính đúng sai (Sinh học KHTN 7 – ${termLabel}):\na) Hô hấp tế bào giải phóng năng lượng ATP cung cấp cho các hoạt động sống.\nb) Để lá cây xanh tươi trước khi làm thí nghiệm thử tinh bột bằng dung dịch iodine, cần đặt chậu cây trong tối $48\\text{ giờ}$ trước khi che băng giấy đen.\nc) Nhện giăng tơ và ong xây tổ là tập tính học được.\nd) Nhân giống bằng giâm cành, chiết cành, ghép cành là hình thức sinh sản vô tính giúp giữ nguyên đặc tính tốt của cây mẹ.`,
        solution: `a) **Đúng**.\nb) **Đúng** (để tiêu hết tinh bột có sẵn trong lá trước khi chiếu sáng phần không che).\nc) **Sai** (đây là tập tính bẩm sinh, sinh ra đã có, di truyền được).\nd) **Đúng**.`,
        keyFormulasOrHints: ['Thuốc thử iodine (I2) nhận biết tinh bột tạo màu xanh tím']
      },
      {
        number: 'Bài 6 (Tự luận)',
        points: '2.0 điểm',
        content: `So sánh **quang hợp** và **hô hấp tế bào** về: nơi diễn ra, nguyên liệu, sản phẩm và sự biến đổi năng lượng. Giải thích vì sao ban đêm không nên để nhiều chậu cây xanh trong phòng ngủ đóng kín cửa.`,
        solution: `- Quang hợp: ở lục lạp, lấy $CO_2 + H_2O$ tạo glucose $+ O_2$, tích lũy quang năng thành hóa năng.\n- Hô hấp tế bào: ở ti thể (mọi tế bào sống), dùng glucose $+ O_2$ tạo $CO_2 + H_2O$ và giải phóng năng lượng ATP.\n- Ban đêm không có ánh sáng nên cây ngừng quang hợp nhưng vẫn hô hấp mạnh, lấy $O_2$ và thải ra $CO_2$, dễ gây ngạt thở trong phòng kín.`,
        keyFormulasOrHints: ['Quang hợp (lục lạp) vs Hô hấp tế bào (ti thể)']
      },
      {
        number: 'Bài 7 (Tự luận Sinh trưởng & Sinh sản)',
        points: '2.5 điểm',
        content: `Phân biệt sinh sản vô tính và sinh sản hữu tính ở sinh vật. Tại sao nông dân thường cắt tỉa cành khi trồng cây ăn quả hoặc giữ độ ẩm thích hợp khi bảo quản hạt giống khô?`,
        solution: `Sinh sản vô tính chỉ cần một cá thể gốc (không có sự kết hợp giao tử đực và cái), con giống hệt mẹ; sinh sản hữu tính có sự thụ tinh giữa giao tử đực và cái tạo hợp tử, tăng đa dạng di truyền.\nGiữ hạt giống khô và thoáng mát giúp giảm cường độ hô hấp của hạt, tránh nảy mầm sớm và hao hụt chất dự trữ.`,
        keyFormulasOrHints: ['Giảm độ ẩm/nhiệt độ -> giảm hô hấp hạt giống']
      }
    ];
    return {
      questions,
      topics: ['# Quang hợp & Hô hấp tế bào', '# Trao đổi khí & Vận chuyển', '# Cảm ứng & Tập tính', '# Sinh trưởng & Sinh sản'],
      termLabel
    };
  }

  // Sinh học 8
  const volBloodMl = a * 200;
  const questions: ExamQuestion[] = [
    {
      number: 'Câu 1 (Trắc nghiệm)',
      points: '1.0 điểm',
      content: `Enzyme **amylase** có trong nước bọt giúp tiêu hóa bước đầu chất dinh dưỡng nào ngay tại khoang miệng?\nA. Tinh bột (thành đường maltose)   B. Protein   C. Lipid (chất béo)   D. Cellulose`,
      solution: `**Đáp án đúng: A.**\nAmylase nước bọt xúc tác thủy phân một phần tinh bột chín thành đường maltose.`,
      keyFormulasOrHints: ['Miệng: Amylase (tinh bột); Dạ dày: Pepsin (protein)'],
      simulationLink: { type: 'biology', targetId: 'digestion_enzymes_2d', label: 'Mô phỏng Tiêu hóa & Enzyme 2D' }
    },
    {
      number: 'Câu 2 (Trắc nghiệm)',
      points: '1.0 điểm',
      content: `Thành phần nào của máu chứa huyết sắc tố **hemoglobin (Hb)** đảm nhận chức năng vận chuyển khí $O_2$ từ phổi đến tế bào?\nA. Hồng cầu   B. Bạch cầu   C. Tiểu cầu   D. Huyết tương`,
      solution: `**Đáp án đúng: A.**\nHồng cầu không nhân (ở người) giàu hemoglobin giúp gắn kết và vận chuyển $O_2$.`,
      keyFormulasOrHints: ['Hồng cầu (O2), Bạch cầu (Miễn dịch), Tiểu cầu (Đông máu)']
    },
    {
      number: 'Câu 3 (Trắc nghiệm)',
      points: '1.0 điểm',
      content: `Trong cấp cứu truyền máu quy mô nhỏ, người có nhóm máu nào có thể truyền cho tất cả các nhóm máu A, B, AB, O khi cần thiết (nhưng chỉ nhận được nhóm máu giống mình)?\nA. Nhóm máu O   B. Nhóm máu AB   C. Nhóm máu A   D. Nhóm máu B`,
        solution: `**Đáp án đúng: A.**\nHồng cầu nhóm máu O không chứa kháng nguyên A và B nên không bị ngưng kết bởi kháng thể của người nhận.`,
      keyFormulasOrHints: ['Nhóm O cho chung; Nhóm AB nhận chung'],
      simulationLink: { type: 'biology', targetId: 'blood_typing_2d', label: 'Mô phỏng Nhóm máu ABO 2D' }
    },
    {
      number: 'Câu 4 (Trắc nghiệm)',
      points: '1.0 điểm',
      content: `Hormone **insulin** do tuyến tụy tiết ra có tác dụng chính là:\nA. Hạ đường huyết (chuyển glucose dư thừa thành glycogen dự trữ ở gan)   B. Làm tăng đường huyết   C. Kích thích phát triển xương dài   D. Điều hòa nhịp tim khẩn cấp`,
      solution: `**Đáp án đúng: A.**\nInsulin làm giảm nồng độ glucose trong máu; thiếu insulin dẫn đến bệnh đái tháo đường.`,
      keyFormulasOrHints: ['Insulin giảm đường huyết; Glucagon tăng đường huyết'],
      simulationLink: { type: 'biology', targetId: 'glucose_insulin_2d', label: 'Mô phỏng Điều hòa Đường huyết 2D' }
    },
    {
      number: 'Câu 5 (Đúng / Sai)',
      points: '1.5 điểm',
      content: `Xét tính đúng sai (Sinh học KHTN 8 – ${termLabel}):\na) Vòng tuần hoàn lớn đưa máu giàu oxygen từ tâm thất trái đi nuôi khắp các tế bào cơ thể.\nb) Sự trao đổi khí ở phế nang phổi diễn ra theo cơ chế khuếch tán từ nơi có nồng độ cao sang nơi có nồng độ thấp.\nc) Đơn vị chức năng lọc máu tạo nước tiểu của thận là nephron (đơn vị thận).\nd) Trong hệ sinh thái, sinh vật tiêu thụ bậc 1 luôn là động vật ăn thịt.`,
      solution: `a) **Đúng**.\nb) **Đúng**.\nc) **Đúng**.\nd) **Sai** (sinh vật tiêu thụ bậc 1 là động vật ăn thực vật / sinh vật sản xuất).`,
      keyFormulasOrHints: ['Vòng tuần hoàn lớn vs nhỏ', 'Chuỗi thức ăn & Bậc dinh dưỡng']
    },
    {
      number: 'Bài 6 (Tự luận Cơ thể người)',
      points: '2.0 điểm',
      content: `Một người trưởng thành có thể tích tâm thu trung bình $70\\text{ mL}$ máu mỗi lần co tim và nhịp tim trung bình $75$ lần/phút (biết lượng máu cần lọc/bơm tham khảo cho chu kì tim $${volBloodMl}\\text{ mL}$).\na) Tính lưu lượng máu tim người đó bơm đi trong $1$ phút và trong $1$ giờ.\nb) Nêu $3$ biện pháp bảo vệ hệ tim mạch và phòng tránh tật cận thị học đường ở lứa tuổi THCS.`,
      solution: `a) Lưu lượng máu trong $1$ phút: $70 \\cdot 75 = 5250\\text{ mL/phút} = 5{,}25\\text{ L/phút}$. Trong $1$ giờ ($60$ phút): $5{,}25 \\cdot 60 = 315\\text{ L}$.\nb) Tim mạch: tập thể dục đều, hạn chế thức ăn nhiều mỡ/muối, ngủ đủ giấc. Mắt: ngồi học đúng tư thế giữ khoảng cách $30\\text{–}35\\text{ cm}$, đủ ánh sáng, nghỉ mắt sau mỗi $45$ phút.`,
      keyFormulasOrHints: ['Lưu lượng tim = Thể tích tâm thu × Nhịp tim']
    },
    {
      number: 'Bài 7 (Tự luận Hệ sinh thái & Môi trường)',
      points: '2.5 điểm',
      content: `Cho một lưới thức ăn đồng cỏ gồm các loài: **Cỏ, Châu chấu, Chuột đồng, Rắn, Diều hâu, Vi sinh vật phân giải**.\na) Viết $3$ chuỗi thức ăn hoàn chỉnh có từ $4$ mắt xích trở lên từ các loài trên.\nb) Cho biết vai trò của vi sinh vật phân giải và dự đoán điều gì xảy ra nếu con người săn bắt hết Rắn.`,
      solution: `a) Ví dụ: (1) Cỏ $\\to$ Châu chấu $\\to$ Chuột đồng $\\to$ Rắn $\\to$ Diều hâu; (2) Cỏ $\\to$ Chuột đồng $\\to$ Rắn $\\to$ Diều hâu; (3) Cỏ $\\to$ Châu chấu $\\to$ Rắn $\\to$ Diều hâu.\nb) Vi sinh vật phân giải xác chết và chất thải thành chất vô cơ trả lại cho đất để thực vật hấp thụ.\nNếu Rắn biến mất, số lượng Chuột đồng và Châu chấu tăng mạnh do mất thiên địch, gây tàn phá cỏ và mùa màng.`,
      keyFormulasOrHints: ['Chuỗi thức ăn: Sinh vật sản xuất -> SV tiêu thụ -> SV phân giải']
    }
  ];
  return {
    questions,
    topics: ['# Tiêu hóa & Tuần hoàn', '# Hô hấp & Bài tiết', '# Thần kinh & Nội tiết', '# Hệ sinh thái'],
    termLabel
  };
}

function buildCSThcsQuestions(spec: ThcsSpec): {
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

  if (grade === 'Lớp 6') {
    const gbSize = a * 2;
    const questions: ExamQuestion[] = [
      {
        number: 'Câu 1 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Trong máy tính, đơn vị nhỏ nhất dùng để biểu diễn thông tin (chỉ nhận giá trị $0$ hoặc $1$) là:\nA. Bit   B. Byte   C. Kilobyte   D. Hertz`,
        solution: `**Đáp án đúng: A.**\nBit (Binary digit) là đơn vị cơ bản nhỏ nhất biểu diễn $0$ hoặc $1$; $1\\text{ Byte} = 8\\text{ bit}$.`,
        keyFormulasOrHints: ['1 Byte = 8 bit']
      },
      {
        number: 'Câu 2 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Một thẻ nhớ có dung lượng $${gbSize}\\text{ GB}$. Quy đổi ra Megabyte ($1\\text{ GB} = 1024\\text{ MB}$), dung lượng thẻ nhớ là:\nA. $${gbSize * 1024}\\text{ MB}$   B. $${gbSize * 1000}\\text{ KB}$   C. $${gbSize * 8}\\text{ MB}$   D. $1024\\text{ MB}$`,
        solution: `**Đáp án đúng: A.**\n$${gbSize}\\text{ GB} = ${gbSize} \\cdot 1024 = ${gbSize * 1024}\\text{ MB}$.`,
        keyFormulasOrHints: ['1 KB = 1024 B; 1 MB = 1024 KB; 1 GB = 1024 MB']
      },
      {
        number: 'Câu 3 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: term === 'giua_ki'
          ? `Trong sơ đồ mạng gia đình, thiết bị nào kết nối mạng cục bộ (LAN) tại nhà với mạng Internet toàn cầu?\nA. Router (Bộ định tuyến)   B. Máy in   C. Bàn phím   D. Loa Bluetooth`
          : `Trong soạn thảo văn bản, chức năng **Tìm kiếm và Thay thế (Find & Replace)** giúp em làm gì nhanh nhất?\nA. Tìm tất cả từ sai chính tả giống nhau và thay thế hàng loạt   B. Vẽ biểu đồ cột   C. Nghe nhạc nền   D. Cài đặt hệ điều hành`,
        solution: `**Đáp án đúng: A.**\n${
          term === 'giua_ki'
            ? 'Router thực hiện định tuyến chuyển gói tin giữa mạng nội bộ và Internet.'
            : 'Find & Replace (Ctrl+H) thay thế nhanh các cụm từ lặp lại trong văn bản dài.'
        }`,
        keyFormulasOrHints: [term === 'giua_ki' ? 'Thiết bị mạng: Switch & Router' : 'Phím tắt Ctrl+F / Ctrl+H']
      },
      {
        number: 'Câu 4 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Trong lưu đồ thuật toán, hình **thoi** được dùng để biểu diễn bước nào?\nA. Kiểm tra điều kiện (Rẽ nhánh Đúng/Sai)   B. Bắt đầu / Kết thúc   C. Nhập / Xuất dữ liệu   D. Phép gán xử lí`,
        solution: `**Đáp án đúng: A.**\nHình elip: Bắt đầu/Kết thúc; Hình bình hành: Nhập/Xuất; Hình chữ nhật: Xử lí; Hình thoi: Điều kiện rẽ nhánh.`,
        keyFormulasOrHints: ['Quy ước lưu đồ khối thuật toán']
      },
      {
        number: 'Câu 5 (Đúng / Sai)',
        points: '1.5 điểm',
        content: `Xét tính đúng sai (Tin học 6 – ${termLabel}):\na) Vật mang tin là phương tiện dùng để lưu trữ và truyền tải thông tin (như giấy, ổ đĩa USB, thẻ nhớ).\nb) Để đặt mật khẩu mạnh cho tài khoản Email, ta nên dùng ngày sinh hoặc số \`123456\` cho dễ nhớ.\nc) Sơ đồ tư duy (Mindmap) giúp tóm tắt kiến thức trực quan theo nhánh từ chủ đề trung tâm.\nd) Cấu trúc lặp trong thuật toán giúp thực hiện lặp đi lặp lại một thao tác cho tới khi thỏa mãn điều kiện dừng.`,
        solution: `a) **Đúng**.\nb) **Sai** (mật khẩu yếu dễ bị dò ra; mật khẩu mạnh cần dài, gồm chữ hoa, thường, số và kí tự đặc biệt).\nc) **Đúng**.\nd) **Đúng**.`,
        keyFormulasOrHints: ['An toàn mật khẩu số', '3 cấu trúc điều khiển cơ bản: Tuần tự, Rẽ nhánh, Lặp']
      },
      {
        number: 'Bài 6 (Tự luận Thuật toán Đời sống)',
        points: '2.0 điểm',
        content: `Cho $2$ số nguyên $A$ và $B$. Hãy mô tả thuật toán (bằng liệt kê các bước hoặc lưu đồ) để tìm và in ra số lớn hơn trong hai số $A, B$, sau đó cho ví dụ chạy thử với $A = ${a * 5}, B = ${b * 6}$.`,
        solution: `Bước 1: Nhập hai số $A, B$.\nBước 2: Nếu $A > B$ thì xuất $A$ là số lớn nhất; ngược lại nếu $B > A$ thì xuất $B$ là số lớn nhất; ngược lại thông báo hai số bằng nhau.\nBước 3: Kết thúc.\nVí dụ với $A = ${a * 5}, B = ${b * 6}$: so sánh thu được $\\max = ${Math.max(a * 5, b * 6)}$.`,
        keyFormulasOrHints: ['Cấu trúc rẽ nhánh Nếu... Thì... Ngược lại...']
      },
      {
        number: 'Bài 7 (Tự luận Ứng dụng & Biểu diễn Số)',
        points: '2.5 điểm',
        content: `a) Chuyển số tự nhiên $N = ${10 + a * 3}$ (hệ thập phân) sang hệ nhị phân (cơ số $2$).\nb) Một bạn học sinh nhận được tin nhắn từ người lạ trúng thưởng điện thoại và yêu cầu nhập mật khẩu tài khoản để nhận quà. Bạn ấy cần xử lí thế nào để an toàn?`,
        solution: `a) Chia liên tiếp $${10 + a * 3}$ cho $2$ lấy phần dư rồi viết ngược từ dưới lên: thu được biểu diễn nhị phân \`${(10 + a * 3).toString(2)}\`$_2$.\nb) Tuyệt đối không bấm vào đường link lạ, không cung cấp mật khẩu hay mã OTP, chặn người gửi và báo cho cha mẹ/thầy cô.`,
        keyFormulasOrHints: ['Đổi hệ 10 sang hệ 2 bằng phép chia lấy dư cho 2']
      }
    ];
    return {
      questions,
      topics: ['# Thông tin & Bit', '# Mạng máy tính & An toàn số', '# Soạn thảo & Sơ đồ tư duy', '# Lưu đồ Thuật toán'],
      termLabel
    };
  }

  if (grade === 'Lớp 7') {
    const arrSample = [3, 8, 12, 17, 25, 31, 42];
    const targetVal = arrSample[(variant % 5) + 1];
    const questions: ExamQuestion[] = [
      {
        number: 'Câu 1 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Thiết bị nào sau đây đóng vai trò là **thiết bị vào (Input)** của máy tính?\nA. Bàn phím và Chuột   B. Màn hình và Máy in   C. Loa và Tai nghe   D. Máy chiếu`,
        solution: `**Đáp án đúng: A.**\nBàn phím, chuột, micro, máy quét là thiết bị vào; màn hình, loa, máy in là thiết bị ra.`,
        keyFormulasOrHints: ['Input (nhập) vs Output (xuất)']
      },
      {
        number: 'Câu 2 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Trong phần mềm bảng tính (Excel/Calc), tại ô \`D2\` chứa công thức \`=SUM(A2:C2)\`. Biết \`A2=${a * 2}\`, \`B2=${b * 2}\`, \`C2=${a + b}\`. Kết quả hiển thị tại \`D2\` là:\nA. $${a * 2 + b * 2 + a + b}$   B. \`SUM(A2:C2)\`   C. $${a * 2 + b * 2}$   D. $0$`,
        solution: `**Đáp án đúng: A.**\nHàm \`SUM(A2:C2)\` tính tổng các ô liên tiếp từ \`A2\` đến \`C2\`: $${a * 2} + ${b * 2} + ${a + b} = ${a * 2 + b * 2 + a + b}$.`,
        keyFormulasOrHints: ['SUM, AVERAGE, MAX, MIN, COUNT']
      },
      {
        number: 'Câu 3 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Điều kiện tiên quyết để áp dụng được **thuật toán tìm kiếm nhị phân (Binary Search)** trên một danh sách là gì?\nA. Danh sách phải được sắp xếp trước (tăng dần hoặc giảm dần)   B. Danh sách chỉ gồm số âm   C. Danh sách có độ dài chẵn   D. Không cần điều kiện gì`,
        solution: `**Đáp án đúng: A.**\nTìm kiếm nhị phân so sánh với phần tử giữa để loại bỏ một nửa danh sách mỗi bước, nên danh sách bắt buộc phải có thứ tự.`,
        keyFormulasOrHints: ['Binary Search yêu cầu mảng đã sắp xếp'],
        simulationLink: { type: 'cs', targetId: 'binary_search', label: 'Mô phỏng Tìm kiếm Nhị phân' }
      },
      {
        number: 'Câu 4 (Trắc nghiệm)',
        points: '1.0 điểm',
        content: `Thuật toán sắp xếp **nổi bọt (Bubble Sort)** hoạt động bằng cách:\nA. So sánh và hoán đổi liên tiếp các cặp phần tử liền kề nếu sai thứ tự   B. Chia đôi mảng đệ quy ngay lập tức   C. Không cần so sánh các phần tử   D. Chỉ duyệt từ cuối về giữa một lần duy nhất`,
        solution: `**Đáp án đúng: A.**\nBubble Sort lặp qua dãy, đổi chỗ hai phần tử kề nhau chưa đúng thứ tự để phần tử lớn dần "nổi" về cuối.`,
        keyFormulasOrHints: ['Bubble Sort hoán đổi cặp kề nhau'],
        simulationLink: { type: 'cs', targetId: 'sorting', label: 'Mô phỏng Thuật toán Sắp xếp' }
      },
      {
        number: 'Câu 5 (Đúng / Sai)',
        points: '1.5 điểm',
        content: `Xét tính đúng sai (Tin học 7 – ${termLabel}):\na) Hệ điều hành (Windows, macOS, Linux) là phần mềm hệ thống quản lí phần cứng và các phần mềm khác.\nb) Công thức trong bảng tính luôn bắt đầu bằng dấu \`=\`.\nc) Tìm kiếm tuần tự nhanh hơn tìm kiếm nhị phân với danh sách đã sắp xếp gồm $1\\,000\\,000$ phần tử.\nd) Hàm \`=AVERAGE(A1:A5)\` tính trung bình cộng các giá trị số trong vùng từ \`A1\` đến \`A5\`.`,
        solution: `a) **Đúng**.\nb) **Đúng**.\nc) **Sai** (tìm kiếm nhị phân $O(\\log N) \\approx 20$ bước, nhanh hơn rất nhiều so với tuần tự tối đa $1\\,000\\,000$ bước).\nd) **Đúng**.`,
        keyFormulasOrHints: ['Tìm kiếm tuần tự O(N) vs Nhị phân O(log N)']
      },
      {
        number: 'Bài 6 (Tự luận Bảng tính)',
        points: '2.0 điểm',
        content: `Cho bảng điểm Tin học 7 gồm các ô: \`B2 = 8.5\`, \`C2 = 9.0\`, \`D2 = 7.5\`, \`E2 = 9.0\`.\na) Viết công thức tính điểm trung bình của 4 cột điểm trên đặt tại ô \`F2\`.\nb) Viết công thức tìm điểm cao nhất tại ô \`G2\` và giải thích điều gì xảy ra nếu ta sửa ô \`D2\` thành \`9.5\`.`,
        solution: `a) Tại ô \`F2\`: \`=AVERAGE(B2:E2)\` (cho giá trị ban đầu \`8.5\`).\nb) Tại ô \`G2\`: \`=MAX(B2:E2)\` (kết quả ban đầu \`9.0\`). Khi sửa \`D2 = 9.5\`, bảng tính tự động tính lại \`F2 = 9.0\` và \`G2 = 9.5\`.`,
        keyFormulasOrHints: ['Công thức tự động cập nhật khi dữ liệu ô tham chiếu thay đổi']
      },
      {
        number: 'Bài 7 (Tự luận Trace Thuật toán)',
        points: '2.5 điểm',
        content: `Cho danh sách đã sắp xếp tăng dần \`A = [3, 8, 12, 17, 25, 31, 42]\` (chỉ số từ \`0\` đến \`6\`). Trình bày từng bước thực hiện thuật toán **Tìm kiếm nhị phân** để tìm giá trị \`K = ${targetVal}\` (ghi rõ giá trị \`left\`, \`right\`, \`mid\`, \`A[mid]\` ở mỗi bước).`,
        solution: `Khởi tạo \`left = 0\`, \`right = 6\`. Mỗi bước tính \`mid = floor((left + right) / 2)\` và so sánh \`A[mid]\` với \`${targetVal}\`: nếu \`A[mid] == ${targetVal}\` thì tìm thấy tại chỉ số \`mid = ${arrSample.indexOf(targetVal)}\`; nếu \`A[mid] < ${targetVal}\` cập nhật \`left = mid + 1\`; nếu \`A[mid] > ${targetVal}\` cập nhật \`right = mid - 1\`. Tổng số bước kiểm tra tối đa $\\le 3$ bước!`,
        keyFormulasOrHints: ['mid = (left + right) // 2']
      }
    ];
    return {
      questions,
      topics: ['# Hệ điều hành & Tệp', '# Bảng tính SUM/AVERAGE', '# Tìm kiếm tuần tự & nhị phân', '# Sắp xếp Bubble/Selection'],
      termLabel
    };
  }

  // Tin học 8
  const limitN = 10 + a * 5;
  const sumN = (limitN * (limitN + 1)) / 2;
  const questions: ExamQuestion[] = [
    {
      number: 'Câu 1 (Trắc nghiệm)',
      points: '1.0 điểm',
      content: `Trong bảng tính điện tử, kí hiệu \`$B$1\` trong công thức \`=A2*$B$1\` biểu thị loại địa chỉ nào?\nA. Địa chỉ tuyệt đối (không thay đổi khi sao chép công thức)   B. Địa chỉ tương đối   C. Địa chỉ hỗn hợp chỉ cố định cột   D. Lỗi cú pháp`,
      solution: `**Đáp án đúng: A.**\nDấu \`$\` trước cả tên cột và số hàng giúp cố định tuyệt đối địa chỉ ô \`$B$1\` khi sao chép công thức sang các ô khác.`,
      keyFormulasOrHints: ['Địa chỉ tuyệt đối dùng ký hiệu $ (phím F4)']
    },
    {
      number: 'Câu 2 (Trắc nghiệm)',
      points: '1.0 điểm',
      content: `Hàm điều kiện \`=IF(C2>=8, "Giỏi", "Khá")\` trả về kết quả gì nếu ô \`C2\` có giá trị \`${7 + (variant % 2) * 2}\`?\nA. \`"${7 + (variant % 2) * 2 >= 8 ? 'Giỏi' : 'Khá'}"\`   B. \`"${7 + (variant % 2) * 2 >= 8 ? 'Khá' : 'Giỏi'}"\`   C. \`TRUE\`   D. \`8\``,
      solution: `**Đáp án đúng: A.**\nBiểu thức điều kiện \`C2 >= 8\` với \`C2 = ${7 + (variant % 2) * 2}\` cho giá trị ${7 + (variant % 2) * 2 >= 8 ? 'đúng nên trả về nhánh thứ nhất `"Giỏi"`' : 'sai nên trả về nhánh thứ hai `"Khá"`'}.`,
      keyFormulasOrHints: ['IF(điều_kiện, giá_trị_đúng, giá_trị_sai)']
    },
    {
      number: 'Câu 3 (Trắc nghiệm)',
      points: '1.0 điểm',
      content: `Đoạn chương trình Python sau in ra kết quả bao nhiêu?\n\`\`\`python\ns = 0\nfor i in range(1, ${a + 4}):\n    if i % 2 == 0:\n        s += i\nprint(s)\n\`\`\`\nA. $${(() => { let s = 0; for (let i = 1; i < a + 4; i++) if (i % 2 === 0) s += i; return s; })()}$   B. $${a + 4}$   C. $0$   D. $${((a + 3) * (a + 4)) / 2}$`,
      solution: `**Đáp án đúng: A.**\n\`range(1, ${a + 4})\` duyệt các số nguyên từ $1$ đến $${a + 3}$, chỉ cộng các số chẵn (\`i % 2 == 0\`).`,
      keyFormulasOrHints: ['range(1, n) dừng trước n', 'i % 2 == 0 kiểm tra số chẵn']
    },
    {
      number: 'Câu 4 (Trắc nghiệm)',
      points: '1.0 điểm',
      content: `Hành vi tự ý sao chép mã nguồn phần mềm thương mại hoặc bài viết của người khác rồi đăng tải mang tên mình là vi phạm:\nA. Luật Sở hữu trí tuệ / Bản quyền số   B. Quy chuẩn nối mạng LAN   C. Giao thức HTTP   D. Chuẩn bảng tính CSV`,
      solution: `**Đáp án đúng: A.**\nMọi sản phẩm số có bản quyền đều được bảo vệ; khi trích dẫn phải ghi nguồn và không tự ý sao chép trái phép.`,
      keyFormulasOrHints: ['Đạo đức & Pháp luật trong môi trường số']
    },
    {
      number: 'Câu 5 (Đúng / Sai)',
      points: '1.5 điểm',
      content: `Xét tính đúng sai (Tin học 8 – ${termLabel}):\na) Hàm \`=COUNTIF(D2:D20, ">=5")\` đếm số ô có giá trị lớn hơn hoặc bằng $5$ trong vùng \`D2:D20\`.\nb) Chia nhỏ một bài toán lớn thành các hàm/thủ tục con giúp chương trình dễ đọc, dễ kiểm thử và tái sử dụng.\nc) Trong Python, phép chia lấy phần dư dùng toán tử \`//\`, phép chia lấy phần nguyên dùng \`%\`.\nd) Vòng lặp \`while\` thực hiện lặp khi điều kiện vẫn còn đúng.`,
      solution: `a) **Đúng**.\nb) **Đúng**.\nc) **Sai** (ngược lại: \`%\` là chia lấy phần dư, \`//\` là chia lấy phần nguyên).\nd) **Đúng**.`,
      keyFormulasOrHints: ['// (chia nguyên) vs % (chia dư)', 'Hàm COUNTIF / SUMIF']
    },
    {
      number: 'Bài 6 (Tự luận Bảng tính Nâng cao)',
      points: '2.0 điểm',
      content: `Một bảng tính quản lí bán hàng có: cột \`B\` (Đơn giá), cột \`C\` (Số lượng), ô \`F1\` chứa tỉ lệ thuế VAT \`10%\`.\na) Viết công thức tại ô \`D2\` tính Thành tiền có cả VAT của mặt hàng ở dòng 2 sao cho có thể sao chép xuống \`D3:D20\`.\nb) Viết công thức đếm số mặt hàng bán được từ $10$ sản phẩm trở lên ở cột \`C2:C20\`.`,
      solution: `a) \`=B2*C2*(1+$F$1)\` (dùng địa chỉ tuyệt đối \`$F$1\` để cố định ô thuế VAT khi kéo công thức xuống).\nb) \`=COUNTIF(C2:C20, ">=10")\`.`,
      keyFormulasOrHints: ['Kết hợp địa chỉ tương đối B2, C2 và tuyệt đối $F$1']
    },
    {
      number: 'Bài 7 (Tự luận Lập trình)',
      points: '2.5 điểm',
      content: `Viết chương trình bằng Python (hoặc C++ / Scratch giả mã) nhập vào số nguyên dương $N$ ($N = ${limitN}$ ở test mẫu):\na) Tính và in ra tổng $S = 1 + 2 + \\dots + N$ bằng vòng lặp.\nb) Kiểm tra và in ra tất cả các ước dương của $N$.`,
      solution: `\`\`\`python\nn = int(input())\ns = 0\nuoc = []\nfor i in range(1, n + 1):\n    s += i\n    if n % i == 0:\n        uoc.append(i)\nprint("Tong S =", s)\nprint("Cac uoc:", uoc)\n\`\`\`\nVới test mẫu $N = ${limitN}$, tổng $S = ${sumN}$.`,
      keyFormulasOrHints: ['Vòng lặp for i in range(1, n + 1)', 'Kiểm tra ước: n % i == 0'],
      simulationLink: { type: 'cs', targetId: 'array', label: 'Mô phỏng Vòng lặp & Mảng 2D/3D' }
    }
  ];
  return {
    questions,
    topics: ['# Địa chỉ tuyệt đối & IF/COUNTIF', '# Đạo đức & Bản quyền số', '# Rẽ nhánh & Vòng lặp', '# Hàm & Gỡ lỗi chương trình'],
    termLabel
  };
}

export function buildMiddleSchoolChemBioCSExams(): ExamPaper[] {
  const grades: Grade68[] = ['Lớp 6', 'Lớp 7', 'Lớp 8'];
  const terms: TermKind[] = ['giua_ki', 'cuoi_ki'];
  const papers: ExamPaper[] = [];

  const configs = [
    { subject: 'chemistry' as const, label: 'Hóa học', slug: 'hoa' },
    { subject: 'biology' as const, label: 'Sinh học', slug: 'sinh' },
    { subject: 'cs' as const, label: 'Tin học', slug: 'tin' }
  ];

  for (const cfg of configs) {
    for (const grade of grades) {
      const gradeNum = grade.replace('Lớp ', '');
      for (const term of terms) {
        for (let v = 0; v < 15; v++) {
          const spec: ThcsSpec = { grade, term, variant: v };
          const built =
            cfg.subject === 'chemistry'
              ? buildChemistryThcsQuestions(spec)
              : cfg.subject === 'biology'
              ? buildBiologyThcsQuestions(spec)
              : buildCSThcsQuestions(spec);
          const school = THCS_SCHOOLS_B[(v + Number(gradeNum) * 5) % THCS_SCHOOLS_B.length];
          const examNum = String(v + 1).padStart(2, '0');
          const id = `thcs-${cfg.slug}-${gradeNum}-${term === 'giua_ki' ? 'gk' : 'ck'}-${examNum}`;
          const termText = term === 'giua_ki' ? 'Giữa kì' : 'Cuối kì';

          papers.push({
            id,
            subject: cfg.subject,
            track: 'khong_chuyen',
            grade,
            examTerm: term,
            subjectTag: `${cfg.label} ${gradeNum}`,
            categoryTag: `${termText} · ${built.termLabel}`,
            academicYear: '2025-2026',
            title: `Đề Kiểm Tra ${built.termLabel} ${cfg.label} ${grade} – Đề số ${examNum}`,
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
