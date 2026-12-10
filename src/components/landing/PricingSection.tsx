
import {
  Wallet,
  Crown,
  Check,
  ArrowRight,
  Clock,
  Sparkles,
  ShieldCheck,
} from "lucide-react";

interface PricingSectionProps {
  onRegister: () => void;
}

const freeFeatures = [
  "Controle de receitas e despesas",
  "Dashboard financeiro interativo",
  "Metas financeiras",
  "Orçamento mensal por categoria",
  "Gestão de investimentos",
  "Indicadores de mercado",
  "Alertas financeiros",
  "Comparação de resultados mensais",
  "Exportação de dados pessoais",
  "Acesso pelo computador e celular",
];

const premiumFeatures = [
  "Todos os recursos do plano Free",
  "Assistente financeiro com IA",
  "Análises financeiras avançadas",
  "Relatórios financeiros personalizados",
  "Insights inteligentes",
  "Planejamento financeiro avançado",
  "Suporte prioritário",
];

export default function PricingSection({
  onRegister,
}: PricingSectionProps) {
  return (
    <section
      id="planos"
      className="scroll-mt-24 bg-slate-50 py-20 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        {/* Apresentação */}
        <div className="mx-auto mb-14 max-w-3xl text-center">

          <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-blue-700">
            <Sparkles size={15} aria-hidden="true" />
            Planos
          </span>

          <h2 className="mt-5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
            Escolha como deseja{" "}
            <span className="text-blue-600">
              evoluir financeiramente.
            </span>
          </h2>

          <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
            Comece gratuitamente e conheça os recursos
            que estamos preparando para transformar
            sua experiência financeira.
          </p>
        </div>

        {/* Planos */}
        <div className="mx-auto grid max-w-5xl items-stretch gap-8 lg:grid-cols-2">

          {/* Plano Free */}
          <article className="flex min-w-0 flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">

            <div className="flex items-center gap-4">

              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                <Wallet size={28} aria-hidden="true" />
              </div>

              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  FinanTech Free
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Organização financeira essencial
                </p>
              </div>
            </div>

            <div className="mt-8">
              <div className="flex flex-wrap items-baseline gap-2">

                <span className="text-5xl font-extrabold tracking-tight text-slate-900">
                  R$ 0
                </span>

                <span className="text-sm text-slate-500">
                  /mês
                </span>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-slate-600">
                Tudo o que você precisa para começar
                a organizar suas finanças pessoais.
              </p>
            </div>

            <div className="mt-8 border-t border-slate-200 pt-7">

              <h4 className="mb-5 text-sm font-bold text-slate-900">
                Recursos disponíveis:
              </h4>

              <ul className="space-y-4">
                {freeFeatures.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-3"
                  >
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                      <Check size={16} aria-hidden="true" />
                    </div>

                    <span className="text-sm leading-relaxed text-slate-700">
                      {feature}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-auto pt-9">

              <button
                type="button"
                onClick={onRegister}
                className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-4 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700"
              >
                Começar gratuitamente
                <ArrowRight size={19} aria-hidden="true" />
              </button>

              <p className="mt-4 text-center text-xs text-slate-500">
                Cadastro gratuito, sem cartão de crédito.
              </p>
            </div>
          </article>

          {/* Plano Premium */}
          <article className="relative isolate flex min-w-0 flex-col overflow-hidden rounded-3xl border-2 border-blue-500 bg-white p-6 shadow-xl shadow-blue-100/60 sm:p-9">

            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-24 -z-10 h-64 w-64 rounded-full bg-blue-50 blur-3xl"
            />

            <div className="mb-6 flex justify-end">

              <span className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-700">
                <Clock size={14} aria-hidden="true" />
                Em breve
              </span>
            </div>

            <div className="flex items-center gap-4">

              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-100">
                <Crown size={28} aria-hidden="true" />
              </div>

              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  FinanTech Premium
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Uma experiência mais completa
                </p>
              </div>
            </div>

            <div className="mt-8">

              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-blue-600">
                Preço previsto
              </p>

              <div className="flex flex-wrap items-baseline gap-2">

                <span className="text-5xl font-extrabold tracking-tight text-blue-600">
                  R$ 19,90
                </span>

                <span className="text-sm text-slate-500">
                  /mês
                </span>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-slate-600">
                Recursos avançados planejados para
                quem deseja aprofundar sua organização
                e seu planejamento financeiro.
              </p>
            </div>

            <div className="mt-8 border-t border-slate-200 pt-7">

              <h4 className="mb-5 text-sm font-bold text-slate-900">
                Recursos planejados:
              </h4>

              <ul className="space-y-4">
                {premiumFeatures.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-3"
                  >
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                      <Check size={16} aria-hidden="true" />
                    </div>

                    <span className="text-sm leading-relaxed text-slate-700">
                      {feature}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-7 rounded-2xl border border-blue-100 bg-blue-50 p-4">

              <div className="flex items-start gap-3">

                <Sparkles
                  size={20}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-blue-600"
                />

                <p className="text-sm leading-relaxed text-blue-800">
                  O plano Premium está em desenvolvimento.
                  Os recursos, limites de utilização e
                  valores poderão sofrer alterações antes
                  do lançamento.
                </p>
              </div>
            </div>

            <div className="mt-auto pt-9">

              <button
                type="button"
                disabled
                className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-100 px-5 py-4 text-sm font-bold text-slate-500 disabled:cursor-not-allowed"
              >
                <Clock size={19} aria-hidden="true" />
                Disponível futuramente
              </button>

              <p className="mt-4 text-center text-xs text-slate-500">
                Nenhuma assinatura ou cobrança disponível.
              </p>
            </div>
          </article>
        </div>

        {/* Informações adicionais */}
        <div className="mx-auto mt-10 max-w-5xl rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">

          <div className="flex items-start gap-4">

            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <ShieldCheck size={23} aria-hidden="true" />
            </div>

            <div>
              <h3 className="font-bold text-slate-900">
                Transparência e controle
              </h3>

              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Os recursos de gerenciamento de conta,
                privacidade, exportação e exclusão de dados
                não dependerão da contratação do plano
                Premium. Você poderá consultar os Termos
                de Uso e a Política de Privacidade da
                plataforma.
              </p>
            </div>
          </div>
        </div>

        <p className="mx-auto mt-6 max-w-3xl text-center text-xs leading-relaxed text-slate-500">
          A apresentação do plano Premium é informativa.
          Não constitui uma oferta de contratação.
          Preços e funcionalidades serão confirmados
          antes do lançamento comercial.
        </p>
      </div>
    </section>
  );
}
