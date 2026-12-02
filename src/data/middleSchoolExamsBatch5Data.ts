import { ExamPaper } from '../types';
import { buildMiddleSchoolMathAndPhysicsExams } from './middleSchoolExamsBatch5MathPhysics';
import { buildMiddleSchoolChemBioCSExams } from './middleSchoolExamsBatch5ChemBioCS';

// 450 Middle School (THCS Khối 6, 7, 8) Exams:
// 5 subjects (Toán, Vật lí, Hóa học, Sinh học, Tin học) × 90 exams each
// Each subject: 3 grades (Lớp 6, Lớp 7, Lớp 8) × 30 exams = 90 exams
// Each grade: 15 Giữa kì + 15 Cuối kì = 30 exams
export const MIDDLE_SCHOOL_EXAMS_BATCH_5: ExamPaper[] = [
  ...buildMiddleSchoolMathAndPhysicsExams(),
  ...buildMiddleSchoolChemBioCSExams()
];
