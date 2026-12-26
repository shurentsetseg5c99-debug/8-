export type TierId = 't1' | 't2' | 't3' | 't4';
export type LessonId = 'L10' | 'L11' | 'L12' | 'L13' | 'L14' | 'L15' | 'L16';
export type RubricChoice = 'good' | 'mid' | 'low';

export interface TierDefinition {
  id: TierId;
  roman: string;
  name: string;
  desc: string;
}

export interface TheoryQuestion {
  q: string;
  options: string[];
  correct: number;
  explain: string;
}

export interface PracticeTask {
  title: string;
  desc: string;
  steps: string[];
}

export interface LessonDefinition {
  id: LessonId;
  num: string;
  shortTitle: string;
  fullTitle: string;
  unit: string;
  hours: string;
  goal: string;
  noteTitle: string;
  notePoints: { label: string; text: string }[];
  homework: string;
  rubric: string[];
  theoryByTier: Record<TierId, TheoryQuestion[]>;
  practiceByTier: Record<TierId, PracticeTask>;
}

export interface PaintShape {
  tool: 'rect' | 'tri' | 'circle' | 'line' | 'brush' | 'eraser';
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  colorKey: string;
  fill?: boolean;
  points?: { x: number; y: number }[];
}

export interface Lab10State {
  scenario: 'sign' | 'parity' | 'score' | 'temp';
  inputVal: number;
  step: number;
  customRule: string;
}

export interface Lab11State {
  scenario: 'rect' | 'pyth' | 'chairs' | 'discount';
  a: number;
  b: number;
  chairs: number[];
  price: number;
  qty: number;
}

export interface Lab12State {
  side: 'outer' | 'inner';
  orientation: 'landscape' | 'portrait';
  cols: 1 | 2 | 3;
  panels: {
    p1: string;
    p2: string;
    p3: string;
    p4: string;
    p5: string;
    p6: string;
  };
}

export interface Lab13Block {
  text: string;
  style: 'h1' | 'h2' | 'normal' | 'quote';
}

export interface Lab13State {
  preset: 'academic' | 'bold' | 'green';
  spacing: '1.15' | '1.5';
  saveType: 'dotx' | 'docx';
  fileName: string;
  savedTemplates: string[];
  blocks: Lab13Block[];
}

export interface Lab14State {
  coverStyle: 'band' | 'frame';
  title: string;
  author: string;
  watermark: string;
  wmSemi: boolean;
  borderStyle: 'double' | 'solid' | 'none';
  pageBg: 'paper' | 'cream' | 'blue';
  showSmartArt: boolean;
}

export interface Lab15State {
  targetIdx: number;
  latex: string;
}

export interface Lab16State {
  tool: 'rect' | 'tri' | 'circle' | 'line' | 'brush' | 'eraser';
  colorKey: string;
  fillShapes: boolean;
  shapes: PaintShape[];
}

export interface StudentWorkspaceState {
  studentName: string;
  className: string;
  activeLessonId: LessonId;
  activeTier: TierId;
  theoryAnswers: Record<string, number>;
  theoryChecked: Record<string, boolean>;
  practiceChecklists: Record<string, boolean>;
  selfAssessments: Record<string, RubricChoice>;
  reflections: Record<string, string>;
  submittedLessons: Record<string, { score: number; submittedAt: string }>;
  lab10: Lab10State;
  lab11: Lab11State;
  lab12: Lab12State;
  lab13: Lab13State;
  lab14: Lab14State;
  lab15: Lab15State;
  lab16: Lab16State;
}

export interface AnswerDetail {
  questionIndex: number;
  question: string;
  selectedOption: string;
  correctOption: string;
  isCorrect: boolean;
}

export interface RubricDetail {
  criterion: string;
  choice: string;
}

export interface SubmissionRecord {
  id: string;
  studentKey: string;
  studentName: string;
  className: string;
  lessonId: LessonId;
  lessonNum: string;
  lessonTitle: string;
  tierId: TierId;
  tierLabel: string;
  theoryScore: number;
  theoryMax: number;
  theoryCorrect: number;
  theoryTotal: number;
  practiceScore: number;
  practiceMax: number;
  practiceDone: number;
  practiceTotal: number;
  selfScore: number;
  selfMax: number;
  totalScore: number;
  teacherScore: number | null;
  teacherComment: string;
  reflection: string;
  labSummary: string;
  labLatex: string;
  answers: AnswerDetail[];
  checkedSteps: string[];
  rubricDetails: RubricDetail[];
  submittedAt: string;
  updatedAt: string;
}
