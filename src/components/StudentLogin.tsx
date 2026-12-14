import React, { useState } from 'react';
import { EvaluationStage, StudentAuth } from '../types';
import {
  MapPin,
  GraduationCap,
  Lock,
  ArrowRight,
  Shield,
  Trophy,
  ListChecks,
  Compass,
  CheckCircle2,
} from 'lucide-react';

interface Props {
  initialStudent?: StudentAuth | null;
  initialStage?: EvaluationStage;
  onStart: (auth: StudentAuth, stage: EvaluationStage) => void;
  onOpenTeacherMode: () => void;
}

const STAGES: Array<{
  id: EvaluationStage;
  step: string;
  title: string;
  meta: string;
  description: string;
  icon: 'trophy' | 'list' | 'map';
}> = [
  {
    id: 'ox-survival',
    step: '1단계',
    title: 'O/X 골든벨 서바이벌',
    meta: '20라운드 · 서바이벌 생존 방식 · 100점 만점',
    description: '지리 명제의 진위를 O·X로 판단하며 끝까지 생존해 골든벨에 도전합니다.',
    icon: 'trophy',
  },
  {
    id: 'multiple-choice',
    step: '2단계',
    title: '핵심 단서 4지선다',
    meta: '30문항 · 지역 단서 추론 · 100점 환산',
    description: '지역명이 가려진 지형·기후·산업 단서를 읽고 알맞은 시·군을 선택합니다.',
    icon: 'list',
  },
  {
    id: 'map-pin',
    step: '3단계',
    title: '대한민국 지도 위치 찾기',
    meta: '20문항 · 시·군·구청 기준 거리별 포인트 · 2,000 P',
    description: '대한민국 지도 위에 해당 시·군·구청 위치를 직접 찍고 오차 거리에 따라 포인트를 얻습니다.',
    icon: 'map',
  },
];

export const StudentLogin: React.FC<Props> = ({
  initialStudent,
  initialStage = 'ox-survival',
  onStart,
  onOpenTeacherMode,
}) => {
  const [studentId, setStudentId] = useState(initialStudent?.studentId || '');
  const [name, setName] = useState(initialStudent?.name || '');
  const [password, setPassword] = useState(initialStudent?.password || '');
  const [selectedStage, setSelectedStage] = useState<EvaluationStage>(initialStage);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId.trim()) {
      setError('학번을 입력해주세요. (예: 20315)');
      return;
    }
    if (!name.trim()) {
      setError('이름을 입력해주세요.');
      return;
    }
    if (!password.trim()) {
      setError('기록 보호용 비밀번호를 입력해주세요. (4자리 이상 권장)');
      return;
    }

    setError('');
    onStart(
      {
        studentId: studentId.trim(),
        name: name.trim(),
        password: password.trim(),
      },
      selectedStage
    );
  };

  const activeStageInfo = STAGES.find((s) => s.id === selectedStage)!;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-4 md:p-8">
      {/* Top 3-Zone Header */}
      <header className="max-w-5xl mx-auto w-full flex items-center justify-between gap-8 py-4 border-b border-slate-200">
        <span className="text-lg md:text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 flex items-center gap-2">
          <MapPin className="w-5 h-5 text-sky-600" />
          한국지리 탐구
        </span>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          {STAGES.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setSelectedStage(st.id)}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedStage === st.id
                  ? 'text-sky-700 font-bold underline underline-offset-4'
                  : 'hover:text-slate-900'
              }`}
            >
              {st.step} {st.title.split(' ')[0]}
            </button>
          ))}
        </nav>

        <button
          id="btn-teacher-mode-header"
          type="button"
          onClick={onOpenTeacherMode}
          className="flex items-center gap-2 px-4 py-2 text-xs md:text-sm font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Lock className="w-4 h-4 text-slate-500" />
          <span>교사 관리 모드</span>
        </button>
      </header>

      {/* Main Content Area */}
      <main className="max-w-5xl mx-auto w-full my-auto py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: 3-Stage Exploration Guide */}
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-sky-700">
              한국지리 탐구 · 3단계 시·군 탐색 프로그램
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight leading-snug text-balance">
              대한민국 시·군을 3단계 탐구 방법으로 정복하세요
            </h1>
            <p className="text-slate-600 text-sm md:text-base leading-relaxed">
              O/X 골든벨 서바이벌, 핵심 단서 4지선다 30문항, 지도 위 시·군·구청 위치 찾기 20문항까지 단계별 탐구를 진행하고 결과를 기록할 수 있습니다.
            </p>
          </div>

          {/* Interactive Stage Selection Cards */}
          <div className="space-y-3">
            <div className="text-xs font-bold text-slate-500">
              탐구 단계 선택 (원하는 단계를 클릭해 시작할 수 있습니다)
            </div>

            {STAGES.map((stage) => {
              const isSelected = selectedStage === stage.id;
              return (
                <button
                  key={stage.id}
                  id={`btn-select-stage-${stage.id}`}
                  type="button"
                  onClick={() => setSelectedStage(stage.id)}
                  className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer flex items-start gap-4 ${
                    isSelected
                      ? 'bg-white border-sky-600 ring-2 ring-sky-500/15'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                      isSelected ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {stage.icon === 'trophy' && <Trophy className="w-5 h-5" />}
                    {stage.icon === 'list' && <ListChecks className="w-5 h-5" />}
                    {stage.icon === 'map' && <Compass className="w-5 h-5" />}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-bold text-sm sm:text-base text-slate-900">
                        {stage.step}. {stage.title}
                      </div>
                      {isSelected && (
                        <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0" />
                      )}
                    </div>
                    <div className="text-xs font-medium text-sky-700 font-mono-num">
                      {stage.meta}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {stage.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Student Info Input Form */}
        <div className="lg:col-span-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-7 space-y-5">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-sky-600" />
                학생 정보 입력
              </h2>
              <p className="text-xs text-slate-500">
                탐구 기록 저장을 위해 학번과 이름을 정확히 입력하세요.
              </p>
            </div>

            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  학번 <span className="text-rose-500">*</span>
                </label>
                <input
                  id="input-student-id"
                  type="text"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="예: 20315 (2학년 3반 15번)"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
                  autoComplete="off"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  이름 <span className="text-rose-500">*</span>
                </label>
                <input
                  id="input-student-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="예: 김지리"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
                  autoComplete="off"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  비밀번호 <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="input-student-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="탐구 기록 보호용 비밀번호"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
                  />
                  <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none text-slate-400">
                    <Shield className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  동일한 학번·비밀번호로 1·2·3단계 기록이 통합 저장됩니다.
                </p>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700">
                선택한 단계: <strong className="text-sky-700">{activeStageInfo.step} · {activeStageInfo.title}</strong>
              </div>

              <button
                id="btn-start-quiz"
                type="submit"
                className="w-full py-3 px-4 bg-sky-600 hover:bg-sky-700 active:bg-sky-800 text-white font-semibold text-sm rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{activeStageInfo.step} 탐구 시작하기</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-5xl mx-auto w-full py-4 text-center text-xs text-slate-400 border-t border-slate-200 mt-4">
        한국지리 탐구 · 대한민국 시·군 3단계 탐구 학습 시스템
      </footer>
    </div>
  );
};
