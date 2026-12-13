import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  Biology3DMode,
  BiologyDomainId,
  BiologySimType,
  Chemistry3DMode,
  ChemistryDomainId,
  ChemistrySimType,
  CurriculumTrack,
  FunctionPlotConfig,
  FutureLabTabId,
  MathLecture,
  Physics3DMode,
  PhysicsDomainId,
  PhysicsSimType,
  SubjectType
} from '../types';
import { CSTrackId } from '../data/csTracksData';
import { CURRICULUM_COUNTS } from '../data/curriculumCounts';
import { PHYSICS_DOMAINS } from '../data/physicsDomainsData';

export type CatalogGradeFilter =
  | 'all'
  | 'Lớp 6'
  | 'Lớp 7'
  | 'Lớp 8'
  | 'Lớp 9'
  | 'Lớp 10'
  | 'Lớp 11'
  | 'Lớp 12';

export interface NavLocation {
  subject: SubjectType;
  mathTab: 'lectures' | 'grapher' | 'geometry' | 'math3d' | 'labs4d';
  mathViewMode: 'catalog' | 'lecture';
  mathLectureId: string;
  physicsView: 'catalog' | 'lecture' | 'sim2d_hub' | 'sim3d_hub' | 'pro_labs';
  physicsDomain: PhysicsDomainId;
  physicsSim2D: PhysicsSimType;
  physicsSim3D: Physics3DMode;
  physicsLessonId: string;
  physicsTab: 'theory' | 'simulation' | 'sim3d' | 'practice';
  chemistryView: 'catalog' | 'lecture' | 'sim2d_hub' | 'sim3d_hub' | 'sandbox';
  chemistrySimSubTab?: 'classic3d' | 'chem_reaction_3d' | 'chem_orbital_vsepr_3d';
  chemistrySandboxTab?:
    | 'open'
    | 'classic'
    | 'chem_free_research_3d'
    | 'chem_future_periodic_sandbox'
    | 'organic_synthesis_sandbox';
  chemistryDomain: ChemistryDomainId;
  chemistrySim2D: ChemistrySimType;
  chemistrySim3D: Chemistry3DMode;
  chemistryLessonId: string;
  chemistryTab: 'theory' | 'simulation' | 'sim3d' | 'practice';
  biologyView: 'catalog' | 'lecture' | 'sim2d_hub' | 'sim3d_hub' | 'sandbox';
  biologySimSubTab?: 'classic3d' | 'bio_cell_atlas_3d' | 'bio_dna_crispr_3d' | 'nanobot_bioswarm_4d';
  biologySandboxTab?:
    | 'open'
    | 'classic'
    | 'bio_anatomy_explorer_3d'
    | 'bio_animal_anatomy_3d'
    | 'immune_pathogen_sandbox';
  biologyDomain: BiologyDomainId;
  biologySim2D: BiologySimType;
  biologySim3D: Biology3DMode;
  biologyLessonId: string;
  biologyTab: 'theory' | 'simulation' | 'sim3d' | 'practice';
  csViewMode: 'curriculum' | 'judge' | 'custom' | 'visualizer';
  csSubView: 'roadmap' | 'lecture';
  csTrackId: CSTrackId;
  csLessonId: string;
  csLessonTab: 'lecture' | 'code' | 'practice' | 'visualizer';
  csSimTab?: 'viz2d' | 'viz3d' | 'labs3d';
  csAlgoId?: string;
  examId: string | null;
  synapseMode: 'catalog' | 'stage';
  synapseMonumentId: string;
  futureTab?: 'hub' | FutureLabTabId;
  sensorRoomCode?: string | null;
  meetRoomCode?: string | null;
  coopRoomCode: string | null;
  coopInviteMeta?: {
    roomId?: string;
    title?: string;
    modelId?: string;
    modelTitle?: string;
    hostName?: string;
  } | null;
  tutorOpen: boolean;
  tutorSubject: SubjectType;
  tutorTab?: 'chat' | 'motion_reel';
  catalogGrade: CatalogGradeFilter;
  catalogTrack?: CurriculumTrack;
  khtnSubject?: 'physics' | 'chemistry' | 'biology' | 'canvas';
  khtnPhysicsMode?: 'domains' | 'sim2d' | 'sim3d' | 'pro_labs';
  khtnChemMode?: 'sims' | 'pro_labs';
  khtnBioMode?: 'sims' | 'pro_labs';
  khvtZone?: 'math_sims' | 'cs_sims' | 'webcam_ar' | 'ai_tools';
}

const DEFAULT_LOCATION: NavLocation = {
  subject: 'overview',
  mathTab: 'lectures',
  mathViewMode: 'catalog',
  mathLectureId: CURRICULUM_COUNTS.defaultMathLectureId,
  physicsView: 'catalog',
  physicsDomain: 'mechanics',
  physicsSim2D: 'kinematics_graphs',
  physicsSim3D: 'kinematics_3d',
  physicsLessonId: CURRICULUM_COUNTS.defaultPhysicsLessonId,
  physicsTab: 'theory',
  chemistryView: 'catalog',
  chemistrySimSubTab: 'classic3d',
  chemistrySandboxTab: 'open',
  chemistryDomain: 'atomic_periodic',
  chemistrySim2D: 'atomic_orbitals_2d',
  chemistrySim3D: 'atomic_orbitals_3d',
  chemistryLessonId: CURRICULUM_COUNTS.defaultChemistryLessonId,
  chemistryTab: 'theory',
  biologyView: 'catalog',
  biologySimSubTab: 'classic3d',
  biologySandboxTab: 'open',
  biologyDomain: 'cell_membrane',
  biologySim2D: 'cell_organelles_2d',
  biologySim3D: 'eukaryotic_cell_3d',
  biologyLessonId: CURRICULUM_COUNTS.defaultBiologyLessonId,
  biologyTab: 'theory',
  csViewMode: 'curriculum',
  csSubView: 'roadmap',
  csTrackId: 'vnoi',
  csLessonId: 'cs-1',
  csLessonTab: 'lecture',
  csSimTab: 'viz2d',
  csAlgoId: 'coord_hull',
  examId: null,
  synapseMode: 'catalog',
  synapseMonumentId: 'dyson',
  futureTab: 'what_if_physics_3d',
  sensorRoomCode: null,
  meetRoomCode: null,
  coopRoomCode: null,
  coopInviteMeta: null,
  tutorOpen: false,
  tutorSubject: 'math',
  tutorTab: 'chat',
  catalogGrade: 'all',
  catalogTrack: undefined,
  khtnSubject: 'physics',
  khtnPhysicsMode: 'domains',
  khtnChemMode: 'sims',
  khtnBioMode: 'sims',
  khvtZone: 'cs_sims'
};

export function mapFutureTabToNavPatch(tab?: FutureLabTabId | 'hub'): Partial<NavLocation> {
  const safeTab: FutureLabTabId =
    !tab || tab === 'hub' || tab === 'infinite_canvas' ? 'what_if_physics_3d' : tab;

  if (safeTab === 'spatial_gesture_3d' || safeTab === 'paper_to_sim') {
    return { subject: 'khvt_box', khvtZone: 'webcam_ar', futureTab: safeTab };
  }

  if (safeTab === 'galaxy3d' || safeTab === 'text_to_sim' || safeTab === 'audio_fft') {
    return { subject: 'khvt_box', khvtZone: 'ai_tools', futureTab: safeTab };
  }

  if (safeTab === 'four_d_lectures' || safeTab === 'math_sandbox_suite') {
    return { subject: 'khvt_box', khvtZone: 'math_sims', mathTab: 'labs4d', futureTab: safeTab };
  }

  if (safeTab === 'chem_reaction_3d' || safeTab === 'chem_orbital_vsepr_3d') {
    return {
      subject: 'khtn_box',
      khtnSubject: 'chemistry',
      khtnChemMode: 'sims',
      chemistryView: 'sim3d_hub',
      chemistrySimSubTab: safeTab,
      futureTab: safeTab
    };
  }
  if (
    safeTab === 'chem_free_research_3d' ||
    safeTab === 'chem_future_periodic_sandbox' ||
    safeTab === 'organic_synthesis_sandbox'
  ) {
    return {
      subject: 'khtn_box',
      khtnSubject: 'chemistry',
      khtnChemMode: 'sims',
      chemistryView: 'sandbox',
      chemistrySandboxTab: safeTab,
      futureTab: safeTab
    };
  }

  if (
    safeTab === 'bio_cell_atlas_3d' ||
    safeTab === 'bio_dna_crispr_3d' ||
    safeTab === 'nanobot_bioswarm_4d'
  ) {
    return {
      subject: 'khtn_box',
      khtnSubject: 'biology',
      khtnBioMode: 'sims',
      biologyView: 'sim3d_hub',
      biologySimSubTab: safeTab,
      futureTab: safeTab
    };
  }
  if (
    safeTab === 'bio_anatomy_explorer_3d' ||
    safeTab === 'bio_animal_anatomy_3d' ||
    safeTab === 'immune_pathogen_sandbox'
  ) {
    return {
      subject: 'khtn_box',
      khtnSubject: 'biology',
      khtnBioMode: 'sims',
      biologyView: 'sandbox',
      biologySandboxTab: safeTab,
      futureTab: safeTab
    };
  }
  if (safeTab === 'bio_sandbox_suite') {
    return {
      subject: 'khtn_box',
      khtnSubject: 'biology',
      khtnBioMode: 'sims',
      biologyView: 'sandbox',
      biologySandboxTab: 'open',
      futureTab: safeTab
    };
  }

  if (
    safeTab === 'algo_city_3d' ||
    safeTab === 'tech_teardown_3d' ||
    safeTab === 'robotics_ik_3d' ||
    safeTab === 'silicon_neural' ||
    safeTab === 'typing_parroto_sandbox' ||
    safeTab === 'autonomous_lidar_3d' ||
    safeTab === 'swarm_evolution_3d'
  ) {
    return { subject: 'khvt_box', khvtZone: 'cs_sims', csSimTab: 'labs3d', futureTab: safeTab };
  }

  return {
    subject: 'khtn_box',
    khtnSubject: 'physics',
    khtnPhysicsMode: 'pro_labs',
    physicsView: 'pro_labs',
    futureTab: safeTab
  };
}

function getInitialLocation(): NavLocation {
  try {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const rawCode = params.get('coopRoom')?.trim().toUpperCase();
      if (rawCode && /^[A-Z0-9]{4,12}$/.test(rawCode)) {
        return {
          ...DEFAULT_LOCATION,
          ...mapFutureTabToNavPatch('spatial_gesture_3d'),
          coopRoomCode: rawCode
        };
      }
      const rawSensorRoom = params.get('sensorRoom')?.trim().toUpperCase();
      const rawFutureTab = params.get('futureTab')?.trim() as FutureLabTabId | undefined;
      if (rawSensorRoom && /^[A-Z0-9]{4,12}$/.test(rawSensorRoom)) {
        return {
          ...DEFAULT_LOCATION,
          ...mapFutureTabToNavPatch('phone_sensor_lab'),
          sensorRoomCode: rawSensorRoom
        };
      }
      const rawMeetRoom = params.get('meetRoom')?.trim().toUpperCase();
      if (rawMeetRoom && /^[A-Z0-9]{4,12}$/.test(rawMeetRoom)) {
        return {
          ...DEFAULT_LOCATION,
          subject: 'live_meet',
          meetRoomCode: rawMeetRoom,
          tutorOpen: false
        };
      }
      if (
        rawFutureTab &&
        [
          'megastructures',
          'what_if_physics_3d',
          'algo_city_3d',
          'galaxy3d',
          'text_to_sim',
          'paper_to_sim',
          'infinite_canvas',
          'audio_fft',
          'silicon_neural',
          'phone_sensor_lab',
          'dual_hand_sandbox',
          'cannon_ballistics_3d',
          'rocket_launch_3d',
          'jet_engine_3d',
          'four_d_lectures',
          'robotics_ik_3d',
          'quantum_holodeck_3d',
          'universe_forge_3d',
          'nanobot_bioswarm_4d',
          'timemachine_holo_3d',
          'spatial_gesture_3d',
          'tech_teardown_3d',
          'assembly_3d',
          'solar_system_3d',
          'typing_parroto_sandbox',
          'chem_reaction_3d',
          'chem_orbital_vsepr_3d',
          'chem_future_periodic_sandbox',
          'chem_free_research_3d',
          'bio_cell_atlas_3d',
          'bio_dna_crispr_3d',
          'bio_anatomy_explorer_3d',
          'bio_animal_anatomy_3d',
          'bio_sandbox_suite',
          'math_sandbox_suite',
          'circuit_oscilloscope_sandbox',
          'wind_tunnel_fluid_sandbox',
          'tectonics_earth_sandbox',
          'acoustics_room_sandbox',
          'organic_synthesis_sandbox',
          'immune_pathogen_sandbox',
          'autonomous_lidar_3d',
          'swarm_evolution_3d'
        ].includes(rawFutureTab)
      ) {
        return {
          ...DEFAULT_LOCATION,
          ...mapFutureTabToNavPatch(rawFutureTab)
        };
      }
    }
  } catch {}
  return DEFAULT_LOCATION;
}

export function getLocationLabel(loc: NavLocation, lang: 'vi' | 'en' = 'vi'): string {
  const isEn = lang === 'en';
  if (loc.tutorOpen) {
    return loc.tutorSubject === 'physics'
      ? isEn ? 'SynFox · Physics' : 'SynFox · Vật lí'
      : loc.tutorSubject === 'chemistry'
      ? isEn ? 'SynFox · Chemistry' : 'SynFox · Hóa học'
      : loc.tutorSubject === 'biology'
      ? isEn ? 'SynFox · Biology' : 'SynFox · Sinh học'
      : loc.tutorSubject === 'cs'
      ? isEn ? 'SynFox · CS & Code' : 'SynFox · Tin học'
      : isEn ? 'SynFox · Mathematics' : 'SynFox · Toán học';
  }
  switch (loc.subject) {
    case 'overview':
      return isEn ? 'Classroom' : 'Lớp học';
    case 'guide':
      return isEn ? 'Interactive Guide' : 'Hướng dẫn sử dụng';
    case 'authors':
      return isEn ? 'Authors · Synapse' : 'Nhóm tác giả · Synapse';
    case 'synapse_v2':
    case 'future_lab':
    case 'spatial_3d':
      return isEn ? 'STEM 3D Labs & Sandboxes' : 'Phòng Lab 3D & Sandbox STEM';
    case 'roadmap':
      return isEn ? 'Study Roadmap' : 'Lộ trình học';
    case 'khtn_box':
      return loc.khtnSubject === 'chemistry'
        ? isEn
          ? 'Natural Sciences Box · Chemistry'
          : 'Box KHTN · Hóa học 2D/3D'
        : loc.khtnSubject === 'biology'
        ? isEn
          ? 'Natural Sciences Box · Biology'
          : 'Box KHTN · Sinh học 2D/3D'
        : loc.khtnSubject === 'canvas'
        ? isEn
          ? 'Natural Sciences Box · Infinite Canvas'
          : 'Box KHTN · Bảng Vô Cực'
        : isEn
        ? 'Natural Sciences Box · Physics'
        : 'Box KHTN · Vật lí 2D/3D';
    case 'khvt_box':
      return loc.khvtZone === 'math_sims'
        ? isEn
          ? 'Computing & Math Box · Mathematics'
          : 'Box KHVT · Toán học 2D/3D/4D'
        : loc.khvtZone === 'webcam_ar'
        ? isEn
          ? 'Computing & Math Box · WebCam 2D/3D & AR'
          : 'Box KHVT · WebCam 2D/3D & AR'
        : loc.khvtZone === 'ai_tools'
        ? isEn
          ? 'Computing & Math Box · Infinite Canvas & AI Labs'
          : 'Box KHVT · Bảng Vô Cực & AI Lab'
        : isEn
        ? 'Computing & Math Box · CS Sims'
        : 'Box KHVT · Khoa học Vi tính';
    case 'math':
      return loc.mathViewMode === 'lecture'
        ? isEn ? 'Math Lecture' : 'Bài giảng Toán'
        : isEn ? 'Mathematics Lessons' : 'Toán học (Bài giảng)';
    case 'math_sims':
      if (loc.mathTab === 'geometry') return isEn ? 'Math 2D Geometry & Draw' : 'Vẽ Hình học Toán 2D';
      if (loc.mathTab === 'math3d') return isEn ? 'Math 3D Oxyz Studio' : 'Mô phỏng Toán 3D Oxyz';
      if (loc.mathTab === 'labs4d') return isEn ? 'Math 3D/4D Labs & Sandbox' : 'Lab 3D/4D & Sandbox Toán';
      return isEn ? 'Math 2D Grapher & Sims' : 'Mô phỏng & Vẽ Toán 2D/3D';
    case 'physics_sims':
      if (loc.physicsView === 'pro_labs') {
        return isEn ? 'Physics 3D Labs, Sandbox & 30 Megastructures' : 'Lab 3D, Sandbox & 30 Đại Công Trình Vật Lí';
      }
      return isEn ? 'Physics 2D & 3D Simulations' : 'Mô phỏng Vật lí 2D & 3D';
    case 'physics': {
      const domainName =
        PHYSICS_DOMAINS.find((d) => d.id === loc.physicsDomain)?.shortName || 'Vật lí';
      if (loc.physicsView === 'sim2d_hub') {
        return isEn ? `2D Lab · ${domainName}` : `Mô phỏng 2D · ${domainName}`;
      }
      if (loc.physicsView === 'sim3d_hub') {
        return isEn ? `3D Lab · ${domainName}` : `Mô phỏng 3D · ${domainName}`;
      }
      if (loc.physicsView === 'lecture') {
        if (loc.physicsTab === 'simulation') return isEn ? 'Physics 2D Lab' : 'Lab Vật lí 2D';
        if (loc.physicsTab === 'sim3d') return isEn ? 'Physics 3D Lab' : 'Lab Vật lí 3D';
        if (loc.physicsTab === 'practice') return isEn ? 'Physics Practice' : 'Bài tập Vật lí';
        return isEn ? 'Physics Lecture' : 'Bài giảng Vật lí';
      }
      return isEn ? 'Physics' : 'Vật lí';
    }
    case 'chemistry_sims':
      return isEn ? 'Chemistry 2D, 3D & Sandbox Lab' : 'Mô phỏng, Phòng Lab 3D & Sandbox Hóa học';
    case 'chemistry':
      if (loc.chemistryView === 'sim2d_hub') return isEn ? 'Chemistry 2D Lab' : 'Mô phỏng Hóa học 2D';
      if (loc.chemistryView === 'sim3d_hub') return isEn ? 'Chemistry 3D Molecular Lab' : 'Mô phỏng Hóa học 3D';
      if (loc.chemistryView === 'sandbox') return isEn ? 'Chemistry Sandboxes' : 'Sandbox Hóa học';
      if (loc.chemistryView === 'lecture') return isEn ? 'Chemistry Lecture' : 'Bài giảng Hóa học';
      return isEn ? 'Chemistry' : 'Hóa học';
    case 'biology_sims':
      return isEn ? 'Biology 2D, 3D & Sandbox Lab' : 'Mô phỏng, Phòng Lab 3D & Sandbox Sinh học';
    case 'biology':
      if (loc.biologyView === 'sim2d_hub') return isEn ? 'Biology 2D Lab' : 'Mô phỏng Sinh học 2D';
      if (loc.biologyView === 'sim3d_hub') return isEn ? 'Biology 3D Cell & Bio Lab' : 'Mô phỏng Sinh học 3D';
      if (loc.biologyView === 'sandbox') return isEn ? 'Biology Sandboxes' : 'Sandbox Sinh học';
      if (loc.biologyView === 'lecture') return isEn ? 'Biology Lecture' : 'Bài giảng Sinh học';
      return isEn ? 'Biology' : 'Sinh học';
    case 'cs':
      if (loc.csViewMode === 'visualizer') return isEn ? 'Algorithm Graph & Sim' : 'Đồ thị & Mô phỏng Thuật toán';
      if (loc.csViewMode === 'judge') return 'Online Judge';
      if (loc.csViewMode === 'custom') return 'Sublime Studio';
      if (loc.csSubView === 'lecture') {
        if (loc.csLessonTab === 'visualizer') return isEn ? 'CS Simulation' : 'Mô phỏng Thuật toán';
        return isEn ? 'CS Lecture' : 'Bài giảng Tin học';
      }
      return isEn ? 'CS · 5 Roadmaps' : 'Tin học · 5 Lộ trình';
    case 'cs_sims':
      if (loc.csSimTab === 'labs3d') return isEn ? 'CS Hardware, Robotics & Sandboxes' : 'Lab Phần Cứng, Robot 3D & Sandbox Tin Học';
      return loc.csSimTab === 'viz3d'
        ? isEn ? 'Code 3D Hologram Sims' : 'Mô phỏng Code 3D'
        : isEn ? 'Code 2D/3D Simulations' : 'Mô phỏng Code 2D/3D';
    case 'exams':
      return loc.examId
        ? isEn ? 'Exam Paper' : 'Đề thi chi tiết'
        : isEn ? 'Exams' : 'Đề thi';
    case 'arena':
      return isEn ? 'Weekly Arena' : 'Thi đấu & BXH';
    case 'forum':
      return isEn ? 'Study Forum' : 'Diễn đàn học tập';
    case 'growth_hub':
      return isEn ? 'Error Notebook · SM-2 · PDF Studio' : 'Sổ tay Lỗi sai & Thẻ SM-2';
    case 'showcase':
      return isEn ? '2D/3D Community Showcase' : 'Thư viện Sáng tạo 2D/3D';
    default:
      return isEn ? 'Classroom' : 'Lớp học';
  }
}

function isSameLocation(a: NavLocation, b: NavLocation): boolean {
  return (
    a.subject === b.subject &&
    a.mathTab === b.mathTab &&
    a.mathViewMode === b.mathViewMode &&
    a.mathLectureId === b.mathLectureId &&
    a.physicsView === b.physicsView &&
    a.physicsDomain === b.physicsDomain &&
    a.physicsSim2D === b.physicsSim2D &&
    a.physicsSim3D === b.physicsSim3D &&
    a.physicsLessonId === b.physicsLessonId &&
    a.physicsTab === b.physicsTab &&
    a.chemistryView === b.chemistryView &&
    a.chemistrySimSubTab === b.chemistrySimSubTab &&
    a.chemistrySandboxTab === b.chemistrySandboxTab &&
    a.chemistryDomain === b.chemistryDomain &&
    a.chemistrySim2D === b.chemistrySim2D &&
    a.chemistrySim3D === b.chemistrySim3D &&
    a.chemistryLessonId === b.chemistryLessonId &&
    a.chemistryTab === b.chemistryTab &&
    a.biologyView === b.biologyView &&
    a.biologySimSubTab === b.biologySimSubTab &&
    a.biologySandboxTab === b.biologySandboxTab &&
    a.biologyDomain === b.biologyDomain &&
    a.biologySim2D === b.biologySim2D &&
    a.biologySim3D === b.biologySim3D &&
    a.biologyLessonId === b.biologyLessonId &&
    a.biologyTab === b.biologyTab &&
    a.csViewMode === b.csViewMode &&
    a.csSubView === b.csSubView &&
    a.csTrackId === b.csTrackId &&
    a.csLessonId === b.csLessonId &&
    a.csLessonTab === b.csLessonTab &&
    a.csSimTab === b.csSimTab &&
    a.csAlgoId === b.csAlgoId &&
    a.examId === b.examId &&
    a.synapseMode === b.synapseMode &&
    a.synapseMonumentId === b.synapseMonumentId &&
    a.futureTab === b.futureTab &&
    a.coopRoomCode === b.coopRoomCode &&
    a.meetRoomCode === b.meetRoomCode &&
    a.tutorOpen === b.tutorOpen &&
    a.tutorSubject === b.tutorSubject &&
    a.catalogGrade === b.catalogGrade &&
    a.catalogTrack === b.catalogTrack &&
    a.khtnSubject === b.khtnSubject &&
    a.khtnPhysicsMode === b.khtnPhysicsMode &&
    a.khtnChemMode === b.khtnChemMode &&
    a.khtnBioMode === b.khtnBioMode &&
    a.khvtZone === b.khvtZone
  );
}

interface NavigationContextValue {
  location: NavLocation;
  canGoBack: boolean;
  previousLocation: NavLocation | null;
  navigate: (patch: Partial<NavLocation>, options?: { replace?: boolean }) => void;
  selectSubject: (subject: SubjectType) => void;
  goBack: () => void;
  goClassroom: () => void;
  reviewScrollTick: number;
  requestScrollToReviews: () => void;
  directoryScrollTick: number;
  directoryFilterRequest: 'all' | 'math' | 'physics' | 'chemistry' | 'biology' | 'cs';
  requestScrollToDirectory: (filter?: 'all' | 'math' | 'physics' | 'chemistry' | 'biology' | 'cs') => void;
  mathGraphConfig: Partial<FunctionPlotConfig> | null;
  setMathGraphConfig: (cfg: Partial<FunctionPlotConfig> | null) => void;
  math3DMode: NonNullable<MathLecture['sim3dMode']>;
  setMath3DMode: (mode: NonNullable<MathLecture['sim3dMode']>) => void;
  mathGeoPreset: string | null;
  setMathGeoPreset: (preset: string | null) => void;
}

const NavigationContext = createContext<NavigationContextValue | null>(null);

export const NavigationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [location, setLocation] = useState<NavLocation>(getInitialLocation);
  const [historyStack, setHistoryStack] = useState<NavLocation[]>([]);
  const [reviewScrollTick, setReviewScrollTick] = useState<number>(0);
  const [directoryScrollTick, setDirectoryScrollTick] = useState<number>(0);
  const [directoryFilterRequest, setDirectoryFilterRequest] = useState<'all' | 'math' | 'physics' | 'chemistry' | 'biology' | 'cs'>('all');
  const [mathGraphConfig, setMathGraphConfig] = useState<Partial<FunctionPlotConfig> | null>(null);
  const [math3DMode, setMath3DMode] = useState<NonNullable<MathLecture['sim3dMode']>>('oxyz_vector');
  const [mathGeoPreset, setMathGeoPreset] = useState<string | null>(null);

  const locationRef = useRef<NavLocation>(location);
  const stackRef = useRef<NavLocation[]>(historyStack);
  const browserDepthRef = useRef<number>(0);
  const ignoreNextPopRef = useRef<boolean>(false);

  locationRef.current = location;
  stackRef.current = historyStack;

  // Keep a base history state marker on mount so popstate knows where we started
  useEffect(() => {
    try {
      if (!window.history.state || typeof window.history.state.eduDepth !== 'number') {
        window.history.replaceState({ ...(window.history.state || {}), eduDepth: 0 }, '');
      }
    } catch {}
  }, []);

  // Listen to browser native Back/Forward arrow clicks
  useEffect(() => {
    const onPopState = () => {
      if (ignoreNextPopRef.current) {
        ignoreNextPopRef.current = false;
        return;
      }
      if (stackRef.current.length > 0) {
        const prev = stackRef.current[stackRef.current.length - 1];
        const nextStack = stackRef.current.slice(0, -1);
        stackRef.current = nextStack;
        locationRef.current = prev;
        browserDepthRef.current = Math.max(0, browserDepthRef.current - 1);
        setHistoryStack(nextStack);
        setLocation(prev);
        window.dispatchEvent(new Event('educlassroom:nav-pop'));
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((patch: Partial<NavLocation>, options?: { replace?: boolean }) => {
    const prev = locationRef.current;
    let resolvedPatch: Partial<NavLocation> = patch;
    if (
      patch.subject === 'synapse_v2' ||
      patch.subject === 'future_lab' ||
      patch.subject === 'spatial_3d'
    ) {
      const targetTab =
        patch.subject === 'spatial_3d'
          ? 'spatial_gesture_3d'
          : patch.futureTab || prev.futureTab || 'what_if_physics_3d';
      resolvedPatch = {
        ...patch,
        ...mapFutureTabToNavPatch(targetTab)
      };
    } else if (patch.subject === 'physics_sims') {
      const pView = patch.physicsView;
      const pMode: 'domains' | 'sim2d' | 'sim3d' | 'pro_labs' =
        pView === 'sim2d_hub'
          ? 'sim2d'
          : pView === 'sim3d_hub'
          ? 'sim3d'
          : pView === 'pro_labs'
          ? 'pro_labs'
          : 'domains';
      resolvedPatch = {
        ...patch,
        subject: 'khtn_box',
        khtnSubject: 'physics',
        khtnPhysicsMode: pMode,
        physicsView: pView || 'catalog'
      };
    } else if (patch.subject === 'chemistry_sims') {
      const fallbackChemView =
        prev.chemistryView === 'sim2d_hub' ||
        prev.chemistryView === 'sim3d_hub' ||
        prev.chemistryView === 'sandbox'
          ? prev.chemistryView
          : 'sim2d_hub';
      resolvedPatch = {
        ...patch,
        subject: 'khtn_box',
        khtnSubject: 'chemistry',
        khtnChemMode: 'sims',
        chemistryView: patch.chemistryView || fallbackChemView
      };
    } else if (patch.subject === 'biology_sims') {
      const fallbackBioView =
        prev.biologyView === 'sim2d_hub' ||
        prev.biologyView === 'sim3d_hub' ||
        prev.biologyView === 'sandbox'
          ? prev.biologyView
          : 'sim2d_hub';
      resolvedPatch = {
        ...patch,
        subject: 'khtn_box',
        khtnSubject: 'biology',
        khtnBioMode: 'sims',
        biologyView: patch.biologyView || fallbackBioView
      };
    } else if (patch.subject === 'math_sims') {
      const fallbackMathTab =
        prev.mathTab === 'grapher' ||
        prev.mathTab === 'geometry' ||
        prev.mathTab === 'math3d' ||
        prev.mathTab === 'labs4d'
          ? prev.mathTab
          : 'grapher';
      resolvedPatch = {
        ...patch,
        subject: 'khvt_box',
        khvtZone: 'math_sims',
        mathTab: patch.mathTab || fallbackMathTab
      };
    } else if (patch.subject === 'cs_sims') {
      if (patch.csViewMode === 'custom' || patch.csViewMode === 'judge') {
        resolvedPatch = {
          ...patch,
          subject: 'cs'
        };
      } else {
        const fallbackCsTab =
          prev.csSimTab === 'viz2d' || prev.csSimTab === 'viz3d' || prev.csSimTab === 'labs3d'
            ? prev.csSimTab
            : 'viz2d';
        resolvedPatch = {
          ...patch,
          subject: 'khvt_box',
          khvtZone: 'cs_sims',
          csSimTab: patch.csSimTab || fallbackCsTab
        };
      }
    }

    const next: NavLocation = { ...prev, ...resolvedPatch };
    if (isSameLocation(prev, next)) return;

    if (!options?.replace) {
      const nextStack = [...stackRef.current.slice(-49), prev];
      stackRef.current = nextStack;
      setHistoryStack(nextStack);
      try {
        browserDepthRef.current += 1;
        window.history.pushState({ eduDepth: browserDepthRef.current }, '');
      } catch {}
    }

    locationRef.current = next;
    setLocation(next);
  }, []);

  const selectSubject = useCallback(
    (subject: SubjectType) => {
      const prev = locationRef.current;
      // When switching to a subject from header/cards, reset that subject to its top catalog/overview while closing AI drawer
      const patch: Partial<NavLocation> = {
        subject,
        tutorOpen: false,
        catalogGrade: 'all',
        catalogTrack: undefined
      };

      if (subject === 'math') {
        patch.mathTab = 'lectures';
        patch.mathViewMode = 'catalog';
      } else if (subject === 'math_sims') {
        patch.subject = 'khvt_box';
        patch.khvtZone = 'math_sims';
        patch.mathTab =
          prev.mathTab === 'grapher' ||
          prev.mathTab === 'geometry' ||
          prev.mathTab === 'math3d' ||
          prev.mathTab === 'labs4d'
            ? prev.mathTab
            : 'grapher';
      } else if (subject === 'physics') {
        patch.physicsView = 'catalog';
        patch.physicsTab = 'theory';
      } else if (subject === 'physics_sims') {
        patch.subject = 'khtn_box';
        patch.khtnSubject = 'physics';
        patch.khtnPhysicsMode = prev.physicsView === 'pro_labs' ? 'pro_labs' : 'domains';
        patch.physicsView = prev.physicsView === 'pro_labs' ? 'pro_labs' : 'catalog';
      } else if (subject === 'chemistry_sims') {
        patch.subject = 'khtn_box';
        patch.khtnSubject = 'chemistry';
        patch.khtnChemMode = 'sims';
        patch.chemistryView =
          prev.chemistryView === 'sim2d_hub' || prev.chemistryView === 'sim3d_hub' || prev.chemistryView === 'sandbox'
            ? prev.chemistryView
            : 'sim2d_hub';
      } else if (subject === 'chemistry') {
        patch.chemistryView = 'catalog';
        patch.chemistryTab = 'theory';
      } else if (subject === 'biology_sims') {
        patch.subject = 'khtn_box';
        patch.khtnSubject = 'biology';
        patch.khtnBioMode = 'sims';
        patch.biologyView =
          prev.biologyView === 'sim2d_hub' || prev.biologyView === 'sim3d_hub' || prev.biologyView === 'sandbox'
            ? prev.biologyView
            : 'sim2d_hub';
      } else if (subject === 'biology') {
        patch.biologyView = 'catalog';
        patch.biologyTab = 'theory';
      } else if (subject === 'cs') {
        patch.csViewMode = 'curriculum';
        patch.csSubView = 'roadmap';
        patch.csLessonTab = 'lecture';
      } else if (subject === 'cs_sims') {
        patch.subject = 'khvt_box';
        patch.khvtZone = 'cs_sims';
        patch.csSimTab =
          prev.csSimTab === 'viz3d' || prev.csSimTab === 'labs3d' ? prev.csSimTab : 'viz2d';
      } else if (subject === 'exams') {
        patch.examId = null;
      } else if (subject === 'khtn_box') {
        patch.khtnSubject = prev.khtnSubject || 'physics';
        patch.khtnPhysicsMode =
          prev.khtnPhysicsMode === 'sim2d' ||
          prev.khtnPhysicsMode === 'sim3d' ||
          prev.khtnPhysicsMode === 'pro_labs'
            ? prev.khtnPhysicsMode
            : 'domains';
        patch.khtnChemMode = prev.khtnChemMode === 'pro_labs' ? 'pro_labs' : 'sims';
        patch.khtnBioMode = prev.khtnBioMode === 'pro_labs' ? 'pro_labs' : 'sims';
      } else if (subject === 'khvt_box') {
        patch.khvtZone =
          prev.khvtZone === 'math_sims' ||
          prev.khvtZone === 'webcam_ar' ||
          prev.khvtZone === 'ai_tools'
            ? prev.khvtZone
            : 'cs_sims';
        patch.mathTab =
          prev.mathTab === 'grapher' ||
          prev.mathTab === 'geometry' ||
          prev.mathTab === 'math3d' ||
          prev.mathTab === 'labs4d'
            ? prev.mathTab
            : 'grapher';
        patch.csSimTab =
          prev.csSimTab === 'viz2d' || prev.csSimTab === 'viz3d' || prev.csSimTab === 'labs3d'
            ? prev.csSimTab
            : 'viz2d';
      } else if (subject === 'synapse_v2' || subject === 'future_lab') {
        Object.assign(patch, mapFutureTabToNavPatch(prev.futureTab || 'what_if_physics_3d'));
      } else if (subject === 'spatial_3d') {
        Object.assign(patch, mapFutureTabToNavPatch('spatial_gesture_3d'));
      }

      if (isSameLocation(prev, { ...prev, ...patch })) {
        return;
      }
      navigate(patch);
    },
    [navigate]
  );

  const goBack = useCallback(() => {
    if (stackRef.current.length > 0) {
      const prev = stackRef.current[stackRef.current.length - 1];
      const nextStack = stackRef.current.slice(0, -1);
      stackRef.current = nextStack;
      locationRef.current = prev;
      setHistoryStack(nextStack);
      setLocation(prev);
      window.dispatchEvent(new Event('educlassroom:nav-pop'));

      if (browserDepthRef.current > 0) {
        browserDepthRef.current -= 1;
        ignoreNextPopRef.current = true;
        try {
          window.history.back();
        } catch {
          ignoreNextPopRef.current = false;
        }
      }
      return;
    }

    // Fallback when stack is empty (e.g. direct deep action)
    const cur = locationRef.current;
    if (cur.tutorOpen) {
      navigate({ tutorOpen: false }, { replace: true });
    } else if (cur.subject !== 'overview') {
      navigate({ subject: 'overview', tutorOpen: false }, { replace: true });
    }
  }, [navigate]);

  const goClassroom = useCallback(() => {
    const prev = locationRef.current;
    if (prev.subject === 'overview' && !prev.tutorOpen) return;
    navigate({ subject: 'overview', tutorOpen: false });
  }, [navigate]);

  const requestScrollToReviews = useCallback(() => {
    const prev = locationRef.current;
    if (prev.subject !== 'overview' || prev.tutorOpen) {
      navigate({ subject: 'overview', tutorOpen: false });
    }
    setReviewScrollTick((n) => n + 1);
  }, [navigate]);

  const requestScrollToDirectory = useCallback(
    (filter: 'all' | 'math' | 'physics' | 'chemistry' | 'biology' | 'cs' = 'all') => {
      const prev = locationRef.current;
      setDirectoryFilterRequest(filter);
      if (prev.subject !== 'overview' || prev.tutorOpen) {
        navigate({ subject: 'overview', tutorOpen: false });
      }
      setDirectoryScrollTick((n) => n + 1);
    },
    [navigate]
  );

  const previousLocation =
    historyStack.length > 0 ? historyStack[historyStack.length - 1] : null;
  const canGoBack =
    historyStack.length > 0 || location.tutorOpen || location.subject !== 'overview';

  return (
    <NavigationContext.Provider
      value={{
        location,
        canGoBack,
        previousLocation,
        navigate,
        selectSubject,
        goBack,
        goClassroom,
        reviewScrollTick,
        requestScrollToReviews,
        directoryScrollTick,
        directoryFilterRequest,
        requestScrollToDirectory,
        mathGraphConfig,
        setMathGraphConfig,
        math3DMode,
        setMath3DMode,
        mathGeoPreset,
        setMathGeoPreset
      }}
    >
      {children}
    </NavigationContext.Provider>
  );
};

export function useNavigation(): NavigationContextValue {
  const ctx = useContext(NavigationContext);
  if (!ctx) {
    throw new Error('useNavigation must be used inside NavigationProvider');
  }
  return ctx;
}
