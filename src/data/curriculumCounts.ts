// Lightweight precomputed counts so shell views (VisitorLandingPage, ClassroomOverview, Header/Footer, AuthModal)
// never force bundling 3+ MB of curriculum & exam data arrays into the initial entry chunk.
export const CURRICULUM_COUNTS = {
  totalExams: 2200,
  chuyenExams: 875,
  standardExams: 1325,
  middleSchoolExams: 450,
  mathLectures: 260,
  physicsLessons: 261,
  chemistryLessons: 223,
  biologyLessons: 166,
  csLessons: 22,
  defaultMathLectureId: 'math-9-1',
  defaultPhysicsLessonId: 'phys-9-mech-heat',
  defaultChemistryLessonId: 'chem-9-1',
  defaultBiologyLessonId: 'bio-9-1',
  get totalLessons() {
    return (
      this.mathLectures +
      this.physicsLessons +
      this.chemistryLessons +
      this.biologyLessons +
      this.csLessons
    );
  }
} as const;
