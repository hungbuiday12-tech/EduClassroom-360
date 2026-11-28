import type { AnatomySystemKey } from './bioAnatomyBuilder';

export type AnatomyStudyMode = 'explore' | 'quiz' | 'learn';

export type AstraQuickSystemId =
  | 'skeleton'
  | 'viscera'
  | 'muscular'
  | 'nervous'
  | 'vascular'
  | 'all';

export interface AstraQuickSystemSpec {
  id: AstraQuickSystemId;
  labelVi: string;
  shortDescVi: string;
  accentHex: string;
  skinOpacity: number;
  muscleOpacity: number;
  boneOpacity: number;
  enabledSystems: Record<AnatomySystemKey, boolean>;
}

export const ASTRA_QUICK_SYSTEMS: AstraQuickSystemSpec[] = [
  {
    id: 'skeleton',
    labelVi: 'Bộ xương',
    shortDescVi: '206 xương · Hộp sọ · Cột sống · Lồng ngực & Chi',
    accentHex: '#e2e8f0',
    skinOpacity: 0.04,
    muscleOpacity: 0.0,
    boneOpacity: 0.98,
    enabledSystems: {
      skeletal: true,
      muscular: false,
      circulatory: false,
      respiratory: false,
      digestive: false,
      nervous: false,
      urinary: false,
      endocrine: false,
      lymphatic: false,
      reproductive: false,
      sensory: false
    }
  },
  {
    id: 'viscera',
    labelVi: 'Cơ quan',
    shortDescVi: 'Tim, Phổi, Gan, Dạ dày, Ruột, Thận & Nội tiết',
    accentHex: '#fb923c',
    skinOpacity: 0.08,
    muscleOpacity: 0.0,
    boneOpacity: 0.16,
    enabledSystems: {
      skeletal: true,
      muscular: false,
      circulatory: true,
      respiratory: true,
      digestive: true,
      nervous: true,
      urinary: true,
      endocrine: true,
      lymphatic: true,
      reproductive: true,
      sensory: true
    }
  },
  {
    id: 'muscular',
    labelVi: 'Cơ bắp',
    shortDescVi: 'Hệ cơ vân bề mặt · Ngực, Vai, Bụng, Lưng & Tứ chi',
    accentHex: '#fb7185',
    skinOpacity: 0.04,
    muscleOpacity: 0.94,
    boneOpacity: 0.88,
    enabledSystems: {
      skeletal: true,
      muscular: true,
      circulatory: false,
      respiratory: false,
      digestive: false,
      nervous: false,
      urinary: false,
      endocrine: false,
      lymphatic: false,
      reproductive: false,
      sensory: false
    }
  },
  {
    id: 'nervous',
    labelVi: 'Dây thần kinh',
    shortDescVi: 'Não bộ, Tủy sống, Đám rối thần kinh & Giác quan',
    accentHex: '#facc15',
    skinOpacity: 0.08,
    muscleOpacity: 0.0,
    boneOpacity: 0.16,
    enabledSystems: {
      skeletal: true,
      muscular: false,
      circulatory: false,
      respiratory: false,
      digestive: false,
      nervous: true,
      urinary: false,
      endocrine: false,
      lymphatic: false,
      reproductive: false,
      sensory: true
    }
  },
  {
    id: 'vascular',
    labelVi: 'Mạch máu',
    shortDescVi: 'Tim 4 ngăn, Cung động mạch chủ, Tĩnh mạch & Hệ mạch',
    accentHex: '#ef4444',
    skinOpacity: 0.08,
    muscleOpacity: 0.0,
    boneOpacity: 0.14,
    enabledSystems: {
      skeletal: true,
      muscular: false,
      circulatory: true,
      respiratory: false,
      digestive: false,
      nervous: false,
      urinary: false,
      endocrine: false,
      lymphatic: true,
      reproductive: false,
      sensory: false
    }
  },
  {
    id: 'all',
    labelVi: 'Tất cả hệ cơ quan',
    shortDescVi: '11 hệ cơ quan chồng lớp đồng bộ theo tỉ lệ giải phẫu',
    accentHex: '#2dd4bf',
    skinOpacity: 0.18,
    muscleOpacity: 0.36,
    boneOpacity: 0.86,
    enabledSystems: {
      skeletal: true,
      muscular: true,
      circulatory: true,
      respiratory: true,
      digestive: true,
      nervous: true,
      urinary: true,
      endocrine: true,
      lymphatic: true,
      reproductive: true,
      sensory: true
    }
  }
];

export interface AnatomyStructureSpec {
  id: string;
  parentGroupId: string;
  systemKey: AnatomySystemKey;
  quickFilter: AstraQuickSystemId;
  isCompositeGroup: boolean;
  nameVi: string;
  latinName: string;
  regionVi: string;
  colorHex: string;
  structureVi: string;
  functionVi: string;
  histologyVi: string;
  clinicalNoteVi: string;
  aliases: string[];
  preferredCamDir?: [number, number, number];
}

export const ANATOMY_ATLAS_CATALOG: AnatomyStructureSpec[] = [
  // ---------- COMPOSITE ORGANS & SYSTEM GROUPS ----------
  {
    id: 'heart_circulatory',
    parentGroupId: 'heart_circulatory',
    systemKey: 'circulatory',
    quickFilter: 'vascular',
    isCompositeGroup: true,
    nameVi: 'Tim',
    latinName: 'Cor',
    regionVi: 'Trung thất giữa · Lồng ngực',
    colorHex: '#fb7185',
    structureVi: 'Khối cơ rỗng 4 buồng (2 tâm nhĩ, 2 tâm thất) cùng cung động mạch chủ, động mạch phổi và tĩnh mạch chủ.',
    functionVi: 'Bơm máu giàu O₂ đi nuôi toàn cơ thể (vòng tuần hoàn lớn) và đẩy máu lên phổi trao đổi khí (vòng nhỏ).',
    histologyVi: 'Cơ tim phân nhánh nối đĩa xen kẽ giàu ti thể; nút xoang nhĩ (SA) tự phát xung ~72 nhịp/phút.',
    clinicalNoteVi: 'Động mạch vành nuôi chính cơ tim xuất phát ngay tại gốc động mạch chủ.',
    aliases: ['tim', 'cor', 'heart', 'he tuan hoan']
  },
  {
    id: 'brain_nervous',
    parentGroupId: 'brain_nervous',
    systemKey: 'nervous',
    quickFilter: 'nervous',
    isCompositeGroup: true,
    nameVi: 'Não',
    latinName: 'Encephalon',
    regionVi: 'Hộp sọ · Thần kinh trung ương',
    colorHex: '#facc15',
    structureVi: 'Gồm hai bán cầu đại não gấp nếp hồi não, tiểu não lá xếp, thân não và nối xuống tủy sống.',
    functionVi: 'Trung tâm xử lí nhận thức, trí nhớ, ngôn ngữ, cảm giác, vận động có ý thức và phản xạ sinh tồn.',
    histologyVi: '~86 tỉ nơron; chất xám ở vỏ não ngoài và chất trắng bó sợi myelin nằm bên trong.',
    clinicalNoteVi: 'Tiêu thụ ~20% lượng O₂ và glucose của toàn cơ thể dù chỉ chiếm ~2% khối lượng.',
    aliases: ['nao', 'nao bo', 'encephalon', 'brain']
  },
  {
    id: 'liver_gallbladder',
    parentGroupId: 'liver_gallbladder',
    systemKey: 'digestive',
    quickFilter: 'viscera',
    isCompositeGroup: true,
    nameVi: 'Gan',
    latinName: 'Hepar',
    regionVi: 'Hạ sườn phải · Dưới cơ hoành',
    colorHex: '#dc2626',
    structureVi: 'Cơ quan nội tạng lớn nhất khoang bụng gồm thùy phải lớn và thùy trái hình nêm ngăn bởi dây chằng liềm.',
    functionVi: 'Giải độc máu tĩnh mạch cửa, tổng hợp albumin/yếu tố đông máu, dự trữ glycogen và sản xuất dịch mật.',
    histologyVi: 'Hàng trăm nghìn tiểu thùy gan hình lục giác xếp quanh tĩnh mạch trung tâm và bộ ba khoảng cửa.',
    clinicalNoteVi: 'Có khả năng tái tạo mô mạnh mẽ nhất trong các tạng đặc của cơ thể người.',
    aliases: ['gan', 'hepar', 'liver', 'tui mat']
  },
  {
    id: 'pancreas',
    parentGroupId: 'endocrine_glands',
    systemKey: 'endocrine',
    quickFilter: 'viscera',
    isCompositeGroup: true,
    nameVi: 'Tuyến tụy',
    latinName: 'Pancreas',
    regionVi: 'Sau dạ dày · Ôm khung tá tràng',
    colorHex: '#f59e0b',
    structureVi: 'Tuyến pha hình chiếc lá kéo dài từ đầu tụy (trong quai tá tràng) qua thân tụy tới đuôi tụy sát lá lách.',
    functionVi: 'Ngoại tiết: tiết enzyme trypsin, amylase, lipase đổ vào tá tràng. Nội tiết: tiết Insulin & Glucagon điều hòa đường huyết.',
    histologyVi: 'Nang tuyến ngoại tiết chiếm ~98% và các đảo Langerhans (tế bào α, β) đảm nhiệm nội tiết.',
    clinicalNoteVi: 'Thiếu hụt hoặc kháng Insulin từ tế bào β dẫn đến bệnh đái tháo đường.',
    aliases: ['tuyen tuy', 'tuy', 'pancreas']
  },
  {
    id: 'lungs_respiratory',
    parentGroupId: 'lungs_respiratory',
    systemKey: 'respiratory',
    quickFilter: 'viscera',
    isCompositeGroup: true,
    nameVi: 'Hệ Hô hấp (Phổi & Đường thở)',
    latinName: 'Systema respiratorium',
    regionVi: 'Khoang ngực',
    colorHex: '#38bdf8',
    structureVi: 'Thanh quản, khí quản vòng sụn chữ C, phế quản gốc, hai lá phổi (3 thùy phải, 2 thùy trái) và cơ hoành.',
    functionVi: 'Trao đổi O₂ và CO₂ liên tục giữa phế nang và máu mao mạch phổi nhờ thay đổi áp suất lồng ngực.',
    histologyVi: '~300–500 triệu phế nang tạo tổng diện tích trao đổi khí lên tới ~75–80 m².',
    clinicalNoteVi: 'Phổi trái có 2 thùy và khuyết tim để nhường chỗ cho mỏm tim.',
    aliases: ['he ho hap', 'phoi', 'lungs', 'pulmones']
  },
  {
    id: 'skeletal_frame',
    parentGroupId: 'skeletal_frame',
    systemKey: 'skeletal',
    quickFilter: 'skeleton',
    isCompositeGroup: true,
    nameVi: 'Bộ xương',
    latinName: 'Systema skeletale',
    regionVi: 'Toàn thân (Trục & Chi)',
    colorHex: '#e2e8f0',
    structureVi: '206 xương gồm xương trục (hộp sọ, cột sống, xương ức, 12 đôi xương sườn) và xương chi (vai, tay, chậu, chân).',
    functionVi: 'Nâng đỡ hình dáng, bảo vệ tạng sống, làm điểm tựa đòn bẩy cơ vân, dự trữ Ca²⁺ và tạo máu.',
    histologyVi: 'Xương đặc cấu tạo từ các đơn vị Havers đồng tâm; xương xốp ở đầu xương chứa tủy đỏ.',
    clinicalNoteVi: 'Xương đùi (femur) là xương dài và chịu lực nén uốn khỏe nhất cơ thể.',
    aliases: ['bo xuong', 'he xuong', 'skeleton', 'xuong']
  },
  {
    id: 'muscular_system',
    parentGroupId: 'muscular_system',
    systemKey: 'muscular',
    quickFilter: 'muscular',
    isCompositeGroup: true,
    nameVi: 'Hệ Cơ bắp',
    latinName: 'Systema musculare',
    regionVi: 'Toàn thân',
    colorHex: '#f43f5e',
    structureVi: 'Hơn 600 cơ vân bám qua gân vào xương theo cặp đối kháng (như cơ nhị đầu – tam đầu, tứ đầu – gân kheo).',
    functionVi: 'Co rút tạo chuyển động khớp, duy trì tư thế đứng thẳng và sinh nhiệt giữ thân nhiệt 37°C.',
    histologyVi: 'Sợi cơ vân đa nhân với các đốt cơ sarcomere chứa sợi mảnh Actin trượt trên sợi dày Myosin.',
    clinicalNoteVi: 'Cần ion Ca²⁺ và ATP để cầu nối myosin bám kéo sợi actin.',
    aliases: ['he co', 'co bap', 'muscular', 'co van']
  },

  // ---------- INDIVIDUAL CLICKABLE STRUCTURES ----------
  {
    id: 'skull_mandible',
    parentGroupId: 'skeletal_frame',
    systemKey: 'skeletal',
    quickFilter: 'skeleton',
    isCompositeGroup: false,
    nameVi: 'Hộp sọ & Xương hàm dưới',
    latinName: 'Cranium et Mandibula',
    regionVi: 'Đầu – Mặt',
    colorHex: '#f1f5f9',
    structureVi: 'Vòm sọ khớp bất động ôm não bộ, hốc mắt bảo vệ nhãn cầu, cung gò má và xương hàm dưới khớp động.',
    functionVi: 'Che chở não và cơ quan thị giác/thính giác; hàm dưới nâng hạ thực hiện nhai và phát âm.',
    histologyVi: 'Bản xương sọ gồm 2 lá xương đặc kẹp lớp xương xốp diploe ở giữa giảm chấn.',
    clinicalNoteVi: 'Xương hàm dưới là xương duy nhất ở vùng sọ mặt có khớp động (khớp thái dương – hàm).',
    aliases: ['hop so', 'so nao', 'xuong ham', 'cranium', 'mandibula', 'skull']
  },
  {
    id: 'spine_ribcage',
    parentGroupId: 'skeletal_frame',
    systemKey: 'skeletal',
    quickFilter: 'skeleton',
    isCompositeGroup: false,
    nameVi: 'Cột sống & Lồng ngực',
    latinName: 'Columna vertebralis et Cavea thoracis',
    regionVi: 'Thân mình',
    colorHex: '#cbd5e1',
    structureVi: 'Cột sống cong 4 đoạn chữ S (cổ, ngực, thắt lưng, cùng), xương ức gồm cán–thân–mũi ức và 12 đôi xương sườn.',
    functionVi: 'Bảo vệ tủy sống, tim và phổi; nâng đỡ trọng tâm và giãn nở khi hít thở.',
    histologyVi: 'Đĩa đệm sụn sợi đàn hồi giữa các thân đốt sống giúp hấp thụ xung lực khi đi chạy.',
    clinicalNoteVi: '7 đôi sườn thật gắn trực tiếp vào xương ức qua sụn sườn; đôi 11–12 là sườn cụt.',
    aliases: ['cot song', 'long nguc', 'xuong suon', 'xuong uc', 'spine', 'ribcage']
  },
  {
    id: 'pelvis_limbs',
    parentGroupId: 'skeletal_frame',
    systemKey: 'skeletal',
    quickFilter: 'skeleton',
    isCompositeGroup: false,
    nameVi: 'Khung chậu & Xương Tứ chi',
    latinName: 'Pelvis et Ossa membrorum',
    regionVi: 'Vai, Tay, Hông & Chân',
    colorHex: '#e2e8f0',
    structureVi: 'Xương đòn, xương bả vai, xương cánh tay – quay – trụ, xương chậu hông, xương đùi, xương bánh chè và chày – mác.',
    functionVi: 'Truyền tải trọng lực thân xuống hai chân và tạo biên độ vận động linh hoạt cho tay cầm nắm.',
    histologyVi: 'Đầu xương dài có sụn khớp trơn láng giảm ma sát và khoang ống tủy ở thân xương.',
    clinicalNoteVi: 'Khớp vai là khớp chỏm cầu có biên độ linh hoạt rộng nhất; khớp gối có xương bánh chè bảo vệ.',
    aliases: ['khung chau', 'xuong dui', 'xuong tay', 'xuong chan', 'pelvis', 'femur', 'humerus']
  },
  {
    id: 'pectoral_core_muscles',
    parentGroupId: 'muscular_system',
    systemKey: 'muscular',
    quickFilter: 'muscular',
    isCompositeGroup: false,
    nameVi: 'Cơ Thân mình (Ngực, Bụng & Lưng)',
    latinName: 'Musculi trunci',
    regionVi: 'Cổ, Ngực, Bụng & Lưng',
    colorHex: '#e11d48',
    structureVi: 'Cơ ức-đòn-chũm, cơ ngực lớn hình quạt, cơ răng cưa trước, cơ thẳng bụng chia múi, cơ xiên và cơ lưng rộng.',
    functionVi: 'Khép/xoay cánh tay, gập – xoay thân mình, giữ thẳng cột sống và bảo vệ nội tạng ổ bụng.',
    histologyVi: 'Các bó sợi cơ vân xếp theo hướng chịu lực, ngăn cách bởi vách cân trắng đường trắng giữa.',
    clinicalNoteVi: 'Cơ hoành và cơ liên sườn là nhóm cơ chủ chốt cho hoạt động thông khí phổi.',
    aliases: ['co nguc', 'co bung', 'co lung', 'pectoralis', 'rectus abdominis']
  },
  {
    id: 'limb_muscles',
    parentGroupId: 'muscular_system',
    systemKey: 'muscular',
    quickFilter: 'muscular',
    isCompositeGroup: false,
    nameVi: 'Cơ Tứ chi (Vai, Tay & Đùi – Bắp chân)',
    latinName: 'Musculi membrorum',
    regionVi: 'Chi trên & Chi dưới',
    colorHex: '#be123c',
    structureVi: 'Cơ delta 3 bó, cơ nhị đầu – tam đầu cánh tay, cơ mông lớn, tứ đầu đùi 4 bó, gân kheo và cơ bụng chân.',
    functionVi: 'Thực hiện đòn bẩy gấp duỗi khuỷu/gối, chạy nhảy, nâng vật và giữ thăng bằng khi di chuyển.',
    histologyVi: 'Sợi cơ đỏ giàu myoglobin bền bỉ ở cẳng chân phối hợp sợi cơ trắng co nhanh ở đùi.',
    clinicalNoteVi: 'Gân Achilles nối cơ bụng chân với xương gót là gân dày và khỏe nhất cơ thể.',
    aliases: ['co tay', 'co dui', 'co vai', 'co bap chan', 'deltoid', 'biceps', 'quadriceps']
  },
  {
    id: 'cerebrum',
    parentGroupId: 'brain_nervous',
    systemKey: 'nervous',
    quickFilter: 'nervous',
    isCompositeGroup: false,
    nameVi: 'Đại não',
    latinName: 'Cerebrum',
    regionVi: 'Hộp sọ · Phần trên',
    colorHex: '#fde047',
    structureVi: 'Hai bán cầu trái – phải ngăn bởi khe liên bán cầu, gồm thùy trán, đỉnh, thái dương và chẩm nhiều nếp nhăn.',
    functionVi: 'Tư duy logic, ngôn ngữ, trí nhớ, tiếp nhận cảm giác có ý thức và khởi phát vận động chủ động.',
    histologyVi: 'Vỏ đại não dày 2–4 mm có 6 lớp tế bào tháp và tế bào liên hợp.',
    clinicalNoteVi: 'Bán cầu não trái điều khiển vận động nửa thân phải và ngược lại do bắt chéo bó tháp.',
    aliases: ['dai nao', 'vo nao', 'cerebrum', 'thuy tran']
  },
  {
    id: 'cerebellum',
    parentGroupId: 'brain_nervous',
    systemKey: 'nervous',
    quickFilter: 'nervous',
    isCompositeGroup: false,
    nameVi: 'Tiểu não',
    latinName: 'Cerebellum',
    regionVi: 'Hố sọ sau · Dưới thùy chẩm',
    colorHex: '#f59e0b',
    structureVi: 'Hai bán cầu tiểu não có rãnh lá ngang mịn xếp song song như cây đời (arbor vitae).',
    functionVi: 'Phối hợp nhịp nhàng các động tác phức tạp, điều chỉnh trương lực cơ và giữ thăng bằng cơ thể.',
    histologyVi: 'Chứa hơn một nửa tổng số nơron của cả bộ não với các tế bào Purkinje phân nhánh rộng.',
    clinicalNoteVi: 'Tổn thương tiểu não gây loạng choạng, run khi thực hiện động tác có đích.',
    aliases: ['tieu nao', 'cerebellum']
  },
  {
    id: 'brainstem',
    parentGroupId: 'brain_nervous',
    systemKey: 'nervous',
    quickFilter: 'nervous',
    isCompositeGroup: false,
    nameVi: 'Thân não',
    latinName: 'Truncus encephali',
    regionVi: 'Đáy sọ · Nối não và tủy sống',
    colorHex: '#eab308',
    structureVi: 'Gồm trung não, cầu não phồng ra phía trước và hành não thuôn nối trực tiếp vào lỗ lớn xương chẩm.',
    functionVi: 'Chứa các trung khu sinh tồn tự động điều hòa nhịp tim, huyết áp, nhịp thở, ho và nuốt.',
    histologyVi: 'Chứa 10 trong số 12 đôi dây thần kinh sọ và hệ lưới hoạt hóa duy trì thức tỉnh.',
    clinicalNoteVi: 'Hành não là trung tâm điều hòa hô hấp và tuần hoàn tối quan trọng.',
    aliases: ['than nao', 'hanh nao', 'cau nao', 'brainstem']
  },
  {
    id: 'spinal_cord',
    parentGroupId: 'brain_nervous',
    systemKey: 'nervous',
    quickFilter: 'nervous',
    isCompositeGroup: false,
    nameVi: 'Tủy sống & Dây thần kinh ngoại biên',
    latinName: 'Medulla spinalis et Nervi',
    regionVi: 'Ống sống & Tứ chi',
    colorHex: '#facc15',
    structureVi: 'Dây thần kinh trung ương dài ~45 cm nằm trong ống sống, phát ra 31 đôi dây thần kinh tủy và đám rối chi.',
    functionVi: 'Dẫn truyền xung cảm giác lên não, xung vận động xuống cơ và thực hiện phản xạ không điều kiện.',
    histologyVi: 'Chất xám hình chữ H ở trung tâm (ngược với đại não) được bao quanh bởi chất trắng.',
    clinicalNoteVi: 'Dây thần kinh tọa (hông to) chạy từ thắt lưng xuống chân là dây thần kinh lớn nhất cơ thể.',
    aliases: ['tuy song', 'day than kinh', 'spinal cord', 'than kinh toa']
  },
  {
    id: 'sensory_organs',
    parentGroupId: 'sensory_organs',
    systemKey: 'sensory',
    quickFilter: 'nervous',
    isCompositeGroup: false,
    nameVi: 'Mắt & Tai trong',
    latinName: 'Organa sensuum (Oculus et Auris interna)',
    regionVi: 'Hốc mắt & Xương thái dương',
    colorHex: '#38bdf8',
    structureVi: 'Đôi cầu mắt với giác mạc, thủy tinh thể, võng mạc – dây thị giác và mê đạo ốc tai xoắn – ống bán khuyên.',
    functionVi: 'Chuyển đổi năng lượng ánh sáng thành hình ảnh thị giác và dao động âm thanh/gia tốc thành thính giác – thăng bằng.',
    histologyVi: 'Tế bào que/nón nhạy sáng ở võng mạc và tế bào lông cơ học trên màng đáy ốc tai.',
    clinicalNoteVi: 'Ba ống bán khuyên vuông góc nhau theo 3 chiều không gian giúp cảm nhận xoay đầu 3D.',
    aliases: ['mat', 'tai', 'oc tai', 'giac quan', 'eye', 'ear', 'cochlea']
  },
  {
    id: 'heart_chambers',
    parentGroupId: 'heart_circulatory',
    systemKey: 'circulatory',
    quickFilter: 'vascular',
    isCompositeGroup: false,
    nameVi: 'Khối Buồng Tim & Động mạch vành',
    latinName: 'Camerae cordis et Arteriae coronariae',
    regionVi: 'Trung thất giữa · Hơi lệch trái',
    colorHex: '#f43f5e',
    structureVi: 'Tâm nhĩ phải/trái nhận máu; tâm thất phải mỏng bơm lên phổi; tâm thất trái thành cơ dày gấp 3 lần tạo mỏm tim.',
    functionVi: 'Phối hợp nhịp nhàng tâm nhĩ co → tâm thất co → giãn chung 0,8 giây mỗi chu kì đẩy ~70 mL máu/nhát.',
    histologyVi: 'Các van nhĩ-thất (2 lá, 3 lá) có dây chằng cơ nhú giữ máu chảy một chiều tuyệt đối.',
    clinicalNoteVi: 'Động mạch vành trái (LAD) chạy dọc rãnh liên thất trước cấp máu cho vách liên thất và mỏm tim.',
    aliases: ['tam that', 'tam nhi', 'buong tim', 'mach vanh', 'ventricle', 'atrium']
  },
  {
    id: 'aortic_arch',
    parentGroupId: 'heart_circulatory',
    systemKey: 'circulatory',
    quickFilter: 'vascular',
    isCompositeGroup: false,
    nameVi: 'Động mạch chủ & Động mạch lớn',
    latinName: 'Aorta et Arteriae',
    regionVi: 'Ngực · Cổ · Bụng · Chi',
    colorHex: '#dc2626',
    structureVi: 'Cung động mạch chủ uốn cong chia 3 nhánh lên đầu–tay, đi xuống thành động mạch chủ ngực–bụng và động mạch đùi.',
    functionVi: 'Dẫn máu giàu O₂ áp suất cao (120/80 mmHg) phân phối đều đến não, nội tạng và tứ chi.',
    histologyVi: 'Thành động mạch chủ giàu sợi đàn hồi (elastin) giúp duy trì áp lực đẩy máu liên tục khi tim giãn.',
    clinicalNoteVi: 'Ba nhánh trên cung động mạch chủ gồm: thân cánh tay đầu, cảnh chung trái, dưới đòn trái.',
    aliases: ['dong mach chu', 'cung dong mach chu', 'mach mau do', 'aorta', 'artery']
  },
  {
    id: 'vena_cava_vessels',
    parentGroupId: 'heart_circulatory',
    systemKey: 'circulatory',
    quickFilter: 'vascular',
    isCompositeGroup: false,
    nameVi: 'Tĩnh mạch chủ & Thân Phổi',
    latinName: 'Venae cavae et Truncus pulmonalis',
    regionVi: 'Trung thất & Hệ tĩnh mạch',
    colorHex: '#2563eb',
    structureVi: 'Tĩnh mạch chủ trên/dưới thu máu từ đầu–thân về tâm nhĩ phải; thân động mạch phổi chia nhánh phải–trái lên phổi.',
    functionVi: 'Đưa máu tĩnh mạch giàu CO₂ trở về tim và lên phổi thải khí CO₂, nhận lại O₂.',
    histologyVi: 'Tĩnh mạch chi dưới có hệ van tổ chim ngăn máu chảy ngược do trọng lực.',
    clinicalNoteVi: 'Động mạch phổi là động mạch duy nhất ở người trưởng thành mang máu nghèo O₂.',
    aliases: ['tinh mach chu', 'dong mach phoi', 'vena cava', 'vein']
  },
  {
    id: 'trachea_bronchi',
    parentGroupId: 'lungs_respiratory',
    systemKey: 'respiratory',
    quickFilter: 'viscera',
    isCompositeGroup: false,
    nameVi: 'Khí quản & Phế quản',
    latinName: 'Trachea et Bronchi',
    regionVi: 'Cổ · Trung thất trên',
    colorHex: '#7dd3fc',
    structureVi: 'Sụn thanh quản nối ống khí quản dài ~11 cm gồm 16–20 vòng sụn chữ C hở mặt sau, chẻ đôi tại carina thành phế quản gốc.',
    functionVi: 'Giữ đường dẫn khí luôn thông thoáng không xẹp khi hít vào, làm ấm, làm ẩm và lọc bụi không khí.',
    histologyVi: 'Biểu mô trụ giả tầng có lông chuyển kết hợp tế bào đài tiết nhầy đẩy bụi bẩn lên hầu.',
    clinicalNoteVi: 'Phế quản chính phải dốc và rộng hơn phế quản trái.',
    aliases: ['khi quan', 'phe quan', 'thanh quan', 'trachea', 'bronchi']
  },
  {
    id: 'right_lung',
    parentGroupId: 'lungs_respiratory',
    systemKey: 'respiratory',
    quickFilter: 'viscera',
    isCompositeGroup: false,
    nameVi: 'Phổi phải (3 thùy)',
    latinName: 'Pulmo dexter',
    regionVi: 'Nửa ngực phải',
    colorHex: '#f472b6',
    structureVi: 'Gồm 3 thùy (trên, giữa, dưới) phân chia bởi khe ngang và khe chếch; đáy phổi vòm lên trên vòm gan.',
    functionVi: 'Thực hiện trao đổi khí O₂–CO₂ tại hàng trăm triệu phế nang bao bọc bởi lưới mao mạch dày đặc.',
    histologyVi: 'Nhu mô xốp đàn hồi bọc trong 2 lá màng phổi có khoang áp suất âm giữ phổi áp sát thành ngực.',
    clinicalNoteVi: 'Thể tích phổi phải hơi lớn và rộng hơn phổi trái khoảng 10%.',
    aliases: ['phoi phai', 'pulmo dexter', 'right lung']
  },
  {
    id: 'left_lung',
    parentGroupId: 'lungs_respiratory',
    systemKey: 'respiratory',
    quickFilter: 'viscera',
    isCompositeGroup: false,
    nameVi: 'Phổi trái (2 thùy)',
    latinName: 'Pulmo sinister',
    regionVi: 'Nửa ngực trái',
    colorHex: '#ec4899',
    structureVi: 'Gồm 2 thùy (trên và dưới) ngăn bởi khe chếch; bờ trong phía trước lõm tạo khuyết tim (cardiac notch).',
    functionVi: 'Tiếp nhận khí O₂ qua phế quản gốc trái và nhường không gian cho mỏm tim co bóp tự do.',
    histologyVi: 'Phế bào loại II tiết chất hoạt diện (surfactant) làm giảm sức căng bề mặt chống xẹp phế nang.',
    clinicalNoteVi: 'Khuyết tim và lưỡi phổi (lingula) là dấu hiệu nhận diện giải phẫu đặc trưng của phổi trái.',
    aliases: ['phoi trai', 'pulmo sinister', 'left lung']
  },
  {
    id: 'diaphragm',
    parentGroupId: 'lungs_respiratory',
    systemKey: 'respiratory',
    quickFilter: 'viscera',
    isCompositeGroup: false,
    nameVi: 'Cơ hoành',
    latinName: 'Diaphragma',
    regionVi: 'Ngăn cách khoang ngực và bụng',
    colorHex: '#be123c',
    structureVi: 'Vách cơ vân hình vòm đôi (vòm phải cao hơn nhẹ do gan đội lên) với trung tâm gân trắng.',
    functionVi: 'Cơ hô hấp chính: khi co hạ thấp tăng thể tích lồng ngực giúp hít vào; khi giãn đẩy lên giúp thở ra.',
    histologyVi: 'Chi phối bởi dây thần kinh hoành xuất phát từ đoạn tủy cổ C3–C5.',
    clinicalNoteVi: 'Đảm nhiệm tới ~70% lưu lượng thông khí khi cơ thể nghỉ ngơi.',
    aliases: ['co hoanh', 'diaphragm', 'diaphragma']
  },
  {
    id: 'gallbladder',
    parentGroupId: 'liver_gallbladder',
    systemKey: 'digestive',
    quickFilter: 'viscera',
    isCompositeGroup: false,
    nameVi: 'Túi mật',
    latinName: 'Vesica biliaris',
    regionVi: 'Mặt dưới thùy gan phải',
    colorHex: '#16a34a',
    structureVi: 'Túi hình quả lê màu xanh lục chứa dịch mật nối vào ống mật chủ đổ xuống phần xuống tá tràng.',
    functionVi: 'Dự trữ và cô đặc dịch mật do gan tiết ra; co bóp tống mật khi thức ăn giàu chất béo xuống tá tràng.',
    histologyVi: 'Niêm mạc có nhiều nếp gấp vi nhung mao hấp thu nước để cô đặc mật lên gấp 5–10 lần.',
    clinicalNoteVi: 'Muối mật không phải enzyme nhưng giúp nhũ tương hóa giọt mỡ lớn thành giọt nhỏ cho lipase phân giải.',
    aliases: ['tui mat', 'mat', 'gallbladder', 'vesica biliaris']
  },
  {
    id: 'esophagus',
    parentGroupId: 'stomach_intestines',
    systemKey: 'digestive',
    quickFilter: 'viscera',
    isCompositeGroup: false,
    nameVi: 'Thực quản',
    latinName: 'Oesophagus',
    regionVi: 'Cổ & Trung thất sau',
    colorHex: '#f87171',
    structureVi: 'Ống cơ dài ~25 cm đi sau khí quản, xuyên qua lỗ thực quản cơ hoành nối hầu họng với tâm vị dạ dày.',
    functionVi: 'Vận chuyển viên thức ăn xuống dạ dày nhờ sóng nhu động cơ trơn và cơ thắt dưới ngăn trào ngược.',
    histologyVi: 'Biểu mô lát tầng không sừng hóa bền trước ma sát và lớp cơ vòng–dọc dày.',
    clinicalNoteVi: 'Nhu động thực quản đủ mạnh để đưa thức ăn vào dạ dày ngay cả khi cơ thể nằm ngang.',
    aliases: ['thuc quan', 'esophagus', 'oesophagus']
  },
  {
    id: 'stomach',
    parentGroupId: 'stomach_intestines',
    systemKey: 'digestive',
    quickFilter: 'viscera',
    isCompositeGroup: false,
    nameVi: 'Dạ dày',
    latinName: 'Gaster',
    regionVi: 'Thượng vị & Hạ sườn trái',
    colorHex: '#fb923c',
    structureVi: 'Túi cơ hình chữ J gồm tâm vị, phình vị, thân vị với bờ cong lớn–nhỏ và hang môn vị nối tá tràng.',
    functionVi: 'Nghiền trộn thức ăn thành vị trấp; tiết axit HCl (pH ~1,5–2) diệt khuẩn và pepsinogen tiêu hóa sơ bộ protein.',
    histologyVi: 'Thành cơ 3 lớp (chéo, vòng, dọc) và lớp niêm mạc giàu tế bào cổ tiết chất nhầy bảo vệ tự tiêu.',
    clinicalNoteVi: 'Rỗng lúc đói có dung tích ~50 mL nhưng có thể giãn tới 1,5–2 lít sau bữa ăn.',
    aliases: ['da day', 'gaster', 'stomach', 'bao tu']
  },
  {
    id: 'small_intestine',
    parentGroupId: 'stomach_intestines',
    systemKey: 'digestive',
    quickFilter: 'viscera',
    isCompositeGroup: false,
    nameVi: 'Ruột non',
    latinName: 'Intestinum tenue',
    regionVi: 'Vùng quanh rốn · Ổ bụng',
    colorHex: '#fdba74',
    structureVi: 'Ống cuộn dài ~6 m gồm tá tràng hình chữ C, hỗng tràng và hồi tràng xếp nếp uốn lượn gọn trong khung đại tràng.',
    functionVi: 'Hoàn tất tiêu hóa tinh bột, protein, lipid và hấp thụ ~90% chất dinh dưỡng vào máu và bạch huyết.',
    histologyVi: 'Nếp gấp vòng + nhung mao + vi nhung mao làm tăng diện tích hấp thụ lên ~250–300 m².',
    clinicalNoteVi: 'Đoạn tá tràng nhận cả dịch mật (từ gan) và dịch tụy (từ tụy) qua nhú tá lớn.',
    aliases: ['ruot non', 'ta trang', 'intestinum tenue', 'small intestine']
  },
  {
    id: 'large_intestine',
    parentGroupId: 'stomach_intestines',
    systemKey: 'digestive',
    quickFilter: 'viscera',
    isCompositeGroup: false,
    nameVi: 'Ruột già (Đại tràng & Ruột thừa)',
    latinName: 'Intestinum crassum',
    regionVi: 'Bao quanh chu vi ổ bụng',
    colorHex: '#b45309',
    structureVi: 'Gồm manh tràng kèm ruột thừa, đại tràng lên–ngang–xuống–sigma có bướu kết tràng (haustra) và trực tràng.',
    functionVi: 'Tái hấp thu phần lớn nước và điện giải, tổng hợp vitamin K/B nhờ hệ vi sinh vật cộng sinh và thải bã.',
    histologyVi: 'Không có nhung mao như ruột non nhưng giàu tế bào đài tiết nhầy và dải cơ dọc (teniae coli).',
    clinicalNoteVi: 'Ruột thừa nằm ở hố chậu phải, gắn vào đáy manh tràng.',
    aliases: ['ruot gia', 'dai trang', 'ruot thua', 'colon', 'intestinum crassum']
  },
  {
    id: 'kidneys',
    parentGroupId: 'kidneys_urinary',
    systemKey: 'urinary',
    quickFilter: 'viscera',
    isCompositeGroup: false,
    nameVi: 'Thận & Niệu quản',
    latinName: 'Renes et Ureteres',
    regionVi: 'Sau phúc mạc · Hố thắt lưng',
    colorHex: '#be123c',
    structureVi: 'Hai quả thận hình hạt đậu (thận phải thấp hơn nhẹ do gan đè), rốn thận có động mạch/tĩnh mạch thận và niệu quản.',
    functionVi: 'Lọc ~180 lít dịch lọc cầu thận/ngày để thải urê, axit uric và giữ cân bằng nước–muối–huyết áp.',
    histologyVi: 'Mỗi quả thận chứa ~1 triệu đơn vị chức năng nephron trải từ vùng vỏ vào các tháp tủy.',
    clinicalNoteVi: 'Hai quả thận nhận tới ~20–25% tổng cung lượng tim dù chỉ nặng khoảng 300 g.',
    aliases: ['than', 'qua than', 'nieu quan', 'renes', 'kidneys']
  },
  {
    id: 'bladder',
    parentGroupId: 'kidneys_urinary',
    systemKey: 'urinary',
    quickFilter: 'viscera',
    isCompositeGroup: false,
    nameVi: 'Bàng quang',
    latinName: 'Vesica urinaria',
    regionVi: 'Vùng hạ vị · Sau khớp mu',
    colorHex: '#f59e0b',
    structureVi: 'Túi cơ rỗng hình cầu thuôn nằm trong tiểu khung, nhận nước tiểu liên tục từ hai niệu quản đổ vào tam giác bàng quang.',
    functionVi: 'Chứa nước tiểu tạm thời (350–500 mL) rồi co bóp cơ chóp đẩy ra ngoài theo phản xạ có kiểm soát.',
    histologyVi: 'Lớp biểu mô chuyển tiếp (urothelium) co giãn gấp nhiều lần mà không rò rỉ nước tiểu.',
    clinicalNoteVi: 'Cảm giác buồn tiểu bắt đầu khi thể tích nước tiểu đạt khoảng 200–300 mL.',
    aliases: ['bang quang', 'bong dai', 'vesica urinaria', 'bladder']
  },
  {
    id: 'thyroid',
    parentGroupId: 'endocrine_glands',
    systemKey: 'endocrine',
    quickFilter: 'viscera',
    isCompositeGroup: false,
    nameVi: 'Tuyến giáp & Tuyến thượng thận',
    latinName: 'Glandula thyroidea et Glandulae suprarenales',
    regionVi: 'Vùng cổ & Cực trên hai thận',
    colorHex: '#fbbf24',
    structureVi: 'Tuyến giáp hình cánh bướm ôm sụn giáp–khí quản; đôi tuyến thượng thận hình chóp nằm trên đỉnh hai quả thận.',
    functionVi: 'Tuyến giáp tiết T3/T4 điều chỉnh tốc độ chuyển hóa cơ bản; thượng thận tiết Adrenaline, Cortisol ứng phó stress.',
    histologyVi: 'Các nang tuyến giáp chứa chất keo thyroglobulin giàu iod.',
    clinicalNoteVi: 'Thiếu iod trong khẩu phần gây phì đại tuyến giáp (bướu cổ).',
    aliases: ['tuyen giap', 'thuong than', 'thyroid', 'adrenal']
  },
  {
    id: 'spleen',
    parentGroupId: 'lymphatic_immune',
    systemKey: 'lymphatic',
    quickFilter: 'viscera',
    isCompositeGroup: false,
    nameVi: 'Lá lách',
    latinName: 'Splen',
    regionVi: 'Hạ sườn trái · Sau dạ dày',
    colorHex: '#9f1239',
    structureVi: 'Cơ quan bạch huyết màu đỏ sẫm có bờ khía nằm nép dưới vòm hoành trái, sau đáy vị dạ dày.',
    functionVi: 'Lọc máu phát hiện mầm bệnh, tiêu hủy hồng cầu già (>120 ngày), tái chế sắt và dự trữ tiểu cầu–bạch cầu.',
    histologyVi: 'Gồm tủy trắng giàu tế bào lympho B/T bao quanh động mạch và tủy đỏ lọc cơ học tế bào máu.',
    clinicalNoteVi: 'Lá lách là cơ quan bạch huyết lớn nhất trong cơ thể.',
    aliases: ['la lach', 'lach', 'splen', 'spleen']
  },
  {
    id: 'thymus',
    parentGroupId: 'lymphatic_immune',
    systemKey: 'lymphatic',
    quickFilter: 'viscera',
    isCompositeGroup: false,
    nameVi: 'Tuyến ức & Hệ Bạch huyết',
    latinName: 'Thymus et Vasa lymphatica',
    regionVi: 'Sau cán ức & Dọc mạch lớn',
    colorHex: '#34d399',
    structureVi: 'Tuyến ức hai thùy nằm trước cung động mạch chủ, ống ngực và các chuỗi hạch bạch huyết cổ–nách–bẹn.',
    functionVi: 'Huấn luyện và biệt hóa tế bào lympho T miễn dịch; thu hồi dịch mô thừa trả về tuần hoàn tĩnh mạch.',
    histologyVi: 'Cơ quan lympho trung ương hoạt động mạnh nhất ở trẻ em và thanh thiếu niên.',
    clinicalNoteVi: 'Hạch bạch huyết sưng to khi cơ thể đang huy động lympho chống nhiễm trùng tại chỗ.',
    aliases: ['tuyen uc', 'bach huyet', 'hach', 'thymus', 'lymph']
  },
  {
    id: 'reproductive_pelvic',
    parentGroupId: 'reproductive_pelvic',
    systemKey: 'reproductive',
    quickFilter: 'viscera',
    isCompositeGroup: false,
    nameVi: 'Hệ Sinh sản vùng chậu',
    latinName: 'Systema genitale',
    regionVi: 'Tiểu khung (Vùng chậu)',
    colorHex: '#e879f9',
    structureVi: 'Cơ quan sinh dục trong vùng chậu gồm tử cung hình quả lê ngả trước, hai vòi dẫn trứng và đôi tuyến sinh dục.',
    functionVi: 'Sản sinh giao tử, tiết hormone sinh dục điều hòa đặc điểm giới tính và bảo toàn nòi giống.',
    histologyVi: 'Thành cơ trơn tử cung dày ba lớp đan chéo kèm lớp nội mạc biến đổi theo chu kì hormone.',
    clinicalNoteVi: 'Nằm trong khoang chậu ngay phía sau bàng quang và phía trước trực tràng.',
    aliases: ['he sinh san', 'tu cung', 'buong trung', 'reproductive']
  }
];

export function getQuickSystemSpec(id: AstraQuickSystemId): AstraQuickSystemSpec {
  return ASTRA_QUICK_SYSTEMS.find((s) => s.id === id) || ASTRA_QUICK_SYSTEMS[ASTRA_QUICK_SYSTEMS.length - 1];
}

export function getStructureSpec(id: string): AnatomyStructureSpec | undefined {
  return ANATOMY_ATLAS_CATALOG.find((s) => s.id === id || s.parentGroupId === id);
}

export function normalizeAnatomyText(input: string): string {
  return (input || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function searchAnatomyStructures(query: string): {
  composites: AnatomyStructureSpec[];
  individuals: AnatomyStructureSpec[];
} {
  const q = normalizeAnatomyText(query);
  const filtered = !q
    ? ANATOMY_ATLAS_CATALOG
    : ANATOMY_ATLAS_CATALOG.filter((item) => {
        const hay = normalizeAnatomyText(
          `${item.nameVi} ${item.latinName} ${item.regionVi} ${item.aliases.join(' ')}`
        );
        return hay.includes(q);
      });

  return {
    composites: filtered.filter((i) => i.isCompositeGroup),
    individuals: filtered.filter((i) => !i.isCompositeGroup)
  };
}

// =========================================================================
// GUIDED LEARNING TOURS ("Tìm hiểu" mode)
// =========================================================================

export interface AnatomyTourStep {
  stepNumber: number;
  targetStructureId: string;
  titleVi: string;
  subtitleLatin: string;
  explanationVi: string;
  quickFilter: AstraQuickSystemId;
  cameraHint: 'front' | 'back' | 'side' | 'iso';
  explodePct?: number;
  actionPromptVi?: string;
}

export interface AnatomyGuidedTourSpec {
  id: string;
  titleVi: string;
  categoryVi: string;
  badgeText: string;
  kind: 'guided_tour' | 'scavenger_hunt';
  summaryVi: string;
  steps: AnatomyTourStep[];
}

export const ANATOMY_GUIDED_TOURS: AnatomyGuidedTourSpec[] = [
  {
    id: 'airway_journey',
    titleVi: 'Không khí bạn hít vào đi đâu?',
    categoryVi: 'Hệ hô hấp',
    badgeText: '5 bước · Hô hấp',
    kind: 'guided_tour',
    summaryVi: 'Theo dấu luồng không khí giàu O₂ từ vùng hầu – thanh quản xuống khí quản, phế quản và lan tỏa vào hai lá phổi.',
    steps: [
      {
        stepNumber: 1,
        targetStructureId: 'trachea_bronchi',
        titleVi: '1. Thanh quản & Khí quản vòng sụn chữ C',
        subtitleLatin: 'Larynx et Trachea',
        explanationVi: 'Không khí sau khi đi qua mũi và hầu được sưởi ấm, làm ẩm rồi đi qua thanh quản vào khí quản. Các vòng sụn hình chữ C giữ đường thở luôn mở ngay cả khi hít sâu.',
        quickFilter: 'viscera',
        cameraHint: 'front',
        explodePct: 0
      },
      {
        stepNumber: 2,
        targetStructureId: 'trachea_bronchi',
        titleVi: '2. Ngã ba Carina & Cây Phế quản',
        subtitleLatin: 'Bifurcatio tracheae & Bronchi',
        explanationVi: 'Tại đốt sống ngực T4–T5, khí quản chia đôi thành phế quản chính phải và trái, tiếp tục phân thành hơn 20 thế hệ tiểu phế quản vào sâu trong nhu mô phổi.',
        quickFilter: 'viscera',
        cameraHint: 'front',
        explodePct: 10
      },
      {
        stepNumber: 3,
        targetStructureId: 'right_lung',
        titleVi: '3. Phổi phải 3 thùy',
        subtitleLatin: 'Pulmo dexter',
        explanationVi: 'Phổi phải có 3 thùy (trên, giữa, dưới) ngăn bởi khe ngang và khe chếch, đón luồng khí từ phế quản gốc phải để phân phối vào các chùm phế nang.',
        quickFilter: 'viscera',
        cameraHint: 'side',
        explodePct: 15
      },
      {
        stepNumber: 4,
        targetStructureId: 'left_lung',
        titleVi: '4. Phổi trái 2 thùy & Khuyết tim',
        subtitleLatin: 'Pulmo sinister',
        explanationVi: 'Phổi trái hẹp hơn nhẹ và chỉ có 2 thùy với phần lõm khuyết tim ở bờ trong để nhường không gian cho mỏm tim co bóp tự do.',
        quickFilter: 'viscera',
        cameraHint: 'front',
        explodePct: 15
      },
      {
        stepNumber: 5,
        targetStructureId: 'diaphragm',
        titleVi: '5. Động cơ Cơ hoành & Trao đổi khí Phế nang',
        subtitleLatin: 'Diaphragma',
        explanationVi: 'Khi cơ hoành co hạ xuống, áp suất khoang ngực giảm tạo lực hút không khí vào phế nang, nơi O₂ khuếch tán qua màng mỏng 0,5 µm vào hồng cầu.',
        quickFilter: 'viscera',
        cameraHint: 'front',
        explodePct: 25
      }
    ]
  },
  {
    id: 'inside_heart',
    titleVi: 'Bên trong tim & Vòng tuần hoàn',
    categoryVi: 'Hệ tuần hoàn',
    badgeText: '5 bước · Tim & Mạch',
    kind: 'guided_tour',
    summaryVi: 'Theo dõi đường đi của máu qua 4 buồng tim và hai vòng tuần hoàn lớn – nhỏ.',
    steps: [
      {
        stepNumber: 1,
        targetStructureId: 'vena_cava_vessels',
        titleVi: '1. Tĩnh mạch chủ gom máu nghèo O₂',
        subtitleLatin: 'Venae cavae → Atrium dextrum',
        explanationVi: 'Máu giàu CO₂ từ đầu và toàn thân đổ theo tĩnh mạch chủ trên và tĩnh mạch chủ dưới về tâm nhĩ phải.',
        quickFilter: 'vascular',
        cameraHint: 'front',
        explodePct: 0
      },
      {
        stepNumber: 2,
        targetStructureId: 'heart_chambers',
        titleVi: '2. Tâm nhĩ phải → Tâm thất phải',
        subtitleLatin: 'Atrium dextrum → Ventriculus dexter',
        explanationVi: 'Máu chảy qua van ba lá xuống tâm thất phải. Khi tâm thất phải co bóp, máu được đẩy lên thân động mạch phổi.',
        quickFilter: 'vascular',
        cameraHint: 'front',
        explodePct: 10
      },
      {
        stepNumber: 3,
        targetStructureId: 'right_lung',
        titleVi: '3. Tuần hoàn phổi — Trao đổi O₂/CO₂',
        subtitleLatin: 'Circulatio pulmonalis',
        explanationVi: 'Tại mao mạch quanh phế nang hai lá phổi, máu nhả CO₂ và gắn O₂ vào hemoglobin trở thành máu đỏ tươi.',
        quickFilter: 'viscera',
        cameraHint: 'front',
        explodePct: 15
      },
      {
        stepNumber: 4,
        targetStructureId: 'heart_chambers',
        titleVi: '4. Tâm nhĩ trái → Tâm thất trái thành dày',
        subtitleLatin: 'Atrium sinistrum → Ventriculus sinister',
        explanationVi: 'Máu đỏ tươi theo 4 tĩnh mạch phổi về tâm nhĩ trái, qua van hai lá xuống tâm thất trái — buồng tim có thành cơ dày nhất.',
        quickFilter: 'vascular',
        cameraHint: 'side',
        explodePct: 10
      },
      {
        stepNumber: 5,
        targetStructureId: 'aortic_arch',
        titleVi: '5. Cung Động mạch chủ phân phối toàn thân',
        subtitleLatin: 'Arcus aortae',
        explanationVi: 'Tâm thất trái tống máu qua van động mạch chủ vào cung động mạch chủ đi lên não, xuống các tạng bụng và tới tận đầu chi.',
        quickFilter: 'vascular',
        cameraHint: 'front',
        explodePct: 20
      }
    ]
  },
  {
    id: 'digestive_pathway',
    titleVi: 'Theo dõi đường tiêu hóa',
    categoryVi: 'Hệ tiêu hóa',
    badgeText: '5 bước · Tiêu hóa',
    kind: 'guided_tour',
    summaryVi: 'Hành trình biến đổi cơ học và hóa học thức ăn từ thực quản, dạ dày qua gan–tụy đến ruột non và ruột già.',
    steps: [
      {
        stepNumber: 1,
        targetStructureId: 'esophagus',
        titleVi: '1. Thực quản đưa thức ăn xuống bụng',
        subtitleLatin: 'Oesophagus',
        explanationVi: 'Sóng nhu động cơ trơn thực quản đẩy viên thức ăn đi xuyên qua cơ hoành vào tâm vị dạ dày trong 4–8 giây.',
        quickFilter: 'viscera',
        cameraHint: 'front',
        explodePct: 10
      },
      {
        stepNumber: 2,
        targetStructureId: 'stomach',
        titleVi: '2. Dạ dày nghiền trộn & tiết HCl + Pepsin',
        subtitleLatin: 'Gaster',
        explanationVi: 'Ba lớp cơ dạ dày co bóp nhào trộn thức ăn với axit HCl (pH ~2) và enzyme pepsin để cắt nhỏ chuỗi protein thành vị trấp.',
        quickFilter: 'viscera',
        cameraHint: 'front',
        explodePct: 20
      },
      {
        stepNumber: 3,
        targetStructureId: 'liver_gallbladder',
        titleVi: '3. Gan & Túi mật nhũ tương hóa chất béo',
        subtitleLatin: 'Hepar et Vesica biliaris',
        explanationVi: 'Gan tiết mật dự trữ ở túi mật rồi đổ xuống tá tràng giúp tách khối lipid lớn thành các giọt nhũ tương siêu nhỏ.',
        quickFilter: 'viscera',
        cameraHint: 'front',
        explodePct: 25
      },
      {
        stepNumber: 4,
        targetStructureId: 'small_intestine',
        titleVi: '4. Tuyến tụy & Hấp thụ tại Ruột non',
        subtitleLatin: 'Pancreas et Intestinum tenue',
        explanationVi: 'Enzyme tụy phân giải triệt để đường đơn, axit amin và axit béo để hàng triệu nhung mao ruột non hấp thụ vào máu.',
        quickFilter: 'viscera',
        cameraHint: 'front',
        explodePct: 25
      },
      {
        stepNumber: 5,
        targetStructureId: 'large_intestine',
        titleVi: '5. Ruột già tái hấp thu nước & Vitamin K',
        subtitleLatin: 'Intestinum crassum',
        explanationVi: 'Khung đại tràng thu hồi lại lượng nước và muối khoáng còn dư trước khi tạo khuôn phân thải ra ngoài.',
        quickFilter: 'viscera',
        cameraHint: 'front',
        explodePct: 15
      }
    ]
  },
  {
    id: 'scavenger_hunt',
    titleVi: 'Tìm trong mô hình 3D',
    categoryVi: 'Khám phá & Thử thách',
    badgeText: '6 thử thách · Tương tác',
    kind: 'scavenger_hunt',
    summaryVi: 'Xoay mô hình, bật/tắt hệ hoặc dùng thanh Tách lớp rồi nhấp trực tiếp đúng cấu trúc trên cơ thể 3D.',
    steps: [
      {
        stepNumber: 1,
        targetStructureId: 'stomach',
        titleVi: 'Hãy tìm & chạm vào: Dạ dày (Gaster)',
        subtitleLatin: 'Gaster',
        explanationVi: 'Mẹo: Dạ dày hình chữ J nằm dưới cơ hoành, hơi lệch về phía bên trái cơ thể (bên phải màn hình khi nhìn trực diện).',
        quickFilter: 'viscera',
        cameraHint: 'front',
        actionPromptVi: 'Nhấp thẳng lên khối Dạ dày trong khung 3D!'
      },
      {
        stepNumber: 2,
        targetStructureId: 'spleen',
        titleVi: 'Hãy tìm & chạm vào: Lá lách (Splen)',
        subtitleLatin: 'Splen',
        explanationVi: 'Mẹo: Cơ quan màu đỏ sẫm nép phía sau bên trái dạ dày, dưới khung sườn trái.',
        quickFilter: 'viscera',
        cameraHint: 'side',
        actionPromptVi: 'Xoay góc nhìn sang hông trái và chạm vào Lá lách!'
      },
      {
        stepNumber: 3,
        targetStructureId: 'trachea_bronchi',
        titleVi: 'Hãy tìm & chạm vào: Khí quản (Trachea)',
        subtitleLatin: 'Trachea',
        explanationVi: 'Mẹo: Ống dẫn khí có các vòng sụn trắng chữ C nằm chính giữa cổ nối xuống hai lá phổi.',
        quickFilter: 'viscera',
        cameraHint: 'front',
        actionPromptVi: 'Chạm trực tiếp vào ống Khí quản ở cổ!'
      },
      {
        stepNumber: 4,
        targetStructureId: 'pancreas',
        titleVi: 'Hãy tìm & chạm vào: Tuyến tụy (Pancreas)',
        subtitleLatin: 'Pancreas',
        explanationVi: 'Mẹo: Tuyến vàng cam nằm ngang phía sau dạ dày! Bạn có thể kéo thanh Tách cấu trúc để nhìn rõ hơn.',
        quickFilter: 'viscera',
        cameraHint: 'front',
        explodePct: 30,
        actionPromptVi: 'Tách nhẹ các cấu trúc và chạm vào Tuyến tụy!'
      },
      {
        stepNumber: 5,
        targetStructureId: 'bladder',
        titleVi: 'Hãy tìm & chạm vào: Bàng quang (Vesica urinaria)',
        subtitleLatin: 'Vesica urinaria',
        explanationVi: 'Mẹo: Túi cơ nhỏ nằm sâu ở vùng bụng dưới giữa khung chậu.',
        quickFilter: 'viscera',
        cameraHint: 'front',
        explodePct: 20,
        actionPromptVi: 'Nhấp chọn Bàng quang ở phần đáy khung chậu!'
      },
      {
        stepNumber: 6,
        targetStructureId: 'cerebellum',
        titleVi: 'Hãy tìm & chạm vào: Tiểu não (Cerebellum)',
        subtitleLatin: 'Cerebellum',
        explanationVi: 'Mẹo: Chuyển sang góc Mặt sau hoặc xoay ra phía sau đầu để thấy khối lá xếp dưới hai bán cầu đại não.',
        quickFilter: 'nervous',
        cameraHint: 'back',
        actionPromptVi: 'Xoay ra mặt sau hộp sọ và chạm vào Tiểu não!'
      }
    ]
  }
];

// =========================================================================
// ACTIVE RECALL TYPING QUIZ ("Gõ tên" mode)
// =========================================================================

export interface AnatomyQuizItem {
  id: string;
  structureId: string;
  promptVi: string;
  canonicalVi: string;
  canonicalLatin: string;
  hintVi: string;
  acceptedAnswers: string[];
  quickFilter: AstraQuickSystemId;
  cameraHint: 'front' | 'back' | 'side' | 'iso';
}

export const ANATOMY_QUIZ_DECK: AnatomyQuizItem[] = [
  {
    id: 'q_heart',
    structureId: 'heart_chambers',
    promptVi: 'Cơ quan cơ rỗng 4 buồng nằm lệch trái trung thất, bơm máu qua hai vòng tuần hoàn:',
    canonicalVi: 'Tim',
    canonicalLatin: 'Cor',
    hintVi: 'Tên tiếng Việt gồm 3 chữ cái (T _ _) hoặc Latin "Cor"',
    acceptedAnswers: ['tim', 'trai tim', 'buong tim', 'cor', 'heart'],
    quickFilter: 'vascular',
    cameraHint: 'front'
  },
  {
    id: 'q_stomach',
    structureId: 'stomach',
    promptVi: 'Túi cơ hình chữ J tiết HCl và pepsin tiêu hóa sơ bộ protein:',
    canonicalVi: 'Dạ dày',
    canonicalLatin: 'Gaster',
    hintVi: 'Bắt đầu bằng "Dạ d..." hoặc Latin "Gaster"',
    acceptedAnswers: ['da day', 'bao tu', 'gaster', 'stomach'],
    quickFilter: 'viscera',
    cameraHint: 'front'
  },
  {
    id: 'q_liver',
    structureId: 'liver_gallbladder',
    promptVi: 'Tuyến tiêu hóa lớn nhất nằm dưới vòm hoành phải, giải độc và sản xuất dịch mật:',
    canonicalVi: 'Gan',
    canonicalLatin: 'Hepar',
    hintVi: 'Tên gồm 3 chữ cái (G _ _) hoặc Latin "Hepar"',
    acceptedAnswers: ['gan', 'hepar', 'liver'],
    quickFilter: 'viscera',
    cameraHint: 'front'
  },
  {
    id: 'q_trachea',
    structureId: 'trachea_bronchi',
    promptVi: 'Ống dẫn khí có các vòng sụn chữ C giữ đường thở không xẹp:',
    canonicalVi: 'Khí quản',
    canonicalLatin: 'Trachea',
    hintVi: 'Bắt đầu bằng "Khí q..." hoặc Latin "Trachea"',
    acceptedAnswers: ['khi quan', 'phe quan', 'trachea'],
    quickFilter: 'viscera',
    cameraHint: 'front'
  },
  {
    id: 'q_right_lung',
    structureId: 'right_lung',
    promptVi: 'Cơ quan hô hấp nằm bên ngực phải có cấu tạo 3 thùy:',
    canonicalVi: 'Phổi phải',
    canonicalLatin: 'Pulmo dexter',
    hintVi: 'Bắt đầu bằng "Phổi..." hoặc Latin "Pulmo dexter"',
    acceptedAnswers: ['phoi phai', 'phoi', 'pulmo dexter', 'right lung'],
    quickFilter: 'viscera',
    cameraHint: 'front'
  },
  {
    id: 'q_diaphragm',
    structureId: 'diaphragm',
    promptVi: 'Vách cơ vân hình vòm ngăn cách khoang ngực và khoang bụng, co hạ giúp hít vào:',
    canonicalVi: 'Cơ hoành',
    canonicalLatin: 'Diaphragma',
    hintVi: 'Bắt đầu bằng "Cơ h..." hoặc Latin "Diaphragma"',
    acceptedAnswers: ['co hoanh', 'diaphragma', 'diaphragm'],
    quickFilter: 'viscera',
    cameraHint: 'front'
  },
  {
    id: 'q_pancreas',
    structureId: 'pancreas',
    promptVi: 'Tuyến pha vừa tiết enzyme tiêu hóa vừa tiết hormone Insulin – Glucagon điều hòa đường huyết:',
    canonicalVi: 'Tuyến tụy',
    canonicalLatin: 'Pancreas',
    hintVi: 'Bắt đầu bằng "Tuyến t..." hoặc Latin "Pancreas"',
    acceptedAnswers: ['tuyen tuy', 'tuy', 'pancreas'],
    quickFilter: 'viscera',
    cameraHint: 'front'
  },
  {
    id: 'q_spleen',
    structureId: 'spleen',
    promptVi: 'Cơ quan bạch huyết lớn nhất nằm ở hạ sườn trái, tiêu hủy hồng cầu già:',
    canonicalVi: 'Lá lách',
    canonicalLatin: 'Splen',
    hintVi: 'Bắt đầu bằng "Lá l..." hoặc Latin "Splen"',
    acceptedAnswers: ['la lach', 'lach', 'splen', 'spleen'],
    quickFilter: 'viscera',
    cameraHint: 'side'
  },
  {
    id: 'q_kidneys',
    structureId: 'kidneys',
    promptVi: 'Đôi cơ quan hình hạt đậu sau phúc mạc, lọc huyết tương qua hàng triệu nephron:',
    canonicalVi: 'Thận',
    canonicalLatin: 'Renes',
    hintVi: 'Gồm 4 chữ cái (T _ _ _) hoặc Latin "Renes"',
    acceptedAnswers: ['than', 'hai qua than', 'qua than', 'renes', 'kidney', 'kidneys'],
    quickFilter: 'viscera',
    cameraHint: 'back'
  },
  {
    id: 'q_bladder',
    structureId: 'bladder',
    promptVi: 'Túi cơ rỗng ở tiểu khung nhận nước tiểu từ hai niệu quản:',
    canonicalVi: 'Bàng quang',
    canonicalLatin: 'Vesica urinaria',
    hintVi: 'Bắt đầu bằng "Bàng q..." hoặc Latin "Vesica urinaria"',
    acceptedAnswers: ['bang quang', 'bong dai', 'vesica urinaria', 'bladder'],
    quickFilter: 'viscera',
    cameraHint: 'front'
  },
  {
    id: 'q_cerebrum',
    structureId: 'cerebrum',
    promptVi: 'Phần lớn nhất của não bộ có nhiều nếp gấp hồi não phụ trách tư duy & ý thức:',
    canonicalVi: 'Đại não',
    canonicalLatin: 'Cerebrum',
    hintVi: 'Bắt đầu bằng "Đại n..." hoặc Latin "Cerebrum"',
    acceptedAnswers: ['dai nao', 'nao', 'cerebrum', 'encephalon', 'brain'],
    quickFilter: 'nervous',
    cameraHint: 'front'
  },
  {
    id: 'q_cerebellum',
    structureId: 'cerebellum',
    promptVi: 'Cơ quan nằm ở hố sọ sau, giữ thăng bằng và phối hợp vận động tinh tế:',
    canonicalVi: 'Tiểu não',
    canonicalLatin: 'Cerebellum',
    hintVi: 'Bắt đầu bằng "Tiểu n..." hoặc Latin "Cerebellum"',
    acceptedAnswers: ['tieu nao', 'cerebellum'],
    quickFilter: 'nervous',
    cameraHint: 'back'
  }
];

export function matchAnatomyQuizAnswer(item: AnatomyQuizItem, rawUserAnswer: string): boolean {
  const norm = normalizeAnatomyText(rawUserAnswer);
  if (!norm) return false;
  const targets = [
    item.canonicalVi,
    item.canonicalLatin,
    ...item.acceptedAnswers
  ].map(normalizeAnatomyText);

  return targets.some((t) => norm === t || (norm.length >= 3 && t.includes(norm) && norm.length >= Math.ceil(t.length * 0.65)));
}
