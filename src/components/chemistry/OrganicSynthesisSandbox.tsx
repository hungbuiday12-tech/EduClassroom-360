import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Beaker,
  Flame,
  FlaskConical,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface Atom3D {
  el: 'C' | 'H' | 'O' | 'Cl' | 'Br' | 'N' | 'Na';
  x: number;
  y: number;
  z: number;
}

interface Bond3D {
  a: number;
  b: number;
  order: 1 | 2 | 3;
}

interface OrganicMolecule {
  id: string;
  formula: string;
  nameVi: string;
  nameEn: string;
  familyVi: string;
  familyEn: string;
  molarMass: number;
  struct2D: string;
  notesVi: string;
  notesEn: string;
  effect: 'clear' | 'precipitate' | 'silver_mirror' | 'ester_aroma' | 'polymer' | 'decolorize';
  atoms: Atom3D[];
  bonds: Bond3D[];
}

interface ReactionStep {
  from: string;
  reagentId: string;
  to: string;
  equation: string;
  obsVi: string;
  obsEn: string;
}

const ATOM_STYLE: Record<Atom3D['el'], { color: string; r: number }> = {
  C: { color: '#334155', r: 16 },
  H: { color: '#f8fafc', r: 9 },
  O: { color: '#ef4444', r: 14 },
  Cl: { color: '#22c55e', r: 17 },
  Br: { color: '#b45309', r: 18 },
  N: { color: '#3b82f6', r: 15 },
  Na: { color: '#a855f7', r: 17 },
};

const MOLECULES: Record<string, OrganicMolecule> = {
  ethene: {
    id: 'ethene',
    formula: 'C₂H₄',
    nameVi: 'Etilen (Ethene)',
    nameEn: 'Ethene (Ethylene)',
    familyVi: 'Anken (Liên kết đôi C=C)',
    familyEn: 'Alkene (C=C Double Bond)',
    molarMass: 28,
    struct2D: 'CH₂ = CH₂',
    notesVi: 'Chất khí không màu, làm mất màu dung dịch Br₂ và KMnO₄; nguyên liệu tổng hợp nhựa PE.',
    notesEn: 'Colorless gas that decolorizes Br₂/KMnO₄ and polymerizes into Polyethylene.',
    effect: 'clear',
    atoms: [
      { el: 'C', x: -0.7, y: 0, z: 0 },
      { el: 'C', x: 0.7, y: 0, z: 0 },
      { el: 'H', x: -1.35, y: 0.8, z: 0.1 },
      { el: 'H', x: -1.35, y: -0.8, z: -0.1 },
      { el: 'H', x: 1.35, y: 0.8, z: -0.1 },
      { el: 'H', x: 1.35, y: -0.8, z: 0.1 },
    ],
    bonds: [
      { a: 0, b: 1, order: 2 },
      { a: 0, b: 2, order: 1 },
      { a: 0, b: 3, order: 1 },
      { a: 1, b: 4, order: 1 },
      { a: 1, b: 5, order: 1 },
    ],
  },
  ethane: {
    id: 'ethane',
    formula: 'C₂H₆',
    nameVi: 'Etan (Ethane)',
    nameEn: 'Ethane',
    familyVi: 'Ankan (Hiđrocacbon no)',
    familyEn: 'Alkane (Saturated)',
    molarMass: 30,
    struct2D: 'CH₃ — CH₃',
    notesVi: 'Khí no bền vững, không làm mất màu Br₂, tham gia phản ứng thế Cl₂ khi chiếu sáng.',
    notesEn: 'Saturated hydrocarbon; undergoes radical substitution with Cl₂ under UV light.',
    effect: 'clear',
    atoms: [
      { el: 'C', x: -0.75, y: 0, z: 0 },
      { el: 'C', x: 0.75, y: 0, z: 0 },
      { el: 'H', x: -1.3, y: 0.85, z: 0 },
      { el: 'H', x: -1.3, y: -0.5, z: 0.75 },
      { el: 'H', x: -1.3, y: -0.5, z: -0.75 },
      { el: 'H', x: 1.3, y: -0.85, z: 0 },
      { el: 'H', x: 1.3, y: 0.5, z: 0.75 },
      { el: 'H', x: 1.3, y: 0.5, z: -0.75 },
    ],
    bonds: [
      { a: 0, b: 1, order: 1 },
      { a: 0, b: 2, order: 1 },
      { a: 0, b: 3, order: 1 },
      { a: 0, b: 4, order: 1 },
      { a: 1, b: 5, order: 1 },
      { a: 1, b: 6, order: 1 },
      { a: 1, b: 7, order: 1 },
    ],
  },
  chloroethane: {
    id: 'chloroethane',
    formula: 'C₂H₅Cl',
    nameVi: 'Cloetan (Ethyl Chloride)',
    nameEn: 'Chloroethane',
    familyVi: 'Dẫn xuất Halogen',
    familyEn: 'Haloalkane',
    molarMass: 64.5,
    struct2D: 'CH₃ — CH₂ — Cl',
    notesVi: 'Dễ thủy phân trong dung dịch kiềm NaOH đun nóng tạo Etanol.',
    notesEn: 'Hydrolyzes in warm aqueous NaOH via nucleophilic substitution to Ethanol.',
    effect: 'clear',
    atoms: [
      { el: 'C', x: -0.8, y: 0, z: 0 },
      { el: 'C', x: 0.65, y: 0.15, z: 0 },
      { el: 'Cl', x: 1.55, y: -0.85, z: 0.25 },
      { el: 'H', x: -1.35, y: 0.82, z: 0 },
      { el: 'H', x: -1.35, y: -0.5, z: 0.7 },
      { el: 'H', x: -1.35, y: -0.5, z: -0.7 },
      { el: 'H', x: 0.95, y: 0.9, z: 0.65 },
      { el: 'H', x: 0.95, y: 0.7, z: -0.75 },
    ],
    bonds: [
      { a: 0, b: 1, order: 1 },
      { a: 1, b: 2, order: 1 },
      { a: 0, b: 3, order: 1 },
      { a: 0, b: 4, order: 1 },
      { a: 0, b: 5, order: 1 },
      { a: 1, b: 6, order: 1 },
      { a: 1, b: 7, order: 1 },
    ],
  },
  dibromoethane: {
    id: 'dibromoethane',
    formula: 'C₂H₄Br₂',
    nameVi: '1,2-Đibrometan',
    nameEn: '1,2-Dibromoethane',
    familyVi: 'Dẫn xuất Đibrom',
    familyEn: 'Vicinal Dibromide',
    molarMass: 188,
    struct2D: 'BrCH₂ — CH₂Br',
    notesVi: 'Dung dịch Brom màu nâu đỏ bị mất màu hoàn toàn tạo chất lỏng không màu nặng hơn nước.',
    notesEn: 'Reddish-brown Br₂ solution decolorizes completely as addition occurs across C=C.',
    effect: 'decolorize',
    atoms: [
      { el: 'C', x: -0.7, y: 0, z: 0 },
      { el: 'C', x: 0.7, y: 0, z: 0 },
      { el: 'Br', x: -1.45, y: 1.0, z: 0.2 },
      { el: 'Br', x: 1.45, y: -1.0, z: -0.2 },
      { el: 'H', x: -1.2, y: -0.8, z: 0.5 },
      { el: 'H', x: 1.2, y: 0.8, z: -0.5 },
    ],
    bonds: [
      { a: 0, b: 1, order: 1 },
      { a: 0, b: 2, order: 1 },
      { a: 1, b: 3, order: 1 },
      { a: 0, b: 4, order: 1 },
      { a: 1, b: 5, order: 1 },
    ],
  },
  polyethylene: {
    id: 'polyethylene',
    formula: '(—CH₂—CH₂—)ₙ',
    nameVi: 'Nhựa Polietilen (PE)',
    nameEn: 'Polyethylene (PE Polymer)',
    familyVi: 'Polime Tổng hợp',
    familyEn: 'Addition Polymer',
    molarMass: 28000,
    struct2D: '[ — CH₂ — CH₂ — ]ₙ',
    notesVi: 'Mạch đại phân tử dài hàng nghìn mắt xích nối tiếp, dùng làm màng bọc, ống dẫn và bao bì.',
    notesEn: 'Long macromolecular hydrocarbon chain synthesized via radical/Ziegler catalysis.',
    effect: 'polymer',
    atoms: [
      { el: 'C', x: -1.8, y: -0.35, z: 0 },
      { el: 'C', x: -0.9, y: 0.35, z: 0 },
      { el: 'C', x: 0, y: -0.35, z: 0 },
      { el: 'C', x: 0.9, y: 0.35, z: 0 },
      { el: 'C', x: 1.8, y: -0.35, z: 0 },
      { el: 'H', x: -1.8, y: -1.1, z: 0.5 },
      { el: 'H', x: -0.9, y: 1.1, z: -0.5 },
      { el: 'H', x: 0, y: -1.1, z: 0.5 },
      { el: 'H', x: 0.9, y: 1.1, z: -0.5 },
      { el: 'H', x: 1.8, y: -1.1, z: 0.5 },
    ],
    bonds: [
      { a: 0, b: 1, order: 1 },
      { a: 1, b: 2, order: 1 },
      { a: 2, b: 3, order: 1 },
      { a: 3, b: 4, order: 1 },
      { a: 0, b: 5, order: 1 },
      { a: 1, b: 6, order: 1 },
      { a: 2, b: 7, order: 1 },
      { a: 3, b: 8, order: 1 },
      { a: 4, b: 9, order: 1 },
    ],
  },
  ethanol: {
    id: 'ethanol',
    formula: 'C₂H₅OH',
    nameVi: 'Etanol (Ancol etylic)',
    nameEn: 'Ethanol',
    familyVi: 'Ancol đơn chức (Nhóm —OH)',
    familyEn: 'Alcohol (—OH)',
    molarMass: 46,
    struct2D: 'CH₃ — CH₂ — OH',
    notesVi: 'Chất lỏng tan vô hạn trong nước, tạo liên kết hiđro; bị CuO oxi hóa nhẹ thành Anđehit hoặc lên men thành Axit.',
    notesEn: 'Polar protic alcohol; oxidizes smoothly to Ethanal with hot CuO or Acetic Acid with strong oxidizers.',
    effect: 'clear',
    atoms: [
      { el: 'C', x: -0.95, y: 0, z: 0 },
      { el: 'C', x: 0.45, y: 0.15, z: 0 },
      { el: 'O', x: 1.25, y: -0.85, z: 0.15 },
      { el: 'H', x: 2.05, y: -0.55, z: 0.25 },
      { el: 'H', x: -1.45, y: 0.85, z: 0.1 },
      { el: 'H', x: -1.4, y: -0.55, z: 0.7 },
      { el: 'H', x: -1.4, y: -0.55, z: -0.7 },
      { el: 'H', x: 0.75, y: 0.9, z: 0.65 },
      { el: 'H', x: 0.75, y: 0.75, z: -0.7 },
    ],
    bonds: [
      { a: 0, b: 1, order: 1 },
      { a: 1, b: 2, order: 1 },
      { a: 2, b: 3, order: 1 },
      { a: 0, b: 4, order: 1 },
      { a: 0, b: 5, order: 1 },
      { a: 0, b: 6, order: 1 },
      { a: 1, b: 7, order: 1 },
      { a: 1, b: 8, order: 1 },
    ],
  },
  ethanal: {
    id: 'ethanal',
    formula: 'CH₃CHO',
    nameVi: 'Etanal (Anđehit axetic)',
    nameEn: 'Ethanal (Acetaldehyde)',
    familyVi: 'Anđehit (Nhóm —CHO)',
    familyEn: 'Aldehyde (—CHO)',
    molarMass: 44,
    struct2D: 'CH₃ — CH=O',
    notesVi: 'Tham gia phản ứng Tráng Bạc đặc trưng với AgNO₃/NH₃ tạo lớp bạc kim loại sáng bóng bám thành ống nghiệm.',
    notesEn: 'Positive Tollens Silver Mirror test with AgNO₃/NH₃; easily oxidized to Acetic acid.',
    effect: 'clear',
    atoms: [
      { el: 'C', x: -0.9, y: 0, z: 0 },
      { el: 'C', x: 0.55, y: 0.15, z: 0 },
      { el: 'O', x: 1.35, y: -0.85, z: 0 },
      { el: 'H', x: 0.95, y: 1.05, z: 0 },
      { el: 'H', x: -1.4, y: 0.85, z: 0 },
      { el: 'H', x: -1.35, y: -0.55, z: 0.7 },
      { el: 'H', x: -1.35, y: -0.55, z: -0.7 },
    ],
    bonds: [
      { a: 0, b: 1, order: 1 },
      { a: 1, b: 2, order: 2 },
      { a: 1, b: 3, order: 1 },
      { a: 0, b: 4, order: 1 },
      { a: 0, b: 5, order: 1 },
      { a: 0, b: 6, order: 1 },
    ],
  },
  acetic_acid: {
    id: 'acetic_acid',
    formula: 'CH₃COOH',
    nameVi: 'Axit Axetic (Giấm ăn)',
    nameEn: 'Acetic Acid',
    familyVi: 'Axit Cacboxylic (—COOH)',
    familyEn: 'Carboxylic Acid (—COOH)',
    molarMass: 60,
    struct2D: 'CH₃ — COOH',
    notesVi: 'Làm quỳ tím hóa đỏ, phản ứng với Etanol (xúc tác H₂SO₄ đặc) tạo Este mùi thơm, hoặc xà phòng hóa với NaOH.',
    notesEn: 'Weak organic acid; undergoes Fischer esterification with alcohols or neutralization with NaOH.',
    effect: 'silver_mirror',
    atoms: [
      { el: 'C', x: -1.0, y: 0, z: 0 },
      { el: 'C', x: 0.45, y: 0.1, z: 0 },
      { el: 'O', x: 1.05, y: 1.15, z: 0 },
      { el: 'O', x: 1.15, y: -0.95, z: 0 },
      { el: 'H', x: 2.0, y: -0.75, z: 0 },
      { el: 'H', x: -1.5, y: 0.85, z: 0 },
      { el: 'H', x: -1.45, y: -0.55, z: 0.7 },
      { el: 'H', x: -1.45, y: -0.55, z: -0.7 },
    ],
    bonds: [
      { a: 0, b: 1, order: 1 },
      { a: 1, b: 2, order: 2 },
      { a: 1, b: 3, order: 1 },
      { a: 3, b: 4, order: 1 },
      { a: 0, b: 5, order: 1 },
      { a: 0, b: 6, order: 1 },
      { a: 0, b: 7, order: 1 },
    ],
  },
  ethyl_acetate: {
    id: 'ethyl_acetate',
    formula: 'CH₃COOC₂H₅',
    nameVi: 'Etyl Axetat (Este Mùi Dứa/Lê)',
    nameEn: 'Ethyl Acetate (Fruity Ester)',
    familyVi: 'Este (—COO—)',
    familyEn: 'Ester (—COO—)',
    molarMass: 88,
    struct2D: 'CH₃ — COO — CH₂CH₃',
    notesVi: 'Chất lỏng không màu, nổi trên mặt nước, tỏa hương thơm trái cây đặc trưng. Đun nóng với NaOH bị xà phòng hóa!',
    notesEn: 'Sweet pear/pineapple fragrance, floats on water; hydrolyzes back to salt + alcohol in hot NaOH.',
    effect: 'ester_aroma',
    atoms: [
      { el: 'C', x: -1.65, y: 0, z: 0 },
      { el: 'C', x: -0.35, y: 0.15, z: 0 },
      { el: 'O', x: -0.05, y: 1.25, z: 0 },
      { el: 'O', x: 0.6, y: -0.75, z: 0 },
      { el: 'C', x: 1.8, y: -0.3, z: 0 },
      { el: 'C', x: 2.75, y: -1.2, z: 0.15 },
      { el: 'H', x: -2.2, y: 0.8, z: 0 },
      { el: 'H', x: -2.1, y: -0.6, z: 0.65 },
      { el: 'H', x: 1.9, y: 0.55, z: -0.5 },
    ],
    bonds: [
      { a: 0, b: 1, order: 1 },
      { a: 1, b: 2, order: 2 },
      { a: 1, b: 3, order: 1 },
      { a: 3, b: 4, order: 1 },
      { a: 4, b: 5, order: 1 },
      { a: 0, b: 6, order: 1 },
      { a: 0, b: 7, order: 1 },
      { a: 4, b: 8, order: 1 },
    ],
  },
  sodium_acetate: {
    id: 'sodium_acetate',
    formula: 'CH₃COONa',
    nameVi: 'Natri Axetat (Muối Carboxylat)',
    nameEn: 'Sodium Acetate',
    familyVi: 'Muối Axit Hữu Cơ',
    familyEn: 'Carboxylate Salt',
    molarMass: 82,
    struct2D: 'CH₃ — COO⁻ Na⁺',
    notesVi: 'Sản phẩm của phản ứng trung hòa hoặc xà phòng hóa; nung với vôi tôi xút tạo khí Metan CH₄.',
    notesEn: 'Product of ester saponification or neutralization; yields CH₄ on soda-lime decarboxylation.',
    effect: 'precipitate',
    atoms: [
      { el: 'C', x: -1.1, y: 0, z: 0 },
      { el: 'C', x: 0.35, y: 0.1, z: 0 },
      { el: 'O', x: 0.95, y: 1.1, z: 0 },
      { el: 'O', x: 1.05, y: -0.9, z: 0 },
      { el: 'Na', x: 2.1, y: -0.6, z: 0 },
      { el: 'H', x: -1.6, y: 0.8, z: 0 },
      { el: 'H', x: -1.5, y: -0.6, z: 0.65 },
    ],
    bonds: [
      { a: 0, b: 1, order: 1 },
      { a: 1, b: 2, order: 2 },
      { a: 1, b: 3, order: 1 },
      { a: 3, b: 4, order: 1 },
      { a: 0, b: 5, order: 1 },
      { a: 0, b: 6, order: 1 },
    ],
  },
  ethyne: {
    id: 'ethyne',
    formula: 'C₂H₂',
    nameVi: 'Axetilen (Ethyne)',
    nameEn: 'Ethyne (Acetylene)',
    familyVi: 'Ankin (Liên kết ba C≡C)',
    familyEn: 'Alkyne (C≡C Triple Bond)',
    molarMass: 26,
    struct2D: 'HC ≡ CH',
    notesVi: 'Phản ứng với AgNO₃/NH₃ tạo kết tủa vàng Bạc axetilua Ag₂C₂↓ hoặc cộng H₂ (Pd/PbCO₃) ra Etilen.',
    notesEn: 'Linear alkyne; forms yellow Ag₂C₂ precipitate with Tollens reagent or hydrogenates to Ethene.',
    effect: 'clear',
    atoms: [
      { el: 'C', x: -0.65, y: 0, z: 0 },
      { el: 'C', x: 0.65, y: 0, z: 0 },
      { el: 'H', x: -1.65, y: 0, z: 0 },
      { el: 'H', x: 1.65, y: 0, z: 0 },
    ],
    bonds: [
      { a: 0, b: 1, order: 3 },
      { a: 0, b: 2, order: 1 },
      { a: 1, b: 3, order: 1 },
    ],
  },
  silver_acetylide: {
    id: 'silver_acetylide',
    formula: 'Ag₂C₂↓',
    nameVi: 'Bạc Axetilua (Kết tủa Vàng)',
    nameEn: 'Silver Acetylide (Yellow Precipitate)',
    familyVi: 'Muối Ankin-1-in',
    familyEn: 'Metal Acetylide',
    molarMass: 240,
    struct2D: 'Ag — C ≡ C — Ag ↓',
    notesVi: 'Kết tủa màu vàng nhạt đặc trưng dùng để phân biệt Ank-1-in (có H linh động đầu mạch) với Anken!',
    notesEn: 'Characteristic pale yellow precipitate distinguishing terminal alkynes from alkenes!',
    effect: 'precipitate',
    atoms: [
      { el: 'C', x: -0.6, y: 0, z: 0 },
      { el: 'C', x: 0.6, y: 0, z: 0 },
      { el: 'Na', x: -1.8, y: 0, z: 0 },
      { el: 'Na', x: 1.8, y: 0, z: 0 },
    ],
    bonds: [
      { a: 0, b: 1, order: 3 },
      { a: 0, b: 2, order: 1 },
      { a: 1, b: 3, order: 1 },
    ],
  },
  benzene: {
    id: 'benzene',
    formula: 'C₆H₆',
    nameVi: 'Benzen (Vòng Thơm)',
    nameEn: 'Benzene (Aromatic Ring)',
    familyVi: 'Aren (Hiđrocacbon thơm)',
    familyEn: 'Arene (Delocalized π)',
    molarMass: 78,
    struct2D: '⬡ (Vòng Benzen 6C)',
    notesVi: 'Vòng lục giác đều bền vững nhờ hệ liên hợp π; ưu tiên phản ứng thế Brom (bột Fe) hoặc Nitro hóa (HNO₃/H₂SO₄).',
    notesEn: 'Resonance-stabilized aromatic ring favoring electrophilic aromatic substitution (Br₂/Fe, HNO₃/H₂SO₄).',
    effect: 'clear',
    atoms: [
      ...[0, 1, 2, 3, 4, 5].map((k) => ({
        el: 'C' as const,
        x: Math.cos((k * Math.PI) / 3) * 1.15,
        y: Math.sin((k * Math.PI) / 3) * 1.15,
        z: 0,
      })),
      ...[0, 1, 2, 3, 4, 5].map((k) => ({
        el: 'H' as const,
        x: Math.cos((k * Math.PI) / 3) * 1.95,
        y: Math.sin((k * Math.PI) / 3) * 1.95,
        z: 0,
      })),
    ],
    bonds: [
      { a: 0, b: 1, order: 2 },
      { a: 1, b: 2, order: 1 },
      { a: 2, b: 3, order: 2 },
      { a: 3, b: 4, order: 1 },
      { a: 4, b: 5, order: 2 },
      { a: 5, b: 0, order: 1 },
      { a: 0, b: 6, order: 1 },
      { a: 1, b: 7, order: 1 },
      { a: 2, b: 8, order: 1 },
      { a: 3, b: 9, order: 1 },
      { a: 4, b: 10, order: 1 },
      { a: 5, b: 11, order: 1 },
    ],
  },
  bromobenzene: {
    id: 'bromobenzene',
    formula: 'C₆H₅Br',
    nameVi: 'Brombenzen',
    nameEn: 'Bromobenzene',
    familyVi: 'Dẫn xuất Thơm',
    familyEn: 'Aryl Halide',
    molarMass: 157,
    struct2D: '⬡ — Br',
    notesVi: 'Phản ứng thế Br₂ khan có bột Fe xúc tác ở điều kiện đun nóng, giải phóng khí HBr.',
    notesEn: 'Electrophilic bromination catalyzed by FeBr₃ releasing HBr gas.',
    effect: 'decolorize',
    atoms: [
      ...[0, 1, 2, 3, 4, 5].map((k) => ({
        el: 'C' as const,
        x: Math.cos((k * Math.PI) / 3) * 1.15,
        y: Math.sin((k * Math.PI) / 3) * 1.15,
        z: 0,
      })),
      { el: 'Br', x: 2.15, y: 0, z: 0 },
      ...[1, 2, 3, 4, 5].map((k) => ({
        el: 'H' as const,
        x: Math.cos((k * Math.PI) / 3) * 1.95,
        y: Math.sin((k * Math.PI) / 3) * 1.95,
        z: 0,
      })),
    ],
    bonds: [
      { a: 0, b: 1, order: 2 },
      { a: 1, b: 2, order: 1 },
      { a: 2, b: 3, order: 2 },
      { a: 3, b: 4, order: 1 },
      { a: 4, b: 5, order: 2 },
      { a: 5, b: 0, order: 1 },
      { a: 0, b: 6, order: 1 },
      { a: 1, b: 7, order: 1 },
      { a: 2, b: 8, order: 1 },
      { a: 3, b: 9, order: 1 },
      { a: 4, b: 10, order: 1 },
      { a: 5, b: 11, order: 1 },
    ],
  },
  nitrobenzene: {
    id: 'nitrobenzene',
    formula: 'C₆H₅NO₂',
    nameVi: 'Nitrobenzen (Dầu Hạnh Nhân)',
    nameEn: 'Nitrobenzene',
    familyVi: 'Hợp chất Nitro Thơm',
    familyEn: 'Nitroarene',
    molarMass: 123,
    struct2D: '⬡ — NO₂',
    notesVi: 'Chất lỏng màu vàng nhạt mùi hạnh nhân đắng, không tan và chìm xuống đáy nước.',
    notesEn: 'Pale yellow liquid formed by nitrating benzene with HNO₃/H₂SO₄.',
    effect: 'precipitate',
    atoms: [
      ...[0, 1, 2, 3, 4, 5].map((k) => ({
        el: 'C' as const,
        x: Math.cos((k * Math.PI) / 3) * 1.15,
        y: Math.sin((k * Math.PI) / 3) * 1.15,
        z: 0,
      })),
      { el: 'N', x: 2.05, y: 0, z: 0 },
      { el: 'O', x: 2.65, y: 0.72, z: 0 },
      { el: 'O', x: 2.65, y: -0.72, z: 0 },
    ],
    bonds: [
      { a: 0, b: 1, order: 2 },
      { a: 1, b: 2, order: 1 },
      { a: 2, b: 3, order: 2 },
      { a: 3, b: 4, order: 1 },
      { a: 4, b: 5, order: 2 },
      { a: 5, b: 0, order: 1 },
      { a: 0, b: 6, order: 1 },
      { a: 6, b: 7, order: 2 },
      { a: 6, b: 8, order: 1 },
    ],
  },
};

const REAGENTS: {
  id: string;
  label: string;
  condVi: string;
  condEn: string;
  color: string;
}[] = [
  { id: 'h2_ni', label: 'H₂ / Ni, t°', condVi: 'Cộng Hiđro (Bão hòa)', condEn: 'Hydrogenation', color: 'border-sky-400/50 bg-sky-500/10 text-sky-600 dark:text-sky-300' },
  { id: 'br2', label: 'Br₂ (dd / Fe)', condVi: 'Thử liên kết đôi / Thế thơm', condEn: 'Bromination', color: 'border-amber-500/50 bg-amber-500/10 text-amber-600 dark:text-amber-300' },
  { id: 'cl2_uv', label: 'Cl₂ / Ánh sáng', condVi: 'Thế gốc tự do Ankan', condEn: 'UV Chlorination', color: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300' },
  { id: 'h2o_h', label: 'H₂O / H₂SO₄', condVi: 'Hiđrat hóa tạo Ancol', condEn: 'Hydration (Alcohol)', color: 'border-cyan-500/50 bg-cyan-500/10 text-cyan-600 dark:text-cyan-300' },
  { id: 'polymerize', label: 'p, t°, xt Trùng hợp', condVi: 'Nối mạch Polime', condEn: 'Polymerization', color: 'border-violet-500/50 bg-violet-500/10 text-violet-600 dark:text-violet-300' },
  { id: 'cuo_t', label: 'CuO, t°', condVi: 'Oxi hóa nhẹ Ancol bậc I', condEn: 'Mild Oxidation', color: 'border-orange-500/50 bg-orange-500/10 text-orange-600 dark:text-orange-300' },
  { id: 'tollens', label: 'AgNO₃ / NH₃ (Tollens)', condVi: 'Tráng Bạc / Kết tủa vàng', condEn: 'Tollens Reagent', color: 'border-slate-400/60 bg-slate-500/10 text-slate-700 dark:text-slate-200' },
  { id: 'kmno4', label: 'KMnO₄ / H⁺ (Oxi hóa)', condVi: 'Oxi hóa mạnh lên Axit', condEn: 'Strong Oxidation', color: 'border-fuchsia-500/50 bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-300' },
  { id: 'esterify', label: 'C₂H₅OH + H₂SO₄ đặc', condVi: 'Este hóa mùi trái cây', condEn: 'Fischer Esterification', color: 'border-pink-500/50 bg-pink-500/10 text-pink-600 dark:text-pink-300' },
  { id: 'naoh_heat', label: 'NaOH, t° (Kiềm)', condVi: 'Thủy phân / Xà phòng hóa', condEn: 'Alkaline Hydrolysis', color: 'border-teal-500/50 bg-teal-500/10 text-teal-600 dark:text-teal-300' },
  { id: 'hno3', label: 'HNO₃ đ / H₂SO₄ đ', condVi: 'Nitro hóa vòng Benzen', condEn: 'Aromatic Nitration', color: 'border-rose-500/50 bg-rose-500/10 text-rose-600 dark:text-rose-300' },
];

const REACTION_GRAPH: ReactionStep[] = [
  { from: 'ethyne', reagentId: 'h2_ni', to: 'ethene', equation: 'C₂H₂ + H₂ —(Pd/PbCO₃)→ C₂H₄', obsVi: 'Khí Axetilen chuyển thành Etilen.', obsEn: 'Partial hydrogenation to Ethene.' },
  { from: 'ethyne', reagentId: 'tollens', to: 'silver_acetylide', equation: 'HC≡CH + 2[Ag(NH₃)₂]OH → Ag₂C₂↓ + 4NH₃ + 2H₂O', obsVi: 'Xuất hiện kết tủa vàng Bạc axetilua Ag₂C₂!', obsEn: 'Pale yellow Ag₂C₂ precipitate forms!' },
  { from: 'ethene', reagentId: 'h2_ni', to: 'ethane', equation: 'CH₂=CH₂ + H₂ —(Ni, t°)→ CH₃—CH₃', obsVi: 'Liên kết π bị bẻ gãy tạo Ankan no Etan.', obsEn: 'Double bond hydrogenated to Ethane.' },
  { from: 'ethene', reagentId: 'br2', to: 'dibromoethane', equation: 'CH₂=CH₂ + Br₂ → BrCH₂—CH₂Br', obsVi: 'Dung dịch Br₂ nâu đỏ mất màu tức thì!', obsEn: 'Reddish-brown Br₂ instantly decolorizes!' },
  { from: 'ethene', reagentId: 'h2o_h', to: 'ethanol', equation: 'CH₂=CH₂ + H₂O —(H⁺, t°)→ C₂H₅OH', obsVi: 'Tổng hợp thành công Etanol tinh khiết.', obsEn: 'Acid-catalyzed hydration yields Ethanol.' },
  { from: 'ethene', reagentId: 'polymerize', to: 'polyethylene', equation: 'n CH₂=CH₂ —(p, t°, xt)→ (—CH₂—CH₂—)ₙ', obsVi: 'Các monome ghép thành chuỗi nhựa Polietilen (PE)!', obsEn: 'Polymerized into long-chain Polyethylene!' },
  { from: 'ethane', reagentId: 'cl2_uv', to: 'chloroethane', equation: 'C₂H₆ + Cl₂ —(ánh sáng)→ C₂H₅Cl + HCl↑', obsVi: 'Thế 1 nguyên tử H bằng Clo, sinh khí HCl.', obsEn: 'Radical substitution produces Chloroethane.' },
  { from: 'chloroethane', reagentId: 'naoh_heat', to: 'ethanol', equation: 'C₂H₅Cl + NaOH —(t°)→ C₂H₅OH + NaCl', obsVi: 'Thủy phân dẫn xuất halogen thu được Etanol.', obsEn: 'Hydrolysis converts C₂H₅Cl into Ethanol.' },
  { from: 'ethanol', reagentId: 'cuo_t', to: 'ethanal', equation: 'C₂H₅OH + CuO —(t°)→ CH₃CHO + Cu↓ + H₂O', obsVi: 'CuO đen chuyển thành đồng đỏ, có mùi táo xanh Etanal.', obsEn: 'Black CuO reduces to copper; Ethanal forms.' },
  { from: 'ethanol', reagentId: 'kmno4', to: 'acetic_acid', equation: 'C₂H₅OH + 2[O] —(KMnO₄/H⁺)→ CH₃COOH + H₂O', obsVi: 'Thuốc tím KMnO₄ mất màu, dung dịch có vị chua Axit axetic.', obsEn: 'KMnO₄ decolorizes; oxidized to Acetic acid.' },
  { from: 'ethanal', reagentId: 'tollens', to: 'acetic_acid', equation: 'CH₃CHO + 2[Ag(NH₃)₂]OH → CH₃COONH₄ + 2Ag↓ + 3NH₃ + H₂O', obsVi: 'Phản ứng Tráng Bạc: lớp Ag sáng bóng bám thành bình!', obsEn: 'Silver mirror deposits cleanly on glass!' },
  { from: 'ethanal', reagentId: 'kmno4', to: 'acetic_acid', equation: '5CH₃CHO + 2KMnO₄ + 3H₂SO₄ → 5CH₃COOH + K₂SO₄ + 2MnSO₄ + 3H₂O', obsVi: 'Oxi hóa Anđehit thành Axit axetic.', obsEn: 'Oxidized aldehyde into Acetic acid.' },
  { from: 'acetic_acid', reagentId: 'esterify', to: 'ethyl_acetate', equation: 'CH₃COOH + C₂H₅OH ⇌(H₂SO₄ đ, t°) CH₃COOC₂H₅ + H₂O', obsVi: 'Tỏa hương thơm trái cây ngào ngạt của Este Etyl axetat!', obsEn: 'Sweet fruity aroma of Ethyl Acetate emerges!' },
  { from: 'acetic_acid', reagentId: 'naoh_heat', to: 'sodium_acetate', equation: 'CH₃COOH + NaOH → CH₃COONa + H₂O', obsVi: 'Phản ứng trung hòa tạo muối Natri axetat.', obsEn: 'Neutralization forms Sodium Acetate.' },
  { from: 'ethyl_acetate', reagentId: 'naoh_heat', to: 'sodium_acetate', equation: 'CH₃COOC₂H₅ + NaOH —(t°)→ CH₃COONa + C₂H₅OH', obsVi: 'Phản ứng Xà phòng hóa Este thành muối + ancol!', obsEn: 'Ester saponifies into carboxylate salt + Ethanol!' },
  { from: 'benzene', reagentId: 'br2', to: 'bromobenzene', equation: 'C₆H₆ + Br₂ —(bột Fe, t°)→ C₆H₅Br + HBr↑', obsVi: 'Thế thơm trên vòng Benzen thu Brombenzen.', obsEn: 'Electrophilic substitution yields Bromobenzene.' },
  { from: 'benzene', reagentId: 'hno3', to: 'nitrobenzene', equation: 'C₆H₆ + HNO₃ đ —(H₂SO₄ đ)→ C₆H₅NO₂ + H₂O', obsVi: 'Giọt dầu Nitrobenzen vàng nhạt mùi hạnh nhân chìm xuống đáy.', obsEn: 'Pale yellow oily Nitrobenzene droplets form.' },
];

export const OrganicSynthesisSandbox: React.FC = () => {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [currentId, setCurrentId] = useState<string>('ethene');
  const [history, setHistory] = useState<{ eq: string; obs: string }[]>([]);
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [rot, setRot] = useState<{ rx: number; ry: number }>({ rx: 0.35, ry: 0.4 });
  const [autoSpin, setAutoSpin] = useState<boolean>(true);
  const [flashEffect, setFlashEffect] = useState<OrganicMolecule['effect']>('clear');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });

  const molecule = MOLECULES[currentId] || MOLECULES.ethene;

  const availableReagentIds = useMemo(
    () => new Set(REACTION_GRAPH.filter((r) => r.from === currentId).map((r) => r.reagentId)),
    [currentId]
  );

  const applyReagent = (reagentId: string) => {
    const match = REACTION_GRAPH.find((r) => r.from === currentId && r.reagentId === reagentId);
    if (!match) {
      const rLabel = REAGENTS.find((r) => r.id === reagentId)?.label || reagentId;
      setStatusMsg(
        isEn
          ? `No reaction between ${molecule.formula} and ${rLabel} under these conditions.`
          : `Không xảy ra phản ứng trực tiếp giữa ${molecule.formula} và ${rLabel} ở bước này — hãy chọn tác nhân phù hợp nhóm chức!`
      );
      return;
    }
    const nextMol = MOLECULES[match.to];
    setCurrentId(match.to);
    setFlashEffect(nextMol.effect);
    setStatusMsg(isEn ? match.obsEn : match.obsVi);
    setHistory((prev) => [{ eq: match.equation, obs: isEn ? match.obsEn : match.obsVi }, ...prev].slice(0, 8));
  };

  // Render interactive 3D Ball-and-Stick Molecule
  useEffect(() => {
    let rafId = 0;
    let curRy = rot.ry;

    const draw = () => {
      if (autoSpin && !dragRef.current.active) {
        curRy += 0.012;
      } else {
        curRy = rot.ry;
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.fillStyle = '#070e1c';
          ctx.fillRect(0, 0, w, h);

          // Subtle chemical effect aura
          if (flashEffect === 'silver_mirror') {
            ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
            ctx.lineWidth = 6;
            ctx.strokeRect(10, 10, w - 20, h - 20);
          } else if (flashEffect === 'ester_aroma') {
            ctx.fillStyle = 'rgba(244, 114, 182, 0.08)';
            ctx.fillRect(0, 0, w, h);
          } else if (flashEffect === 'polymer') {
            ctx.fillStyle = 'rgba(167, 139, 250, 0.08)';
            ctx.fillRect(0, 0, w, h);
          }

          const cosX = Math.cos(rot.rx);
          const sinX = Math.sin(rot.rx);
          const cosY = Math.cos(curRy);
          const sinY = Math.sin(curRy);

          const projected = molecule.atoms.map((a, idx) => {
            // Rotate Y then X
            const x1 = a.x * cosY - a.z * sinY;
            const z1 = a.x * sinY + a.z * cosY;
            const y2 = a.y * cosX - z1 * sinX;
            const z2 = a.y * sinX + z1 * cosX;
            const scale = 280 / (4.4 - z2);
            return {
              idx,
              el: a.el,
              sx: w / 2 + x1 * scale,
              sy: h / 2 - y2 * scale,
              z: z2,
              r: ATOM_STYLE[a.el].r * (scale / 70),
            };
          });

          // Draw bonds (painter's order average depth)
          const sortedBonds = [...molecule.bonds].sort((b1, b2) => {
            const z1 = (projected[b1.a].z + projected[b1.b].z) * 0.5;
            const z2 = (projected[b2.a].z + projected[b2.b].z) * 0.5;
            return z1 - z2;
          });

          for (const b of sortedBonds) {
            const pa = projected[b.a];
            const pb = projected[b.b];
            const dx = pb.sx - pa.sx;
            const dy = pb.sy - pa.sy;
            const len = Math.hypot(dx, dy) || 1;
            const nx = (-dy / len) * 4.5;
            const ny = (dx / len) * 4.5;

            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = b.order === 1 ? 4.5 : 2.6;
            const offsets = b.order === 1 ? [0] : b.order === 2 ? [-1, 1] : [-1.4, 0, 1.4];
            for (const off of offsets) {
              ctx.beginPath();
              ctx.moveTo(pa.sx + nx * off, pa.sy + ny * off);
              ctx.lineTo(pb.sx + nx * off, pb.sy + ny * off);
              ctx.stroke();
            }
          }

          // Draw atoms sorted back-to-front
          const sortedAtoms = [...projected].sort((a, b) => a.z - b.z);
          for (const p of sortedAtoms) {
            const st = ATOM_STYLE[p.el];
            const grad = ctx.createRadialGradient(
              p.sx - p.r * 0.3,
              p.sy - p.r * 0.3,
              p.r * 0.12,
              p.sx,
              p.sy,
              p.r
            );
            grad.addColorStop(0, '#ffffff');
            grad.addColorStop(0.35, st.color);
            grad.addColorStop(1, '#0f172a');

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(p.sx, p.sy, p.r, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = p.el === 'H' ? '#0f172a' : '#f8fafc';
            ctx.font = `bold ${Math.max(9, Math.round(p.r * 0.72))}px monospace`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(p.el, p.sx, p.sy);
          }

          ctx.fillStyle = '#cbd5e1';
          ctx.font = 'bold 12px monospace';
          ctx.textAlign = 'left';
          ctx.fillText(`${molecule.formula} · ${molecule.struct2D}`, 14, 24);
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [autoSpin, flashEffect, molecule, rot.rx, rot.ry]);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FlaskConical className="w-5 h-5 text-emerald-500" />
              <span>
                {isEn
                  ? 'Organic Synthesis Pathway & Polymer Sandbox'
                  : 'Phòng Tổng Hợp Hữu Cơ, Nhóm Chức & Polymer Tương Tác'}
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isEn
                ? 'Start from Hydrocarbons and chain real chemical reagents (Hydration, Oxidation, Tollens Silver Mirror, Esterification, Saponification, Polymerization).'
                : 'Chọn chất nền ban đầu rồi thả các tác nhân hóa học để tổng hợp dây chuyền từ Hiđrocacbon → Dẫn xuất Halogen → Ancol → Anđehit → Axit → Este mùi trái cây hoặc Nhựa PE.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(['ethene', 'ethyne', 'ethane', 'benzene'] as const).map((startId) => (
              <button
                key={startId}
                type="button"
                onClick={() => {
                  setCurrentId(startId);
                  setFlashEffect('clear');
                  setStatusMsg('');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                  currentId === startId
                    ? 'bg-emerald-600 border-emerald-400 text-white'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                }`}
              >
                {MOLECULES[startId].formula}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setCurrentId('ethene');
                setHistory([]);
                setFlashEffect('clear');
                setStatusMsg('');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isEn ? 'Reset' : 'Làm lại'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: 3D Molecule + Product Readout */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 p-3 space-y-2">
            <canvas
              ref={canvasRef}
              width={520}
              height={310}
              onMouseDown={(e) => {
                dragRef.current = { active: true, x: e.clientX, y: e.clientY };
                setAutoSpin(false);
              }}
              onMouseMove={(e) => {
                if (!dragRef.current.active) return;
                const dx = e.clientX - dragRef.current.x;
                const dy = e.clientY - dragRef.current.y;
                dragRef.current.x = e.clientX;
                dragRef.current.y = e.clientY;
                setRot((r) => ({ rx: r.rx + dy * 0.01, ry: r.ry + dx * 0.01 }));
              }}
              onMouseUp={() => {
                dragRef.current.active = false;
              }}
              onMouseLeave={() => {
                dragRef.current.active = false;
              }}
              className="w-full h-auto rounded-lg border border-slate-800 cursor-grab block"
            />
            <div className="flex items-center justify-between text-xs text-slate-400 px-1">
              <span>{isEn ? 'Drag to rotate 3D molecule' : 'Kéo chuột để xoay cấu trúc phân tử 3D'}</span>
              <button
                type="button"
                onClick={() => setAutoSpin((s) => !s)}
                className="text-sky-400 font-semibold cursor-pointer"
              >
                {autoSpin ? (isEn ? 'Pause Spin' : 'Dừng xoay') : isEn ? 'Auto Spin' : 'Tự xoay 3D'}
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-base font-extrabold text-slate-900 dark:text-white">
                {isEn ? molecule.nameEn : molecule.nameVi}
              </div>
              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                M = {molecule.molarMass} g/mol
              </span>
            </div>
            <div className="text-slate-500 dark:text-slate-400 font-medium">
              {isEn ? molecule.familyEn : molecule.familyVi} ·{' '}
              <span className="font-mono text-slate-800 dark:text-slate-200">{molecule.struct2D}</span>
            </div>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              {isEn ? molecule.notesEn : molecule.notesVi}
            </p>
            {statusMsg && (
              <div className="mt-2 px-3 py-2 rounded-lg border border-amber-400/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 font-semibold flex items-center gap-2">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>{statusMsg}</span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Reagent Bench + Reaction Logbook */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Beaker className="w-4 h-4 text-sky-500" />
                <span>{isEn ? 'Reagent & Catalyst Bench' : 'Tủ Tác Nhân & Xúc Tác (Bấm để phản ứng)'}</span>
              </span>
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                {availableReagentIds.size} {isEn ? 'valid reactions' : 'phản ứng khả dụng'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {REAGENTS.map((r) => {
                const isValid = availableReagentIds.has(r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => applyReagent(r.id)}
                    className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                      isValid
                        ? `${r.color} ring-1 ring-emerald-400/50 hover:scale-[1.01]`
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 opacity-65 hover:opacity-100'
                    }`}
                  >
                    <div className="font-mono font-bold flex items-center justify-between">
                      <span>{r.label}</span>
                      {isValid && <ArrowRight className="w-3.5 h-3.5" />}
                    </div>
                    <div className="text-[11px] opacity-85 mt-0.5">
                      {isEn ? r.condEn : r.condVi}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
            <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-orange-500" />
              <span>{isEn ? 'Synthesis Chain Logbook' : 'Nhật Ký Chuỗi Phản Ứng Đã Tổng Hợp'}</span>
            </div>
            {history.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isEn
                  ? 'Select a highlighted reagent above to run your first synthesis step!'
                  : 'Bấm vào một tác nhân được đánh dấu sáng ở trên để thực hiện bước tổng hợp đầu tiên!'}
              </p>
            ) : (
              <div className="space-y-2 max-h-52 overflow-y-auto pr-1 text-xs">
                {history.map((h, i) => (
                  <div
                    key={i}
                    className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-2.5 space-y-1"
                  >
                    <div className="font-mono font-bold text-sky-600 dark:text-sky-300">{h.eq}</div>
                    <div className="text-slate-600 dark:text-slate-400">{h.obs}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
