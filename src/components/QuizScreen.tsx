import React, { useState, useEffect } from 'react';
import { Question, StageResult, StudentAnswer, StudentAuth } from '../types';
import {
  CheckCircle2,
  XCircle,
  Clock,
  Award,
  ArrowRight,
  Lightbulb,
  Bookmark,
  Sparkles,
} from 'lucide-react';

interface Props {
  student: StudentAuth;
  questions: Question[];
  onComplete: (result: StageResult) => void;
  onExit: () => void;
}

export const QuizScreen: React.FC<Props> = ({
  student,
  questions,
  onComplete,
  onExit,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptionIndex, setSelectedOptionIndex] = useState<number | null>(null);
  const [isAnswerChecked, setIsAnswerChecked] = useState(false);
  const [answers, setAnswers] = useState<StudentAnswer[]>([]);
  const [timeSpentSeconds, setTimeSpentSeconds] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeSpentSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const currentQuestion = questions[currentIndex];
  const totalQuestions = questions.length;
  const correctCount = answers.filter((a) => a.isCorrect).length;
  const currentScore = Math.round((correctCount / totalQuestions) * 100);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleSelectOption = (index: number) => {
    if (isAnswerChecked) return;
    setSelectedOptionIndex(index);
  };

  const handleConfirmAnswer = () => {
    if (selectedOptionIndex === null || isAnswerChecked) return;

    const isCorrect = selectedOptionIndex === currentQuestion.correctIndex;
    const newAnswer: StudentAnswer = {
      questionId: currentQuestion.id,
      selectedIndex: selectedOptionIndex,
      isCorrect,
      selectedOption: currentQuestion.options[selectedOptionIndex],
      correctOption: currentQuestion.options[currentQuestion.correctIndex],
      regionName: `${currentQuestion.province} ${currentQuestion.name}`,
    };

    setAnswers((prev) => [...prev, newAnswer]);
    setIsAnswerChecked(true);
  };

  const handleNextQuestion = () => {
    if (currentIndex + 1 < totalQuestions) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOptionIndex(null);
      setIsAnswerChecked(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      const finalCorrect = answers.filter((a) => a.isCorrect).length;
      const finalScore = Math.round((finalCorrect / totalQuestions) * 100);
      onComplete({
        stage: 'multiple-choice',
        score: finalScore,
        maxScore: 100,
        correctCount: finalCorrect,
        totalQuestions,
        timeSpentSeconds,
        submittedAt: new Date().toISOString(),
        answers,
      });
    }
  };

  const progressPercentage = ((currentIndex + 1) / totalQuestions) * 100;
  const isCurrentCorrect = selectedOptionIndex === currentQuestion.correctIndex;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-4 sm:p-6 md:p-8">
      {/* Top Bar */}
      <header className="max-w-4xl mx-auto w-full pb-4 border-b border-slate-200 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-base font-extrabold tracking-tight text-slate-900">
              한국지리 탐구
            </span>
            <span className="text-slate-300" aria-hidden="true">/</span>
            <span className="text-sm font-semibold text-sky-700">
              2단계 · 핵심 단서 4지선다 ({totalQuestions}문항)
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs font-semibold text-slate-600">
            <span>{student.studentId} {student.name}</span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="flex items-center gap-1 font-mono-num">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              {formatTime(timeSpentSeconds)}
            </span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="flex items-center gap-1 text-slate-900 font-mono-num font-bold">
              <Award className="w-3.5 h-3.5 text-sky-600" />
              {currentScore} / 100점 ({correctCount}/{totalQuestions})
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 font-mono-num">
            <span>문항 {currentIndex + 1} / {totalQuestions}</span>
            <span>{Math.round(progressPercentage)}%</span>
          </div>
          <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-sky-600 transition-all duration-300 rounded-full"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        </div>
      </header>

      {/* Main Question Card */}
      <main className="max-w-4xl mx-auto w-full flex-1 py-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-8 space-y-6">
          {/* Clean Unboxed Metadata */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900">문항 {currentIndex + 1}</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-slate-700">{currentQuestion.province}</span>
              <span aria-hidden="true">·</span>
              <span>{currentQuestion.theme}</span>
            </div>
            <span className="font-mono-num">100점 환산</span>
          </div>

          {/* Question Title & Clue Box */}
          <div className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
              다음 특징을 모두 만족하는 우리나라의 시·군은 어디일까요?
            </h2>

            <div className="p-4 sm:p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
              <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5 pb-1.5 border-b border-slate-200">
                <Bookmark className="w-3.5 h-3.5 text-sky-600" />
                <span>지역 핵심 특징 단서</span>
              </div>
              <ul className="space-y-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
                {currentQuestion.characteristics.map((clue, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="font-mono-num text-xs font-bold text-sky-700 shrink-0 mt-0.5 w-4">
                      {idx + 1}.
                    </span>
                    <span>{clue}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* 4 Multiple Choice Options */}
          <div className="space-y-3">
            <div className="text-xs font-semibold text-slate-500 flex items-center justify-between">
              <span>아래 보기에서 정답을 선택하세요</span>
              {!isAnswerChecked && selectedOptionIndex !== null && (
                <span className="text-sky-700">선택 완료 · 정답 확인하기를 눌러주세요</span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {currentQuestion.options.map((option, idx) => {
                const isSelected = selectedOptionIndex === idx;
                const isThisTheCorrectAnswer = idx === currentQuestion.correctIndex;

                let buttonStyle =
                  'bg-white border-slate-200 text-slate-800 hover:border-sky-300 hover:bg-sky-50/40';
                let badgeStyle = 'bg-slate-100 text-slate-600';

                if (!isAnswerChecked) {
                  if (isSelected) {
                    buttonStyle =
                      'bg-sky-50 border-sky-600 text-slate-900 ring-2 ring-sky-500/20';
                    badgeStyle = 'bg-sky-600 text-white';
                  }
                } else {
                  if (isThisTheCorrectAnswer) {
                    buttonStyle =
                      'bg-emerald-50 border-emerald-500 text-emerald-900 ring-2 ring-emerald-500/20';
                    badgeStyle = 'bg-emerald-600 text-white';
                  } else if (isSelected && !isThisTheCorrectAnswer) {
                    buttonStyle =
                      'bg-rose-50 border-rose-400 text-rose-900 ring-2 ring-rose-500/20';
                    badgeStyle = 'bg-rose-600 text-white';
                  } else {
                    buttonStyle = 'bg-slate-50 border-slate-200 text-slate-400 opacity-60';
                    badgeStyle = 'bg-slate-200 text-slate-500';
                  }
                }

                return (
                  <button
                    key={idx}
                    id={`btn-option-${idx + 1}`}
                    type="button"
                    onClick={() => handleSelectOption(idx)}
                    disabled={isAnswerChecked}
                    className={`p-3.5 sm:p-4 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer disabled:cursor-default ${buttonStyle}`}
                  >
                    <div className="flex items-center space-x-3">
                      <span
                        className={`w-6 h-6 rounded-lg text-xs font-mono-num font-bold flex items-center justify-center shrink-0 ${badgeStyle}`}
                      >
                        {idx + 1}
                      </span>
                      <span className="font-semibold text-sm sm:text-base">{option}</span>
                    </div>

                    {isAnswerChecked && isThisTheCorrectAnswer && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    )}
                    {isAnswerChecked && isSelected && !isThisTheCorrectAnswer && (
                      <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {!isAnswerChecked && (
            <div className="pt-2 flex justify-end">
              <button
                id="btn-confirm-answer"
                type="button"
                onClick={handleConfirmAnswer}
                disabled={selectedOptionIndex === null}
                className="w-full sm:w-auto px-6 py-3 bg-sky-600 hover:bg-sky-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-semibold text-sm rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
              >
                <span>정답 확인하기</span>
                <CheckCircle2 className="w-4 h-4" />
              </button>
            </div>
          )}

          {isAnswerChecked && (
            <div className="space-y-4 pt-2 animate-fadeIn">
              <div
                className={`p-4 rounded-xl border flex items-center justify-between ${
                  isCurrentCorrect
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                <div className="flex items-center space-x-3">
                  {isCurrentCorrect ? (
                    <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <Sparkles className="w-5 h-5" />
                    </div>
                  ) : (
                    <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                      <XCircle className="w-5 h-5" />
                    </div>
                  )}
                  <div>
                    <h4 className="font-bold text-sm sm:text-base">
                      {isCurrentCorrect ? '정답입니다!' : '오답입니다.'}
                    </h4>
                    <p className="text-xs mt-0.5 opacity-90">
                      정답: <strong>{currentQuestion.options[currentQuestion.correctIndex]}</strong>
                    </p>
                  </div>
                </div>

                <span className="text-xs font-mono-num font-bold">
                  {isCurrentCorrect ? '정답 (+1)' : '오답'}
                </span>
              </div>

              <div className="p-4 sm:p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                  <Lightbulb className="w-4 h-4 text-amber-500" />
                  <span>핵심 지리 개념 해설</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {currentQuestion.explanation}
                </p>

                <div className="pt-2 border-t border-slate-200 text-xs text-slate-700 flex items-start gap-2">
                  <Bookmark className="w-3.5 h-3.5 text-sky-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>핵심 포인트:</strong> {currentQuestion.csatPoint}
                  </span>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  id="btn-next-question"
                  type="button"
                  onClick={handleNextQuestion}
                  className="w-full sm:w-auto px-6 py-3 bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>
                    {currentIndex + 1 < totalQuestions ? '다음 문항으로 이동' : '2단계 결과 저장 및 확인'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-4xl mx-auto w-full pt-4 flex items-center justify-between text-xs text-slate-400">
        <span>한국지리 탐구 · 2단계 4지선다 ({totalQuestions}문항)</span>
        <button
          type="button"
          onClick={() => {
            if (window.confirm('탐구를 중단하고 첫 화면으로 돌아가시겠습니까? 진행 중인 답안은 저장되지 않습니다.')) {
              onExit();
            }
          }}
          className="text-slate-400 hover:text-slate-600 underline cursor-pointer"
        >
          탐구 중단하고 나가기
        </button>
      </footer>
    </div>
  );
};
