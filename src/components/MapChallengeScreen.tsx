import React, { useState, useEffect } from 'react';
import { Question, StageResult, StudentAnswer, StudentAuth } from '../types';
import { KoreaInteractiveMap } from './KoreaInteractiveMap';
import { calculateDistancePoints, haversineDistanceKm } from '../utils/geo';
import {
  Clock,
  MapPin,
  ArrowRight,
  CheckCircle2,
  Navigation,
  Compass,
  Award,
  Lightbulb,
} from 'lucide-react';

interface Props {
  student: StudentAuth;
  questions: Question[]; // 20문항 전달
  onComplete: (result: StageResult) => void;
  onExit: () => void;
}

export const MapChallengeScreen: React.FC<Props> = ({
  student,
  questions,
  onComplete,
  onExit,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedPoint, setSelectedPoint] = useState<{ lat: number; lng: number } | null>(null);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [currentDistanceKm, setCurrentDistanceKm] = useState<number | null>(null);
  const [currentEarnedPoints, setCurrentEarnedPoints] = useState<number>(0);
  const [currentTierLabel, setCurrentTierLabel] = useState<string>('');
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
  const maxTotalPoints = totalQuestions * 100;
  const totalPoints = answers.reduce((sum, a) => sum + (a.pointsEarned || 0), 0);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleSelectPoint = (lat: number, lng: number) => {
    if (isConfirmed) return;
    setSelectedPoint({ lat, lng });
  };

  const handleConfirmPin = () => {
    if (!selectedPoint || isConfirmed) return;

    const dist = haversineDistanceKm(
      selectedPoint.lat,
      selectedPoint.lng,
      currentQuestion.lat,
      currentQuestion.lng
    );
    const tier = calculateDistancePoints(dist);

    setCurrentDistanceKm(dist);
    setCurrentEarnedPoints(tier.points);
    setCurrentTierLabel(tier.label);
    setIsConfirmed(true);

    const newAnswer: StudentAnswer = {
      questionId: currentQuestion.id,
      selectedIndex: 0,
      isCorrect: dist <= 50, // 50km 이내 근접 시 정답(우수) 처리
      selectedOption: `${selectedPoint.lat.toFixed(3)}°N, ${selectedPoint.lng.toFixed(3)}°E (${dist.toFixed(1)} km)`,
      correctOption: `${currentQuestion.province} ${currentQuestion.name} (${currentQuestion.officeName})`,
      clickedLat: selectedPoint.lat,
      clickedLng: selectedPoint.lng,
      targetLat: currentQuestion.lat,
      targetLng: currentQuestion.lng,
      distanceKm: dist,
      pointsEarned: tier.points,
      regionName: `${currentQuestion.province} ${currentQuestion.name}`,
      officeName: currentQuestion.officeName,
    };

    setAnswers((prev) => [...prev, newAnswer]);
  };

  const handleNext = () => {
    if (currentIndex + 1 < totalQuestions) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedPoint(null);
      setIsConfirmed(false);
      setCurrentDistanceKm(null);
      setCurrentEarnedPoints(0);
      setCurrentTierLabel('');
    } else {
      const distances = answers.map((a) => a.distanceKm ?? 0);
      const avgDist =
        distances.length > 0
          ? Math.round((distances.reduce((s, d) => s + d, 0) / distances.length) * 10) / 10
          : 0;
      const bestDist = distances.length > 0 ? Math.min(...distances) : 0;
      const accurateCount = answers.filter((a) => a.isCorrect).length;

      onComplete({
        stage: 'map-pin',
        score: totalPoints,
        maxScore: maxTotalPoints,
        correctCount: accurateCount,
        totalQuestions,
        timeSpentSeconds,
        submittedAt: new Date().toISOString(),
        answers,
        averageDistanceKm: avgDist,
        bestDistanceKm: bestDist,
      });
    }
  };

  const progressPct = ((currentIndex + 1) / totalQuestions) * 100;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-4 sm:p-6">
      {/* Top Bar */}
      <header className="max-w-7xl mx-auto w-full pb-3 border-b border-slate-200 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-base font-extrabold tracking-tight text-slate-900">
              한국지리 탐구
            </span>
            <span className="text-slate-300" aria-hidden="true">/</span>
            <span className="text-sm font-semibold text-emerald-700">
              3단계 · 대한민국 지도 위치 찾기 ({totalQuestions}문항)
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
              <Award className="w-3.5 h-3.5 text-emerald-600" />
              {totalPoints.toLocaleString()} / {maxTotalPoints.toLocaleString()} P
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-600 transition-all duration-300 rounded-full"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="text-xs font-mono-num font-semibold text-slate-500 shrink-0">
            {currentIndex + 1} / {totalQuestions}
          </span>
        </div>
      </header>

      {/* Two-Zone Sandbox Layout */}
      <main className="max-w-7xl mx-auto w-full flex-1 py-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Interactive Map Stage (65% -> 7/12 or 8/12) */}
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col">
          <KoreaInteractiveMap
            selectedPoint={selectedPoint}
            targetPoint={{
              lat: currentQuestion.lat,
              lng: currentQuestion.lng,
              label: currentQuestion.officeName,
              regionName: currentQuestion.name,
            }}
            isConfirmed={isConfirmed}
            distanceKm={currentDistanceKm}
            onSelectPoint={handleSelectPoint}
          />
        </div>

        {/* Right: Control & Concept Deck */}
        <div className="lg:col-span-5 xl:col-span-4 flex flex-col justify-between bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="space-y-5">
            {/* Target Region Prompt */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-500 flex items-center justify-between">
                <span>문항 {currentIndex + 1} · 위치 기준: {currentQuestion.officeName}</span>
                <span className="font-mono-num">최대 100 P</span>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                <div className="text-xs font-medium text-slate-500">
                  지도에서 아래 지역의 시·군·구청 위치를 클릭하세요
                </div>
                <div className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-sky-600 shrink-0" />
                  <span>
                    {currentQuestion.province} {currentQuestion.name}
                  </span>
                </div>
                <div className="text-xs text-slate-600">
                  기준 지점: <strong>{currentQuestion.officeName}</strong> (확대/이동 후 클릭 가능)
                </div>
              </div>
            </div>

            {/* Selected Coordinates Status */}
            {!isConfirmed ? (
              <div className="space-y-4">
                <div className="p-3.5 bg-white border border-slate-200 rounded-xl space-y-1">
                  <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                    <Navigation className="w-3.5 h-3.5 text-sky-600" />
                    <span>내가 찍은 위치 좌표</span>
                  </div>
                  <div className="text-sm font-mono-num font-bold text-slate-900">
                    {selectedPoint
                      ? `${selectedPoint.lat.toFixed(4)}° N, ${selectedPoint.lng.toFixed(4)}° E`
                      : '아직 지도를 클릭하지 않았습니다'}
                  </div>
                  <p className="text-[11px] text-slate-400">
                    확정하기 전까지 지도의 다른 위치를 눌러 수정할 수 있습니다.
                  </p>
                </div>

                {/* Distance Rubric */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5 text-slate-500" />
                    <span>거리별 포인트 기준 ({currentQuestion.officeName} 기준)</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-xs">
                    <div className="flex items-center justify-between px-2.5 py-1.5 bg-emerald-50 text-emerald-900 rounded-lg font-mono-num">
                      <span>10 km 이내</span>
                      <strong>100 P</strong>
                    </div>
                    <div className="flex items-center justify-between px-2.5 py-1.5 bg-sky-50 text-sky-900 rounded-lg font-mono-num">
                      <span>25 km 이내</span>
                      <strong>85 P</strong>
                    </div>
                    <div className="flex items-center justify-between px-2.5 py-1.5 bg-slate-50 text-slate-700 rounded-lg font-mono-num">
                      <span>50 km 이내</span>
                      <strong>70 P</strong>
                    </div>
                    <div className="flex items-center justify-between px-2.5 py-1.5 bg-slate-50 text-slate-700 rounded-lg font-mono-num">
                      <span>80 km 이내</span>
                      <strong>50 P</strong>
                    </div>
                    <div className="flex items-center justify-between px-2.5 py-1.5 bg-slate-50 text-slate-600 rounded-lg font-mono-num">
                      <span>120 km 이내</span>
                      <strong>30 P</strong>
                    </div>
                    <div className="flex items-center justify-between px-2.5 py-1.5 bg-slate-50 text-slate-500 rounded-lg font-mono-num">
                      <span>180 km 이내</span>
                      <strong>15 P</strong>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* Confirmed Distance & Concept Result */
              <div className="space-y-4 animate-fadeIn">
                <div
                  className={`p-4 rounded-xl border ${
                    currentEarnedPoints >= 70
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : currentEarnedPoints >= 30
                      ? 'bg-sky-50 border-sky-200 text-sky-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">{currentTierLabel}</span>
                    <span className="text-lg font-mono-num font-black">
                      +{currentEarnedPoints} P
                    </span>
                  </div>
                  <div className="text-2xl font-mono-num font-black mt-1">
                    오차 거리 {currentDistanceKm?.toFixed(1)} km
                  </div>
                  <div className="text-xs mt-1 opacity-85">
                    실제 위치: {currentQuestion.officeName} ({currentQuestion.lat.toFixed(3)}°N, {currentQuestion.lng.toFixed(3)}°E)
                  </div>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Lightbulb className="w-4 h-4 text-amber-500" />
                    <span>{currentQuestion.name} 핵심 정리</span>
                    <span className="text-slate-400 font-normal">· {currentQuestion.theme}</span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {currentQuestion.explanation}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Primary Action Button */}
          <div className="pt-3 border-t border-slate-100">
            {!isConfirmed ? (
              <button
                id="btn-confirm-pin"
                type="button"
                disabled={!selectedPoint}
                onClick={handleConfirmPin}
                className="w-full py-3.5 px-5 bg-sky-600 hover:bg-sky-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-semibold text-sm rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>이 위치로 확정하기</span>
              </button>
            ) : (
              <button
                id="btn-next-map-question"
                type="button"
                onClick={handleNext}
                className="w-full py-3.5 px-5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>
                  {currentIndex + 1 < totalQuestions
                    ? '다음 시·군 위치 찾기'
                    : '3단계 결과 저장 및 확인'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto w-full pt-2 flex items-center justify-between text-xs text-slate-400">
        <span>한국지리 탐구 · 3단계 지도 위치 찾기 ({totalQuestions}문항 · 시·군·구청 기준)</span>
        <button
          type="button"
          onClick={() => {
            if (window.confirm('탐구를 중단하고 첫 화면으로 돌아가시겠습니까?')) {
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
