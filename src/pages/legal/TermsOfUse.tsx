
import {
  ArrowLeft,
  FileText,
  UserCheck,
  ShieldCheck,
  Wallet,
  Bot,
  TrendingUp,
  Activity,
  Lock,
  CreditCard,
  Scale,
  Mail,
  Info,
  Copyright,
  UserX,
  RefreshCw,
} from "lucide-react";

import { TERMS_VERSION } from "../../config/terms";

interface TermsOfUseProps {
  onBack: () => void;
}

// ==========================================
// 1. CONFIGURAÇÕES DO DOCUMENTO
// ==========================================

const TERMS_CONFIG = {
  version: TERMS_VERSION,
  updatedAt: "A definir",
  responsible: "A definir",
  contactEmail: "A definir",
};

// ==========================================
// 2. SEÇÕES DOS TERMOS DE USO
// ==========================================

const sections = [
  {
    id: "about",
    icon: FileText,
    title: "1. Sobre a plataforma",
    paragraphs: [
      "O FinanTech AI é uma plataforma digital destinada à organização, ao controle e ao planejamento financeiro pessoal.",
      "Seu objetivo é auxiliar os usuários na compreensão de suas finanças e no desenvolvimento de hábitos financeiros conscientes.",
    ],
  },
  {
    id: "features",
    icon: Wallet,
    title: "2. Funcionalidades",
    paragraphs: [
      "A plataforma disponibiliza recursos de organização e acompanhamento financeiro.",
    ],
    items: [
      "Controle de receitas e despesas.",
      "Acompanhamento de indicadores financeiros.",
      "Gerenciamento de movimentações.",
      "Planejamento de metas financeiras.",
      "Controle de orçamentos.",
      "Acompanhamento de investimentos.",
      "Assistência financeira por inteligência artificial, quando disponível.",
    ],
  },
  {
    id: "account",
    icon: UserCheck,
    title: "3. Cadastro e acesso",
    paragraphs: [
      "O usuário deverá fornecer informações corretas durante o cadastro e manter suas credenciais de acesso protegidas.",
      "O acesso por crianças e adolescentes estará sujeito aos requisitos legais aplicáveis e à implementação dos controles específicos necessários.",
      "O usuário não deverá compartilhar suas credenciais de autenticação com terceiros.",
    ],
  },
  {
    id: "responsibilities",
    icon: ShieldCheck,
    title: "4. Responsabilidades do usuário",
    paragraphs: [
      "Ao utilizar a plataforma, o usuário compromete-se a:",
    ],
    items: [
      "Utilizar a plataforma de maneira lícita.",
      "Manter suas informações atualizadas.",
      "Proteger suas credenciais de acesso.",
      "Não acessar informações de outros usuários sem autorização.",
      "Não tentar comprometer a segurança do sistema.",
      "Não utilizar a plataforma para atividades fraudulentas.",
      "Conferir as informações antes de tomar decisões financeiras.",
    ],
  },
  {
    id: "artificial-intelligence",
    icon: Bot,
    title: "5. Assistente de inteligência artificial",
    paragraphs: [
      "O Assistente IA utiliza tecnologia do Google Gemini para gerar respostas de caráter educativo e informativo.",
      "Sua utilização depende de autorização específica e está sujeita às condições aplicáveis ao serviço externo.",
      "O assistente deverá permanecer restrito a maiores de 18 anos, observadas as condições do fornecedor e a implementação dos controles necessários.",
      "Enquanto a integração gratuita não estiver adequada ao tratamento de dados reais, o assistente deverá permanecer restrito a testes com informações fictícias ou indisponível em produção.",
      "As respostas poderão apresentar erros, imprecisões ou informações desatualizadas.",
      "O usuário poderá revogar sua autorização para utilização do assistente por meio da plataforma.",
    ],
  },
  {
    id: "financial-guidance",
    icon: TrendingUp,
    title: "6. Orientações financeiras e investimentos",
    paragraphs: [
      "O FinanTech AI não atua como instituição financeira, corretora ou consultoria de investimentos.",
      "As informações disponibilizadas possuem caráter educativo e não constituem recomendações profissionais individualizadas de compra ou venda de ativos.",
      "A plataforma não executa operações financeiras nem garante resultados, lucros ou rentabilidades.",
      "As decisões financeiras deverão considerar os objetivos, as necessidades e os riscos individuais de cada usuário.",
    ],
  },
  {
    id: "market-information",
    icon: Activity,
    title: "7. Indicadores e informações de mercado",
    paragraphs: [
      "Os indicadores econômicos apresentados poderão ser obtidos de fontes externas.",
      "Essas informações poderão apresentar atrasos, indisponibilidades ou divergências.",
      "Os valores dos investimentos cadastrados pelo usuário não representam necessariamente cotações atualizadas do mercado financeiro.",
      "Os cálculos realizados pela plataforma dependem das informações cadastradas e das fontes utilizadas.",
    ],
  },
  {
    id: "availability",
    icon: Activity,
    title: "8. Disponibilidade da plataforma",
    paragraphs: [
      "A plataforma poderá apresentar interrupções decorrentes de manutenção, atualizações, falhas técnicas ou indisponibilidade de fornecedores externos.",
      "Eventuais limitações de disponibilidade não afastam os direitos assegurados aos usuários pela legislação aplicável.",
    ],
  },
  {
    id: "privacy",
    icon: Lock,
    title: "9. Privacidade e proteção de dados",
    paragraphs: [
      "O tratamento das informações pessoais será realizado conforme a Política de Privacidade do FinanTech AI e a legislação aplicável.",
      "A plataforma utiliza mecanismos técnicos destinados à proteção das informações e ao controle de acesso.",
      "O usuário poderá exercer seus direitos relacionados à proteção de dados pessoais, conforme os requisitos previstos na LGPD.",
    ],
  },
  {
    id: "intellectual-property",
    icon: Copyright,
    title: "10. Propriedade intelectual",
    paragraphs: [
      "Os elementos visuais, códigos, funcionalidades e conteúdos próprios da plataforma estão sujeitos à legislação de propriedade intelectual.",
      "As licenças dos componentes, bibliotecas e serviços de terceiros deverão ser respeitadas.",
      "O usuário mantém os direitos que possui sobre as informações pessoais e financeiras cadastradas.",
    ],
  },
  {
    id: "payments",
    icon: CreditCard,
    title: "11. Planos e pagamentos",
    paragraphs: [
      "O modelo comercial do FinanTech AI ainda está em definição.",
      "Caso sejam introduzidas funcionalidades pagas, seus preços, condições de contratação, cancelamento e cobrança deverão ser apresentados previamente aos usuários.",
      "Eventuais cobranças dependerão da contratação correspondente e deverão respeitar a legislação aplicável.",
    ],
  },
  {
    id: "account-termination",
    icon: UserX,
    title: "12. Encerramento da conta",
    paragraphs: [
      "O usuário poderá solicitar o encerramento de sua conta e exercer seus direitos relacionados aos dados pessoais.",
      "A exclusão das informações deverá observar as obrigações legais de retenção aplicáveis.",
      "Os procedimentos de encerramento de conta e exclusão de dados deverão ser definidos e disponibilizados antes da publicação definitiva destes termos.",
    ],
  },
  {
    id: "updates",
    icon: RefreshCw,
    title: "13. Alterações nos termos",
    paragraphs: [
      "Estes Termos de Uso poderão ser atualizados para refletir mudanças nas funcionalidades, nas condições comerciais ou na legislação aplicável.",
      "Alterações relevantes deverão ser comunicadas aos usuários.",
      "Quando necessário, será solicitada uma nova manifestação de concordância.",
    ],
  },
  {
    id: "legislation",
    icon: Scale,
    title: "14. Legislação aplicável",
    paragraphs: [
      "Estes termos serão regidos pela legislação brasileira.",
      "Serão respeitados os direitos dos consumidores e dos titulares de dados pessoais previstos na legislação aplicável.",
    ],
  },
  {
    id: "contact",
    icon: Mail,
    title: "15. Contato",
    paragraphs: [
      "Para dúvidas, solicitações ou esclarecimentos relacionados à utilização da plataforma, utilize o canal oficial de atendimento.",
      `Responsável: ${TERMS_CONFIG.responsible}`,
      `E-mail: ${TERMS_CONFIG.contactEmail}`,
    ],
  },
];

// ==========================================
// 3. COMPONENTE PRINCIPAL
// ==========================================

export default function TermsOfUse({
  onBack,
}: TermsOfUseProps) {
  return (
    <main className="min-h-screen bg-slate-50">

      {/* Cabeçalho */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">

          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-blue-600"
          >
            <ArrowLeft size={18} />
            Voltar
          </button>

          <span className="text-lg font-bold text-blue-600">
            FinanTech AI
          </span>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">

        {/* Apresentação */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
            <FileText size={40} />
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Termos de Uso
          </h1>

          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-500 sm:text-base">
            Conheça as condições de utilização,
            responsabilidades e regras de acesso
            ao FinanTech AI.
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs text-slate-500">

            <span className="rounded-full bg-blue-50 px-3 py-1 font-medium text-blue-700">
              Versão {TERMS_CONFIG.version}
            </span>

            <span>
              Atualização: {TERMS_CONFIG.updatedAt}
            </span>

          </div>
        </div>

        {/* Aviso de documento preliminar */}
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">

          <Info
            size={20}
            className="mt-0.5 shrink-0 text-amber-600"
          />

          <div>
            <h2 className="text-sm font-semibold text-amber-900">
              Documento preliminar
            </h2>

            <p className="mt-1 text-sm leading-relaxed text-amber-800">
              Estes termos estão em desenvolvimento
              e deverão ser revisados e finalizados
              antes da disponibilização pública
              da plataforma.
            </p>
          </div>

        </div>

        {/* Conteúdo */}
        <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">

          {/* Índice lateral */}
          <aside className="hidden lg:block">
            <nav
              aria-label="Índice dos termos de uso"
              className="sticky top-6 max-h-[calc(100vh-3rem)] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <h2 className="mb-4 font-semibold text-slate-900">
                Neste documento
              </h2>

              <div className="space-y-1">
                {sections.map((section) => (
                  <a
                    key={section.id}
                    href={`#${section.id}`}
                    className="block rounded-lg px-3 py-2 text-xs leading-relaxed text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
                  >
                    {section.title}
                  </a>
                ))}
              </div>
            </nav>
          </aside>

          {/* Seções do documento */}
          <article className="min-w-0 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white shadow-sm">

            {sections.map((section) => {
              const Icon = section.icon;

              return (
                <section
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-6 p-5 sm:p-7"
                >

                  <div className="mb-4 flex items-center gap-3">

                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <Icon size={20} />
                    </div>

                    <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                      {section.title}
                    </h2>

                  </div>

                  <div className="space-y-3">

                    {section.paragraphs.map(
                      (paragraph, index) => (
                        <p
                          key={index}
                          className="text-sm leading-relaxed text-slate-600"
                        >
                          {paragraph}
                        </p>
                      )
                    )}

                    {section.items && (
                      <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-600 marker:text-blue-500">

                        {section.items.map((item) => (
                          <li key={item}>
                            {item}
                          </li>
                        ))}

                      </ul>
                    )}

                  </div>
                </section>
              );
            })}

          </article>
        </div>

        {/* Rodapé */}
        <footer className="mt-10 border-t border-slate-200 pt-6 text-center">

          <p className="font-semibold text-slate-700">
            FinanTech AI
          </p>

          <p className="mt-2 text-xs text-slate-500">
            Organização e planejamento financeiro.
          </p>

          <p className="mt-3 text-xs text-slate-400">
            © {new Date().getFullYear()} FinanTech AI.
            Todos os direitos reservados.
          </p>

        </footer>
      </div>
    </main>
  );
}
