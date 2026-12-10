
import {
  HelpCircle,
  ChevronDown,
} from "lucide-react";

const faqs = [
  {
    question: "O que é o FinanTech AI?",
    answer:
      "O FinanTech AI é uma plataforma de organização financeira pessoal que reúne ferramentas de controle de receitas, despesas, orçamento, metas e gestão de investimentos em um único ambiente.",
  },
  {
    question: "O FinanTech AI é gratuito?",
    answer:
      "Sim. As funcionalidades atualmente disponíveis podem ser utilizadas gratuitamente. Estamos preparando um plano Premium com recursos adicionais para uma futura etapa.",
  },
  {
    question: "Preciso conectar minha conta bancária?",
    answer:
      "Não. Você pode cadastrar suas receitas, despesas e investimentos manualmente, sem precisar fornecer credenciais bancárias ou conectar sua conta a instituições financeiras.",
  },
  {
    question: "O assistente de inteligência artificial já está disponível?",
    answer:
      "Ainda não. O assistente financeiro está sendo preparado para uma futura liberação, após a conclusão das etapas de privacidade, segurança e infraestrutura.",
  },
  {
    question: "Posso acessar a plataforma pelo celular?",
    answer:
      "Sim. O FinanTech AI possui uma interface responsiva, desenvolvida para utilização em computadores, tablets e smartphones pelo navegador.",
  },
  {
    question: "Como meus dados financeiros são tratados?",
    answer:
      "A plataforma utiliza autenticação e controles de acesso para proteger as informações dos usuários. Você pode consultar nossa Política de Privacidade para conhecer as condições de tratamento dos seus dados.",
  },
  {
    question: "Posso exportar ou excluir meus dados?",
    answer:
      "Sim. Nas configurações da sua conta, você encontra recursos para exportar seus dados e solicitar a exclusão da conta.",
  },
  {
    question: "Os indicadores econômicos são reais?",
    answer:
      "Sim. Indicadores como Selic, CDI, IPCA e dólar são consultados em fontes disponibilizadas pelo Banco Central do Brasil, conforme a disponibilidade e atualização das respectivas séries.",
  },
  {
    question: "O FinanTech AI realiza investimentos por mim?",
    answer:
      "Não. A plataforma oferece ferramentas de organização, acompanhamento e educação financeira. Não executa operações financeiras nem substitui a orientação de profissionais qualificados.",
  },
  {
    question: "O plano Premium já pode ser contratado?",
    answer:
      "Não. O plano Premium ainda está em desenvolvimento. Seus recursos, limites e valores serão confirmados antes do lançamento comercial.",
  },
];

export default function FAQSection() {
  return (
    <section
      id="faq"
      className="scroll-mt-24 bg-white py-20 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">

        {/* Apresentação */}
        <div className="mx-auto mb-12 max-w-3xl text-center">

          <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-blue-700">
            <HelpCircle size={16} aria-hidden="true" />
            Perguntas frequentes
          </span>

          <h2 className="mt-5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
            Como podemos{" "}
            <span className="text-blue-600">
              ajudar?
            </span>
          </h2>

          <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
            Encontre respostas para as principais
            dúvidas sobre o FinanTech AI.
          </p>
        </div>

        {/* Perguntas e respostas */}
        <div className="space-y-4">

          {faqs.map((faq) => (
            <details
              key={faq.question}
              className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition-colors hover:border-blue-200 open:border-blue-200 open:bg-blue-50/40"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-5 focus-visible:outline-2 focus-visible:outline-blue-600 sm:px-7 [&::-webkit-details-marker]:hidden">

                <span className="text-sm font-semibold leading-relaxed text-slate-900 sm:text-base">
                  {faq.question}
                </span>

                <ChevronDown
                  size={21}
                  aria-hidden="true"
                  className="shrink-0 text-blue-600 transition-transform group-open:rotate-180"
                />
              </summary>

              <div className="px-5 pb-6 sm:px-7">
                <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
                  {faq.answer}
                </p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
