import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  BookOpenCheck,
  Bot,
  Check,
  CircleHelp,
  Clock3,
  FileText,
  ListChecks,
  MessageCircle,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { AssistantQcmQuestion } from "@bac/shared";
import { Markdown } from "./Markdown";
import { describeAssistantError, useAskAssistant, useGenerateQcm } from "./useAssistant";
import { useAssistantHistoryStore, type ChatConversation, type ChatTurn } from "./assistantHistoryStore";

const QUESTION_COUNT_OPTIONS = [3, 5, 8, 10];

const PROMPT_SUGGESTIONS = [
  { icon: CircleHelp, key: "explain" },
  { icon: BookOpenCheck, key: "revise" },
  { icon: FileText, key: "solve" },
  { icon: Sparkles, key: "test" },
] as const;

export function AssistantPage() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<"ask" | "quiz">("ask");
  const [remainingToday, setRemainingToday] = useState<number | null>(null);

  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  const ask = useAskAssistant();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const conversations = useAssistantHistoryStore((state) => state.conversations);
  const upsertConversation = useAssistantHistoryStore((state) => state.upsertConversation);
  const removeConversation = useAssistantHistoryStore((state) => state.removeConversation);

  const [sourceText, setSourceText] = useState("");
  const [questionCount, setQuestionCount] = useState(5);
  const [quiz, setQuiz] = useState<AssistantQcmQuestion[] | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const generateQcm = useGenerateQcm();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns, pendingQuestion, ask.isPending]);

  const handleAsk = () => {
    const trimmed = question.trim();
    if (!trimmed || ask.isPending) return;
    setPendingQuestion(trimmed);
    ask.mutate(trimmed, {
      onSuccess: (res) => {
        const newTurn: ChatTurn = { id: crypto.randomUUID(), question: trimmed, answer: res.answer };
        const updatedTurns = [...turns, newTurn];
        const conversationId = activeConversationId ?? crypto.randomUUID();
        if (!activeConversationId) setActiveConversationId(conversationId);
        setTurns(updatedTurns);
        upsertConversation({
          id: conversationId,
          title: updatedTurns[0]!.question,
          turns: updatedTurns,
          updatedAt: new Date().toISOString(),
        });
        setRemainingToday(res.remainingToday);
        setQuestion("");
        setPendingQuestion(null);
      },
      onError: () => setPendingQuestion(null),
    });
  };

  const startNewConversation = () => {
    setTurns([]);
    setActiveConversationId(null);
    setPendingQuestion(null);
    setQuestion("");
    ask.reset();
    setTab("ask");
  };

  const loadConversation = (conversation: ChatConversation) => {
    setTurns(conversation.turns);
    setActiveConversationId(conversation.id);
    setPendingQuestion(null);
    setQuestion("");
    ask.reset();
    setTab("ask");
  };

  const handleDeleteConversation = (id: string) => {
    removeConversation(id);
    if (activeConversationId === id) startNewConversation();
  };

  const handleGenerateQuiz = () => {
    const trimmed = sourceText.trim();
    if (!trimmed || generateQcm.isPending) return;
    setAnswers({});
    generateQcm.mutate(
      { sourceText: trimmed, questionCount },
      {
        onSuccess: (res) => {
          setQuiz(res.questions);
          setRemainingToday(res.remainingToday);
        },
      },
    );
  };

  return (
    <section className="relative isolate flex h-full min-h-[540px] flex-1 flex-col overflow-hidden rounded-[26px] border border-white/[0.09] bg-[#0b0b10] text-white shadow-[0_30px_100px_-50px_rgba(0,0,0,0.95)] sm:rounded-[30px]">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
        <div className="absolute -right-40 -top-48 h-[440px] w-[440px] rounded-full bg-violet-600/[0.12] blur-[100px]" />
        <div className="absolute -bottom-64 left-[28%] h-[420px] w-[520px] rounded-full bg-blue-600/[0.08] blur-[110px]" />
      </div>

      <header className="flex min-h-[72px] items-center justify-between gap-3 border-b border-white/[0.07] px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-gradient-to-br from-violet-400 to-indigo-600 text-white shadow-[0_8px_28px_-12px_rgba(139,92,246,0.9)]">
            <Sparkles className="h-[19px] w-[19px]" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-[-0.02em] text-white">{t("assistant.title")}</p>
            <p className="truncate text-[11px] text-white/40">{t("assistant.subtitle")}</p>
          </div>
          <span className="mx-1 hidden h-8 w-px bg-white/[0.09] sm:block" aria-hidden="true" />
          <p className="hidden text-[10px] font-medium uppercase tracking-[0.16em] text-white/35 md:block">{t("assistant.studySpace")}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {remainingToday !== null && (
            <span className="rounded-full border border-violet-300/15 bg-violet-400/[0.07] px-3 py-1.5 text-[11px] font-medium text-violet-200/80">
              {t("assistant.requestsLeft", { count: remainingToday })}
            </span>
          )}
          <span className="hidden items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.025] px-3 py-1.5 text-[10px] text-white/45 sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
            {t("assistant.studyMode")}
          </span>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 md:grid-cols-[220px_minmax(0,1fr)] lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="hidden flex-col border-r border-white/[0.07] bg-black/15 p-4 md:flex lg:p-5">
          <button
            onClick={startNewConversation}
            className="flex h-10 items-center justify-center gap-2 rounded-xl border border-violet-300/25 bg-violet-400/[0.11] text-xs font-semibold text-violet-100 transition hover:border-violet-300/45 hover:bg-violet-400/[0.17] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/60"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t("assistant.newConversation")}
          </button>

          <p className="mb-2 mt-8 px-2 text-[9px] font-semibold uppercase tracking-[0.19em] text-white/30">{t("assistant.workspace")}</p>
          <div className="space-y-1">
            <button
              onClick={() => setTab("ask")}
              aria-pressed={tab === "ask"}
              className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition ${tab === "ask" ? "bg-white/[0.075] text-white" : "text-white/48 hover:bg-white/[0.04] hover:text-white/80"}`}
            >
              <MessageCircle className={`h-4 w-4 ${tab === "ask" ? "text-violet-300" : "text-white/40"}`} aria-hidden="true" />
              {t("assistant.aiTutor")}
            </button>
            <button
              onClick={() => setTab("quiz")}
              aria-pressed={tab === "quiz"}
              className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition ${tab === "quiz" ? "bg-white/[0.075] text-white" : "text-white/48 hover:bg-white/[0.04] hover:text-white/80"}`}
            >
              <ListChecks className={`h-4 w-4 ${tab === "quiz" ? "text-violet-300" : "text-white/40"}`} aria-hidden="true" />
              {t("assistant.quizGenerator")}
            </button>
          </div>

          <p className="mb-2 mt-8 px-2 text-[9px] font-semibold uppercase tracking-[0.19em] text-white/30">{t("assistant.history")}</p>
          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto pr-0.5">
            {conversations.length === 0 ? (
              <p className="px-2 text-[11px] leading-5 text-white/35">{t("assistant.noConversations")}</p>
            ) : (
              conversations.map((conversation) => (
                <div
                  key={conversation.id}
                  className={`group flex items-center gap-1 rounded-xl transition ${
                    activeConversationId === conversation.id ? "bg-white/[0.075]" : "hover:bg-white/[0.04]"
                  }`}
                >
                  <button onClick={() => loadConversation(conversation)} className="flex min-w-0 flex-1 items-start gap-2.5 px-2.5 py-2.5 text-left">
                    <Clock3 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-300/75" aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[11px] font-medium text-white/70">{conversation.title}</span>
                      <span className="mt-0.5 block text-[10px] text-white/35">
                        {t("assistant.questionCount", { count: conversation.turns.length })}
                      </span>
                    </span>
                  </button>
                  <button
                    onClick={() => handleDeleteConversation(conversation.id)}
                    aria-label={t("assistant.deleteConversationAria", { title: conversation.title })}
                    className="mr-1 shrink-0 rounded-lg p-1.5 text-white/0 transition hover:!text-red-300 group-hover:text-white/30"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="mt-4 rounded-2xl border border-violet-300/[0.12] bg-gradient-to-br from-violet-400/[0.09] to-blue-500/[0.04] p-3.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-300/[0.12] text-violet-200">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </div>
            <p className="mt-3 text-[11px] font-semibold text-white/85">{t("assistant.tipTitle")}</p>
            <p className="mt-1 text-[10px] leading-4 text-white/40">{t("assistant.tipDescription")}</p>
          </div>
        </aside>

        <main className="flex min-h-[520px] min-w-0 flex-col md:min-h-[560px]">
          <div className="flex min-h-[58px] items-center justify-between gap-3 border-b border-white/[0.055] px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-400/20 to-indigo-500/10 text-violet-200">
                {tab === "ask" ? <Bot className="h-4 w-4" aria-hidden="true" /> : <ListChecks className="h-4 w-4" aria-hidden="true" />}
              </span>
              <div className="min-w-0">
                <h1 className="truncate text-xs font-semibold text-white/90">{tab === "ask" ? t("assistant.aiTutor") : t("assistant.quizGenerator")}</h1>
                <p className="truncate text-[10px] text-white/35">{tab === "ask" ? t("assistant.askSubtitle") : t("assistant.quizSubtitle")}</p>
              </div>
            </div>
            <div className="flex rounded-lg border border-white/[0.07] bg-black/25 p-0.5 md:hidden">
              <button onClick={() => setTab("ask")} aria-label={t("assistant.aiTutor")} aria-pressed={tab === "ask"} className={`rounded-md p-1.5 ${tab === "ask" ? "bg-white/[0.1] text-violet-200" : "text-white/40"}`}>
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
              </button>
              <button onClick={() => setTab("quiz")} aria-label={t("assistant.quizGenerator")} aria-pressed={tab === "quiz"} className={`rounded-md p-1.5 ${tab === "quiz" ? "bg-white/[0.1] text-violet-200" : "text-white/40"}`}>
                <ListChecks className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {tab === "ask" ? (
            <>
              <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-7 sm:py-7 lg:px-10">
                {turns.length === 0 && !pendingQuestion && !ask.isError ? (
                  <div className="mx-auto flex min-h-full max-w-[790px] flex-col justify-center py-5">
                    <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-[17px] border border-violet-200/[0.18] bg-gradient-to-br from-violet-300/[0.17] to-indigo-500/[0.11] text-violet-100 shadow-[0_10px_42px_-22px_rgba(139,92,246,0.8)]">
                      <Sparkles className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.21em] text-violet-200/75">{t("assistant.subtitle")}</p>
                    <h2 className="mt-3 max-w-2xl bg-gradient-to-r from-violet-200 via-indigo-200 to-blue-200 bg-clip-text text-[32px] font-semibold leading-[1.08] tracking-[-0.045em] text-transparent sm:text-[42px]">
                      {t("assistant.heroTitle")}
                    </h2>
                    <p className="mt-4 max-w-xl text-sm leading-6 text-white/45 sm:text-[15px]">
                      {t("assistant.heroDescription")}
                    </p>

                    <div className="mt-8 grid gap-2.5 sm:grid-cols-2">
                      {PROMPT_SUGGESTIONS.map(({ icon: Icon, key }) => {
                        const title = t(`assistant.suggestions.${key}Title`);
                        const prompt = t(`assistant.suggestions.${key}Prompt`);
                        return (
                          <button
                            key={key}
                            onClick={() => setQuestion(prompt)}
                            className="group flex min-h-[72px] items-center gap-3 rounded-2xl border border-white/[0.075] bg-white/[0.025] px-3.5 py-3 text-left transition hover:border-violet-300/25 hover:bg-violet-300/[0.055] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/60 sm:px-4"
                          >
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-300/[0.12] bg-violet-300/[0.07] text-violet-200/80 transition group-hover:text-violet-100">
                              <Icon className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <span className="min-w-0">
                              <span className="block text-xs font-medium text-white/80">{title}</span>
                              <span className="mt-1 block text-[10px] leading-4 text-white/35">{prompt}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="mx-auto max-w-[790px] space-y-6 py-2">
                    {turns.map((turn) => (
                      <article key={turn.id} className="space-y-4">
                        <div className="flex justify-end">
                          <div className="max-w-[88%] rounded-2xl rounded-br-md border border-violet-300/15 bg-gradient-to-br from-violet-500/[0.2] to-indigo-500/[0.13] px-4 py-3 text-sm leading-6 text-white/90 sm:max-w-[78%] sm:px-5">
                            {turn.question}
                          </div>
                        </div>
                        <div className="flex items-start gap-3">
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-400 to-indigo-600 text-white shadow-[0_5px_18px_-10px_rgba(139,92,246,0.85)]">
                            <Sparkles className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0 max-w-[90%] rounded-2xl rounded-tl-md border border-white/[0.07] bg-white/[0.035] px-4 py-3.5 text-sm text-white/75 sm:px-5 sm:py-4">
                            <Markdown text={turn.answer} />
                          </div>
                        </div>
                      </article>
                    ))}

                    {pendingQuestion && (
                      <>
                        <div className="flex justify-end">
                          <div className="max-w-[88%] rounded-2xl rounded-br-md border border-violet-300/15 bg-gradient-to-br from-violet-500/[0.2] to-indigo-500/[0.13] px-4 py-3 text-sm leading-6 text-white/90 sm:max-w-[78%] sm:px-5">
                            {pendingQuestion}
                          </div>
                        </div>
                      </>
                    )}
                    {ask.isPending && (
                      <div className="flex items-start gap-3" role="status" aria-live="polite">
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-400 to-indigo-600 text-white">
                          <Sparkles className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="flex items-center gap-2 rounded-2xl rounded-tl-md border border-white/[0.07] bg-white/[0.035] px-4 py-3.5 text-xs text-white/45">
                          <span className="flex gap-1" aria-hidden="true"><i className="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-300" /><i className="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-300 [animation-delay:150ms]" /><i className="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-300 [animation-delay:300ms]" /></span>
                          {t("assistant.thinking")}
                        </div>
                      </div>
                    )}
                    {ask.isError && (
                      <p role="alert" className="ml-11 rounded-xl border border-red-400/15 bg-red-400/[0.06] px-3.5 py-3 text-xs leading-5 text-red-200/80">
                        {describeAssistantError(ask.error)}
                      </p>
                    )}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>

              <div className="border-t border-white/[0.06] bg-[#0b0b10]/90 px-3 pb-4 pt-3 sm:px-6 sm:pb-5 sm:pt-4 lg:px-10">
                <div className="mx-auto max-w-[790px]">
                  <div className="rounded-[20px] border border-white/[0.11] bg-[#111117] p-2 shadow-[0_16px_48px_-28px_rgba(0,0,0,0.95)] transition focus-within:border-violet-300/35 focus-within:shadow-[0_0_0_3px_rgba(167,139,250,0.06),0_16px_48px_-28px_rgba(0,0,0,0.95)]">
                    <textarea
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          handleAsk();
                        }
                      }}
                      rows={2}
                      placeholder={t("assistant.inputPlaceholder")}
                      aria-label={t("assistant.inputAriaLabel")}
                      className="block max-h-36 min-h-[54px] w-full resize-y border-0 bg-transparent px-3 py-2 text-sm leading-6 text-white outline-none placeholder:text-white/30 focus:ring-0"
                    />
                    <div className="flex items-center justify-between gap-3 px-1 pb-0.5">
                      <p className="pl-2 text-[9px] text-white/30 sm:text-[10px]">{t("assistant.sendHint")} <span className="text-white/15">·</span> {t("assistant.sendHintShift")}</p>
                      <button
                        onClick={handleAsk}
                        disabled={ask.isPending || !question.trim()}
                        aria-label={ask.isPending ? t("assistant.thinkingAria") : t("assistant.sendAria")}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-300 to-indigo-500 text-white shadow-[0_6px_20px_-10px_rgba(139,92,246,0.9)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-200/70 disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        <ArrowUp className="h-[18px] w-[18px]" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-2 text-center text-[9px] text-white/25 sm:text-[10px]">{t("assistant.disclaimer")}</p>
                </div>
              </div>
            </>
          ) : (
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-7 sm:py-7 lg:px-10">
              <div className="mx-auto max-w-[900px]">
                <div className="mb-6 max-w-2xl">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.21em] text-violet-200/75">{t("assistant.quiz.eyebrow")}</p>
                  <h2 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-white sm:text-3xl">{t("assistant.quiz.title")}</h2>
                  <p className="mt-2 text-sm leading-6 text-white/45">{t("assistant.quiz.description")}</p>
                </div>

                <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_230px]">
                  <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3.5 sm:rounded-[22px] sm:p-4">
                    <label htmlFor="assistant-source" className="mb-2.5 flex items-center gap-2 text-xs font-medium text-white/75">
                      <FileText className="h-4 w-4 text-violet-300" aria-hidden="true" />
                      {t("assistant.quiz.studyMaterialLabel")}
                    </label>
                    <textarea
                      id="assistant-source"
                      value={sourceText}
                      onChange={(e) => setSourceText(e.target.value)}
                      rows={9}
                      placeholder={t("assistant.quiz.sourcePlaceholder")}
                      className="w-full resize-y rounded-xl border border-white/[0.07] bg-[#0b0b10] px-3.5 py-3 text-sm leading-6 text-white outline-none placeholder:text-white/28 focus:border-violet-300/35 focus:ring-2 focus:ring-violet-300/[0.08] sm:px-4"
                    />
                    {generateQcm.isError && (
                      <p role="alert" className="mt-3 rounded-xl border border-red-400/15 bg-red-400/[0.06] px-3 py-2.5 text-xs leading-5 text-red-200/80">
                        {describeAssistantError(generateQcm.error)}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 sm:rounded-[22px] sm:p-5">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-300/[0.09] text-violet-200">
                      <ListChecks className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <p className="mt-4 text-sm font-semibold text-white/85">{t("assistant.quiz.settingsTitle")}</p>
                    <p className="mt-1 text-xs leading-5 text-white/40">{t("assistant.quiz.settingsDescription")}</p>
                    <div className="mt-4 grid grid-cols-4 gap-1.5">
                      {QUESTION_COUNT_OPTIONS.map((count) => (
                        <button
                          key={count}
                          onClick={() => setQuestionCount(count)}
                          aria-pressed={questionCount === count}
                          className={`rounded-lg border py-2 text-xs font-medium transition ${questionCount === count ? "border-violet-300/30 bg-violet-300/[0.13] text-violet-100" : "border-white/[0.07] bg-black/20 text-white/45 hover:border-white/15 hover:text-white/75"}`}
                        >
                          {count}
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={handleGenerateQuiz}
                      disabled={generateQcm.isPending || !sourceText.trim()}
                      className="mt-auto flex min-h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-400 to-indigo-500 px-4 py-2 text-xs font-semibold text-white shadow-[0_8px_24px_-14px_rgba(139,92,246,0.85)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-200/70 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      {generateQcm.isPending ? t("assistant.quiz.generating") : t("assistant.quiz.generate")}
                    </button>
                  </div>
                </div>

                {quiz && (
                  <div className="mt-6 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-violet-200/70">{t("assistant.quiz.practiceSet")}</p>
                        <h3 className="mt-1 text-base font-semibold text-white">{t("assistant.questionCount", { count: quiz.length })}</h3>
                      </div>
                      <button onClick={() => { setQuiz(null); setAnswers({}); }} className="rounded-lg px-3 py-2 text-[11px] font-medium text-white/45 transition hover:bg-white/[0.05] hover:text-white/80">{t("assistant.quiz.clearResults")}</button>
                    </div>
                    {quiz.map((item, questionIndex) => {
                      const selected = answers[questionIndex];
                      const answered = selected !== undefined;
                      return (
                        <article key={questionIndex} className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 sm:p-5">
                          <div className="mb-4 flex items-start gap-3 text-sm font-medium leading-6 text-white/90">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-violet-300/[0.1] text-[10px] font-semibold text-violet-200">{questionIndex + 1}</span>
                            <div className="min-w-0 pt-0.5"><Markdown text={item.question} /></div>
                          </div>
                          <div className="space-y-2 pl-0 sm:pl-9">
                            {item.options.map((option, optionIndex) => {
                              const correct = optionIndex === item.correctIndex;
                              const selectedOption = selected === optionIndex;
                              let optionStyle = "border-white/[0.07] text-white/65 hover:border-violet-300/25 hover:bg-violet-300/[0.035]";
                              if (answered && correct) optionStyle = "border-emerald-400/30 bg-emerald-400/[0.08] text-emerald-100";
                              else if (answered && selectedOption) optionStyle = "border-red-400/30 bg-red-400/[0.07] text-red-100";
                              return (
                                <button
                                  key={optionIndex}
                                  onClick={() => !answered && setAnswers((previous) => ({ ...previous, [questionIndex]: optionIndex }))}
                                  disabled={answered}
                                  className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs leading-5 transition ${optionStyle}`}
                                >
                                  <span className="min-w-0"><Markdown text={option} /></span>
                                  {answered && correct && <Check className="h-4 w-4 shrink-0" aria-label={t("assistant.quiz.correctAnswer")} />}
                                  {answered && selectedOption && !correct && <X className="h-4 w-4 shrink-0" aria-label={t("assistant.quiz.incorrectAnswer")} />}
                                </button>
                              );
                            })}
                          </div>
                          {answered && <div className="mt-3 pl-0 text-xs leading-5 text-white/45 sm:pl-9"><Markdown text={item.explanation} /></div>}
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </section>
  );
}
