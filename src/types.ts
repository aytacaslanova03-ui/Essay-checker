export interface ImagePayload {
  mimeType: string;
  data: string; // base64 without data URL prefix
}

export type CriterionStatus = 'good' | 'warning' | 'needs_improvement';

export interface CriterionEvaluation {
  status: CriterionStatus;
  scoreLabel: string;
  comment: string;
}

export interface MistakeCorrection {
  wrong: string;
  correct: string;
  explanationAz: string;
}

export interface EvaluationResult {
  isHandwritten: boolean;
  transcribedText: string;
  wordCount: number;
  meetsMinWords: boolean;
  overallScore: number;
  overallSummary: string;
  under35Suggestion: string;
  criteria: {
    wordCountCriterion: CriterionEvaluation;
    content: CriterionEvaluation;
    structure: CriterionEvaluation;
    vocabulary: CriterionEvaluation;
    grammar: CriterionEvaluation;
  };
  corrections: MistakeCorrection[];
  improvedEssay: string;
  highlightedConnectors: string[];
}

export interface VocabularyItem {
  english: string;
  partOfSpeechAz: string;
  azerbaijani: string;
}

export interface ConnectorItem {
  english: string;
  azerbaijani: string;
  usageTipAz: string;
}

export interface OpeningSentenceItem {
  english: string;
  explanationAz: string;
}

export interface IdeasResult {
  sceneSummaryAz: string;
  vocabulary: VocabularyItem[];
  connectors: ConnectorItem[];
  openingSentences: OpeningSentenceItem[];
}
