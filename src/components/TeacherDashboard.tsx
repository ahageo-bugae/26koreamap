import React, { useState, useEffect } from 'react';
import { EvaluationStage, Question, StageResult, Submission } from '../types';
import {
  Lock,
  Search,
  Download,
  Printer,
  RefreshCw,
  Trash2,
  ArrowLeft,
  Users,
  Award,
  TrendingUp,
  CheckCircle2,
  XCircle,
  X,
  ShieldCheck,
  Eye,
  EyeOff,
} from 'lucide-react';

interface Props {
  questions: Question[];
  onExit: () => void;
}

const STAGE_LABELS: Record<EvaluationStage, string> = {
  'ox-survival': '1단계 · O/X 골든벨',
  'multiple-choice': '2단계 · 4지선다 30문항',
  'map-pin': '3단계 · 지도 위치 20문항',
};

function getStageRecord(sub: Submission, stage: EvaluationStage): StageResult | undefined {
  if (sub.stages && sub.stages[stage]) {
    return sub.stages[stage];
  }
  // Legacy fallback: submissions without `stages` were 2단계 4지선다
  if (stage === 'multiple-choice' && (!sub.stage || sub.stage === 'multiple-choice')) {
    return {
      stage: 'multiple-choice',
      score: sub.score,
      maxScore: sub.maxScore || 100,
      correctCount: sub.correctCount,
      totalQuestions: sub.totalQuestions || 20,
      timeSpentSeconds: sub.timeSpentSeconds,
      submittedAt: sub.submittedAt,
      answers: sub.answers || [],
    };
  }
  if (sub.stage === stage) {
    return {
      stage,
      score: sub.score,
      maxScore: sub.maxScore || (stage === 'map-pin' ? 2000 : 100),
      correctCount: sub.correctCount,
      totalQuestions: sub.totalQuestions,
      timeSpentSeconds: sub.timeSpentSeconds,
      submittedAt: sub.submittedAt,
      answers: sub.answers || [],
    };
  }
  return undefined;
}

export const TeacherDashboard: React.FC<Props> = ({ questions, onExit }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');

  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'id' | 'score' | 'time'>('id');
  const [activeStageTab, setActiveStageTab] = useState<'all' | EvaluationStage>('all');
  const [selectedStudent, setSelectedStudent] = useState<Submission | null>(null);
  const [detailStage, setDetailStage] = useState<EvaluationStage>('multiple-choice');

  const fetchSubmissions = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/submissions');
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setSubmissions(json.data);
          localStorage.setItem('korea_geo_submissions', JSON.stringify(json.data));
        }
      } else {
        const cached = localStorage.getItem('korea_geo_submissions');
        if (cached) setSubmissions(JSON.parse(cached));
      }
    } catch (err) {
      console.warn('Could not fetch from server, checking local cache:', err);
      const cached = localStorage.getItem('korea_geo_submissions');
      if (cached) setSubmissions(JSON.parse(cached));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchSubmissions();
    }
  }, [isAuthenticated]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput === 'teacher2026' || passwordInput === '1234') {
      setIsAuthenticated(true);
      setAuthError('');
    } else {
      setAuthError('교사 비밀번호가 일치하지 않습니다. (기본 비밀번호: teacher2026 또는 1234)');
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`'${name}' 학생의 탐구 기록을 삭제하시겠습니까?`)) return;

    try {
      await fetch(`/api/submissions/${id}`, { method: 'DELETE' });
    } catch (e) {
      console.error(e);
    }

    const next = submissions.filter((s) => s.id !== id);
    setSubmissions(next);
    localStorage.setItem('korea_geo_submissions', JSON.stringify(next));
    if (selectedStudent?.id === id) setSelectedStudent(null);
  };

  const handleResetAll = async () => {
    if (!window.confirm('모든 학생의 탐구 기록을 초기화하시겠습니까? 이 작업은 되돌릴 수 없습니다.'))
      return;

    try {
      await fetch('/api/submissions', { method: 'DELETE' });
    } catch (e) {
      console.error(e);
    }

    setSubmissions([]);
    localStorage.setItem('korea_geo_submissions', JSON.stringify([]));
    setSelectedStudent(null);
  };

  const exportToCSV = () => {
    if (submissions.length === 0) {
      alert('내보낼 학생 탐구 기록이 없습니다.');
      return;
    }

    const headers = [
      '학번',
      '성명',
      '1단계_OX골든벨(100점)',
      '1단계_생존라운드',
      '2단계_4지선다(100점)',
      '2단계_정답수',
      '3단계_지도위치(2000P)',
      '3단계_평균오차(km)',
      '최근제출일시',
    ];
    const rows = submissions.map((s) => {
      const s1 = getStageRecord(s, 'ox-survival');
      const s2 = getStageRecord(s, 'multiple-choice');
      const s3 = getStageRecord(s, 'map-pin');
      return [
        `"${s.studentId}"`,
        `"${s.studentName}"`,
        s1 ? s1.score : '-',
        s1 ? `${s1.survivedRounds ?? s1.correctCount}/${s1.totalQuestions}` : '-',
        s2 ? s2.score : '-',
        s2 ? `${s2.correctCount}/${s2.totalQuestions}` : '-',
        s3 ? s3.score : '-',
        s3 && s3.averageDistanceKm !== undefined ? s3.averageDistanceKm : '-',
        `"${new Date(s.submittedAt).toLocaleString('ko-KR')}"`,
      ];
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `한국지리_탐구_기록일람표_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Compute KPI metrics for selected tab
  const totalStudents = submissions.length;
  const s1Records = submissions.map((s) => getStageRecord(s, 'ox-survival')).filter(Boolean) as StageResult[];
  const s2Records = submissions.map((s) => getStageRecord(s, 'multiple-choice')).filter(Boolean) as StageResult[];
  const s3Records = submissions.map((s) => getStageRecord(s, 'map-pin')).filter(Boolean) as StageResult[];

  const s1Avg = s1Records.length
    ? (s1Records.reduce((acc, r) => acc + r.score, 0) / s1Records.length).toFixed(1)
    : '0.0';
  const s2Avg = s2Records.length
    ? (s2Records.reduce((acc, r) => acc + r.score, 0) / s2Records.length).toFixed(1)
    : '0.0';
  const s3Avg = s3Records.length
    ? Math.round(s3Records.reduce((acc, r) => acc + r.score, 0) / s3Records.length)
    : 0;

  // Stage 2 question stats
  const questionStats = questions.map((q) => {
    let correctCount = 0;
    let totalAttempts = 0;

    s2Records.forEach((rec) => {
      const foundAns = rec.answers?.find((a) => a.questionId === q.id);
      if (foundAns) {
        totalAttempts++;
        if (foundAns.isCorrect) correctCount++;
      }
    });

    const accuracyRate = totalAttempts > 0 ? Math.round((correctCount / totalAttempts) * 100) : 0;
    return {
      id: q.id,
      name: q.name,
      province: q.province,
      correctCount,
      totalAttempts,
      accuracyRate,
    };
  });

  const filteredSubmissions = submissions
    .filter((s) => {
      const matchesSearch = s.studentId.includes(searchTerm) || s.studentName.includes(searchTerm);
      if (!matchesSearch) return false;
      if (activeStageTab === 'all') return true;
      return Boolean(getStageRecord(s, activeStageTab));
    })
    .sort((a, b) => {
      if (sortBy === 'score') {
        const stageKey: EvaluationStage = activeStageTab === 'all' ? 'multiple-choice' : activeStageTab;
        const aScore = getStageRecord(a, stageKey)?.score ?? a.score;
        const bScore = getStageRecord(b, stageKey)?.score ?? b.score;
        return bScore - aScore;
      }
      if (sortBy === 'time') return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
      return a.studentId.localeCompare(b.studentId, undefined, { numeric: true });
    });

  const openDetailModal = (sub: Submission) => {
    const preferredStage: EvaluationStage =
      activeStageTab !== 'all'
        ? activeStageTab
        : getStageRecord(sub, 'multiple-choice')
        ? 'multiple-choice'
        : getStageRecord(sub, 'ox-survival')
        ? 'ox-survival'
        : 'map-pin';
    setDetailStage(preferredStage);
    setSelectedStudent(sub);
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 bg-sky-50 text-sky-600 rounded-2xl flex items-center justify-center mx-auto">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">교사 관리 모드 인증</h1>
            <p className="text-xs text-slate-500">
              학생들의 한국지리 탐구 기록 확인 및 관리를 위해 비밀번호를 입력해주세요.
            </p>
          </div>

          {authError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg">
              {authError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                교사 비밀번호
              </label>
              <div className="relative">
                <input
                  id="input-teacher-password"
                  type={showPassword ? 'text' : 'password'}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="비밀번호 입력"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-3 flex items-center text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[11px] text-sky-700 font-medium mt-2 bg-sky-50 p-2 rounded-lg border border-sky-100">
                기본 비밀번호 안내: <strong>teacher2026</strong> 또는 <strong>1234</strong>
              </p>
            </div>

            <button
              id="btn-teacher-login"
              type="submit"
              className="w-full py-3 px-4 bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>관리자 모드 접속</span>
            </button>
          </form>

          <div className="pt-2 border-t border-slate-100 text-center">
            <button
              type="button"
              onClick={onExit}
              className="text-xs text-slate-500 hover:text-slate-800 flex items-center justify-center gap-1.5 mx-auto cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>학생 탐구 화면으로 돌아가기</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeDetailRecord = selectedStudent ? getStageRecord(selectedStudent, detailStage) : undefined;

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 md:p-8 space-y-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header Bar */}
        <header className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-sky-700">교사용 관리 시스템</div>
              <h1 className="text-lg sm:text-xl font-black text-slate-900">
                한국지리 탐구 실시간 기록 현황
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              id="btn-teacher-refresh"
              type="button"
              onClick={fetchSubmissions}
              disabled={isLoading}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>새로고침</span>
            </button>

            <button
              id="btn-teacher-export-csv"
              type="button"
              onClick={exportToCSV}
              className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV 다운로드</span>
            </button>

            <button
              id="btn-teacher-print"
              type="button"
              onClick={() => window.print()}
              className="px-3 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>인쇄</span>
            </button>

            <button
              id="btn-teacher-exit"
              type="button"
              onClick={onExit}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>학생 화면으로</span>
            </button>
          </div>
        </header>

        {/* Overview KPI Cards */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200">
            <div className="flex items-center justify-between text-slate-500 mb-1">
              <span className="text-xs font-semibold">총 참여 학생</span>
              <Users className="w-4 h-4 text-sky-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-black font-mono-num text-slate-900">
              {totalStudents}명
            </div>
            <div className="text-[11px] text-slate-400 mt-1">기록 등록 기준</div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200">
            <div className="flex items-center justify-between text-slate-500 mb-1">
              <span className="text-xs font-semibold">1단계 골든벨 평균</span>
              <Award className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-2xl sm:text-3xl font-black font-mono-num text-slate-900">
              {s1Avg} <span className="text-sm font-normal text-slate-400">/ 100점</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-1">응시 {s1Records.length}명</div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200">
            <div className="flex items-center justify-between text-slate-500 mb-1">
              <span className="text-xs font-semibold">2단계 4지선다 평균</span>
              <TrendingUp className="w-4 h-4 text-sky-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-black font-mono-num text-sky-700">
              {s2Avg} <span className="text-sm font-normal text-slate-400">/ 100점</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-1">30문항 · 응시 {s2Records.length}명</div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200">
            <div className="flex items-center justify-between text-slate-500 mb-1">
              <span className="text-xs font-semibold">3단계 지도 위치 평균</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-black font-mono-num text-emerald-700">
              {s3Avg.toLocaleString()} <span className="text-sm font-normal text-slate-400">/ 2,000 P</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-1">20문항 · 응시 {s3Records.length}명</div>
          </div>
        </section>

        {/* Stage 2 Question Analysis (if any Stage 2 records exist) */}
        {s2Records.length > 0 && (
          <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                2단계 30문항별 정답률 및 취약 지역 분석
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                학생들이 자주 틀리는 시·군을 파악해 보충 학습에 활용할 수 있습니다.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 md:grid-cols-6 gap-2.5">
              {questionStats.map((stat) => {
                const isLow = stat.totalAttempts > 0 && stat.accuracyRate < 60;
                return (
                  <div
                    key={stat.id}
                    className={`p-3 rounded-xl border text-xs ${
                      isLow ? 'bg-rose-50/50 border-rose-200' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span className="text-slate-700 truncate">
                        Q{stat.id}. {stat.name}
                      </span>
                      <span
                        className={`font-mono-num ${
                          isLow ? 'text-rose-600' : 'text-emerald-700'
                        }`}
                      >
                        {stat.accuracyRate}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200 rounded-full mt-2 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${isLow ? 'bg-rose-500' : 'bg-emerald-500'}`}
                        style={{ width: `${stat.accuracyRate}%` }}
                      />
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1 truncate">
                      {stat.province}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Student Records Table */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-slate-100">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-base font-bold text-slate-900">학생별 탐구 기록 일람표</h2>

              {/* Stage Filter Tabs */}
              <div className="inline-flex p-1 bg-slate-100 rounded-lg text-xs font-medium">
                {(
                  [
                    { id: 'all', label: '전체 보기' },
                    { id: 'ox-survival', label: '1단계 O/X' },
                    { id: 'multiple-choice', label: '2단계 4지선다' },
                    { id: 'map-pin', label: '3단계 지도' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveStageTab(tab.id)}
                    className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                      activeStageTab === tab.id
                        ? 'bg-white text-slate-900 font-bold shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                <input
                  id="input-teacher-search"
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="학번 또는 이름 검색..."
                  className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500 w-44"
                />
              </div>

              <select
                id="select-sort-by"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700"
              >
                <option value="id">학번순 정렬</option>
                <option value="score">점수 높은순 정렬</option>
                <option value="time">최근 제출순 정렬</option>
              </select>

              <button
                type="button"
                onClick={handleResetAll}
                className="px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>초기화</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold bg-slate-50">
                  <th className="py-3 px-3 text-center w-12">순번</th>
                  <th className="py-3 px-4">학번</th>
                  <th className="py-3 px-4">성명</th>
                  <th className="py-3 px-4 text-center">1단계 O/X 골든벨</th>
                  <th className="py-3 px-4 text-center">2단계 4지선다(30)</th>
                  <th className="py-3 px-4 text-center">3단계 지도(20)</th>
                  <th className="py-3 px-4">최근 제출</th>
                  <th className="py-3 px-4 text-center">상세</th>
                  <th className="py-3 px-3 text-center">관리</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSubmissions.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-400">
                      등록된 학생 탐구 기록이 없습니다.
                    </td>
                  </tr>
                ) : (
                  filteredSubmissions.map((sub, index) => {
                    const s1 = getStageRecord(sub, 'ox-survival');
                    const s2 = getStageRecord(sub, 'multiple-choice');
                    const s3 = getStageRecord(sub, 'map-pin');

                    return (
                      <tr key={sub.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-3 text-center text-slate-400 font-mono-num">
                          {index + 1}
                        </td>
                        <td className="py-3 px-4 font-bold font-mono-num text-slate-800">
                          {sub.studentId}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-900">
                          {sub.studentName}
                        </td>
                        <td className="py-3 px-4 text-center font-mono-num">
                          {s1 ? (
                            <span className="font-bold text-slate-900">
                              {s1.score}점{' '}
                              <span className="text-xs font-normal text-slate-500">
                                ({s1.survivedRounds ?? s1.correctCount}R)
                              </span>
                            </span>
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center font-mono-num">
                          {s2 ? (
                            <span className="font-bold text-sky-700">
                              {s2.score}점{' '}
                              <span className="text-xs font-normal text-slate-500">
                                ({s2.correctCount}/{s2.totalQuestions})
                              </span>
                            </span>
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center font-mono-num">
                          {s3 ? (
                            <span className="font-bold text-emerald-700">
                              {s3.score.toLocaleString()} P{' '}
                              <span className="text-xs font-normal text-slate-500">
                                ({s3.averageDistanceKm ?? 0}km)
                              </span>
                            </span>
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-500 text-xs font-mono-num">
                          {new Date(sub.submittedAt).toLocaleString('ko-KR', {
                            month: 'numeric',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <button
                            id={`btn-view-detail-${sub.studentId}`}
                            type="button"
                            onClick={() => openDetailModal(sub)}
                            className="px-2.5 py-1 bg-slate-100 hover:bg-sky-50 hover:text-sky-700 text-slate-700 text-xs font-semibold rounded-md cursor-pointer"
                          >
                            상세 보기
                          </button>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleDelete(sub.id, sub.studentName)}
                            className="text-slate-400 hover:text-rose-600 p-1 rounded cursor-pointer"
                            title="삭제"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Student Detail Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {selectedStudent.studentId} {selectedStudent.studentName} 탐구 답안 상세
                </h3>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {(['ox-survival', 'multiple-choice', 'map-pin'] as EvaluationStage[]).map((st) => {
                    const hasData = Boolean(getStageRecord(selectedStudent, st));
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setDetailStage(st)}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                          detailStage === st
                            ? 'bg-sky-600 text-white'
                            : hasData
                            ? 'bg-white border border-slate-200 text-slate-700'
                            : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        {STAGE_LABELS[st]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-3 divide-y divide-slate-100">
              {!activeDetailRecord || !activeDetailRecord.answers?.length ? (
                <div className="py-10 text-center text-slate-400 text-sm">
                  해당 단계의 상세 답안 기록이 없습니다.
                </div>
              ) : (
                activeDetailRecord.answers.map((ans, idx) => (
                  <div key={`${ans.questionId}-${idx}`} className="pt-3 first:pt-0 flex items-start justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-slate-800">
                        문항 {idx + 1} · {ans.regionName || ans.correctOption}
                      </div>
                      <div className="text-xs text-slate-600">
                        제출: <span className="font-semibold">{ans.selectedOption}</span>
                      </div>
                    </div>
                    <div className="shrink-0 text-xs font-mono-num font-bold">
                      {detailStage === 'map-pin' ? (
                        <span className="text-emerald-700">+{ans.pointsEarned ?? 0} P</span>
                      ) : ans.isCorrect ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" /> 정답
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-600">
                          <XCircle className="w-3.5 h-3.5" /> 오답
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
