export type EvaluationStage = 'ox-survival' | 'multiple-choice' | 'map-pin';

export interface Question {
  id: number;
  province: string; // 예: 강원특별자치도, 충청북도, 경상북도, 전북특별자치도, 전남광주통합특별시 등
  name: string; // 시·군 명칭
  officeName: string; // 시·군·구청 명칭 (예: 철원군청)
  lat: number; // 시·군·구청 위도
  lng: number; // 시·군·구청 경도
  theme: string; // 핵심 주제 태그
  characteristics: string[]; // 3~4개의 대표적 특징 서술 (정답 지역명 미포함)
  options: string[]; // 4지 선다 목록
  correctIndex: number; // 0, 1, 2, 3 중 정답 인덱스
  explanation: string; // 정답 상세 해설
  csatPoint: string; // 한국지리 핵심 출제 포인트
}

export interface OxQuestion {
  id: number;
  round: number;
  regionLabel: string; // 해설용 지역명
  province: string;
  statement: string; // O/X 진위 문장
  isTrue: boolean; // 정답 (true = O, false = X)
  explanation: string;
  keyPoint: string;
}

export interface StudentAuth {
  studentId: string; // 학번 (예: 20315)
  name: string; // 이름 (예: 홍길동)
  password: string; // 비밀번호
}

export interface StudentAnswer {
  questionId: number;
  selectedIndex: number; // O/X에서는 0=O, 1=X / 지도에서는 0
  isCorrect: boolean;
  selectedOption: string;
  correctOption: string;
  // 3단계 지도 전용 필드
  clickedLat?: number;
  clickedLng?: number;
  targetLat?: number;
  targetLng?: number;
  distanceKm?: number;
  pointsEarned?: number;
  regionName?: string;
  officeName?: string;
}

export interface StageResult {
  stage: EvaluationStage;
  score: number; // 1단계: 100점 만점, 2단계: 100점 만점(30문항 환산), 3단계: 2000P 만점
  maxScore: number;
  correctCount: number;
  totalQuestions: number;
  timeSpentSeconds: number;
  submittedAt: string;
  answers: StudentAnswer[];
  // 1단계 골든벨 서바이벌 전용
  survivedRounds?: number;
  achievedGoldenBell?: boolean;
  eliminatedAtRound?: number;
  // 3단계 지도 위치 평가 전용
  averageDistanceKm?: number;
  bestDistanceKm?: number;
}

export interface Submission {
  id: string;
  studentId: string;
  studentName: string;
  stage?: EvaluationStage;
  score: number;
  maxScore?: number;
  correctCount: number;
  totalQuestions: number;
  timeSpentSeconds: number;
  submittedAt: string;
  answers: StudentAnswer[];
  stages?: Partial<Record<EvaluationStage, StageResult>>;
}

export type ScreenMode =
  | 'student-login'
  | 'stage-1'
  | 'stage-2'
  | 'stage-3'
  | 'result'
  | 'teacher';
