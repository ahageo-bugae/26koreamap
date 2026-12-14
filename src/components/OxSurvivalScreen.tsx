import React, { useState, useEffect } from 'react';
import { OxQuestion, StageResult, StudentAnswer, StudentAuth } from '../types';
import {
  Clock,
  Award,
  ArrowRight,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Trophy,
  Lightbulb,
  BookOpen,
} from 'lucide-react';

interface Props {
  student: StudentAuth;
  questions: OxQuestion[];
  onComplete: (result: StageResult) => void;
  onExit: () => void;
}

export const OxSurvivalScreen: React.FC<Props> = ({
  student,
  questions,
  onComplete,
  onExit,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<'O' | 'X' | null>(null);
  const [isChecked, setIsChecked] = useState(false);
  const [isEliminated, setIsEliminated] = useState(false);
  const [isPracticeContinue, setIsPracticeContinue] = useState(false);
  const [survivedRounds, setSurvivedRounds] = useState(0);
  const [eliminatedRound, setEliminatedRound] = useState<number | undefined>(undefined);
  const [answers, setAnswers] = useState<StudentAnswer[]>([]);
  const [timeSpentSeconds, setTimeSpentSeconds] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeSpentSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const currentQuestion = questions[currentIndex];
  const totalRounds = questions.length;
  const recordedScore = survivedRounds * 5;

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleSelect = (choice: 'O' | 'X') => {
    if (isChecked) return;
    setSelectedChoice(choice);
    setIsChecked(true);

    const chosenBool = choice === 'O';
    const isCorrect = chosenBool === currentQuestion.isTrue;

    const newAnswer: StudentAnswer = {
      questionId: currentQuestion.id,
      selectedIndex: chosenBool ? 0 : 1,
      isCorrect,
      selectedOption: choice,
      correctOption: currentQuestion.isTrue ? 'O' : 'X',
      regionName: currentQuestion.regionLabel,
    };

    const nextAnswers = [...answers, newAnswer];
    setAnswers(nextAnswers);

    if (!isPracticeContinue) {
      if (isCorrect) {
        setSurvivedRounds((prev) => prev + 1);
      } else {
        setIsEliminated(true);
        setEliminatedRound(currentQuestion.round);
      }
    }
  };

  const handleFinishAndSave = (finalSurvived = survivedRounds, finalAnswers = answers) => {
    const achievedGoldenBell = finalSurvived === totalRounds && !eliminatedRound;
    onComplete({
      stage: 'ox-survival',
      score: finalSurvived * 5,
      maxScore: totalRounds * 5,
      correctCount: finalSurvived,
      totalQuestions: totalRounds,
      timeSpentSeconds,
      submittedAt: new Date().toISOString(),
      answers: finalAnswers,
      survivedRounds: finalSurvived,
      achievedGoldenBell,
      eliminatedAtRound: eliminatedRound,
    });
  };

  const handleNextRound = () => {
    if (currentIndex + 1 < totalRounds) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedChoice(null);
      setIsChecked(false);
    } else {
      handleFinishAndSave();
    }
  };

  const handleRestartSurvival = () => {
    setCurrentIndex(0);
    setSelectedChoice(null);
    setIsChecked(false);
    setIsEliminated(false);
    setIsPracticeContinue(false);
    setSurvivedRounds(0);
    setEliminatedRound(undefined);
    setAnswers([]);
    setTimeSpentSeconds(0);
  };

  const handleContinuePractice = () => {
    setIsPracticeContinue(true);
    setIsEliminated(false);
    if (currentIndex + 1 < totalRounds) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedChoice(null);
      setIsChecked(false);
    } else {
      handleFinishAndSave();
    }
  };

  const isCurrentCorrect =
    selectedChoice !== null && (selectedChoice === 'O') === currentQuestion.isTrue;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-4 sm:p-6 md:p-8">
      {/* Top Bar */}
      <header className="max-w-4xl mx-auto w-full flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <span className="text-base font-extrabold tracking-tight text-slate-900">
            한국지리 탐구
          </span>
          <span className="text-slate-300" aria-hidden="true">/</span>
          <span className="text-sm font-semibold text-sky-700">
            1단계 · O/X 골든벨 서바이벌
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
            <Award className="w-3.5 h-3.5 text-amber-500" />
            {recordedScore} / 100점
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto w-full flex-1 py-6 space-y-6">
        {/* Golden Bell Survival Ladder */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="font-bold text-slate-800 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" />
              <span>골든벨 생존 현황</span>
              {isPracticeContinue && (
                <span className="text-slate-500 font-medium">
                  · 연습 이어풀기 중 (기록 점수: {recordedScore}점 고정)
                </span>
              )}
            </div>
            <div className="font-mono-num font-semibold text-slate-600">
              라운드 {currentIndex + 1} / {totalRounds} · 생존 {survivedRounds}라운드
            </div>
          </div>

          <div className="grid grid-cols-10 sm:grid-cols-20 gap-1.5">
            {questions.map((q, idx) => {
              const ans = answers[idx];
              const isCurrent = idx === currentIndex;
              let cellStyle = 'bg-slate-100 text-slate-400 border-slate-200';
              if (ans) {
                cellStyle = ans.isCorrect
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-rose-600 text-white border-rose-600';
              } else if (isCurrent) {
                cellStyle = 'bg-sky-600 text-white border-sky-600 ring-2 ring-sky-500/25';
              }
              return (
                <div
                  key={q.id}
                  className={`h-7 rounded-md border text-[11px] font-mono-num font-bold flex items-center justify-center transition-colors ${cellStyle}`}
                >
                  {q.round}
                </div>
              );
            })}
          </div>
        </div>

        {/* Question Card */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900">ROUND {currentQuestion.round}</span>
              <span aria-hidden="true">·</span>
              <span>{currentQuestion.province}</span>
              <span aria-hidden="true">·</span>
              <span>한 번이라도 틀리면 서바이벌 종료</span>
            </div>
            <span className="font-mono-num font-semibold text-slate-600">배점 5점</span>
          </div>

          <div className="py-2">
            <h2 className="text-lg sm:text-2xl font-bold text-slate-900 leading-relaxed">
              {currentQuestion.statement}
            </h2>
          </div>

          {/* O / X Choice Buttons */}
          <div className="grid grid-cols-2 gap-4">
            {(['O', 'X'] as const).map((choice) => {
              const isChosen = selectedChoice === choice;
              const isTrueBtn = choice === 'O';
              const isCorrectOption = isTrueBtn === currentQuestion.isTrue;

              let btnClass =
                'bg-slate-50 border-slate-200 text-slate-800 hover:bg-white hover:border-slate-400';

              if (isChecked) {
                if (isCorrectOption) {
                  btnClass = 'bg-emerald-50 border-emerald-500 text-emerald-900 ring-2 ring-emerald-500/20';
                } else if (isChosen && !isCorrectOption) {
                  btnClass = 'bg-rose-50 border-rose-500 text-rose-900 ring-2 ring-rose-500/20';
                } else {
                  btnClass = 'bg-slate-50 border-slate-200 text-slate-400 opacity-60';
                }
              }

              return (
                <button
                  key={choice}
                  id={`btn-ox-${choice}`}
                  type="button"
                  disabled={isChecked}
                  onClick={() => handleSelect(choice)}
                  className={`min-h-[120px] rounded-xl border-2 p-6 flex flex-col items-center justify-center gap-2 transition-all cursor-pointer disabled:cursor-default ${btnClass}`}
                >
                  <span
                    className={`text-4xl sm:text-5xl font-black leading-none ${
                      isChecked
                        ? isCorrectOption
                          ? 'text-emerald-600'
                          : isChosen
                          ? 'text-rose-600'
                          : 'text-slate-400'
                        : isTrueBtn
                        ? 'text-sky-600'
                        : 'text-rose-600'
                    }`}
                  >
                    {choice}
                  </span>
                  <span className="text-sm font-bold">
                    {isTrueBtn ? '그렇다 (맞음)' : '아니다 (틀림)'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Immediate Result & Survival Status */}
          {isChecked && (
            <div className="space-y-4 pt-2 animate-fadeIn">
              {/* Outcome Banner */}
              <div
                className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                  isCurrentCorrect
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                <div className="flex items-center gap-3">
                  {isCurrentCorrect ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                  ) : (
                    <XCircle className="w-6 h-6 text-rose-600 shrink-0" />
                  )}
                  <div>
                    <div className="font-bold text-sm sm:text-base">
                      {isCurrentCorrect
                        ? isPracticeContinue
                          ? '정답입니다! (연습 모드)'
                          : currentIndex + 1 === totalRounds
                          ? '축하합니다! 20라운드 골든벨 달성!'
                          : '생존 성공! 다음 라운드로 진출합니다.'
                        : isPracticeContinue
                        ? '오답입니다. (연습 모드)'
                        : `${currentQuestion.round}라운드에서 서바이벌 탈락했습니다.`}
                    </div>
                    <div className="text-xs mt-0.5 opacity-90">
                      정답: <strong>{currentQuestion.isTrue ? 'O (맞다)' : 'X (틀리다)'}</strong> · 관련 지역: {currentQuestion.regionLabel}
                    </div>
                  </div>
                </div>

                <div className="text-xs font-mono-num font-bold">
                  {!isPracticeContinue
                    ? isCurrentCorrect
                      ? '+5점 (생존)'
                      : `최종 ${recordedScore}점`
                    : '연습 중'}
                </div>
              </div>

              {/* Explanation */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                  <Lightbulb className="w-4 h-4 text-amber-500" />
                  <span>핵심 개념 해설</span>
                  <span className="text-slate-400 font-normal">· {currentQuestion.keyPoint}</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {currentQuestion.explanation}
                </p>
              </div>

              {/* Action Buttons */}
              {isEliminated && !isPracticeContinue ? (
                <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleRestartSurvival}
                    className="px-4 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>1라운드부터 다시 도전</span>
                  </button>

                  {currentIndex + 1 < totalRounds && (
                    <button
                      type="button"
                      onClick={handleContinuePractice}
                      className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>남은 문제 연습하기</span>
                    </button>
                  )}

                  <button
                    id="btn-ox-finish-save"
                    type="button"
                    onClick={() => handleFinishAndSave()}
                    className="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <span>생존 기록 저장 ({recordedScore}점)</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex justify-end pt-1">
                  <button
                    id="btn-ox-next"
                    type="button"
                    onClick={handleNextRound}
                    className="px-6 py-3 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold rounded-xl flex items-center gap-2 shadow-sm cursor-pointer"
                  >
                    <span>
                      {currentIndex + 1 < totalRounds
                        ? '다음 라운드 진출'
                        : '골든벨 결과 저장 및 확인'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="max-w-4xl mx-auto w-full pt-4 flex items-center justify-between text-xs text-slate-400">
        <span>한국지리 탐구 · 1단계 O/X 골든벨 서바이벌 (20라운드)</span>
        <button
          type="button"
          onClick={() => {
            if (window.confirm('현재 도전을 중단하고 메인 화면으로 돌아가시겠습니까?')) {
              onExit();
            }
          }}
          className="hover:text-slate-600 underline cursor-pointer"
        >
          탐구 중단하고 나가기
        </button>
      </footer>
    </div>
  );
};
