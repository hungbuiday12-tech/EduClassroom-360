import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MousePointerClick, X, Keyboard } from 'lucide-react';
import { useLiveGuide } from '../../context/LiveGuideContext';
import { useLanguage } from '../../context/LanguageContext';

interface GuideTipMeta {
  titleVi: string;
  titleEn: string;
  categoryVi: string;
  categoryEn: string;
  descVi: string;
  descEn: string;
  tipVi?: string;
  tipEn?: string;
}

const GUIDE_CATALOG: Record<string, GuideTipMeta> = {
  // Header controls
  'header-live-guide': {
    titleVi: 'Chế độ Hướng dẫn Trực tiếp',
    titleEn: 'Live Interactive Hover Guide',
    categoryVi: 'Hướng dẫn thông minh',
    categoryEn: 'Interactive Guide',
    descVi: 'Bật/tắt chế độ soi tính năng: chỉ cần di chuột lên bất kỳ nút nào trên toàn web để đọc công dụng chi tiết và phím tắt mà không làm gián đoạn thao tác.',
    descEn: 'Toggle live feature inspection across the app. Hover over any button or slider to see what it does and any shortcut keys.',
    tipVi: 'Nhấn Esc bất kỳ lúc nào để tắt nhanh',
    tipEn: 'Press Esc anytime to exit',
  },
  'header-back': {
    titleVi: 'Nút Quay lại trang trước',
    titleEn: 'Go Back',
    categoryVi: 'Điều hướng',
    categoryEn: 'Navigation',
    descVi: 'Quay về phòng học, môn học hoặc mục lục vừa xem trước đó ngay lập tức.',
    descEn: 'Return immediately to the previous lesson, lab, or catalog view.',
  },
  'header-bg-presets': {
    titleVi: 'Chọn Nền Không gian & Sinh vật',
    titleEn: 'Background & Creatures Preset',
    categoryVi: 'Cá nhân hóa giao diện',
    categoryEn: 'Appearance',
    descVi: 'Đổi phông nền động phía sau (Dải Ngân Hà, Chòm sao, Đại dương, Hệ sinh thái, Bầu trời...) và bật sinh vật tương tác chuyển động.',
    descEn: 'Switch dynamic canvas backdrops (Galaxy, Constellations, Ocean, Ecosystem, Sky) and interactive creatures.',
  },
  'header-graphics': {
    titleVi: 'Cấp độ Đồ họa 3D / FPS',
    titleEn: 'Graphics & Performance Tier',
    categoryVi: 'Hiệu năng WebGL',
    categoryEn: 'WebGL Performance',
    descVi: 'Tùy chỉnh chất lượng đồ họa Ultra / Cân bằng / Mượt nhẹ để tối ưu độ nét 3D hoặc tiết kiệm pin trên máy yếu.',
    descEn: 'Adjust rendering quality between Ultra, Balanced, and Smooth to maximize 3D sharpness or save battery.',
  },
  'header-language': {
    titleVi: 'Chuyển Ngôn ngữ (VI / EN)',
    titleEn: 'Language Switcher (VI / EN)',
    categoryVi: 'Ngôn ngữ',
    categoryEn: 'Language',
    descVi: 'Chuyển đổi song ngữ Việt – Anh toàn bộ giao diện, thanh công cụ và chú thích thí nghiệm.',
    descEn: 'Switch the entire workspace, menus, and lab tooltips between Vietnamese and English.',
  },
  'header-voice-os': {
    titleVi: 'Synapse Voice OS (Ra lệnh giọng nói)',
    titleEn: 'Synapse Voice OS',
    categoryVi: 'Điều khiển AI & Giọng nói',
    categoryEn: 'Voice & AI Control',
    descVi: 'Mở trợ lý giọng nói tiếng Việt rảnh tay: đọc lệnh mở môn học, bật Lab 3D, đổi chủ đề sáng/tối hoặc hỏi bài nhanh.',
    descEn: 'Open hands-free voice command assistant to jump to subjects, launch 3D labs, or ask study questions.',
    tipVi: 'Phím tắt: Alt + Space',
    tipEn: 'Shortcut: Alt + Space',
  },
  'header-sound': {
    titleVi: 'Âm thanh nền tập trung',
    titleEn: 'Ambient Focus Audio',
    categoryVi: 'Tập trung',
    categoryEn: 'Focus',
    descVi: 'Bật hoặc tắt nhạc nền nhẹ nhàng (Lofi, Mưa rơi, Vũ trụ) giúp học tập tập trung hơn.',
    descEn: 'Toggle subtle ambient soundscapes (Lofi, Rain, Cosmic) while studying.',
  },
  'header-qr-remote': {
    titleVi: 'QR Điều khiển 3D từ Điện thoại',
    titleEn: 'QR Phone 3D Remote',
    categoryVi: 'Điều khiển từ xa',
    categoryEn: 'Remote Control',
    descVi: 'Quét mã QR bằng điện thoại để dùng màn hình cảm ứng xoay mô hình 3D, phóng to/thu nhỏ hoặc chuyển slide trình chiếu.',
    descEn: 'Scan a QR code with your phone to orbit 3D models, zoom, or advance slides wirelessly.',
  },
  'header-search': {
    titleVi: 'Tìm nhanh Phòng học & Lệnh',
    titleEn: 'Quick Command Search',
    categoryVi: 'Tìm kiếm nhanh',
    categoryEn: 'Quick Jump',
    descVi: 'Mở bảng tìm kiếm tức thì tới 150+ bài giảng, mô phỏng 2D/3D, dụng cụ đo và phím tắt hệ thống.',
    descEn: 'Open instant jump search to reach lessons, 2D/3D simulations, apparatus, and shortcuts.',
    tipVi: 'Phím tắt: Ctrl + K',
    tipEn: 'Shortcut: Ctrl + K',
  },
  'header-webcam': {
    titleVi: 'Điều khiển Web bằng Tay (Webcam)',
    titleEn: 'Webcam Hand Gesture Control',
    categoryVi: 'Cử chỉ không chạm',
    categoryEn: 'Touchless Control',
    descVi: 'Bật camera nhận diện bàn tay tối giản 24/24 để di chuyển con trỏ, chụm tay chọn nút và vẫy lật trang không cần chuột.',
    descEn: 'Enable webcam hand tracking to move the cursor, pinch to click, and navigate hands-free.',
  },
  'header-theme': {
    titleVi: 'Chuyển Nền Sáng / Tối',
    titleEn: 'Light / Dark Theme Toggle',
    categoryVi: 'Giao diện',
    categoryEn: 'Theme',
    descVi: 'Chuyển đổi giao diện Sáng dịu mắt ban ngày hoặc Tối sâu nổi bật mô hình 3D.',
    descEn: 'Switch between crisp Light mode and high-contrast Dark studio mode.',
  },
  'header-mini-forum': {
    titleVi: 'Mở Diễn đàn Mini nổi',
    titleEn: 'Floating Mini Study Forum',
    categoryVi: 'Cộng đồng',
    categoryEn: 'Community',
    descVi: 'Mở cửa sổ hỏi đáp nhanh dạng chat nổi để thảo luận công thức hoặc trao đổi bài tập ngay khi đang xem Lab.',
    descEn: 'Open a floating Q&A chat window while staying inside your active lab.',
  },
  'header-install-app': {
    titleVi: 'Tải Ứng dụng (PWA)',
    titleEn: 'Install Desktop / Mobile App',
    categoryVi: 'Ứng dụng Offline',
    categoryEn: 'PWA Install',
    descVi: 'Cài đặt Synapse lên máy tính, Android hoặc iPhone để mở nhanh như phần mềm độc lập và học mượt mà.',
    descEn: 'Install Synapse onto your computer or phone for standalone app launch and offline resilience.',
  },
  'header-zen': {
    titleVi: 'Chế độ Tập trung (Ẩn thanh bên)',
    titleEn: 'Focus / Zen Mode',
    categoryVi: 'Tập trung tối đa',
    categoryEn: 'Focus Mode',
    descVi: 'Ẩn cột điều hướng và chân trang để mở rộng tối đa vùng bài giảng, Code IDE hoặc thí nghiệm 3D.',
    descEn: 'Hide sidebars and chrome to maximize canvas, code IDE, or 3D viewport area.',
    tipVi: 'Phím tắt: Alt + Z',
    tipEn: 'Shortcut: Alt + Z',
  },
  'header-settings': {
    titleVi: 'Cài đặt Hệ thống & Tài khoản',
    titleEn: 'System & Account Settings',
    categoryVi: 'Cài đặt',
    categoryEn: 'Settings',
    descVi: 'Quản lý tài khoản, tốc độ mô phỏng, âm lượng, nền đồ họa và tùy chọn cá nhân.',
    descEn: 'Configure account profile, simulation preferences, audio, and display options.',
  },
  'header-tools': {
    titleVi: 'Tiện ích, Công cụ nổi & Hiển thị',
    titleEn: 'Tools & Floating Widgets',
    categoryVi: 'Hộp công cụ',
    categoryEn: 'Toolkit',
    descVi: 'Truy cập nhanh Hồ sơ XP, Máy tính STEM fx, Bảng tuần hoàn 118 nguyên tố, Cân bằng PTHH và các tiện ích nổi.',
    descEn: 'Open STEM Calculator, Floating Periodic Table, Equation Balancer, and system settings.',
  },

  // Sidebar items
  'nav-overview': {
    titleVi: 'Trang chủ Lớp học',
    titleEn: 'Classroom Home',
    categoryVi: 'Điều hướng chính',
    categoryEn: 'Primary Nav',
    descVi: 'Màn hình tổng quan cá nhân hóa: xem chuỗi ngày học (Streak), tiến độ XP và truy cập nhanh mọi môn học.',
    descEn: 'Personalized dashboard showing study streak, XP progress, and quick links to every module.',
  },
  'nav-roadmap': {
    titleVi: 'Lộ trình học tập 6–12',
    titleEn: 'Study Roadmap 6–12',
    categoryVi: 'Điều hướng chính',
    categoryEn: 'Primary Nav',
    descVi: 'Bản đồ kiến thức theo từng khối lớp (6 đến 12) & chương trình GDPT 2018 / 2006 / Chuyên để học đúng thứ tự.',
    descEn: 'Structured curriculum map from Grades 6 to 12 across standard and Olympiad tracks.',
  },
  'nav-guide': {
    titleVi: 'Hướng dẫn sử dụng & Video thao tác',
    titleEn: 'Interactive User Guide & Demo Video',
    categoryVi: 'Trợ giúp',
    categoryEn: 'Help',
    descVi: 'Xem video clip thao tác thực tế, dùng thử mô phỏng mẫu trực tiếp và bật chế độ hướng dẫn di chuột.',
    descEn: 'Watch real feature walkthrough video clips, try live controls, and launch hover guide mode.',
  },
  'nav-authors': {
    titleVi: 'Thông tin Nhóm tác giả',
    titleEn: 'Creators & Credits',
    categoryVi: 'Giới thiệu',
    categoryEn: 'About',
    descVi: 'Xem hồ sơ đội ngũ phát triển, kiến trúc sư hệ thống và thông tin dự án Synapse STEM Studio.',
    descEn: 'Meet the authors and engineering architecture behind Synapse STEM Studio.',
  },
  'nav-khtn_box': {
    titleVi: 'Box KHTN · Lí · Hóa · Sinh',
    titleEn: 'Natural Sciences Box',
    categoryVi: 'Không gian Mô phỏng',
    categoryEn: 'Simulation Box',
    descVi: 'Khu vực thuần thí nghiệm thực hành (không lý thuyết dài): gom đủ mô phỏng 2D/3D, 36 dụng cụ đo và Studio chuyên sâu cho Vật lí, Hóa học, Sinh học.',
    descEn: 'Unified hands-on lab hub combining 2D/3D simulations and apparatus across Physics, Chemistry, and Biology.',
  },
  'nav-khvt_box': {
    titleVi: 'Box KHVT · Toán · Tin học',
    titleEn: 'Math & Computing Box',
    categoryVi: 'Không gian Mô phỏng',
    categoryEn: 'Simulation Box',
    descVi: 'Không gian trực quan hóa Toán học (Oxy, Oxyz, Giải tích) và Khoa học Máy tính (Thuật toán 3D, Cấu trúc dữ liệu, Sandbox Code).',
    descEn: 'Dedicated interactive sandbox hub for Math 2D/3D visualization and Computer Science algorithms.',
  },
  'nav-grade-select': {
    titleVi: 'Chọn Khối lớp (6–12)',
    titleEn: 'Select Grade Level (6–12)',
    categoryVi: 'Lọc chương trình',
    categoryEn: 'Grade Filter',
    descVi: 'Bấm để mở bảng chọn nhanh Khối 6 → 12, tự động lọc đúng bài giảng và mô phỏng theo lớp bạn đang học.',
    descEn: 'Open quick popover to filter lessons and labs for Grades 6 through 12.',
  },
  'nav-math': {
    titleVi: 'Môn Toán học (Bài giảng & Đồ thị)',
    titleEn: 'Mathematics Studio',
    categoryVi: 'Môn học',
    categoryEn: 'Subject',
    descVi: 'Học Đại số, Giải tích, Hình học phẳng & Không gian kèm đồ thị Oxy tương tác và dựng hình 3D.',
    descEn: 'Interactive Math lessons paired with Oxy function plotters and 3D Oxyz geometry.',
  },
  'nav-physics': {
    titleVi: 'Môn Vật lí (Bài giảng & Lab 2D/3D)',
    titleEn: 'Physics Lab & Lessons',
    categoryVi: 'Môn học',
    categoryEn: 'Subject',
    descVi: 'Khám phá KHTN 6–9 và Vật lí 10–12 với bài giảng tích hợp dụng cụ đo 3D (Thước, Cân đồng hồ, Bình chia độ, Nhiệt kế, Đồng hồ bấm giây) và 45+ mô phỏng 3D.',
    descEn: 'Study Physics & Natural Science lessons with embedded interactive 2D/3D apparatus and 45+ WebGL experiments.',
  },
  'nav-chemistry': {
    titleVi: 'Môn Hóa học (Bài giảng & Lab)',
    titleEn: 'Chemistry Lab & Lessons',
    categoryVi: 'Môn học',
    categoryEn: 'Subject',
    descVi: 'Thực hành chuẩn độ axit-bazơ, cấu trúc phân tử VSEPR 3D, bảng tuần hoàn 118 nguyên tố và cân bằng PTHH.',
    descEn: 'Explore titration labs, 3D VSEPR molecular geometry, 118-element Periodic Table, and reaction balancing.',
  },
  'nav-biology': {
    titleVi: 'Môn Sinh học (Bài giảng & Giải phẫu 3D)',
    titleEn: 'Biology Lab & 3D Anatomy',
    categoryVi: 'Môn học',
    categoryEn: 'Subject',
    descVi: 'Quan sát tế bào, cơ chế nhân đôi ADN, miễn dịch học và giải phẫu người/động vật 3D cắt lớp.',
    descEn: 'Inspect interactive cell models, DNA replication, immunity, and 3D anatomical dissections.',
  },
  'nav-cs': {
    titleVi: 'Môn Tin học & IDE Code C++/Python',
    titleEn: 'Computer Science & Code IDE',
    categoryVi: 'Môn học',
    categoryEn: 'Subject',
    descVi: 'Viết, biên dịch C++20/Python 3, gỡ lỗi từng dòng (Step Debugger) và mô phỏng thuật toán 2D/3D.',
    descEn: 'Write and run C++20/Python 3 code with step-by-step variable tracing and algorithm visualizations.',
  },
  'nav-exams': {
    titleVi: 'Kho Đề Thi & Chấm điểm AI',
    titleEn: 'Exam Bank & Auto-Grader',
    categoryVi: 'Luyện thi',
    categoryEn: 'Exams',
    descVi: 'Ngân hàng 1.750+ đề thi chuẩn cấu trúc mới (trắc nghiệm, Đúng/Sai, trả lời ngắn) kèm giải thích chi tiết.',
    descEn: 'Practice 1,750+ exam sets across 5 subjects with instant grading and step-by-step explanations.',
  },
  'nav-arena': {
    titleVi: 'Đấu trường Thi đấu & Bảng Xếp Hạng',
    titleEn: 'Weekly Arena & Leaderboard',
    categoryVi: 'Thi đấu',
    categoryEn: 'Arena',
    descVi: 'Đua tốc độ giải toán/khoa học thời gian thực, tích điểm XP và leo hạng tuần.',
    descEn: 'Compete in live timed STEM challenges to earn XP and climb the weekly rankings.',
  },
  'nav-live_meet': {
    titleVi: 'Syn Meet · Lớp học 3D Trực tuyến',
    titleEn: 'Syn Meet · 3D Live Classroom',
    categoryVi: 'Học nhóm',
    categoryEn: 'Collaboration',
    descVi: 'Phòng học trực tuyến tích hợp bảng trắng cộng tác, trình chiếu mô hình 3D đồng bộ và chia sẻ phòng bằng mã.',
    descEn: 'Live collaborative classroom with shared whiteboard and synchronized 3D demonstrations.',
  },
  'nav-forum': {
    titleVi: 'Diễn đàn Học tập Cộng đồng',
    titleEn: 'Study Community Forum',
    categoryVi: 'Cộng đồng',
    categoryEn: 'Community',
    descVi: 'Đặt câu hỏi bài tập, chia sẻ lời giải hay và thảo luận chuyên đề cùng bạn học.',
    descEn: 'Ask questions, share solutions, and discuss STEM topics with peers.',
  },
  'nav-growth_hub': {
    titleVi: 'Sổ Lỗi Sai & Ôn tập Giãn cách SM-2',
    titleEn: 'Error Notebook & SM-2 Spaced Review',
    categoryVi: 'Ghi nhớ thông minh',
    categoryEn: 'Mastery',
    descVi: 'Tự động lưu các câu bạn từng làm sai và lên lịch nhắc ôn lại đúng thời điểm quên bằng thuật toán SM-2.',
    descEn: 'Automatically captures mistakes and schedules smart SM-2 flashcards right before you forget.',
  },
  'nav-showcase': {
    titleVi: 'Thư viện Sáng tạo 2D/3D',
    titleEn: '2D/3D Creative Showcase',
    categoryVi: 'Trưng bày',
    categoryEn: 'Showcase',
    descVi: 'Tổng hợp các mô hình, đồ thị và dự án mô phỏng nổi bật do cộng đồng và hệ thống tuyển chọn.',
    descEn: 'Browse curated 2D/3D models, interactive canvases, and featured STEM builds.',
  },
  'nav-directory': {
    titleVi: 'Mục lục Bài giảng nhanh',
    titleEn: 'Quick Lecture Directory',
    categoryVi: 'Truy cập nhanh',
    categoryEn: 'Quick Jump',
    descVi: 'Cuộn thẳng tới danh sách toàn bộ bài giảng và chuyên đề để chọn bài học nhanh nhất.',
    descEn: 'Scroll straight to the complete lecture catalog.',
  },
  'nav-reviews': {
    titleVi: 'Đánh giá & Bình chọn',
    titleEn: 'Ratings & Votes',
    categoryVi: 'Phản hồi',
    categoryEn: 'Feedback',
    descVi: 'Xem đánh giá từ người dùng và gửi góp ý cải thiện cho bài giảng/mô phỏng.',
    descEn: 'View community ratings and submit feedback.',
  },
};

function inferGuideMeta(el: HTMLElement, isEn: boolean): GuideTipMeta | null {
  const guideIdEl = el.closest('[data-guide-id]') as HTMLElement | null;
  const id = guideIdEl?.getAttribute('data-guide-id');
  if (id && GUIDE_CATALOG[id]) {
    return GUIDE_CATALOG[id];
  }

  const customTip = el.getAttribute('data-guide-tip') || guideIdEl?.getAttribute('data-guide-tip');
  const rawLabel =
    el.getAttribute('aria-label') ||
    el.getAttribute('title') ||
    el.textContent?.replace(/\s+/g, ' ').trim() ||
    '';

  const cleanLabel = rawLabel.slice(0, 80);

  if (customTip) {
    return {
      titleVi: cleanLabel || 'Tính năng tương tác',
      titleEn: cleanLabel || 'Interactive Control',
      categoryVi: 'Hướng dẫn tính năng',
      categoryEn: 'Feature Tip',
      descVi: customTip,
      descEn: customTip,
    };
  }

  const lower = cleanLabel.toLowerCase();

  // Pattern-based intelligent explanations for 2D/3D lab buttons & page controls
  if (lower.includes('lab 3d')) {
    return {
      titleVi: cleanLabel || 'Phòng Thí Nghiệm 3D',
      titleEn: cleanLabel || '3D Lab Mode',
      categoryVi: 'Mô phỏng 3D WebGL',
      categoryEn: '3D WebGL Lab',
      descVi: 'Mở mô hình thí nghiệm 3D tương tác trực tiếp: xoay góc nhìn 360°, phóng to/thu nhỏ và kéo thả dụng cụ đo ngay trên không gian 3D.',
      descEn: 'Switch to full interactive 3D WebGL view where you can orbit 360°, zoom, and manipulate physical apparatus.',
    };
  }
  if (lower.includes('lab 2d')) {
    return {
      titleVi: cleanLabel || 'Phòng Mô Phỏng 2D',
      titleEn: cleanLabel || '2D Simulation View',
      categoryVi: 'Mô phỏng 2D',
      categoryEn: '2D Canvas Lab',
      descVi: 'Mở khung thí nghiệm 2D trực quan theo thời gian thực với đồ thị, thước đo và bảng thông số tức thì.',
      descEn: 'Open full-width interactive 2D physics/STEM simulation with real-time gauges and overlays.',
    };
  }
  if (lower.includes('code rk4') || lower.includes('sim-to-code')) {
    return {
      titleVi: 'Xem Mã nguồn Giải số RK4',
      titleEn: 'Inspect Numerical RK4 Code',
      categoryVi: 'Lập trình & Mô phỏng',
      categoryEn: 'Simulation Code',
      descVi: 'Xem đoạn code Python / TypeScript mô phỏng phương trình vi phân thực tế phía sau mô hình 3D này.',
      descEn: 'View the underlying Python/TypeScript Runge-Kutta numerical solver powering this simulation.',
    };
  }
  if (lower.includes('ghi mẫu') || lower.includes('csv')) {
    return {
      titleVi: cleanLabel,
      titleEn: cleanLabel,
      categoryVi: 'Thu thập số liệu',
      categoryEn: 'Data Logging',
      descVi: 'Lưu giá trị đang đo tại thời điểm hiện tại vào bảng thực hành hoặc xuất file .CSV để làm báo cáo thí nghiệm.',
      descEn: 'Record the current live instrument reading into the data table or export as a .CSV report.',
    };
  }
  if (lower.includes('chụp png') || lower.includes('ảnh')) {
    return {
      titleVi: 'Chụp ảnh độ nét cao (PNG)',
      titleEn: 'Capture High-Res PNG',
      categoryVi: 'Xuất báo cáo',
      categoryEn: 'Export',
      descVi: 'Lưu ảnh chụp sắc nét của màn hình thí nghiệm 2D/3D hiện tại về máy để chèn vào bài thuyết trình.',
      descEn: 'Download a crisp PNG snapshot of the current simulation stage.',
    };
  }
  if (lower.includes('quay video') || lower.includes('ghi hình') || lower.includes('webm')) {
    return {
      titleVi: 'Quay Video thao tác (.webm)',
      titleEn: 'Record Lab Video (.webm)',
      categoryVi: 'Xuất báo cáo',
      categoryEn: 'Video Export',
      descVi: 'Ghi lại trực tiếp chuyển động thí nghiệm thành file video .webm chất lượng cao ngay trên trình duyệt.',
      descEn: 'Record the live simulation directly to a downloadable .webm video clip.',
    };
  }
  if (el.tagName === 'INPUT' && (el as HTMLInputElement).type === 'range') {
    const labelText =
      el.closest('div')?.querySelector('span, label')?.textContent?.replace(/\s+/g, ' ').trim() ||
      'Thanh trượt thông số';
    return {
      titleVi: `Điều chỉnh: ${labelText.slice(0, 50)}`,
      titleEn: `Adjust: ${labelText.slice(0, 50)}`,
      categoryVi: 'Thanh trượt tham số',
      categoryEn: 'Parameter Slider',
      descVi: 'Kéo sang trái hoặc phải để thay đổi trực tiếp đại lượng vật lí/toán học và quan sát mô hình biến đổi ngay lập tức.',
      descEn: 'Drag left or right to modify this parameter in real time and observe immediate changes.',
    };
  }
  if (lower.includes('tổng quan') || lower.includes('mặt trước') || lower.includes('từ trên') || lower.includes('cận dụng cụ')) {
    return {
      titleVi: `Góc camera: ${cleanLabel}`,
      titleEn: `Camera Preset: ${cleanLabel}`,
      categoryVi: 'Góc nhìn 3D',
      categoryEn: '3D Camera View',
      descVi: 'Tự động xoay và đưa camera 3D về góc quan sát tối ưu để đọc vạch chia hoặc quan sát toàn bộ mô hình.',
      descEn: 'Smoothly animate the 3D camera to an optimal viewing angle for inspection.',
    };
  }
  if (lower.includes('toàn màn hình') || lower.includes('phóng to') || lower.includes('thu nhỏ')) {
    return {
      titleVi: cleanLabel,
      titleEn: cleanLabel,
      categoryVi: 'Khung hiển thị',
      categoryEn: 'Viewport',
      descVi: 'Mở rộng mô phỏng lấp đầy màn hình để thao tác dễ dàng hơn hoặc thu gọn về khung bài giảng.',
      descEn: 'Expand this interactive lab to full screen or return to compact embedded view.',
    };
  }
  if (lower.includes('hướng dẫn') || lower.includes('video')) {
    return {
      titleVi: cleanLabel || 'Hướng dẫn & Minh họa',
      titleEn: cleanLabel || 'Guide & Demo',
      categoryVi: 'Hướng dẫn sử dụng',
      categoryEn: 'User Guide',
      descVi: 'Xem hướng dẫn trực quan cách thao tác các công cụ trên Synapse hoặc chuyển nhanh tới bước tương tác.',
      descEn: 'View visual walkthrough guidance or launch interactive demonstrations.',
    };
  }

  if (!cleanLabel) return null;

  // Context-aware generic synthesis using nearby container headings
  const section = el.closest('section, aside, header, nav, footer');
  const heading = section?.querySelector('h1, h2, h3')?.textContent?.replace(/\s+/g, ' ').trim();
  const contextLabel = heading
    ? isEn
      ? `Inside "${heading.slice(0, 42)}"`
      : `Thuộc khu vực "${heading.slice(0, 42)}"`
    : isEn
    ? 'Interactive Control'
    : 'Nút thao tác tương tác';

  return {
    titleVi: cleanLabel,
    titleEn: cleanLabel,
    categoryVi: contextLabel,
    categoryEn: contextLabel,
    descVi: `Nhấn để kích hoạt hoặc mở chức năng "${cleanLabel}" ngay tại khu vực đang làm việc.`,
    descEn: `Click to activate or open "${cleanLabel}" directly in your current workspace.`,
  };
}

export const LiveHoverGuideOverlay: React.FC = () => {
  const { isLiveGuideActive, setLiveGuideActive } = useLiveGuide();
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [hoveredRect, setHoveredRect] = useState<DOMRect | null>(null);
  const [hoveredMeta, setHoveredMeta] = useState<GuideTipMeta | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastElRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isLiveGuideActive) {
      setHoveredRect(null);
      setHoveredMeta(null);
      lastElRef.current = null;
      return;
    }

    const inspectPoint = (x: number, y: number) => {
      const topEl = document.elementFromPoint(x, y) as HTMLElement | null;
      if (!topEl) return;
      if (topEl.closest('[data-live-guide-ui="true"]')) {
        return;
      }

      const target = topEl.closest(
        '[data-guide-id], [data-guide-tip], button, a[href], [role="button"], input[type="range"], select, [role="tab"]'
      ) as HTMLElement | null;

      if (!target) {
        if (lastElRef.current !== null) {
          lastElRef.current = null;
          setHoveredRect(null);
          setHoveredMeta(null);
        }
        return;
      }

      const rect = target.getBoundingClientRect();
      if (rect.width < 8 || rect.height < 8) return;

      const meta = inferGuideMeta(target, isEn);
      if (!meta) return;

      lastElRef.current = target;
      setHoveredRect(rect);
      setHoveredMeta(meta);
    };

    const onPointerMove = (e: PointerEvent | MouseEvent) => {
      const cx = e.clientX;
      const cy = e.clientY;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        inspectPoint(cx, cy);
      });
    };

    const onScroll = () => {
      if (lastElRef.current && document.body.contains(lastElRef.current)) {
        setHoveredRect(lastElRef.current.getBoundingClientRect());
      } else {
        setHoveredRect(null);
        setHoveredMeta(null);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('mousemove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, true);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('scroll', onScroll, true);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [isLiveGuideActive, isEn]);

  if (!isLiveGuideActive || typeof document === 'undefined') return null;

  // Smart viewport-clamped tooltip card coordinates (clear of top floating banner ~64..112px)
  const cardWidth = 336;
  const estCardHeight = 165;
  const minClearTop = 118;
  let cardLeft = 16;
  let cardTop = minClearTop;

  if (hoveredRect) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const spaceRight = vw - hoveredRect.right;
    const spaceBelow = vh - hoveredRect.bottom;
    const spaceAbove = hoveredRect.top;
    const isNearHeader = hoveredRect.top < 105;

    if (!isNearHeader && hoveredRect.width < 320 && spaceRight >= cardWidth + 24) {
      cardLeft = hoveredRect.right + 14;
      cardTop = Math.max(minClearTop, Math.min(vh - estCardHeight - 16, hoveredRect.top));
    } else if (spaceBelow >= estCardHeight + 20) {
      cardLeft = Math.max(12, Math.min(vw - cardWidth - 12, hoveredRect.left));
      cardTop = Math.max(isNearHeader ? minClearTop : 64, hoveredRect.bottom + 12);
    } else if (spaceAbove >= estCardHeight + 120) {
      cardLeft = Math.max(12, Math.min(vw - cardWidth - 12, hoveredRect.left));
      cardTop = Math.max(minClearTop, hoveredRect.top - estCardHeight - 12);
    } else {
      cardLeft = Math.max(12, Math.min(vw - cardWidth - 12, hoveredRect.left + 16));
      cardTop = Math.max(minClearTop, Math.min(vh - estCardHeight - 16, hoveredRect.bottom + 10));
    }
  }

  return createPortal(
    <>
      {/* Top Floating Banner (Interactive Exit Control) */}
      <div
        data-live-guide-ui="true"
        className="fixed top-16 left-1/2 -translate-x-1/2 z-[9995] max-w-[95vw] flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-slate-950/95 text-slate-100 border border-sky-400/70 shadow-2xl backdrop-blur-md text-xs"
      >
        <MousePointerClick className="w-4 h-4 text-sky-400 shrink-0" />
        <span className="font-semibold text-sky-200 whitespace-nowrap">
          {isEn ? 'Live Guide Mode ON' : 'Đang bật Hướng dẫn trực tiếp'}
        </span>
        <span className="hidden sm:inline text-slate-400">·</span>
        <span className="hidden sm:inline text-slate-200 truncate">
          {isEn
            ? 'Hover any button to inspect its feature (you can still click normally)'
            : 'Di chuột vào nút bất kỳ để xem khung giới thiệu tính năng (vẫn bấm dùng bình thường)'}
        </span>
        <button
          type="button"
          onClick={() => setLiveGuideActive(false)}
          className="ml-1 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
        >
          <X className="w-3.5 h-3.5" />
          <span>{isEn ? 'Exit (Esc)' : 'Tắt (Esc)'}</span>
        </button>
      </div>

      {/* Hovered Element Crisp Highlight Box */}
      {hoveredRect && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-[9992] rounded-lg border-2 border-amber-400 shadow-[0_0_0_4px_rgba(56,189,248,0.28)] transition-all duration-100"
          style={{
            left: hoveredRect.left - 3,
            top: hoveredRect.top - 3,
            width: hoveredRect.width + 6,
            height: hoveredRect.height + 6,
          }}
        />
      )}

      {/* Feature Explanation Card */}
      {hoveredRect && hoveredMeta && (
        <div
          role="tooltip"
          className="pointer-events-none fixed z-[9994] w-[min(336px,calc(100vw-24px))] rounded-xl bg-slate-950/97 text-slate-100 border border-sky-400/75 shadow-[0_20px_50px_-10px_rgba(2,132,199,0.55)] p-3.5 space-y-2 transition-all duration-100"
          style={{
            left: cardLeft,
            top: cardTop,
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-sky-300">
              {isEn ? hoveredMeta.categoryEn : hoveredMeta.categoryVi}
            </span>
            <span className="text-[10px] font-mono text-amber-300">
              {isEn ? 'SYNAPSE GUIDE' : 'GIỚI THIỆU TÍNH NĂNG'}
            </span>
          </div>

          <div className="font-display text-sm font-bold text-white leading-snug">
            {isEn ? hoveredMeta.titleEn : hoveredMeta.titleVi}
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">
            {isEn ? hoveredMeta.descEn : hoveredMeta.descVi}
          </p>

          {(hoveredMeta.tipVi || hoveredMeta.tipEn) && (
            <div className="pt-1.5 border-t border-slate-800 flex items-center gap-1.5 text-[11px] font-mono text-emerald-300">
              <Keyboard className="w-3.5 h-3.5 shrink-0" />
              <span>{isEn ? hoveredMeta.tipEn || hoveredMeta.tipVi : hoveredMeta.tipVi}</span>
            </div>
          )}
        </div>
      )}
    </>,
    document.body
  );
};
