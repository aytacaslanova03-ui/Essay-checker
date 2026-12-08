import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { CriterionEvaluation, CriterionStatus, EvaluationResult } from '../types';

interface EvaluationResultsProps {
  result: EvaluationResult;
}

function getStatusBadge(status: CriterionStatus): {
  icon: React.ReactNode;
  containerClass: string;
} {
  if (status === 'good') {
    return {
      icon: <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />,
      containerClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    };
  }
  if (status === 'warning') {
    return {
      icon: <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />,
      containerClass: 'bg-amber-50 text-amber-800 border-amber-200',
    };
  }
  return {
    icon: <XCircle className="h-4 w-4 text-rose-600 shrink-0" />,
    containerClass: 'bg-rose-50 text-rose-800 border-rose-200',
  };
}

function renderHighlightedEssay(text: string, connectors: string[]): React.ReactNode {
  if (!connectors || connectors.length === 0) {
    return text;
  }

  const escaped = connectors
    .map((c) => c.trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

  if (escaped.length === 0) return text;

  const regex = new RegExp(`\\b(${escaped.join('|')})\\b`, 'gi');
  const parts = text.split(regex);

  return parts.map((part, idx) => {
    const isConnector = escaped.some((pattern) => new RegExp(`^${pattern}$`, 'i').test(part));
    if (isConnector) {
      return (
        <span
          key={idx}
          className="rounded bg-blue-50 px-1.5 py-0.5 font-semibold text-[#1D4ED8]"
        >
          {part}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const EvaluationResults: React.FC<EvaluationResultsProps> = ({ result }) => {
  const [copied, setCopied] = useState(false);

  const criteriaRows: Array<{ key: string; title: string; data: CriterionEvaluation }> = [
    {
      key: 'wordCount',
      title: '1. Söz Sayı (Minimum 35 söz)',
      data: result.criteria.wordCountCriterion,
    },
    {
      key: 'content',
      title: '2. Məzmun və Şəkillərə Uyğunluq (Content)',
      data: result.criteria.content,
    },
    {
      key: 'structure',
      title: '3. Struktur və Bağlayıcılıq (Structure & Cohesion)',
      data: result.criteria.structure,
    },
    {
      key: 'vocabulary',
      title: '4. Lüğət Ehtiyatı (Vocabulary)',
      data: result.criteria.vocabulary,
    },
    {
      key: 'grammar',
      title: '5. Qrammatika və Orfoqrafiya (Grammar & Spelling)',
      data: result.criteria.grammar,
    },
  ];

  const handleCopyImproved = async () => {
    try {
      await navigator.clipboard.writeText(result.improvedEssay);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard might be blocked in some contexts; fail silently
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Ümumi Nəticə və Söz Sayı */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
        <div className="flex flex-col gap-4 border-b border-[#E2E8F0] pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-semibold text-[#1E293B]">Ümumi Nəticə və Söz Sayı</h3>
            <p className="mt-1 text-sm text-[#64748B]">
              DİM qiymətləndirmə meyarlarına əsaslanan sınaq təhlili
            </p>
          </div>
          <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-left sm:text-right shrink-0">
            <div className="text-xs font-medium text-[#1D4ED8]">Ümumi sınaq qiymətləndirməsi</div>
            <div className="mt-0.5 font-mono text-2xl font-semibold text-[#1E293B] tabular-nums">
              {result.overallScore} / 10 <span className="text-sm font-medium text-[#475569]">bal</span>
            </div>
          </div>
        </div>

        {/* If handwritten image was used, show transcribed text first */}
        {result.isHandwritten && result.transcribedText && (
          <div className="mt-5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1E293B]">
              <FileText className="h-4 w-4 text-[#2563EB]" />
              Oxunan mətn
            </div>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#334155]">
              {result.transcribedText}
            </p>
          </div>
        )}

        {/* Word Count Confirmation */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium bg-[#F8FAFC] border-[#E2E8F0]">
          <div className="flex items-center gap-2.5 text-[#1E293B]">
            <span className="font-mono tabular-nums font-semibold">Söz sayı: {result.wordCount} söz</span>
            <span aria-hidden="true" className="text-[#94A3B8]">·</span>
            <span className="text-[#475569]">Minimum DİM tələbi: 35 söz</span>
          </div>
          {result.meetsMinWords ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              35 söz tələbi ödənilib
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Minimum 35 söz tələbinə çatmayıb
            </span>
          )}
        </div>

        {/* Teacher Summary */}
        <p className="mt-4 text-base leading-relaxed text-[#334155]">{result.overallSummary}</p>

        {/* Under 35 words actionable sentence suggestion */}
        {!result.meetsMinWords && result.under35Suggestion && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/80 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-900">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
              35 sözə çatmaq üçün müəllim tövsiyəsi
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-amber-900">{result.under35Suggestion}</p>
          </div>
        )}
      </section>

      {/* 2. DİM Meyarları üzrə Təhlil */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
        <h3 className="text-lg font-semibold text-[#1E293B]">DİM Meyarları üzrə Təhlil</h3>
        <p className="mt-1 text-sm text-[#64748B]">
          Hər meyar üzrə güclü tərəflər və təkmilləşdirmə tövsiyələri
        </p>

        <div className="mt-4 divide-y divide-[#E2E8F0]">
          {criteriaRows.map((row) => {
            const badge = getStatusBadge(row.data.status);
            return (
              <div key={row.key} className="py-4 first:pt-2 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-[#1E293B]">{row.title}</h4>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium ${badge.containerClass}`}
                  >
                    {badge.icon}
                    {row.data.scoreLabel}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#475569]">{row.data.comment}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Səhvlərin İzahlı Düzəlişi */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
        <h3 className="text-lg font-semibold text-[#1E293B]">Səhvlərin İzahlı Düzəlişi</h3>
        <p className="mt-1 text-sm text-[#64748B]">
          Mətndəki qrammatika, zaman forması və orfoqrafiya düzəlişləri
        </p>

        {result.corrections.length === 0 ? (
          <div className="mt-4 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-emerald-900">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            <span>Əla iş! Essendə ciddi qrammatik və ya orfoqrafik səhv aşkar edilmədi.</span>
          </div>
        ) : (
          <div className="mt-4 divide-y divide-[#E2E8F0]">
            {result.corrections.map((item, idx) => (
              <div key={idx} className="py-3.5 first:pt-1 last:pb-0">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="rounded-md bg-rose-50 px-2 py-0.5 font-medium text-rose-800 line-through decoration-rose-400">
                    {item.wrong}
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#64748B] shrink-0" />
                  <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-800">
                    {item.correct}
                  </span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">{item.explanationAz}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 4. Nümunə Təkmilləşdirilmiş Esse */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#2563EB]" />
            <h3 className="text-lg font-semibold text-[#1E293B]">Nümunə Təkmilləşdirilmiş Esse</h3>
          </div>
          <button
            type="button"
            onClick={handleCopyImproved}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#1E293B] transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Kopyalandı
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#64748B]" />
                Mətni kopyala
              </>
            )}
          </button>
        </div>
        <p className="mt-1 text-sm text-[#64748B]">
          Sənin hekayə xəttin əsasında hazırlanmış 45–65 sözlük təbii nümunə (bağlayıcı sözlər mavi rənglə seçilib)
        </p>

        <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 text-base leading-relaxed text-[#1E293B]">
          {renderHighlightedEssay(result.improvedEssay, result.highlightedConnectors)}
        </div>
      </section>
    </div>
  );
};
