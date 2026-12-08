import React from 'react';
import { ArrowUpRight, BookOpen, Link2, PenLine } from 'lucide-react';
import type { IdeasResult } from '../types';

interface IdeasResultsProps {
  ideas: IdeasResult;
  onUseOpeningSentence: (sentence: string) => void;
}

export const IdeasResults: React.FC<IdeasResultsProps> = ({ ideas, onUseOpeningSentence }) => {
  return (
    <div className="space-y-6">
      {/* Scene Summary */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
        <h3 className="text-lg font-semibold text-[#1E293B]">Şəkillərdəki Hadisənin Qısa Xülasəsi</h3>
        <p className="mt-2 text-base leading-relaxed text-[#475569]">{ideas.sceneSummaryAz}</p>
      </section>

      {/* Vocabulary 8-10 verbs & nouns */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-[#2563EB]" />
          <h3 className="text-lg font-semibold text-[#1E293B]">Şəkillərə Uyğun Açar Sözlər</h3>
        </div>
        <p className="mt-1 text-sm text-[#64748B]">
          Hekayəni qurmaq üçün faydalı ingiliscə feillər və isimlər
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {ideas.vocabulary.map((item, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3"
            >
              <div>
                <div className="text-sm font-semibold text-[#1E293B]">{item.english}</div>
                <div className="mt-0.5 text-xs text-[#64748B]">{item.partOfSpeechAz}</div>
              </div>
              <div className="text-right text-sm font-medium text-[#334155]">{item.azerbaijani}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 4 Sequence Connectors */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
        <div className="flex items-center gap-2">
          <Link2 className="h-5 w-5 text-[#2563EB]" />
          <h3 className="text-lg font-semibold text-[#1E293B]">Ardıcıllıq Bağlayıcıları</h3>
        </div>
        <p className="mt-1 text-sm text-[#64748B]">
          Cümlələri məntiqli şəkildə birləşdirmək üçün 4 əsas bağlayıcı söz
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {ideas.connectors.map((conn, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-semibold text-[#1D4ED8]">{conn.english}</span>
                <span className="text-xs font-medium text-[#475569]">{conn.azerbaijani}</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">{conn.usageTipAz}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 2 Sample Opening Sentences */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
        <div className="flex items-center gap-2">
          <PenLine className="h-5 w-5 text-[#2563EB]" />
          <h3 className="text-lg font-semibold text-[#1E293B]">Başlamaq üçün 2 Nümunə Giriş Cümləsi</h3>
        </div>
        <p className="mt-1 text-sm text-[#64748B]">
          Bütün esseni əvəz etmir — yalnız ilk addımı atmaq üçün nümunədir
        </p>

        <div className="mt-4 space-y-3">
          {ideas.openingSentences.map((item, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
            >
              <p className="text-base font-medium text-[#1E293B]">“{item.english}”</p>
              <p className="mt-1.5 text-sm text-[#475569]">{item.explanationAz}</p>
              <div className="mt-3">
                <button
                  type="button"
                  onClick={() => onUseOpeningSentence(item.english)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#2563EB] transition-colors hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] whitespace-nowrap shrink-0"
                >
                  Bu cümlə ilə yazmağa başla
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
