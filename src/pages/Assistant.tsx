import { useEffect, useRef, useState } from "react";
import {
  Bot,
  Send,
  User,
  Sparkles,
  TrendingUp,
  Wallet,
  Lightbulb,
  Loader2,
  AlertCircle,
  Plus,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import AIConsentCard from "../components/assistant/AIConsentCard";
import { getAIConsent, acceptAIConsent, revokeAIConsent, type AIConsent } from "../services/aiConsentService";
import {
  authenticatedFetch,
} from "../services/authenticatedFetch";

import {
  getSessionToken,
  getSessionSnapshot,
  isCurrentSession as isAuthSessionCurrent,
} from "../utils/authSession";

import AIUsageCard from "../components/assistant/AIUsageCard";

import { getAIUsage } from "../services/aiUsageService";

import type { AIUsageResponse } from "../types/aiUsage";

interface Message {
  id: string;
  role: "assistant" | "user";
  content: string;
}


const MAX_MESSAGE_LENGTH = 1000;
const MAX_HISTORY_MESSAGES = 10;
const MAX_HISTORY_MESSAGE_LENGTH = 4000;
const MAX_HISTORY_BYTES = 24 * 1024;
const MAX_RESPONSE_BYTES = 128 * 1024;

// Limites adicionais de segurança
const MAX_CONVERSATION_MESSAGES = 100;
const MAX_REPLY_LENGTH = 16_000;


const suggestions = [
  "Como estão minhas finanças?",
  "Quanto gastei este mês?",
  "Qual minha maior categoria de gastos?",
  "Como posso economizar?",
];

const initialMessage: Message = {
  id: "welcome",
  role: "assistant",
  content:
    "Olá! Sou o assistente financeiro do FinanTech AI, agora integrado ao Google Gemini. Posso analisar suas movimentações e ajudar você a organizar melhor suas finanças. Como posso ajudar?",
};



async function readBoundedJSON(response: Response): Promise<unknown> {
  if (!response.body) {
    throw new Error("O servidor retornou uma resposta vazia.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let text = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_RESPONSE_BYTES) {
        throw new Error("A resposta excedeu o limite permitido.");
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    return JSON.parse(text) as unknown;
  } finally {
    void reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}

export default function Assistant() {
  // ==========================================
  // 1. ESTADOS DA CONVERSA
  // ==========================================

  const [messages, setMessages] =
    useState<Message[]>([initialMessage]);

  const [input, setInput] = useState("");

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  // ==========================================
  // 2. ESTADOS DO CONSENTIMENTO
  // ==========================================

  const [consent, setConsent] =
    useState<AIConsent | null>(null);

  const [consentLoading, setConsentLoading] =
    useState(true);

  const [consentError, setConsentError] =
    useState<string | null>(null);

  // ==========================================
  // ESTADOS DE CONSUMO DA IA
  // ==========================================

  const [usage, setUsage] =
    useState<AIUsageResponse | null>(null);

  const [usageLoading, setUsageLoading] =
    useState(true);

  const [usageError, setUsageError] =
    useState<string | null>(null);

  const usageControllerRef =
    useRef<AbortController | null>(null);

  const canSendMessage =
    !usageLoading &&
    !usageError &&
    usage !== null &&
    usage.assistantEnabled &&
    usage.daily.remaining > 0 &&
    usage.monthly.remaining > 0;

  // ==========================================
  // 3. CONTROLE DE REQUISIÇÕES
  // ==========================================

  const consentBusy = useRef(false);
  const consentControllerRef = useRef<AbortController | null>(null);

  const sendingRef = useRef(false);

  const mountedRef = useRef(false);

  const lifecycleRef = useRef(0);

  const componentSessionRef = useRef<
    ReturnType<typeof getSessionSnapshot>
  >(null);

  const controllerRef =
    useRef<AbortController | null>(null);

  const messagesContainerRef =
    useRef<HTMLDivElement | null>(null);

  // ==========================================
  // 4. PROTEÇÃO DA SESSÃO
  // ==========================================


  function isCurrentSession(
    token: string,
    lifecycle: number
  ): boolean {
    const session =
      componentSessionRef.current;

    return (
      mountedRef.current &&
      lifecycleRef.current === lifecycle &&
      session !== null &&
      session.token === token &&
      isAuthSessionCurrent(session)
    );
  }


  // ==========================================
  // 5. CONSULTAR CONSENTIMENTO
  // ==========================================

  async function refreshConsent() {
    if (
      !mountedRef.current ||
      consentBusy.current
    ) {
      return;
    }

    const token = getSessionToken();

    if (!token) {
      setConsent(null);
      setConsentLoading(false);

      setMessages([initialMessage]);
      setInput("");
      setError(null);

      setConsentError(
        "Sua sessão expirou. Faça login novamente."
      );

      return;
    }

    const lifecycle = lifecycleRef.current;

    if (!isCurrentSession(token, lifecycle)) {
      return;
    }

    const controller = new AbortController();
    consentControllerRef.current = controller;
    const isCurrentOperation = () =>
      isCurrentSession(token, lifecycle) &&
      consentControllerRef.current === controller &&
      !controller.signal.aborted;

    consentBusy.current = true;

    setConsentLoading(true);
    setConsentError(null);
    setConsent(null);

    try {
      const status = await getAIConsent(controller.signal);

      if (!isCurrentOperation()) {
        return;
      }

      setConsent(status);

      if (!status.accepted) {
        setMessages([initialMessage]);
        setInput("");
        setError(null);
      }
    } catch (err) {
        if (!isCurrentOperation()) {
          return;
        }

        setConsent(null);

        setMessages([initialMessage]);
        setInput("");
        setError(null);

        setConsentError(
          err instanceof Error
            ? err.message
            : "Não foi possível consultar a autorização."
        );
    } finally {
      if (isCurrentOperation()) {
        consentControllerRef.current = null;
        consentBusy.current = false;
        setConsentLoading(false);
      }
    }
  }
// ==========================================
// CONSULTAR CONSUMO DO ASSISTENTE
// ==========================================

async function refreshUsage() {
  if (!mountedRef.current) {
    return;
  }

  const token = getSessionToken();

  if (!token) {
    setUsage(null);
    setUsageLoading(false);
    setUsageError("Sua sessão expirou.");
    return;
  }

  const lifecycle = lifecycleRef.current;

  if (!isCurrentSession(token, lifecycle)) {
    return;
  }

  usageControllerRef.current?.abort();

  const controller = new AbortController();

  usageControllerRef.current = controller;

  const isCurrentOperation = () =>
    isCurrentSession(token, lifecycle) &&
    usageControllerRef.current === controller &&
    !controller.signal.aborted;

  setUsageLoading(true);
  setUsageError(null);

  try {
    const data = await getAIUsage(
      controller.signal
    );

    if (!isCurrentOperation()) {
      return;
    }

    setUsage(data);

  } catch (err) {
    if (!isCurrentOperation()) {
      return;
    }

    setUsage(null);

    setUsageError(
      err instanceof Error
        ? err.message
        : "Não foi possível consultar o consumo."
    );

  } finally {
    if (isCurrentOperation()) {
      usageControllerRef.current = null;
      setUsageLoading(false);
    }
  }
}
  // ==========================================
  // 6. INICIALIZAÇÃO E LIMPEZA
  // ==========================================

  useEffect(() => {
    mountedRef.current = true;

    lifecycleRef.current += 1;

    componentSessionRef.current =
    getSessionSnapshot();

    consentBusy.current = false;

    void refreshConsent();
    void refreshUsage();

    return () => {
      mountedRef.current = false;

      lifecycleRef.current += 1;

      componentSessionRef.current = null;

      consentControllerRef.current?.abort();
      consentControllerRef.current = null;

      controllerRef.current?.abort();

      controllerRef.current = null;

      sendingRef.current = false;

      consentBusy.current = false;

      usageControllerRef.current?.abort();
      usageControllerRef.current = null;
    };
  }, []);

  // ==========================================
  // 7. CONCEDER CONSENTIMENTO
  // ==========================================

  async function handleAccept() {
    if (
      !mountedRef.current ||
      !consent ||
      consentBusy.current
    ) {
      return;
    }

    const token = getSessionToken();

    if (!token) return;

    const lifecycle = lifecycleRef.current;

    if (!isCurrentSession(token, lifecycle)) {
      return;
    }

    const version = consent.currentVersion;

    const controller = new AbortController();
    consentControllerRef.current = controller;
    const isCurrentOperation = () =>
      isCurrentSession(token, lifecycle) &&
      consentControllerRef.current === controller &&
      !controller.signal.aborted;

    consentBusy.current = true;

    setConsentLoading(true);
    setConsentError(null);

    try {
      const status =
        await acceptAIConsent(version, controller.signal);

      if (!isCurrentOperation()) {
        return;
      }

      setConsent(status);
    } catch {
      if (!isCurrentOperation()) {
        return;
      }

      setConsent(null);
      setConsentError(
        "Não foi possível confirmar a autorização. Consulte novamente o status antes de continuar."
      );
    } finally {
      if (isCurrentOperation()) {
        consentControllerRef.current = null;
        consentBusy.current = false;
        setConsentLoading(false);
      }
    }
  }

  // ==========================================
  // 8. REVOGAR CONSENTIMENTO
  // ==========================================

  async function handleRevoke() {
    if (
      !mountedRef.current ||
      sendingRef.current ||
      consentBusy.current
    ) {
      return;
    }

    if (
      !window.confirm(
        "Revogar a autorização e limpar a conversa?"
      )
    ) {
      return;
    }

    const token = getSessionToken();

    if (!token) return;

    const lifecycle = lifecycleRef.current;

    if (!isCurrentSession(token, lifecycle)) {
      return;
    }

    const controller = new AbortController();
    consentControllerRef.current = controller;
    const isCurrentOperation = () =>
      isCurrentSession(token, lifecycle) &&
      consentControllerRef.current === controller &&
      !controller.signal.aborted;

    consentBusy.current = true;

    setConsentLoading(true);
    setConsentError(null);

    setMessages([initialMessage]);
    setInput("");
    setError(null);

    try {
      const status =
        await revokeAIConsent(controller.signal);

      if (!isCurrentOperation()) {
        return;
      }

      setConsent(status);
    } catch (err) {
      if (!isCurrentOperation()) {
        return;
      }

      setConsent(null);

      setConsentError(
        err instanceof Error
          ? err.message
          : "Não foi possível revogar a autorização."
      );
    } finally {
      if (isCurrentOperation()) {
        consentControllerRef.current = null;
        consentBusy.current = false;
        setConsentLoading(false);
      }
    }
  }

  // ==========================================
  // 9. ROLAGEM AUTOMÁTICA
  // ==========================================

  useEffect(() => {
    const container =
      messagesContainerRef.current;

    if (container) {
      container.scrollTop =
        container.scrollHeight;
    }
  }, [
    messages,
    loading,
    consent?.accepted,
    consentLoading,
  ]);

  // ==========================================
  // 10. NOVA CONVERSA
  // ==========================================

  function startNewConversation() {
    if (
      sendingRef.current ||
      consentBusy.current
    ) {
      return;
    }

    setMessages([initialMessage]);
    setInput("");
    setError(null);
  }

  // ==========================================
  // 11. ENVIAR MENSAGEM
  // ==========================================

  async function sendMessage(text: string) {
    const question = text.trim();

    if (
      !mountedRef.current ||
      !question ||
      sendingRef.current ||
      consentBusy.current ||
      !consent?.accepted ||
      !canSendMessage
    ) {
      return;
    }

    if (question.length > MAX_MESSAGE_LENGTH) {
      setError(
        `A pergunta deve ter no máximo ${MAX_MESSAGE_LENGTH} caracteres.`
      );

      return;
    }

    const token = getSessionToken();

    if (!token) {
      setError(
        "Sua sessão expirou. Faça login novamente."
      );

      return;
    }

    const lifecycle = lifecycleRef.current;

    if (!isCurrentSession(token, lifecycle)) {
      return;
    }

    // ========================================
    // 12. PREPARAR HISTÓRICO
    // ========================================

    const history = messages
      .filter(
        (message) => message.id !== "welcome"
      )
      .slice(-MAX_HISTORY_MESSAGES)
      .map(({ role, content }) => ({
        role,

        content: content
          .trim()
          .slice(
            0,
            MAX_HISTORY_MESSAGE_LENGTH
          ),
      }))
      .filter(
        (message) => message.content.length > 0
      );

    const encoder = new TextEncoder();

    while (
      history.length > 0 &&
      encoder.encode(
        JSON.stringify(history)
      ).byteLength > MAX_HISTORY_BYTES
    ) {
      history.shift();
    }

    // ========================================
    // 13. PREPARAR REQUISIÇÃO
    // ========================================

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: question,
    };

    const controller = new AbortController();

    controllerRef.current = controller;

    sendingRef.current = true;

    setLoading(true);
    setError(null);
    setInput("");

    setMessages((previous) =>
      [...previous, userMessage].slice(
        -MAX_CONVERSATION_MESSAGES
      )
    );

    const isCurrentRequest = () =>
      isCurrentSession(token, lifecycle) &&
      controllerRef.current === controller;

    try {
      // ======================================
      // 14. COMUNICAÇÃO CENTRALIZADA
      // ======================================

      const response = await authenticatedFetch(
        "/assistant/chat",
        {
          method: "POST",

          signal: controller.signal,

          body: JSON.stringify({
            message: question,
            history,
          }),
        }
      );

      if (!isCurrentRequest()) {
        void response.body?.cancel().catch(() => undefined);
        return;
      }

      // Ler respostas de sucesso e erros de limite.
      let rawData: unknown = null;

      if (response.ok) {
        rawData = await readBoundedJSON(response);

      } else if (response.status === 429) {
        try {
          rawData = await readBoundedJSON(response);
        } catch {
          rawData = null;
        }

      } else {
        void response.body?.cancel()
          .catch(() => undefined);
      }

      if (!isCurrentRequest()) return;

      if (controller.signal.aborted) {
        throw new Error(
          "A requisição foi interrompida."
        );
      }

      const data =
        rawData &&
        typeof rawData === "object" &&
        !Array.isArray(rawData)
          ? rawData as Record<string, unknown>
          : null;

      // ======================================
      // 15. CONSENTIMENTO INVÁLIDO
      // ======================================

      if (
        response.status === 403
      ) {
        setMessages([initialMessage]);
        setInput("");
        setError(null);
        setConsent(null);

        await refreshConsent();

        return;
      }

      // ======================================
      // 16. TRATAR ERROS HTTP
      // ======================================

      if (response.status === 429) {
        switch (data?.code) {
          case "AI_DAILY_LIMIT_REACHED":
            throw new Error("Você atingiu seu limite diário de perguntas. Aguarde a renovação amanhã.");
          case "AI_MONTHLY_LIMIT_REACHED":
            throw new Error("Você atingiu seu limite mensal de perguntas. Aguarde o início do próximo mês.");
          case "AI_GLOBAL_DAILY_LIMIT_REACHED":
            throw new Error("O limite diário da plataforma foi atingido. Tente novamente amanhã.");
          case "AI_GLOBAL_MONTHLY_LIMIT_REACHED":
            throw new Error("O limite mensal da plataforma foi atingido. Tente novamente no próximo mês.");
          case "AI_PROVIDER_RATE_LIMIT":
            throw new Error("O provedor de IA atingiu seu limite de utilização.");
          default:
            throw new Error("Limite de solicitações atingido. Aguarde alguns instantes antes de tentar novamente.");
        }
      }

      if (response.status === 503) {
        throw new Error(
          "O Assistente IA está temporariamente indisponível."
        );
      }

      if (response.status === 504) {
        throw new Error(
          "O assistente demorou mais que o esperado para responder."
        );
      }

      if (response.status === 413) {
        throw new Error(
          "O volume de informações excedeu o limite permitido pelo assistente."
        );
      }

      if (!response.ok) {
        throw new Error(
          "Não foi possível consultar o assistente. Tente novamente."
        );
      }

      // ======================================
      // 17. VALIDAR RESPOSTA
      // ======================================

      if (
        typeof data?.reply !== "string" ||
        !data.reply.trim() ||
        data.reply.length > MAX_REPLY_LENGTH
      ) {
        throw new Error(
          "O assistente retornou uma resposta inválida."
        );
      }

      const assistantMessage: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data.reply,
      };

      setMessages((previous) =>
        [...previous, assistantMessage].slice(
          -MAX_CONVERSATION_MESSAGES
        )
      );

    } catch (err) {
      if (!isCurrentRequest()) return;

      // Cancelamento intencional não deve
      // produzir mensagem de timeout.

      if (controller.signal.aborted) {
        return;
      }

      const message = err instanceof Error &&
        (err.name === "TimeoutError" || err.name === "AbortError")
        ? "O assistente demorou mais que o esperado para responder. Tente novamente."
        : err instanceof SyntaxError
          ? "O servidor retornou uma resposta inválida."
          : err instanceof Error
            ? err.message
            : "Ocorreu um erro inesperado.";

      setError(message);

      // Remover pergunta que falhou.

      setMessages((previous) =>
        previous.filter(
          (item) => item.id !== userMessage.id
        )
      );

      // Permitir nova tentativa.

      setInput(question);

    } finally {
      if (
        controllerRef.current === controller
      ) {
        controllerRef.current = null;

        sendingRef.current = false;

        if (
          isCurrentSession(token, lifecycle)
        ) {
          void refreshUsage();
          setLoading(false);
        }
      }
    }
  }

  if (!consent) {
    return (
      <div className="mx-auto w-full min-w-0 max-w-2xl rounded-2xl border border-slate-200 bg-white p-4 text-center sm:p-6">
        {consentLoading ? (
          <p role="status">Verificando autorização...</p>
        ) : (
          <>
            <p role="alert" className="text-red-700">{consentError || "Não foi possível verificar a autorização."}</p>
            <button type="button" onClick={() => void refreshConsent()} className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-white">Tentar novamente</button>
          </>
        )}
      </div>
    );
  }

  if (!consent.accepted) {
    return (
      <div className="mx-auto w-full min-w-0 max-w-2xl [overflow-wrap:anywhere]">
        <AIConsentCard key={consent.currentVersion} version={consent.currentVersion} loading={consentLoading} error={consentError} onAccept={handleAccept} />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full min-w-0 max-w-5xl space-y-4 sm:space-y-6">
      {/* Cabeçalho da página */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
          Assistente Financeiro
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Converse com nossa IA e descubra oportunidades
          para melhorar sua vida financeira.
        </p>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <span className="text-sm text-emerald-700">Autorização concedida</span>
        <button type="button" disabled={loading || consentLoading} onClick={() => void handleRevoke()} className="min-h-11 w-full rounded-lg border border-red-200 px-3 py-2 text-sm text-red-700 disabled:opacity-50 sm:w-auto">{consentLoading ? "Aguarde..." : "Revogar autorização"}</button>
      </div>
      {consentError && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 [overflow-wrap:anywhere]">{consentError}</p>
      )}
      <AIUsageCard
        usage={usage}
        loading={usageLoading}
        error={usageError}
        onRefresh={() => void refreshUsage()}
      />
      {/* Chat */}
      <div className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {/* Cabeçalho do chat */}
        <div className="flex min-w-0 items-center gap-2 border-b border-slate-100 p-3 sm:gap-3 sm:p-5">
          <div className="shrink-0 rounded-xl bg-blue-600 p-2.5 text-white sm:p-3">
            <Bot size={24} />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-bold text-slate-900 sm:text-base">
              FinanTech Assistant
            </h3>

            <p className="text-xs text-slate-500">
              Assistente financeiro com Google Gemini
            </p>
          </div>

          <button
            type="button"
            onClick={startNewConversation}
            disabled={loading || consentLoading}
            aria-label="Nova conversa"
            title="Nova conversa"
            className="flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 p-2 text-sm font-medium text-blue-600 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50 sm:px-3"
          >
            <Plus size={18} />
            <span className="hidden sm:inline">Nova conversa</span>
          </button>
        </div>

        {/* Histórico de mensagens */}
        <div
          ref={messagesContainerRef}
          className="h-[clamp(220px,48dvh,420px)] min-w-0 space-y-4 overflow-y-auto overscroll-contain p-3 sm:h-[clamp(320px,55dvh,600px)] sm:space-y-5 sm:p-5"
          aria-live="polite"
        >
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex min-w-0 items-start gap-2 sm:gap-3 ${
                message.role === "user"
                  ? "flex-row-reverse"
                  : ""
              }`}
            >
              <div
                className={`flex h-7 w-7 shrink-0 items-center sm:h-9 sm:w-9 justify-center rounded-full ${
                  message.role === "assistant"
                    ? "bg-blue-100 text-blue-600"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {message.role === "assistant" ? (
                  <Bot size={18} />
                ) : (
                  <User size={18} />
                )}
              </div>

              <div
                className={`min-w-0 max-w-[calc(100%-36px)] whitespace-pre-wrap [overflow-wrap:anywhere] rounded-2xl p-3 text-sm leading-relaxed sm:max-w-[85%] sm:p-4 ${
                  message.role === "assistant"
                    ? "bg-slate-100 text-slate-800"
                    : "bg-blue-600 text-white"
                }`}
              >

                {message.role === "assistant" ? (
                  <ReactMarkdown
                    skipHtml
                    disallowedElements={["img", "a"]}
                    unwrapDisallowed
                    components={{
                      pre: ({ children }) => (
                        <pre className="my-2 max-w-full overflow-x-auto whitespace-pre rounded-lg bg-slate-200 p-2 text-xs">{children}</pre>
                      ),
                      p: ({ children }) => (
                        <p className="mb-2 last:mb-0">
                          {children}
                        </p>
                      ),
                      strong: ({ children }) => (
                        <strong className="font-bold text-slate-900">
                          {children}
                        </strong>
                      ),
                      ul: ({ children }) => (
                        <ul className="mb-2 list-disc space-y-1 pl-5">
                          {children}
                        </ul>
                      ),
                      ol: ({ children }) => (
                        <ol className="mb-2 list-decimal space-y-1 pl-5">
                          {children}
                        </ol>
                      ),
                      li: ({ children }) => (
                        <li>{children}</li>
                      ),
                      h1: ({ children }) => (
                        <h4 className="mb-2 text-lg font-bold">
                          {children}
                        </h4>
                      ),
                      h2: ({ children }) => (
                        <h4 className="mb-2 text-base font-bold">
                          {children}
                        </h4>
                      ),
                      h3: ({ children }) => (
                        <h4 className="mb-2 font-bold">
                          {children}
                        </h4>
                      ),
                    }}
                  >
                    {message.content}
                  </ReactMarkdown>
                ) : (
                  message.content
                )}

              </div>
            </div>
          ))}

          {/* Indicador de carregamento */}
          {loading && (
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <div className="flex h-7 w-7 shrink-0 items-center sm:h-9 sm:w-9 justify-center rounded-full bg-blue-100 text-blue-600">
                <Bot size={18} />
              </div>

              <div className="flex min-w-0 items-center gap-2 rounded-2xl bg-slate-100 px-3 py-3 text-sm text-slate-600">
                <Loader2
                  size={17}
                  className="shrink-0 animate-spin text-blue-600"
                />
                Analisando sua pergunta...
              </div>
            </div>
          )}


        </div>

        {/* Mensagem de erro */}
        {error && (
          <div
            role="alert"
            className="mx-3 mb-2 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            <AlertCircle
              size={18}
              className="mt-0.5 shrink-0"
            />
            <span className="min-w-0 [overflow-wrap:anywhere]">{error}</span>
          </div>
        )}

        {/* Campo de envio */}
        <div className="border-t border-slate-100 p-3 sm:p-4">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void sendMessage(input);
            }}
            className="flex min-w-0 items-stretch gap-2 sm:gap-3"
          >
            <input
              value={input}
              onChange={(event) =>
                setInput(event.target.value)
              }
              maxLength={MAX_MESSAGE_LENGTH}
              disabled={loading || consentLoading || !canSendMessage}
              aria-label="Pergunta para o assistente"
              placeholder="Digite sua pergunta..."
              className="min-h-12 min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-3 text-base outline-none sm:px-4 focus:border-blue-500 disabled:bg-slate-50"
            />

            <button
              type="submit"
              disabled={!input.trim() || loading || consentLoading || !canSendMessage}
              className="flex min-h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Enviar mensagem"
            >
              {loading ? (
                <Loader2
                  size={20}
                  className="animate-spin"
                />
              ) : (
                <Send size={20} />
              )}
            </button>
          </form>

          <p className="mt-2 text-center text-xs text-slate-500">
            As respostas são educativas e não substituem
            orientação financeira profissional.
          </p>

          <p className="mt-1 text-center text-xs text-slate-500">
            Não compartilhe senhas, CPF, dados bancários,
            números de cartões ou outras informações
            confidenciais.
          </p>
        </div>
      </div>

      {/* Perguntas sugeridas */}
      <div>
        <h3 className="mb-3 font-semibold text-slate-900">
          Perguntas sugeridas
        </h3>

        <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3">
          {suggestions.map((suggestion, index) => {
            const Icon = [
              Wallet,
              TrendingUp,
              Sparkles,
              Lightbulb,
            ][index];

            return (
              <button
                key={suggestion}
                type="button"
                disabled={loading || consentLoading || !canSendMessage}
                onClick={() => {
                  void sendMessage(suggestion);
                }}
                className="flex min-h-12 min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-left sm:p-4 text-sm text-slate-700 transition hover:border-blue-400 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Icon
                  size={19}
                  className="shrink-0 text-blue-600"
                />

                {suggestion}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
