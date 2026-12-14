import React, { useState } from 'react';
import { EvaluationStage, ScreenMode, StageResult, StudentAuth, Submission } from './types';
import { QUESTIONS } from './data/questions';
import { OX_QUESTIONS } from './data/oxQuestions';
import { StudentLogin } from './components/StudentLogin';
import { OxSurvivalScreen } from './components/OxSurvivalScreen';
import { QuizScreen } from './components/QuizScreen';
import { MapChallengeScreen } from './components/MapChallengeScreen';
import { ResultScreen } from './components/ResultScreen';
import { TeacherDashboard } from './components/TeacherDashboard';

const MAP_QUESTIONS = QUESTIONS.slice(0, 20);

export default function App() {
  const [screen, setScreen] = useState<ScreenMode>('student-login');
  const [selectedStage, setSelectedStage] = useState<EvaluationStage>('ox-survival');
  const [student, setStudent] = useState<StudentAuth | null>(null);
  const [stageResult, setStageResult] = useState<StageResult | null>(null);

  const stageToScreen = (stage: EvaluationStage): ScreenMode => {
    if (stage === 'ox-survival') return 'stage-1';
    if (stage === 'multiple-choice') return 'stage-2';
    return 'stage-3';
  };

  const handleStartStage = (auth: StudentAuth, stage: EvaluationStage) => {
    setStudent(auth);
    setSelectedStage(stage);
    setScreen(stageToScreen(stage));
  };

  const handleStageComplete = async (result: StageResult) => {
    if (!student) return;

    const payload = {
      studentId: student.studentId,
      studentName: student.name,
      password: student.password,
      stage: result.stage,
      score: result.score,
      maxScore: result.maxScore,
      correctCount: result.correctCount,
      totalQuestions: result.totalQuestions,
      timeSpentSeconds: result.timeSpentSeconds,
      answers: result.answers,
      stageResult: result,
    };

    try {
      await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch (err) {
      console.warn('Network submission failed, saving to local cache:', err);
    }

    try {
      const stored = localStorage.getItem('korea_geo_submissions');
      const list: Submission[] = stored ? JSON.parse(stored) : [];
      const existingIdx = list.findIndex((s) => s.studentId === student.studentId);
      if (existingIdx >= 0) {
        const prev = list[existingIdx];
        const prevStages = { ...(prev.stages || {}) };
        prevStages[result.stage] = result;
        list[existingIdx] = {
          ...prev,
          studentName: student.name,
          stage: result.stage,
          score: result.score,
          maxScore: result.maxScore,
          correctCount: result.correctCount,
          totalQuestions: result.totalQuestions,
          timeSpentSeconds: result.timeSpentSeconds,
          submittedAt: result.submittedAt,
          answers: result.answers,
          stages: prevStages,
        };
      } else {
        list.unshift({
          id: `sub-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          studentId: student.studentId,
          studentName: student.name,
          stage: result.stage,
          score: result.score,
          maxScore: result.maxScore,
          correctCount: result.correctCount,
          totalQuestions: result.totalQuestions,
          timeSpentSeconds: result.timeSpentSeconds,
          submittedAt: result.submittedAt,
          answers: result.answers,
          stages: {
            [result.stage]: result,
          },
        });
      }
      localStorage.setItem('korea_geo_submissions', JSON.stringify(list));
    } catch (e) {
      console.warn('LocalStorage error:', e);
    }

    setStageResult(result);
    setScreen('result');
  };

  const handleSwitchStage = (stage: EvaluationStage) => {
    setSelectedStage(stage);
    setStageResult(null);
    setScreen(stageToScreen(stage));
  };

  const handleBackToHub = () => {
    setStageResult(null);
    setScreen('student-login');
  };

  return (
    <div className="min-h-screen text-slate-800 antialiased">
      {screen === 'student-login' && (
        <StudentLogin
          initialStudent={student}
          initialStage={selectedStage}
          onStart={handleStartStage}
          onOpenTeacherMode={() => setScreen('teacher')}
        />
      )}

      {screen === 'stage-1' && student && (
        <OxSurvivalScreen
          student={student}
          questions={OX_QUESTIONS}
          onComplete={handleStageComplete}
          onExit={handleBackToHub}
        />
      )}

      {screen === 'stage-2' && student && (
        <QuizScreen
          student={student}
          questions={QUESTIONS}
          onComplete={handleStageComplete}
          onExit={handleBackToHub}
        />
      )}

      {screen === 'stage-3' && student && (
        <MapChallengeScreen
          student={student}
          questions={MAP_QUESTIONS}
          onComplete={handleStageComplete}
          onExit={handleBackToHub}
        />
      )}

      {screen === 'result' && student && stageResult && (
        <ResultScreen
          student={student}
          stageResult={stageResult}
          questions={QUESTIONS}
          oxQuestions={OX_QUESTIONS}
          onRetryStage={handleSwitchStage}
          onStartNextStage={handleSwitchStage}
          onBackToHub={handleBackToHub}
          onOpenTeacherMode={() => setScreen('teacher')}
        />
      )}

      {screen === 'teacher' && (
        <TeacherDashboard
          questions={QUESTIONS}
          onExit={handleBackToHub}
        />
      )}
    </div>
  );
}
