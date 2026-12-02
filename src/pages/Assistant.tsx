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
import { API_BASE_URL } from "../config/api";

interface Message {
  id: string;
  role: "assistant" | "user";
  content: string;
}

interface AssistantResponse {
  reply: string;
}

const MAX_MESSAGE_LENGTH = 1000;
const MAX_HISTORY_MESSAGES = 10;
const MAX_HISTORY_MESSAGE_LENGTH = 4000;
const MAX_HISTORY_BYTES = 24 * 1024;
const REQUEST_TIMEOUT_MS = 45_000;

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

export default function Assistant() {
  const [messages, setMessages] = useState<Message[]>([
    initialMessage,
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [consent, setConsent] = useState<AIConsent | null>(null);
  const [consentLoading, setConsentLoading] = useState(true);
  const [consentError, setConsentError] = useState<string | null>(null);
  const consentBusy = useRef(false);

  async function refreshConsent() {
    if (consentBusy.current) return;
    consentBusy.current = true;
    setConsentLoading(true);
    setConsentError(null);
    setConsent(null);
    try {
      setConsent(await getAIConsent());
    } catch (err) {
      setConsentError(err instanceof Error ? err.message : "Não foi possível consultar a autorização.");
    } finally {
      consentBusy.current = false;
      setConsentLoading(false);
    }
  }

  useEffect(() => {
    void refreshConsent();
  }, []);

  async function handleAccept() {
    if (!consent || consentBusy.current) return;
    consentBusy.current = true;
    setConsentLoading(true);
    setConsentError(null);
    try {
      setConsent(await acceptAIConsent(consent.currentVersion));
    } catch (err) {
      setConsentError(err instanceof Error ? err.message : "Não foi possível autorizar.");
    } finally {
      consentBusy.current = false;
      setConsentLoading(false);
    }
  }

  async function handleRevoke() {
    if (sendingRef.current || consentBusy.current) return;
    if (!window.confirm("Revogar a autorização e limpar a conversa?")) return;
    consentBusy.current = true;
    setConsentLoading(true);
    setConsentError(null);
    setMessages([initialMessage]);
    setInput("");
    setError(null);
    try {
      setConsent(await revokeAIConsent());
    } catch (err) {
      setConsent(null);
      setConsentError(err instanceof Error ? err.message : "Não foi possível revogar a autorização.");
    } finally {
      consentBusy.current = false;
      setConsentLoading(false);
    }
  }

  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const sendingRef = useRef(false);

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, loading, consent?.accepted, consentLoading]);

  function startNewConversation() {
    if (sendingRef.current) return;
    setMessages([initialMessage]);
    setInput("");
    setError(null);
  }

  async function sendMessage(text: string) {
    const question = text.trim();

    if (!question || sendingRef.current || consentBusy.current || !consent?.accepted) {
      return;
    }

    if (question.length > MAX_MESSAGE_LENGTH) {
      setError(
        `A pergunta deve ter no máximo ${MAX_MESSAGE_LENGTH} caracteres.`
      );
      return;
    }

    const token = sessionStorage.getItem(
      "finantech-auth-token"
    );

    if (!token) {
      setError(
        "Sua sessão não foi encontrada. Faça login novamente."
      );
      return;
    }

   // Somente mensagens anteriores; exclui a saudação local.
    const history = messages
      .filter((message) => message.id !== "welcome")
      .slice(-MAX_HISTORY_MESSAGES)
      .map(({ role, content }) => ({
        role,
        content: content
          .trim()
          .slice(0, MAX_HISTORY_MESSAGE_LENGTH),
      }))
      .filter((message) => message.content.length > 0);

    // Limita o tamanho do histórico em bytes.
    const encoder = new TextEncoder();

    while (
      history.length > 0 &&
      encoder.encode(JSON.stringify(history)).byteLength >
        MAX_HISTORY_BYTES
    ) {
      history.shift();
    }

    sendingRef.current = true;
    setLoading(true);
    setError(null);
    setInput("");

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: question,
    };

    setMessages((previous) => [
      ...previous,
      userMessage,
    ]);

    const controller = new AbortController();

    const timeoutId = window.setTimeout(
      () => controller.abort(),
      REQUEST_TIMEOUT_MS
    );

    try {
      const response = await fetch(
        `${API_BASE_URL}/assistant/chat`,
        {
          method: "POST",
          signal: controller.signal,
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            message: question,
            history,
          }),
        }
      );

      const data: Partial<AssistantResponse> & {
        message?: string;
        code?: string;
      } = await response.json();

      if (response.status === 403 && data.code === "AI_CONSENT_REQUIRED") {
        setMessages([initialMessage]);
        setInput("");
        await refreshConsent();
        return;
      }

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Não foi possível consultar o assistente."
        );
      }

      if (
        typeof data.reply !== "string" ||
        !data.reply.trim()
      ) {
        throw new Error(
          "O assistente retornou uma resposta vazia."
        );
      }

      const assistantMessage: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data.reply,
      };

      setMessages((previous) => [
        ...previous,
        assistantMessage,
      ]);
    } catch (err) {
      const message =
        controller.signal.aborted
          ? "O assistente demorou mais que o esperado para responder. Tente novamente."
          : err instanceof Error
          ? err.message
          : "Ocorreu um erro inesperado.";

      setError(
        message === "Failed to fetch"
          ? "Não foi possível conectar ao backend. Verifique se a API está funcionando."
          : message
      );

      // Remove a mensagem que falhou para não duplicar no reenvio.
      setMessages((previous) =>
        previous.filter((item) => item.id !== userMessage.id)
      );
      // Mantém a pergunta no campo para permitir nova tentativa
      setInput(question);
    } finally {
      sendingRef.current = false;
      setLoading(false);
      window.clearTimeout(timeoutId);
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
              disabled={loading || consentLoading}
              aria-label="Pergunta para o assistente"
              placeholder="Digite sua pergunta..."
              className="min-h-12 min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-3 text-base outline-none sm:px-4 focus:border-blue-500 disabled:bg-slate-50"
            />

            <button
              type="submit"
              disabled={!input.trim() || loading || consentLoading}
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

          <p className="mt-2 text-center text-xs text-slate-400">
            As respostas são educativas e não substituem
            orientação financeira profissional.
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
                disabled={loading || consentLoading}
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
