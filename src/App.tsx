import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BookOpenCheck,
  CheckCircle2,
  FileImage,
  Lightbulb,
  Loader2,
  PenTool,
  RotateCcw,
} from 'lucide-react';
import { EvaluationResults } from './components/EvaluationResults';
import { IdeasResults } from './components/IdeasResults';
import { ImageUploader } from './components/ImageUploader';
import type { EvaluationResult, IdeasResult } from './types';
import { countWords, type UploadedImageItem } from './utils/imageUtils';

type ActiveTab = 'evaluate' | 'ideas';
type EssayInputMode = 'text' | 'handwriting';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('evaluate');
  const [examImages, setExamImages] = useState<UploadedImageItem[]>([]);
  const [essayInputMode, setEssayInputMode] = useState<EssayInputMode>('text');
  const [essayText, setEssayText] = useState('');
  const [handwritingImages, setHandwritingImages] = useState<UploadedImageItem[]>([]);

  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluationError, setEvaluationError] = useState<string | null>(null);
  const [evaluationResult, setEvaluationResult] = useState<EvaluationResult | null>(null);

  const [isGeneratingIdeas, setIsGeneratingIdeas] = useState(false);
  const [ideasError, setIdeasError] = useState<string | null>(null);
  const [ideasResult, setIdeasResult] = useState<IdeasResult | null>(null);

  const onboardingRef = useRef<HTMLElement | null>(null);
  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const evalResultsRef = useRef<HTMLDivElement | null>(null);
  const ideasResultsRef = useRef<HTMLDivElement | null>(null);

  const wordCount = useMemo(() => countWords(essayText), [essayText]);
  const meetsMinWords = wordCount >= 35;

  const hasEssayContent =
    essayInputMode === 'text' ? essayText.trim().length > 0 : handwritingImages.length > 0;
  const canEvaluate = examImages.length > 0 && hasEssayContent && !isEvaluating;
  const canGenerateIdeas = examImages.length > 0 && !isGeneratingIdeas;

  const handleResetAll = () => {
    setExamImages([]);
    setEssayText('');
    setHandwritingImages([]);
    setEvaluationResult(null);
    setEvaluationError(null);
    setIdeasResult(null);
    setIdeasError(null);
  };

  const handleEvaluate = async () => {
    if (!canEvaluate) return;
    setIsEvaluating(true);
    setEvaluationError(null);

    try {
      const payload = {
        examImages: examImages.map((img) => ({ mimeType: img.mimeType, data: img.data })),
        essayText: essayInputMode === 'text' ? essayText : '',
        handwritingImage:
          essayInputMode === 'handwriting' && handwritingImages[0]
            ? { mimeType: handwritingImages[0].mimeType, data: handwritingImages[0].data }
            : null,
      };

      const res = await fetch('/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Təhlil zamanı xəta baş verdi.');
      }

      setEvaluationResult(data as EvaluationResult);
      setTimeout(() => {
        evalResultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Serverlə əlaqə zamanı xəta baş verdi.';
      setEvaluationError(message);
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleGenerateIdeas = async () => {
    if (!canGenerateIdeas) return;
    setIsGeneratingIdeas(true);
    setIdeasError(null);

    try {
      const res = await fetch('/api/ideas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examImages: examImages.map((img) => ({ mimeType: img.mimeType, data: img.data })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Açar sözlər hazırlanarkən xəta baş verdi.');
      }

      setIdeasResult(data as IdeasResult);
      setTimeout(() => {
        ideasResultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Serverlə əlaqə zamanı xəta baş verdi.';
      setIdeasError(message);
    } finally {
      setIsGeneratingIdeas(false);
    }
  };

  const handleUseOpeningSentence = (sentence: string) => {
    setEssayInputMode('text');
    setEssayText((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return `${sentence} `;
      return `${trimmed} ${sentence}`;
    });
    setActiveTab('evaluate');
    setTimeout(() => {
      workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const scrollToSection = (target: 'onboarding' | 'evaluate' | 'ideas') => {
    if (target === 'onboarding') {
      onboardingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    setActiveTab(target);
    setTimeout(() => {
      workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1E293B] flex flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-20 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 text-base font-bold tracking-tight text-[#1E293B] whitespace-nowrap shrink-0"
          >
            <BookOpenCheck className="h-5 w-5 text-[#2563EB] shrink-0" />
            <span>9-cu Sinif Writing Köməkçisi</span>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#475569]">
            <button
              type="button"
              onClick={() => scrollToSection('onboarding')}
              className="hover:text-[#1E293B] transition-colors whitespace-nowrap shrink-0"
            >
              Haradan Başlamalı?
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('evaluate')}
              className="hover:text-[#1E293B] transition-colors whitespace-nowrap shrink-0"
            >
              Esseni Yoxla
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('ideas')}
              className="hover:text-[#1E293B] transition-colors whitespace-nowrap shrink-0"
            >
              İdeya və Söz Köməyi
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleResetAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#1E293B] transition-colors hover:bg-[#F8FAFC] hover:border-[#CBD5E1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#64748B]" />
              Yeni Tapşırıq
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 space-y-8">
        {/* Welcome & Onboarding Section */}
        <section
          ref={onboardingRef}
          className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8"
        >
          <div className="max-w-3xl">
            <h1 className="text-2xl font-bold tracking-tight text-[#1E293B] sm:text-3xl text-balance">
              9-cu Sinif Buraxılış İmtahanı — İngilis Dili Writing Köməkçisi
            </h1>
            <p className="mt-3 text-base leading-relaxed text-[#475569]">
              Bu alət 9-cu sinif şagirdlərinin DİM buraxılış imtahanındakı şəkil əsaslı esse
              tapşırığına hazırlaşması üçün hazırlanıb. Yazdığınız hekayəni rəsmi DİM meyarları
              (minimum 35 söz, məzmun uyğunluğu, struktur, lüğət ehtiyatı, qrammatika və orfoqrafiya)
              üzrə təhlil edir.
            </p>
          </div>

          <div className="mt-6 border-t border-[#E2E8F0] pt-6">
            <h2 className="text-sm font-semibold text-[#1E293B]">
              İşə Haradan Başlamaq Lazımdır?
            </h2>

            <div className="mt-3 grid gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div className="text-xs font-semibold text-[#2563EB]">1-ci addım</div>
                <p className="mt-1.5 text-sm leading-relaxed text-[#334155]">
                  İmtahan tapşırığındakı şəkillər ardıcıllığını yüklə.
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div className="text-xs font-semibold text-[#2563EB]">2-ci addım</div>
                <p className="mt-1.5 text-sm leading-relaxed text-[#334155]">
                  Hekayəni xanaya yaz (ən azı 35 söz) və ya dəftərdəki əlyazmanın şəklini yüklə.
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div className="text-xs font-semibold text-[#2563EB]">3-cü addım</div>
                <p className="mt-1.5 text-sm leading-relaxed text-[#334155]">
                  &ldquo;Esseni Yoxla&rdquo; düyməsini sıx və DİM meyarları üzrə ətraflı təhlil al.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 2-Tab Navigation + Workspace */}
        <div ref={workspaceRef} className="space-y-6">
          <div
            role="tablist"
            aria-label="Əsas bölmələr"
            className="inline-flex w-full sm:w-auto items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white p-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'evaluate'}
              onClick={() => setActiveTab('evaluate')}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] whitespace-nowrap shrink-0 ${
                activeTab === 'evaluate'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
              }`}
            >
              <PenTool className="h-4 w-4 shrink-0" />
              Esseni Yoxla
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'ideas'}
              onClick={() => setActiveTab('ideas')}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] whitespace-nowrap shrink-0 ${
                activeTab === 'ideas'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
              }`}
            >
              <Lightbulb className="h-4 w-4 shrink-0" />
              İdeya və Söz Köməyi
            </button>
          </div>

          {activeTab === 'evaluate' ? (
            <div className="space-y-6">
              {/* Tab 1 Form Card */}
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-7">
                {/* Step 1: Exam Pictures */}
                <ImageUploader
                  id="exam-pictures-upload"
                  label="1. İmtahan şəkillərini yüklə (Şəkil ardıcıllığı)"
                  hint="Tapşırıqdakı şəkilləri tək şəkil və ya ardıcıl 1–4 şəkil kimi (JPG/PNG) yükləyə bilərsən."
                  images={examImages}
                  maxImages={4}
                  onChange={(imgs) => {
                    setExamImages(imgs);
                    setEvaluationError(null);
                  }}
                  onError={(msg) => setEvaluationError(msg)}
                />

                <div className="border-t border-[#E2E8F0] pt-6 space-y-4">
                  {/* Step 2: Student Essay Input */}
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-[#1E293B]">
                        2. Esseni daxil et
                      </h3>
                      <p className="mt-0.5 text-sm text-[#64748B]">
                        Hekayəni birbaşa yaza və ya dəftərdəki əlyazmanın şəklini yükləyə bilərsən.
                      </p>
                    </div>

                    <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1 self-start sm:self-auto">
                      <button
                        type="button"
                        onClick={() => {
                          setEssayInputMode('text');
                          setEvaluationError(null);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] whitespace-nowrap shrink-0 ${
                          essayInputMode === 'text'
                            ? 'bg-white text-[#1E293B] border border-[#E2E8F0]'
                            : 'text-[#64748B] hover:text-[#1E293B]'
                        }`}
                      >
                        <PenTool className="h-3.5 w-3.5" />
                        Mətn yaz
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEssayInputMode('handwriting');
                          setEvaluationError(null);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] whitespace-nowrap shrink-0 ${
                          essayInputMode === 'handwriting'
                            ? 'bg-white text-[#1E293B] border border-[#E2E8F0]'
                            : 'text-[#64748B] hover:text-[#1E293B]'
                        }`}
                      >
                        <FileImage className="h-3.5 w-3.5" />
                        Əlyazma yüklə
                      </button>
                    </div>
                  </div>

                  {essayInputMode === 'text' ? (
                    <div className="space-y-3">
                      <textarea
                        id="essay-textarea"
                        rows={7}
                        value={essayText}
                        onChange={(e) => {
                          setEssayText(e.target.value);
                          setEvaluationError(null);
                        }}
                        placeholder="Hekayəni ingilis dilində bura yaz..."
                        className="w-full rounded-xl border border-[#CBD5E1] bg-white px-4 py-3.5 text-base leading-relaxed text-[#1E293B] placeholder:text-[#94A3B8] transition-colors focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                      />

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div
                          className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold tabular-nums ${
                            meetsMinWords
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-amber-200 bg-amber-50 text-amber-800'
                          }`}
                        >
                          {meetsMinWords ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                          ) : (
                            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                          )}
                          <span>
                            Söz sayı: {wordCount} / Minimum DİM tələbi: 35 söz
                          </span>
                        </div>

                        {essayText.trim().length > 0 && (
                          <button
                            type="button"
                            onClick={() => setEssayText('')}
                            className="text-xs font-medium text-[#64748B] hover:text-[#1E293B] transition-colors"
                          >
                            Mətni təmizlə
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <ImageUploader
                      id="handwriting-upload"
                      label="Və ya dəftərdə yazdığın essenin şəklini yüklə"
                      hint="Yazının aydın oxunması üçün şəkli işıqlı yerdə və düz bucaq altında çək."
                      images={handwritingImages}
                      maxImages={1}
                      onChange={(imgs) => {
                        setHandwritingImages(imgs);
                        setEvaluationError(null);
                      }}
                      onError={(msg) => setEvaluationError(msg)}
                    />
                  )}
                </div>

                {evaluationError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 text-rose-600 shrink-0" />
                    <span>{evaluationError}</span>
                  </div>
                )}

                <div className="border-t border-[#E2E8F0] pt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-[#64748B]">
                    {examImages.length === 0
                      ? 'Davam etmək üçün əvvəlcə imtahan şəklini yüklə.'
                      : !hasEssayContent
                      ? 'Davam etmək üçün esseni yaz və ya əlyazma şəklini yüklə.'
                      : 'Hər şey hazırdır. Yoxlamaq üçün düyməni sıx.'}
                  </p>

                  <button
                    type="button"
                    onClick={handleEvaluate}
                    disabled={!canEvaluate}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 whitespace-nowrap shrink-0"
                  >
                    {isEvaluating && <Loader2 className="h-4 w-4 animate-spin" />}
                    {isEvaluating
                      ? 'Yoxlanılır, zəhmət olmasa gözləyin...'
                      : 'Esseni DİM Meyarları ilə Yoxla'}
                  </button>
                </div>
              </div>

              {/* Evaluation Output */}
              {evaluationResult && (
                <div ref={evalResultsRef}>
                  <EvaluationResults result={evaluationResult} />
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {/* Tab 2 Form Card */}
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-6">
                <div>
                  <h3 className="text-base font-semibold text-[#1E293B]">
                    Yazmağa başlamaqda çətinlik çəkirsən?
                  </h3>
                  <p className="mt-1 text-sm text-[#64748B]">
                    İmtahan şəkillərini yüklə — sənə şəklə uyğun açar sözlər, bağlayıcılar və 2
                    nümunə giriş cümləsi təqdim edək.
                  </p>
                </div>

                <ImageUploader
                  id="ideas-exam-pictures-upload"
                  label="İmtahan şəkillərini yüklə"
                  hint="Əgər birinci bölmədə şəkil yükləmisənsə, burada da avtomatik görünür."
                  images={examImages}
                  maxImages={4}
                  onChange={(imgs) => {
                    setExamImages(imgs);
                    setIdeasError(null);
                  }}
                  onError={(msg) => setIdeasError(msg)}
                />

                {ideasError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 text-rose-600 shrink-0" />
                    <span>{ideasError}</span>
                  </div>
                )}

                <div className="border-t border-[#E2E8F0] pt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-[#64748B]">
                    {examImages.length === 0
                      ? 'Açar sözlər almaq üçün əvvəlcə imtahan şəklini yüklə.'
                      : 'Şəkillər yüklənib. Kömək almaq üçün düyməni sıx.'}
                  </p>

                  <button
                    type="button"
                    onClick={handleGenerateIdeas}
                    disabled={!canGenerateIdeas}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 whitespace-nowrap shrink-0"
                  >
                    {isGeneratingIdeas && <Loader2 className="h-4 w-4 animate-spin" />}
                    {isGeneratingIdeas
                      ? 'Hazırlanır, zəhmət olmasa gözləyin...'
                      : 'Açar Sözlər və Giriş Cümləsi Ver'}
                  </button>
                </div>
              </div>

              {/* Ideas Output */}
              {ideasResult && (
                <div ref={ideasResultsRef}>
                  <IdeasResults
                    ideas={ideasResult}
                    onUseOpeningSentence={handleUseOpeningSentence}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-[#64748B] sm:px-6">
          <span>9-cu Sinif Writing Köməkçisi · DİM Buraxılış İmtahanına Hazırlıq</span>
          <span>Minimum DİM tələbi: 35 söz</span>
        </div>
      </footer>
    </div>
  );
}
