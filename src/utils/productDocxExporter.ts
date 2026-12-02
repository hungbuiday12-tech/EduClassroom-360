import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType
} from 'docx';
import { CURRICULUM_COUNTS } from '../data/curriculumCounts';
import { getPhysicsSimCounts } from '../data/physicsDomainsData';
import { CHEMISTRY_2D_SIMS, CHEMISTRY_3D_SIMS } from '../data/chemistryDomainsData';
import { BIOLOGY_2D_SIMS, BIOLOGY_3D_SIMS } from '../data/biologyDomainsData';
import { PRE_STUDIOS } from '../data/preLabsData';

const DOCX_MIME =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const DOWNLOAD_FILENAME = 'Thuyet_Minh_San_Pham_Synapse.docx';

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 6000);
}

function isValidZipBuffer(buf: ArrayBuffer): boolean {
  if (!buf || buf.byteLength < 10_000) return false;
  const view = new Uint8Array(buf, 0, 4);
  // DOCX files are ZIP archives starting with "PK\x03\x04"
  return view[0] === 0x50 && view[1] === 0x4b;
}

async function fetchValidDocxBlob(): Promise<Blob | null> {
  const urls = [
    '/api/docs/thuyet-minh-synapse',
    './downloads/Thuyet_Minh_San_Pham_Synapse.docx',
    '/downloads/Thuyet_Minh_San_Pham_Synapse.docx'
  ];

  for (const url of urls) {
    try {
      const res = await fetch(url, {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store'
      });
      if (!res.ok) continue;
      const buf = await res.arrayBuffer();
      if (isValidZipBuffer(buf)) {
        return new Blob([buf], { type: DOCX_MIME });
      }
    } catch {
      // Try next endpoint
    }
  }
  return null;
}

function heading1(text: string): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 280, after: 120 },
    children: [
      new TextRun({
        text,
        bold: true,
        size: 28,
        color: '0F172A'
      })
    ]
  });
}

function heading2(text: string): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 200, after: 80 },
    children: [
      new TextRun({
        text,
        bold: true,
        size: 24,
        color: '0369A1'
      })
    ]
  });
}

function bodyPara(text: string): Paragraph {
  return new Paragraph({
    spacing: { before: 60, after: 110, line: 300 },
    alignment: AlignmentType.JUSTIFIED,
    children: [
      new TextRun({
        text,
        size: 22,
        color: '1E293B'
      })
    ]
  });
}

function bulletItem(lead: string, text: string): Paragraph {
  return new Paragraph({
    bullet: { level: 0 },
    spacing: { before: 40, after: 80, line: 290 },
    children: [
      new TextRun({ text: `${lead}: `, bold: true, size: 21, color: '0F172A' }),
      new TextRun({ text, size: 21, color: '334155' })
    ]
  });
}

function makeTable(headers: string[], rows: string[][]): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 6, color: '94A3B8' },
      bottom: { style: BorderStyle.SINGLE, size: 6, color: '94A3B8' },
      left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
      right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
      insideVertical: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' }
    },
    rows: [
      new TableRow({
        tableHeader: true,
        children: headers.map(
          (h) =>
            new TableCell({
              shading: { fill: '0F172A', type: ShadingType.CLEAR },
              margins: { top: 100, bottom: 100, left: 120, right: 120 },
              children: [
                new Paragraph({
                  children: [new TextRun({ text: h, bold: true, size: 20, color: 'F8FAFC' })]
                })
              ]
            })
        )
      }),
      ...rows.map(
        (r, i) =>
          new TableRow({
            children: r.map(
              (cell, ci) =>
                new TableCell({
                  shading: { fill: i % 2 === 0 ? 'FFFFFF' : 'F8FAFC', type: ShadingType.CLEAR },
                  margins: { top: 90, bottom: 90, left: 120, right: 120 },
                  children: [
                    new Paragraph({
                      children: [
                        new TextRun({
                          text: cell,
                          bold: ci === 0,
                          size: 20,
                          color: ci === 0 ? '0F172A' : '334155'
                        })
                      ]
                    })
                  ]
                })
            )
          })
      )
    ]
  });
}

export function buildSynapsePresentationDocument(): Document {
  const phyCounts = getPhysicsSimCounts();
  const chemTotalSims = CHEMISTRY_2D_SIMS.length + CHEMISTRY_3D_SIMS.length;
  const bioTotalSims = BIOLOGY_2D_SIMS.length + BIOLOGY_3D_SIMS.length;
  const preTotal = PRE_STUDIOS.length;
  const preLabsCount = PRE_STUDIOS.filter((s) => s.sidebarGroup === 'labs').length;
  const preSimsCount = PRE_STUDIOS.filter((s) => s.sidebarGroup === 'simulations').length;
  const preSandboxesCount = PRE_STUDIOS.filter((s) => s.sidebarGroup === 'sandboxes').length;
  const totalLessons = CURRICULUM_COUNTS.totalLessons;
  const totalExams = CURRICULUM_COUNTS.totalExams;
  return new Document({
    creator: 'Synapse STEM Academy',
    title: 'Thuyết Minh Sản Phẩm Synapse',
    sections: [
      {
        properties: {
          page: { margin: { top: 1000, bottom: 1000, left: 1000, right: 1000 } }
        },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 200, after: 120 },
            children: [
              new TextRun({
                text: 'THUYẾT MINH SẢN PHẨM SYNAPSE',
                bold: true,
                size: 44,
                color: '0F172A'
              })
            ]
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 220 },
            children: [
              new TextRun({
                text: 'Hệ sinh thái Học tập, Mô phỏng Trực quan Đa giác quan & Luyện thi STEM 5 Môn (Toán học · Vật lí · Hóa học · Sinh học · Tin học Lớp 9–12)',
                bold: true,
                size: 24,
                color: '0369A1'
              })
            ]
          }),
          heading1('I. TỔNG QUAN SẢN PHẨM (SYNAPSE STEM · synapse-stem.is-a.dev)'),
          bodyPara(
            `Synapse tích hợp ${totalLessons} bài giảng chuyên sâu (GDPT 2018 & GDPT 2006 + Lộ trình Chuyên) cho 5 môn Toán học, Vật lí, Hóa học, Sinh học và Tin học; chia tách rành mạch từng khu vực Phòng Lab, Mô phỏng 2D/3D (với mục lục mô phỏng phía trên và màn hình mô phỏng mở rộng tối đa cho Hóa – Sinh) và Sandbox riêng cho từng môn. Toàn bộ ${preTotal} Studio 3D/4D (${preLabsCount} Phòng Lab · ${preSimsCount} Mô phỏng · ${preSandboxesCount} Sandboxes KHTN/KHKT) được tích hợp trực tiếp vào 5 môn học, nổi bật với Sandbox Bảng Tuần Hoàn & Liên Kết Phân Tử 3D 118 nguyên tố (xoay 3D tinh thể ion, liên kết σ/π & hình học VSEPR), Phòng Thí Nghiệm Hóa Học Ảo 3D (kéo thả 25 hóa chất, Buret chuẩn độ axit-bazơ, cảnh báo an toàn nổ/cháy), Bản Đồ Giải Phẫu & Sinh Lí Người 4 Lớp + Động Vật 3D (nhịp đập tim, dẫn truyền xung thần kinh, nhãn chỉ dẫn tách thoáng), cùng 30 Đại công trình, QR Cảm biến Điện thoại & Hộp cát GPU 28.000 hạt; kết hợp Syn Meet & 3D WebRTC, IDE Sublime Text 4 chấm code C++/Python (Trace 1-1 & Replay Tư Duy), Ngân hàng ${totalExams} Đề thi xuất DOCX và Trợ lý hợp nhất SynFox cho cả 5 môn.`
          ),
          heading1('II. TOÀN BỘ TÍNH NĂNG CỐT LÕI & CÁC HỆ THỐNG CHUYÊN BIỆT THEO TỪNG MÔN'),
          heading2('1. Trợ Lý Hợp Nhất SynFox (Mắt Thần Live Co-Pilot & Voice Barge-in)'),
          bulletItem('SynFox cho cả 5 môn STEM', 'Một trợ lý SynFox duy nhất cho cả 5 môn Toán học, Vật lí, Hóa học, Sinh học và Tin học, kèm Mắt Thần đọc trực tiếp Canvas/Màn hình và nút Tạm đóng giữ hội thoại.'),
          bulletItem('Suy luận 3 tầng, Voice Barge-in & Syn Reel', 'Tích hợp SynFox giải 3 tầng siêu tốc, Suy luận sâu Olympiad, Sơ đồ Pro, Voice Barge-in ngắt lời tức thì và Syn Reel Mini-Chat tạo video 3B1B xuất file .webm.'),
          heading2('2. Hóa học · Sinh học · Vật lí · Toán học · Tin học: Tách Riêng Lab, Mô Phỏng 2D/3D & Sandbox'),
          bulletItem(`Hóa học (${CURRICULUM_COUNTS.chemistryLessons} bài · ${chemTotalSims} Lab 2D/3D & Sandbox)`, `Đầy đủ GDPT 2018, GDPT 2006 & Chuyên; màn hình mô phỏng 2D/3D rộng tối đa gồm ${CHEMISTRY_2D_SIMS.length} mô phỏng 2D + ${CHEMISTRY_3D_SIMS.length} phòng Lab 3D + 6 Phòng Sandbox Hóa học (Bảng Tuần Hoàn Z=1..36, Mol Hết/Dư, Buret pH, VSEPR 3D, Trò chơi Nhận biết lọ mất nhãn & Chuỗi Phản ứng Vô cơ/Hữu cơ, Cân bằng Oxi hóa–Khử 4 bước & Giải toán Bảo toàn) + 2 Sandbox 3D (Bảng Tuần Hoàn 118 & Liên Kết Phân Tử 3D + Phòng Hóa Học Ảo 3D kéo thả & cảnh báo nổ).`),
          bulletItem(`Sinh học (${CURRICULUM_COUNTS.biologyLessons} bài · ${bioTotalSims} Lab 2D/3D & Giải phẫu 3D)`, `Đầy đủ GDPT 2018, GDPT 2006 & Chuyên; màn hình mô phỏng 2D/3D mở rộng toàn khung gồm ${BIOLOGY_2D_SIMS.length} mô phỏng 2D + ${BIOLOGY_3D_SIMS.length} Lab 3D + 6 Phòng Sandbox Sinh học (Di truyền Mendel – Ruồi giấm Morgan – Phả hệ Người, Kính Hiển Vi Ảo 5 cấp phóng đại & Nguyên/Giảm phân, Dịch mã DNA/mRNA, Hardy–Weinberg, Enzyme, Trò chơi Lưới thức ăn & Biến đổi khí hậu) + Bản Đồ Giải Phẫu & Sinh Lí Người 4 Lớp + Động Vật 3D PBR.`),
          bulletItem(`Vật lí (${CURRICULUM_COUNTS.physicsLessons} bài · ${phyCounts.total} Lab 2D/3D) & Toán học (${CURRICULUM_COUNTS.mathLectures} bài · 2D/Oxyz 3D)`, `Vật lí tách ${phyCounts.domainCount} lĩnh vực (${phyCounts.count2D} Lab 2D + ${phyCounts.count3D} Lab 3D chuẩn GDPT 2018 & 2006) cùng 30 Đại Công Trình & 14 Lab 3D/Sandbox; Toán học tích hợp Máy vẽ hàm 2D, Xưởng Đường tròn 2D, 11 cảnh Không gian Oxyz 3D & Học Cảm Giác 3D/WebAR.`),
          bulletItem(`Tin học (${CURRICULUM_COUNTS.csLessons} bài · 5 Lộ trình Quốc tế)`, 'VNOI, C++ Institute (OpenEDG), Roadmap.sh, LearnCpp & GitHub Track kèm IDE Sublime Text 4, Live Code Trace 1-1, Replay Tư Duy WA → AC, 16 đồ thị thuật toán & Lab Robotics/Chip 3D.'),
          heading2(`3. Hệ Sinh Thái ${preTotal} Studio 3D/4D Tích Hợp (${preLabsCount} Lab · ${preSimsCount} Mô phỏng · ${preSandboxesCount} Sandboxes) & Holo Atlas 3D`),
          bulletItem('Đại công trình & Chế độ Pro', `Cung cấp thanh Phân tích Pro (CSV/Snapshot/Video WebM), Bảng Tuần Hoàn 118 & Liên Kết Phân Tử 3D VSEPR, Phòng Hóa Học Ảo 3D Kéo Thả & Buret + Cảnh Báo Nổ, Bản Đồ Giải Phẫu Người 4 Lớp & Động Vật 3D PBR, Lắp Ráp Cơ Khí 3D, Tên Lửa Đa Tầng, Động Cơ Phản Lực, Lò Phản Ứng Hóa 3D, Orbital VSEPR 3D, Atlas Tế Bào 3D, DNA CRISPR-Cas9 3D, QR Cảm Biến Điện Thoại, Hộp cát Hạt GPU 28.000 hạt và Holo Atlas 3D 58 bộ phận WebAR 10 ngón tay.`),
          heading2(`4. Ngân Hàng ${totalExams} Đề Thi DOCX (5 Môn) & Syn Meet 3D WebRTC`),
          bulletItem(`Kho ${totalExams} Đề Thi (${CURRICULUM_COUNTS.chuyenExams} Chuyên · ${CURRICULUM_COUNTS.standardExams} Phổ thông & THCS)`, 'Mỗi môn Toán, Vật lí, Hóa học, Sinh học và Tin học có 440 đề (175 Chuyên + 175 THPT + 90 THCS chia đều 3 khối 6, 7, 8 gồm 15 Giữa kì và 15 Cuối kì/khối), cho phép up ảnh/Ctrl+V/giọng nói, chấm bài viết tay 0–10 & tải DOCX sạch đáp án.'),
          bulletItem('Syn Meet & 3D WebRTC', 'Gọi video/thoại theo mã phòng 6 ký tự, chia sẻ màn hình và đồng bộ mô hình 3D (.glb/.gltf/.obj) xoay, tách lớp cùng nhóm học tập.'),
          heading1('III. TÍNH MỚI, TÍNH THỰC TẾ & HIỆU QUẢ GIÁO DỤC'),
          makeTable(
            ['Khía cạnh Đánh giá', 'Giá trị Nổi bật trên Synapse'],
            [
              ['Tính mới & Sáng tạo', `Phủ trọn 5 môn STEM (Toán, Lí, Hóa, Sinh, Tin) với khu vực Phòng Lab, Mô phỏng 2D/3D mở rộng, Sandbox tách riêng từng môn và ${preTotal} Studio 3D/4D tích hợp (Bảng Tuần Hoàn 118 & VSEPR, Phòng Hóa Ảo 3D, Bản Đồ Giải Phẫu Người 4 Lớp & Động Vật 3D PBR), trợ lý hợp nhất SynFox và Code Trace 1-1.`],
              ['Tính thực tế', 'Chạy mượt trực tiếp trên trình duyệt & PWA đa thiết bị (PC, Android, iPhone) tại https://synapse-stem.is-a.dev, tối ưu FPS nhiều cấu hình, hướng dẫn trực quan thực tế không rập khuôn AI.'],
              ['Hiệu quả giáo dục', `Hệ thống hóa đầy đủ GDPT 2018, GDPT 2006 và Chuyên HSG Quốc gia với ${totalLessons} bài giảng 2D/3D, ${totalExams} đề thi chuẩn DOCX và Bản đồ Tri thức theo dõi lỗ hổng kiến thức tự động.`]
            ]
          )
        ]
      }
    ]
  });
}

async function generateFallbackDocxBlob(): Promise<Blob> {
  return Packer.toBlob(buildSynapsePresentationDocument());
}

/**
 * Reliable client-side downloader for Thuyết Minh Sản Phẩm Synapse (.docx).
 * Generates the up-to-date DOCX including all latest modules (Live Meet & Shared 3D, WebAR, 3D/4D Labs, etc.),
 * falling back to prebuilt server DOCX only if browser generation fails.
 */
export async function downloadSynapsePresentationDocx(): Promise<void> {
  try {
    const latestBlob = await generateFallbackDocxBlob();
    triggerBlobDownload(latestBlob, DOWNLOAD_FILENAME);
    return;
  } catch {
    const prebuiltBlob = await fetchValidDocxBlob();
    if (prebuiltBlob) {
      triggerBlobDownload(prebuiltBlob, DOWNLOAD_FILENAME);
    }
  }
}
