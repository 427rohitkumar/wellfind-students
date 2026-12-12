"use client";

import { useState } from "react";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Loader2,
  Send,
  XCircle,
} from "lucide-react";
import type {
  PracticeQuestion,
  QuestionSubmissionRecord,
} from "@/lib/types";

interface PracticeQuestionsSectionProps {
  lessonId: string | number;
  questions: PracticeQuestion[];
  submissions: Record<string, QuestionSubmissionRecord>;
  legacyDoneKeys: string[];
  onSubmitQuestion: (
    questionKey: string,
    payload: {
      selectedOption?: string;
      answerText?: string;
      markDone?: boolean;
    }
  ) => Promise<void>;
}

function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function PracticeQuestionsSection({
  lessonId,
  questions,
  submissions,
  legacyDoneKeys,
  onSubmitQuestion,
}: PracticeQuestionsSectionProps) {
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [draftAnswers, setDraftAnswers] = useState<Record<string, string>>({});
  const [reattempting, setReattempting] = useState<Record<string, boolean>>({});
  const [revealedAnswers, setRevealedAnswers] = useState<Record<string, boolean>>({});
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [errorByKey, setErrorByKey] = useState<Record<string, string>>({});

  const totalQ = questions.length;
  const completedQ = questions.filter((pq, idx) => {
    const qKey = pq.id ? String(pq.id) : `q_${idx}`;
    return submissions[qKey]?.status === "completed" || legacyDoneKeys.includes(qKey);
  }).length;
  const remainingQ = Math.max(0, totalQ - completedQ);
  const pctQ = totalQ > 0 ? Math.round((completedQ / totalQ) * 100) : 0;

  let quizCorrect = 0;
  let quizWrong = 0;
  questions.forEach((pq, idx) => {
    const qKey = pq.id ? String(pq.id) : `q_${idx}`;
    const sub = submissions[qKey];
    if (sub?.type === "mcq" && typeof sub.isCorrect === "boolean") {
      if (sub.isCorrect) quizCorrect += 1;
      else quizWrong += 1;
    }
  });

  const handleSubmit = async (
    qKey: string,
    payload: { selectedOption?: string; answerText?: string; markDone?: boolean }
  ) => {
    setSavingKey(qKey);
    setErrorByKey((prev) => ({ ...prev, [qKey]: "" }));
    try {
      await onSubmitQuestion(qKey, payload);
      setReattempting((prev) => ({ ...prev, [qKey]: false }));
    } catch (err) {
      setErrorByKey((prev) => ({
        ...prev,
        [qKey]: err instanceof Error ? err.message : "Could not save response.",
      }));
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="mt-12 border-t border-slate-200 pt-10">
      <section className="wf-practice-box relative overflow-hidden rounded-2xl border-2 border-[#101D36]/20 bg-gradient-to-b from-[#F4F8FC] via-white to-[#F8FAFC] p-5 shadow-xs sm:p-7">
        {/* Decorative textbook corner brackets */}
        <span className="wf-practice-corner pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 rounded-tl border-l-2 border-t-2 border-[#35D0BA]" />
        <span className="wf-practice-corner pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 rounded-tr border-r-2 border-t-2 border-[#35D0BA]" />
        <span className="wf-practice-corner pointer-events-none absolute bottom-2.5 left-2.5 h-3.5 w-3.5 rounded-bl border-b-2 border-l-2 border-[#35D0BA]" />
        <span className="wf-practice-corner pointer-events-none absolute bottom-2.5 right-2.5 h-3.5 w-3.5 rounded-br border-b-2 border-r-2 border-[#35D0BA]" />

        {/* Header + Tracking Stats */}
        <div className="border-b-2 border-dashed border-[#101D36]/15 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="wf-practice-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#101D36] text-[#35D0BA] shadow-xs">
                <BookOpen className="h-5 w-5" />
              </span>
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-widest text-[#0F6F63]">
                  Chapter-End Assessment
                </div>
                <h3 className="text-lg font-extrabold text-[#101D36]">
                  Practice Questions
                </h3>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="wf-practice-pill rounded-full border border-[#101D36]/15 bg-white px-2.5 py-1 font-bold text-[#101D36]">
                {totalQ} Total
              </span>
              <span className="wf-practice-pill wf-no-print rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-bold text-emerald-700">
                {completedQ} Completed
              </span>
              <span className="wf-practice-pill wf-no-print rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 font-bold text-amber-700">
                {remainingQ} Remaining
              </span>
              {quizCorrect + quizWrong > 0 && (
                <span className="wf-practice-pill wf-no-print rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 font-bold text-sky-800">
                  Quiz: {quizCorrect} Sahi · {quizWrong} Galat
                </span>
              )}
            </div>
          </div>

          <div className="wf-no-print mt-3 flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200/80">
              <div
                className="h-full rounded-full bg-[#35D0BA] transition-all duration-300"
                style={{ width: `${pctQ}%` }}
              />
            </div>
            <span className="text-[11px] font-bold text-[#0F6F63]">
              {pctQ}% done
            </span>
          </div>
        </div>

        <ol className="mt-5 space-y-5">
          {questions.map((pq, i) => {
            const qKey = pq.id ? String(pq.id) : `q_${i}`;
            const sub = submissions[qKey];
            const isCompleted =
              sub?.status === "completed" || legacyDoneKeys.includes(qKey);
            const qType =
              pq.type === "long" || pq.type === "short" ? pq.type : "mcq";
            const isDynamicMcq = qType === "mcq" && pq.mcqMode === "dynamic";
            const qText =
              pq.text || pq.question || pq.prompt || `Question ${i + 1}`;
            const isSaving = savingKey === qKey;
            const errMsg = errorByKey[qKey] || "";
            const isShown = Boolean(revealedAnswers[qKey]);

            const minWords =
              Number(pq.minWords) > 0
                ? Number(pq.minWords)
                : qType === "long"
                ? 50
                : 15;
            const currentAnswerText =
              draftAnswers[qKey] !== undefined
                ? draftAnswers[qKey]
                : sub?.answerText || "";
            const wordCount = countWords(currentAnswerText);
            const meetsMinWords = wordCount >= minWords;

            const currentMcqSelection =
              selectedOptions[qKey] !== undefined
                ? selectedOptions[qKey]
                : sub?.selectedOption || "";
            const showDynamicResult =
              isDynamicMcq &&
              sub?.status === "completed" &&
              typeof sub.isCorrect === "boolean" &&
              !reattempting[qKey];

            return (
              <li
                key={`${lessonId}-${qKey}`}
                className="wf-practice-item rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    {qType === "mcq" && !isDynamicMcq && (
                      <input
                        id={`pq-${lessonId}-${i}`}
                        type="checkbox"
                        checked={isCompleted}
                        disabled={isSaving}
                        onChange={() =>
                          void handleSubmit(qKey, { markDone: !isCompleted })
                        }
                        aria-label={`Mark question ${i + 1} as completed`}
                        className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 accent-[#0F6F63]"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-[#101D36]">
                          Q{i + 1}.
                        </span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#53647D]">
                          {isDynamicMcq
                            ? "Dynamic Quiz"
                            : qType === "mcq"
                            ? "MCQ"
                            : qType === "long"
                            ? `Long Descriptive · Min ${minWords} words`
                            : `Short Descriptive · Min ${minWords} words`}
                        </span>
                        {isCompleted && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" />
                            Completed
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-[15px] leading-relaxed text-[#1E293B]">
                        {qText}
                      </p>
                    </div>
                  </div>
                </div>

                {/* DYNAMIC QUIZ MCQ */}
                {isDynamicMcq && Array.isArray(pq.options) && pq.options.length > 0 && (
                  <div className="wf-no-print mt-3 space-y-2">
                    <div className="grid gap-2 sm:grid-cols-2">
                      {pq.options.map((opt, oi) => {
                        const letter = String.fromCharCode(65 + oi);
                        const isPicked = currentMcqSelection === opt;
                        let cardCls =
                          "border-slate-200 bg-slate-50/60 text-[#344054] hover:border-[#35D0BA] hover:bg-white";
                        if (showDynamicResult && isPicked) {
                          cardCls = sub?.isCorrect
                            ? "border-emerald-500 bg-emerald-50 text-emerald-900"
                            : "border-rose-400 bg-rose-50 text-rose-900";
                        } else if (isPicked) {
                          cardCls =
                            "border-[#101D36] bg-[#EAF0F8] text-[#101D36]";
                        }

                        return (
                          <button
                            key={oi}
                            type="button"
                            disabled={showDynamicResult || isSaving}
                            onClick={() =>
                              setSelectedOptions((prev) => ({
                                ...prev,
                                [qKey]: opt,
                              }))
                            }
                            className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition ${cardCls}`}
                          >
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current/25 bg-white/80 text-xs font-bold">
                              {letter}
                            </span>
                            <span className="min-w-0 flex-1">{opt}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      {!showDynamicResult ? (
                        <button
                          type="button"
                          disabled={!currentMcqSelection || isSaving}
                          onClick={() =>
                            void handleSubmit(qKey, {
                              selectedOption: currentMcqSelection,
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#101D36] px-4 py-2 text-xs font-bold text-[#35D0BA] transition hover:bg-[#1E3154] disabled:opacity-50"
                        >
                          {isSaving ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Send className="h-3.5 w-3.5" />
                          )}
                          Check Answer
                        </button>
                      ) : (
                        <>
                          {sub?.isCorrect ? (
                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="h-4 w-4" />
                              Sahi Jawab!
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 border border-rose-200">
                              <XCircle className="h-4 w-4" />
                              Galat · Correct: {pq.answer || "See explanation"}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setReattempting((prev) => ({
                                ...prev,
                                [qKey]: true,
                              }))
                            }
                            className="text-xs font-semibold text-[#53647D] hover:text-[#101D36] hover:underline"
                          >
                            Re-attempt
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}

                {/* STATIC MCQ */}
                {qType === "mcq" &&
                  !isDynamicMcq &&
                  Array.isArray(pq.options) &&
                  pq.options.length > 0 && (
                    <ol className="mt-2 list-[lower-alpha] space-y-1 pl-6 text-sm text-[#344054]">
                      {pq.options.map((opt, oi) => (
                        <li key={oi}>{opt}</li>
                      ))}
                    </ol>
                  )}

                {/* SHORT & LONG DESCRIPTIVE INPUT BOX */}
                {(qType === "short" || qType === "long") && (
                  <div className="wf-no-print mt-3 space-y-2">
                    <textarea
                      rows={qType === "long" ? 5 : 3}
                      value={currentAnswerText}
                      onChange={(e) =>
                        setDraftAnswers((prev) => ({
                          ...prev,
                          [qKey]: e.target.value,
                        }))
                      }
                      placeholder={
                        qType === "long"
                          ? `Write your detailed answer here (minimum ${minWords} words)...`
                          : `Write your short answer here (minimum ${minWords} words)...`
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-sm text-[#101D36] outline-none transition focus:border-[#35D0BA] focus:bg-white"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`text-xs font-bold ${
                          meetsMinWords ? "text-emerald-700" : "text-amber-700"
                        }`}
                      >
                        {wordCount} / {minWords} words{" "}
                        {meetsMinWords
                          ? "✓ Requirement met"
                          : `(${minWords - wordCount} more needed)`}
                      </span>

                      <button
                        type="button"
                        disabled={!meetsMinWords || isSaving}
                        onClick={() =>
                          void handleSubmit(qKey, {
                            answerText: currentAnswerText,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#101D36] px-4 py-2 text-xs font-bold text-[#35D0BA] transition hover:bg-[#1E3154] disabled:opacity-50"
                      >
                        {isSaving ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Send className="h-3.5 w-3.5" />
                        )}
                        {isCompleted ? "Update Answer" : "Save Answer"}
                      </button>
                    </div>
                  </div>
                )}

                {errMsg && (
                  <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {errMsg}
                  </div>
                )}

                {/* Hint & Model Answer Toggle (hidden until Dynamic Quiz answered, or always available for Static/Descriptive) */}
                {(pq.answer || pq.explanation || pq.hint) &&
                  (!isDynamicMcq || showDynamicResult) && (
                    <div className="wf-no-print mt-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedAnswers((prev) => ({
                            ...prev,
                            [qKey]: !prev[qKey],
                          }))
                        }
                        className="text-xs font-semibold text-[#0F6F63] hover:underline"
                      >
                        {isShown
                          ? "Hide Reference Answer"
                          : pq.hint && !pq.answer
                          ? "Show Hint"
                          : "Show Reference Answer"}
                      </button>
                      {isShown && (
                        <div className="mt-1.5 border-l-2 border-[#35D0BA] pl-3 text-sm text-[#334155]">
                          {pq.hint && (
                            <p className="text-xs text-[#53647D]">
                              <strong>Hint:</strong> {pq.hint}
                            </p>
                          )}
                          {pq.answer && (
                            <p className="font-semibold text-[#101D36]">
                              Ans: {pq.answer}
                            </p>
                          )}
                          {pq.explanation && (
                            <p className="mt-0.5 text-xs text-[#53647D]">
                              {pq.explanation}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
