
import {
  BrainCircuit,
  Sparkles,
  Bot,
  Send,
  CheckCircle,
  ChartNoAxesCombined,
  Lightbulb,
  Target,
  ShieldCheck,
  Clock,
} from "lucide-react";

const capabilities = [
  {
    icon: ChartNoAxesCombined,
    title: "Análise financeira",
    description:
      "Entenda seus resultados financeiros e identifique padrões nas suas receitas e despesas.",
  },
  {
    icon: Lightbulb,
    title: "Orientação educativa",
    description:
      "Receba explicações sobre organização financeira, orçamento e hábitos de consumo.",
  },
  {
    icon: Target,
    title: "Planejamento de metas",
    description:
      "Conheça estratégias de organização para acompanhar seus objetivos financeiros.",
  },
  {
    icon: ShieldCheck,
    title: "Controle de consentimento",
    description:
      "Controle sua autorização para o processamento de informações financeiras pelo assistente.",
  },
];

const exampleSuggestions = [
  "Organize suas despesas por categoria.",
  "Defina limites para seus gastos mensais.",
  "Estabeleça uma meta de reserva financeira.",
];

export default function AISection() {
  return (
    <section
      id="assistente"
      className="relative isolate scroll-mt-24 overflow-hidden bg-slate-950 py-20 text-white sm:py-24 lg:py-28"
    >
      {/* Elementos decorativos */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-48 -top-48 -z-10 h-[600px] w-[600px] rounded-full bg-blue-600/20 blur-3xl"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-48 -left-48 -z-10 h-[500px] w-[500px] rounded-full bg-violet-600/15 blur-3xl"
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        {/* Conteúdo principal */}
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">

          {/* Apresentação do assistente */}
          <div>

            <div className="flex flex-wrap items-center gap-3">

              <span className="inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-500/10 px-4 py-2 text-xs font-semibold text-blue-300">
                <BrainCircuit
                  size={17}
                  aria-hidden="true"
                />
                FinanTech AI Assistant
              </span>

              <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-400/10 px-3 py-2 text-xs font-semibold text-amber-300">
                <Clock size={14} aria-hidden="true" />
                Em breve
              </span>
            </div>

            <h2 className="mt-6 text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
              Inteligência artificial para uma{" "}
              <span className="text-blue-400">
                vida financeira mais consciente.
              </span>
            </h2>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Estamos preparando um assistente inteligente
              para ajudar você a compreender suas finanças,
              identificar oportunidades de organização e
              planejar seus próximos passos.
            </p>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-400">
              O recurso terá finalidade educativa e não
              substituirá a orientação de profissionais
              financeiros qualificados.
            </p>

            {/* Status de disponibilidade */}
            <div className="mt-8 flex items-start gap-3 rounded-2xl border border-blue-400/20 bg-blue-500/10 p-5">

              <Sparkles
                size={23}
                aria-hidden="true"
                className="mt-0.5 shrink-0 text-blue-400"
              />

              <div>
                <h3 className="font-semibold text-blue-200">
                  Uma nova experiência está chegando
                </h3>

                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  O assistente ainda não está disponível
                  em produção. Sua liberação dependerá
                  da conclusão das etapas de privacidade,
                  segurança e infraestrutura.
                </p>
              </div>
            </div>
          </div>

          {/* Demonstração estática do chat */}
          <div className="min-w-0 overflow-hidden rounded-3xl border border-slate-700 bg-slate-900 shadow-2xl">

            {/* Cabeçalho do chat */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-700 px-4 py-5 sm:px-6">

              <div className="flex min-w-0 items-center gap-3">

                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white">
                  <Bot size={26} aria-hidden="true" />
                </div>

                <div className="min-w-0">
                  <h3 className="font-bold text-white">
                    Assistente financeiro
                  </h3>

                  <p className="text-xs text-slate-400">
                    FinanTech AI
                  </p>
                </div>
              </div>

              <span className="shrink-0 rounded-full border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs text-slate-300">
                Demo
              </span>
            </div>

            {/* Conversa ilustrativa */}
            <div className="space-y-6 p-4 sm:p-6">

              <p className="text-center text-xs text-slate-400">
                Exemplo de conversa
              </p>

              {/* Mensagem do usuário */}
              <div className="flex justify-end">

                <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-blue-600 px-4 py-3 text-sm leading-relaxed text-white">
                  Como posso melhorar minha organização
                  financeira?
                </div>
              </div>

              {/* Resposta ilustrativa */}
              <div className="flex items-start gap-3">

                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-700 text-blue-300">
                  <Sparkles size={19} aria-hidden="true" />
                </div>

                <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm border border-slate-700 bg-slate-800 p-4">

                  <p className="text-sm leading-relaxed text-slate-200">
                    Você pode começar com três passos:
                  </p>

                  <div className="mt-4 space-y-3">
                    {exampleSuggestions.map((suggestion) => (
                      <div
                        key={suggestion}
                        className="flex items-start gap-2"
                      >
                        <CheckCircle
                          size={17}
                          aria-hidden="true"
                          className="mt-0.5 shrink-0 text-emerald-400"
                        />

                        <span className="text-sm leading-relaxed text-slate-300">
                          {suggestion}
                        </span>
                      </div>
                    ))}
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-slate-300">
                    Acompanhar seus resultados regularmente
                    pode ajudar você a tomar decisões mais
                    conscientes.
                  </p>
                </div>
              </div>

              {/* Campo demonstrativo desativado */}
              <div className="flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-800 p-3">

                <input
                  type="text"
                  disabled
                  aria-label="Assistente demonstrativo indisponível"
                  placeholder="Assistente ainda indisponível..."
                  className="w-full min-w-0 bg-transparent text-sm text-slate-400 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed"
                />

                <button
                  type="button"
                  disabled
                  aria-label="Envio indisponível"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-700 text-slate-400 disabled:cursor-not-allowed"
                >
                  <Send size={18} aria-hidden="true" />
                </button>
              </div>

              <p className="text-center text-xs leading-relaxed text-slate-400">
                Conversa fictícia, criada exclusivamente
                para demonstração. Nenhuma consulta à IA
                é realizada.
              </p>
            </div>
          </div>
        </div>

        {/* Capacidades planejadas */}
        <div className="mt-16">

          <h3 className="mb-8 text-center text-xl font-bold text-white sm:text-2xl">
            Recursos planejados para o assistente
          </h3>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

            {capabilities.map((capability) => {
              const Icon = capability.icon;

              return (
                <article
                  key={capability.title}
                  className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 transition hover:border-blue-500/40"
                >
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">

                    <Icon
                      size={25}
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                  </div>

                  <h4 className="font-bold text-white">
                    {capability.title}
                  </h4>

                  <p className="mt-3 text-sm leading-relaxed text-slate-400">
                    {capability.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
