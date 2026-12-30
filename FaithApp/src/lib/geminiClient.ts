export interface WritingAssistRequest {
  action: 'brainstorm' | 'improve_hook' | 'structure_script' | 'captions' | 'clarity' | 'repurpose' | 'custom';
  title: string;
  category: string;
  series: string;
  content: string;
  customInstruction?: string;
}

export interface GermanTutorResponse {
  germanReply: string;
  englishTranslation: string;
  corrections: { original: string; corrected: string; explanation: string }[];
  pronunciationTips: { word: string; guide: string }[];
  newVocabulary: { german: string; english: string; example: string; pronunciation: string }[];
  encouragement: string;
}

export interface CheckInPlanResponse {
  headline: string;
  steps: { block: string; action: string }[];
  guardrailNote: string;
}

export interface ProcrastinationCoachResponse {
  honestNote: string;
  smallestFirstAction: string;
  steps: string[];
  suggestedMinutes: number;
  encouragement: string;
}

async function postJson<T>(url: string, payload: unknown): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : 'Request failed. Please try again.');
  }
  return data as T;
}

export function requestWritingAssist(payload: WritingAssistRequest) {
  return postJson<{ suggestion: string }>('/api/gemini/writing', payload);
}

export function requestGermanTutor(payload: {
  mode: string;
  level: string;
  monthFocus: string;
  history: { role: 'faith' | 'tutor'; text: string }[];
  message: string;
}) {
  return postJson<GermanTutorResponse>('/api/gemini/german', payload);
}

export function requestCompanionReply(payload: {
  message: string;
  history: { role: 'user' | 'assistant'; text: string }[];
  context: Record<string, unknown>;
}) {
  return postJson<{ reply: string }>('/api/gemini/companion', payload);
}

export function requestCheckInPlan(payload: {
  mood: string;
  timeAvailable: string;
  topPriority: string;
  context: Record<string, unknown>;
}) {
  return postJson<CheckInPlanResponse>('/api/gemini/checkin-plan', payload);
}

export function requestProcrastinationCoach(payload: {
  avoiding: string;
  whyStuck?: string;
}) {
  return postJson<ProcrastinationCoachResponse>('/api/gemini/procrastination', payload);
}

export function requestMonthlyReportInsights(payload: {
  monthLabel: string;
  data: Record<string, unknown>;
}) {
  return postJson<{ suggestions: string }>('/api/gemini/monthly-report', payload);
}
