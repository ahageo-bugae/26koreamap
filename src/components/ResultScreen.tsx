import React, { useState } from 'react';
import { EvaluationStage, OxQuestion, Question, StageResult, StudentAuth } from '../types';
import {
  Trophy,
  Clock,
  CheckCircle2,
  RotateCcw,
  Lock,
  BookOpen,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  MapPin,
} from 'lucide-react';

interface Props {
  student: StudentAuth;
  stageResult: StageResult;
  questions: Question[];
  oxQuestions: OxQuestion[];
  onRetryStage: (stage: EvaluationStage) => void;
  onStartNextStage: (stage: EvaluationStage) => void;
  onBackToHub: () => void;
  onOpenTeacherMode: () => void;
}

const STAGE_META: Record<
  EvaluationStage,
  { step: string; title: string; unit: string }
> = {
  'ox-survival': {
    step: '1단계',
    title: 'O/X 골든벨 서바이벌',
    unit: '점',
  },
  'multiple-choice': {
    step: '2단계',
    title: '핵심 단서 4지선다',
    unit: '점',
  },
  'map-pin': {
    step: '3단계',
    title: '대한민국 지도 위치 찾기',
    unit: ' P',
  },
};

export const ResultScreen: React.FC<Props> = ({
  student,
  stageResult,
  questions,
  oxQuestions,
  onRetryStage,
  onStartNextStage,
  onBackToHub,
  onOpenTeacherMode,
}) => {
  const [filter, setFilter] = useState<'all' | 'correct' | 'wrong'>('all');
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});

  const meta = STAGE_META[stageResult.stage];

  const toggleExpand = (id: number) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}분 ${s}초`;
  };

  const getRemark = () => {
    if (stageResult.stage === 'ox-survival') {
      if (stageResult.achievedGoldenBell) {
        return {
          title: '골든벨 달성! 전 라운드 생존',
          message: '20라운드 O/X 명제를 모두 정확히 판별하며 완벽하게 골든벨을 울렸습니다.',
        };
      }
      if ((stageResult.survivedRounds || 0) >= 12) {
        return {
          title: `우수 생존 (${stageResult.survivedRounds}라운드 생존)`,
          message: '주요 시·군의 지형과 산업 개념을 탄탄하게 이해하고 있습니다.',
        };
      }
      return {
        title: `서바이벌 도전 완료 (${stageResult.survivedRounds || 0}라운드 생존)`,
        message: '아래 해설을 통해 헷갈린 개념을 점검한 뒤 다시 골든벨에 도전해 보세요.',
      };
    }

    if (stageResult.stage === 'map-pin') {
      const pct = (stageResult.score / stageResult.maxScore) * 100;
      if (pct >= 80) {
        return {
          title: '대한민국 지도 마스터',
          message: `평균 오차 거리 ${stageResult.averageDistanceKm ?? 0} km로 전국 시·군·구청의 위치를 매우 정밀하게 파악하고 있습니다.`,
        };
      }
      if (pct >= 55) {
        return {
          title: '우수한 공간 감각',
          message: `평균 오차 거리 ${stageResult.averageDistanceKm ?? 0} km입니다. 도별 세부 위치 감각을 조금 더 다듬으면 최고 등급에 도달할 수 있습니다.`,
        };
      }
      return {
        title: '지도 공간 감각 연습 권장',
        message: '각 시·군의 도 경계와 인접 지역 관계를 확인하며 다시 위치 찾기에 도전해 보세요.',
      };
    }

    if (stageResult.score >= 90) {
      return {
        title: '최상위 지리 탐구 역량',
        message: '우리나라 시·군의 지형·기후·산업 특징을 정확하게 분석하고 있습니다.',
      };
    }
    if (stageResult.score >= 70) {
      return {
        title: '우수한 탐구 성과',
        message: '핵심 개념이 잘 잡혀 있으며, 오답 문항 해설을 복습하면 만점에 가까워집니다.',
      };
    }
    return {
      title: '기초 개념 복습 필요',
      message: '아래 오답 노트를 통해 각 시·군별 핵심 단서와 지리 개념을 다시 정리해 보세요.',
    };
  };

  const remark = getRemark();

  const filteredAnswers = stageResult.answers.filter((ans) => {
    if (filter === 'correct') return ans.isCorrect;
    if (filter === 'wrong') return !ans.isCorrect;
    return true;
  });

  const nextStages = (['ox-survival', 'multiple-choice', 'map-pin'] as EvaluationStage[]).filter(
    (s) => s !== stageResult.stage
  );

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 md:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Top Summary Card */}
        <header className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 text-center space-y-5">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-sky-50 text-sky-600 mx-auto">
            {stageResult.stage === 'map-pin' ? (
              <MapPin className="w-7 h-7 text-emerald-600" />
            ) : (
              <Trophy className="w-7 h-7 text-amber-500" />
            )}
          </div>

          <div className="space-y-1">
            <div className="text-xs font-semibold text-sky-700">
              한국지리 탐구 · {meta.step} {meta.title} 완료
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              탐구 결과 요약
            </h1>
            <p className="text-sm text-slate-600">
              참여 학생: <strong className="text-slate-900">{student.studentId} {student.name}</strong>
            </p>
          </div>

          {/* Score Box */}
          <div className="max-w-sm mx-auto p-5 bg-slate-50 border border-slate-200 rounded-2xl">
            <div className="text-xs font-semibold text-slate-500">획득 점수</div>
            <div className="text-4xl sm:text-5xl font-black font-mono-num text-sky-700 tracking-tight my-1">
              {stageResult.score.toLocaleString()}
              <span className="text-lg font-bold text-slate-400">
                {' '}
                / {stageResult.maxScore.toLocaleString()}
                {meta.unit}
              </span>
            </div>
            <div className="text-xs text-slate-600 font-medium">
              {stageResult.stage === 'ox-survival' && (
                <>
                  {stageResult.totalQuestions}라운드 중{' '}
                  <strong className="text-emerald-700">{stageResult.survivedRounds}라운드 생존</strong>
                </>
              )}
              {stageResult.stage === 'multiple-choice' && (
                <>
                  {stageResult.totalQuestions}문항 중{' '}
                  <strong className="text-emerald-700">{stageResult.correctCount}문항 정답</strong> (정답률{' '}
                  {Math.round((stageResult.correctCount / stageResult.totalQuestions) * 100)}%)
                </>
              )}
              {stageResult.stage === 'map-pin' && (
                <>
                  평균 오차 거리{' '}
                  <strong className="text-emerald-700 font-mono-num">
                    {stageResult.averageDistanceKm ?? 0} km
                  </strong>{' '}
                  · 50km 이내 {stageResult.correctCount}/{stageResult.totalQuestions}문항
                </>
              )}
            </div>
          </div>

          <div className="max-w-md mx-auto space-y-1">
            <div className="text-sm font-bold text-slate-900">{remark.title}</div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{remark.message}</p>
          </div>

          {/* Metrics Row */}
          <div className="pt-5 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 gap-3 text-left">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70">
              <div className="text-xs text-slate-500 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> 소요 시간
              </div>
              <div className="text-sm font-bold font-mono-num text-slate-800 mt-0.5">
                {formatTime(stageResult.timeSpentSeconds)}
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70">
              <div className="text-xs text-slate-500 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                {stageResult.stage === 'map-pin' ? '최소 오차 거리' : '정답 / 오답'}
              </div>
              <div className="text-sm font-bold font-mono-num text-slate-800 mt-0.5">
                {stageResult.stage === 'map-pin'
                  ? `${stageResult.bestDistanceKm ?? 0} km`
                  : `${stageResult.correctCount} / ${stageResult.totalQuestions}`}
              </div>
            </div>

            <div className="col-span-2 sm:col-span-1 p-3 bg-emerald-50 rounded-xl border border-emerald-200/70">
              <div className="text-xs text-emerald-700 font-medium">기록 상태</div>
              <div className="text-xs font-bold text-emerald-900 mt-1">
                교사 관리 시스템 저장 완료
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => onRetryStage(stageResult.stage)}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>현재 단계 다시 풀기</span>
            </button>

            {nextStages.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => onStartNextStage(st)}
                className="px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <span>{STAGE_META[st].step} 도전하기</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ))}

            <button
              type="button"
              onClick={onBackToHub}
              className="px-4 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold rounded-xl cursor-pointer"
            >
              처음으로
            </button>

            <button
              type="button"
              onClick={onOpenTeacherMode}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-900 text-white text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>교사 관리</span>
            </button>
          </div>
        </header>

        {/* Detailed Question Review */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-sky-600" />
                문항별 기록 및 해설 복습
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                응시한 문항을 클릭하여 상세 해설과 지역 특징을 확인하세요.
              </p>
            </div>

            <div className="inline-flex p-1 bg-slate-100 rounded-xl text-xs font-medium">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  filter === 'all' ? 'bg-white text-slate-900 font-bold shadow-xs' : 'text-slate-600'
                }`}
              >
                전체 ({stageResult.answers.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter('correct')}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  filter === 'correct' ? 'bg-white text-emerald-700 font-bold shadow-xs' : 'text-slate-600'
                }`}
              >
                {stageResult.stage === 'map-pin' ? '50km 이내' : '정답'} (
                {stageResult.answers.filter((a) => a.isCorrect).length})
              </button>
              <button
                type="button"
                onClick={() => setFilter('wrong')}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  filter === 'wrong' ? 'bg-white text-rose-700 font-bold shadow-xs' : 'text-slate-600'
                }`}
              >
                {stageResult.stage === 'map-pin' ? '50km 초과' : '오답'} (
                {stageResult.answers.filter((a) => !a.isCorrect).length})
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {filteredAnswers.length === 0 ? (
              <div className="text-center py-10 text-slate-400 text-sm">
                해당 조건의 문항이 없습니다.
              </div>
            ) : (
              filteredAnswers.map((ans, idx) => {
                const isExpanded = expandedIds[ans.questionId] ?? false;

                if (stageResult.stage === 'ox-survival') {
                  const ox = oxQuestions.find((item) => item.id === ans.questionId);
                  if (!ox) return null;
                  return (
                    <div
                      key={`${ans.questionId}-${idx}`}
                      className={`rounded-xl border ${
                        ans.isCorrect ? 'border-emerald-200 bg-emerald-50/20' : 'border-rose-200 bg-rose-50/20'
                      }`}
                    >
                      <div
                        onClick={() => toggleExpand(ans.questionId)}
                        className="p-4 flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="space-y-1">
                          <div className="text-xs text-slate-500">
                            ROUND {ox.round} · {ox.regionLabel}
                          </div>
                          <div className="text-sm font-bold text-slate-900">{ox.statement}</div>
                          <div className="text-xs text-slate-600">
                            내 선택: <strong>{ans.selectedOption}</strong> · 정답: <strong>{ans.correctOption}</strong>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`text-xs font-bold ${
                              ans.isCorrect ? 'text-emerald-700' : 'text-rose-700'
                            }`}
                          >
                            {ans.isCorrect ? '생존 (+5점)' : '탈락'}
                          </span>
                          {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                        </div>
                      </div>
                      {isExpanded && (
                        <div className="px-4 pb-4 pt-2 border-t border-slate-200/70 bg-white rounded-b-xl text-xs sm:text-sm text-slate-700">
                          {ox.explanation}
                        </div>
                      )}
                    </div>
                  );
                }

                if (stageResult.stage === 'map-pin') {
                  const q = questions.find((item) => item.id === ans.questionId);
                  return (
                    <div
                      key={`${ans.questionId}-${idx}`}
                      className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="text-xs text-slate-500">
                          문항 {idx + 1} · {ans.officeName || q?.officeName}
                        </div>
                        <div className="text-sm font-bold text-slate-900">
                          {ans.regionName || `${q?.province} ${q?.name}`}
                        </div>
                        <div className="text-xs text-slate-600 font-mono-num">
                          오차 거리: <strong>{(ans.distanceKm ?? 0).toFixed(1)} km</strong>
                        </div>
                      </div>
                      <div className="text-right font-mono-num">
                        <div className="text-sm font-black text-emerald-700">
                          +{ans.pointsEarned ?? 0} P
                        </div>
                        <div className="text-[11px] text-slate-400">/ 100 P</div>
                      </div>
                    </div>
                  );
                }

                const q = questions.find((item) => item.id === ans.questionId);
                if (!q) return null;

                return (
                  <div
                    key={q.id}
                    className={`rounded-xl border ${
                      ans.isCorrect ? 'border-emerald-200 bg-emerald-50/20' : 'border-rose-200 bg-rose-50/20'
                    }`}
                  >
                    <div
                      onClick={() => toggleExpand(q.id)}
                      className="p-4 flex items-center justify-between cursor-pointer"
                    >
                      <div className="space-y-1">
                        <div className="text-xs text-slate-500">
                          문항 {q.id} · {q.province} · {q.theme}
                        </div>
                        <div className="text-sm font-bold text-slate-900">
                          정답: {q.options[q.correctIndex]}
                          {!ans.isCorrect && (
                            <span className="text-xs font-medium text-rose-600 ml-2">
                              (내 답안: {ans.selectedOption})
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-xs font-bold ${
                            ans.isCorrect ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {ans.isCorrect ? '정답' : '오답'}
                        </span>
                        {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="p-4 border-t border-slate-200/60 bg-white rounded-b-xl space-y-3 text-xs sm:text-sm">
                        <ul className="space-y-1 text-slate-600 list-disc list-inside">
                          {q.characteristics.map((clue, cIdx) => (
                            <li key={cIdx}>{clue}</li>
                          ))}
                        </ul>
                        <p className="text-slate-700 leading-relaxed">{q.explanation}</p>
                        <div className="text-xs text-sky-800 font-semibold">
                          핵심 포인트: {q.csatPoint}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
