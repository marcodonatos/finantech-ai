import {
  ArrowLeft,
  ShieldCheck,
  Database,
  Lock,
  Globe2,
  UserCheck,
  Mail,
  FileText,
  Bot,
  Clock,
  Info,
} from "lucide-react";

interface PrivacyPolicyProps {
  onBack: () => void;
}

// ==========================================
// CONFIGURAÇÕES DO DOCUMENTO
// ==========================================

const PRIVACY_CONFIG = {
  version: "1.0",
  updatedAt: "03/12/2026 (revisão preliminar)",
  responsible: "A definir antes da publicação",
  contactEmail: "A definir antes da publicação",
};

// ==========================================
// SEÇÕES DA POLÍTICA DE PRIVACIDADE
// ==========================================

const sections = [
  {
    id: "introduction",
    icon: FileText,
    title: "1. Introdução",
    paragraphs: [
      "O FinanTech AI é uma plataforma digital destinada à organização, ao controle e ao planejamento financeiro pessoal.",
      "Esta Política de Privacidade descreve como as informações dos usuários são coletadas, utilizadas, armazenadas, compartilhadas e protegidas, considerando a Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018 — LGPD).",
    ],
  },
  {
    id: "responsible",
    icon: UserCheck,
    title: "2. Responsável pelo tratamento",
    paragraphs: [
      `Responsável: ${PRIVACY_CONFIG.responsible}`,
      `Contato: ${PRIVACY_CONFIG.contactEmail}`,
    ],
  },
  {
    id: "collected-data",
    icon: Database,
    title: "3. Dados coletados",
    paragraphs: [
      "O FinanTech AI poderá tratar as seguintes informações, conforme as funcionalidades utilizadas:",
    ],
    items: [
      "Nome e endereço de e-mail.",
      "Senha fornecida durante a autenticação, armazenada no banco de dados exclusivamente na forma de hash.",
      "Tokens temporários utilizados para autenticação e gerenciamento da sessão.",
      "Descrições, datas, valores e categorias de receitas e despesas.",
      "Metas financeiras, valores planejados e orçamentos.",
      "Informações sobre investimentos cadastrados pelo usuário.",
      "Perguntas e histórico recente de conversas com o Assistente IA, quando a funcionalidade estiver habilitada.",
      "Registros atuais de aceite dos Termos de Uso e de consentimento para utilização da inteligência artificial.",
      "Informações técnicas necessárias à segurança e ao funcionamento da plataforma, podendo incluir endereço IP e registros de acesso.",
    ],
  },
  {
    id: "purposes",
    icon: FileText,
    title: "4. Finalidade do tratamento",
    paragraphs: [
      "As informações são utilizadas para as seguintes finalidades:",
    ],
    items: [
      "Criar e gerenciar contas de usuários.",
      "Permitir o acesso seguro à plataforma.",
      "Registrar e organizar movimentações financeiras.",
      "Gerar indicadores, gráficos e relatórios.",
      "Acompanhar metas, investimentos e orçamentos.",
      "Disponibilizar funcionalidades de assistência financeira, quando habilitadas.",
      "Prevenir fraudes e acessos não autorizados.",
      "Cumprir obrigações legais aplicáveis.",
    ],
  },
  {
    id: "legal-basis",
    icon: ShieldCheck,
    title: "5. Bases legais",
    paragraphs: [
      "O tratamento de dados poderá fundamentar-se na execução de contrato, no cumprimento de obrigações legais, no consentimento e no legítimo interesse, conforme a finalidade e os requisitos previstos na LGPD.",
      "As bases legais específicas de cada operação de tratamento deverão ser definidas antes da publicação definitiva desta política.",
    ],
  },
  {
    id: "artificial-intelligence",
    icon: Bot,
    title: "6. Assistente de inteligência artificial",
    paragraphs: [
      "O FinanTech AI possui uma integração com a API do Google Gemini para geração de respostas de inteligência artificial.",

      "Quando habilitado, o assistente poderá processar perguntas, histórico recente de conversas e informações resumidas sobre receitas, despesas, metas, investimentos e orçamentos.",

      "A arquitetura busca limitar o envio de informações ao contexto necessário para responder às solicitações. A redução de informações não garante, por si só, a anonimização dos dados.",

      "A utilização do assistente depende de autorização específica do usuário, que poderá ser revogada posteriormente.",

      "A autorização do usuário não substitui as obrigações legais nem as condições contratuais aplicáveis ao processamento de dados por fornecedores externos.",

      "A modalidade gratuita do Google Gemini possui restrições relacionadas ao envio de informações pessoais e confidenciais. A integração deverá permanecer restrita a testes com dados fictícios até a conclusão das adequações necessárias.",

      "A disponibilização do assistente para usuários reais depende da revisão das condições de utilização, retenção, compartilhamento e proteção dos dados pelo fornecedor.",

      "O assistente possui finalidade educativa e informativa. Suas respostas podem apresentar erros ou informações desatualizadas e não substituem orientação profissional especializada.",
    ],
  },
  {
    id: "sharing",
    icon: Globe2,
    title: "7. Compartilhamento de informações",
    paragraphs: [
      "A plataforma utiliza ou poderá utilizar fornecedores externos para armazenamento, hospedagem, segurança e processamento de informações.",
      "O compartilhamento deverá observar as finalidades do tratamento, a necessidade das informações e as condições legais e contratuais aplicáveis.",
      "As condições de tratamento, retenção e proteção de dados pelos fornecedores deverão ser verificadas antes da disponibilização pública da plataforma.",
    ],
    items: [
      "Neon: armazenamento dos dados no banco PostgreSQL.",
      "Vercel: hospedagem planejada do frontend e distribuição da aplicação.",
      "Render: hospedagem planejada do backend e processamento das requisições.",
      "Google Gemini: processamento de inteligência artificial, quando habilitado e observadas as restrições aplicáveis.",
      "Autoridades competentes: quando o compartilhamento for exigido por obrigação legal ou determinação válida.",
    ],
  },
  {
    id: "international-transfer",
    icon: Globe2,
    title: "8. Transferência internacional de dados",
    paragraphs: [
      "Os fornecedores utilizados poderão operar infraestruturas localizadas fora do Brasil.",
      "Eventuais transferências internacionais deverão observar os mecanismos e requisitos previstos na LGPD e nas regulamentações da Autoridade Nacional de Proteção de Dados.",
      "As regiões de hospedagem, os países de destino, as condições contratuais e os mecanismos de proteção aplicáveis deverão ser identificados e verificados antes da disponibilização pública da plataforma.",
    ],
  },
  {
    id: "security",
    icon: Lock,
    title: "9. Segurança das informações",
    paragraphs: [
      "A plataforma utiliza mecanismos técnicos destinados a reduzir os riscos de acesso indevido, alteração, perda ou divulgação não autorizada de informações.",
      "As medidas de segurança são revisadas durante o desenvolvimento e deverão ser verificadas no ambiente de produção.",
      "Nenhum sistema é completamente imune a incidentes de segurança.",
    ],
    items: [
      "Autenticação por tokens com validade de uma hora.",
      "Verificação da existência da conta nas requisições protegidas.",
      "Gerenciamento centralizado das sessões no navegador.",
      "Mecanismos de cancelamento de requisições autenticadas durante alterações de sessão.",
      "Controle do tempo de espera das requisições.",
      "Confirmação da senha atual e confirmação textual para exclusão da conta.",
      "Proteção de senhas por hash.",
      "Validação das informações recebidas.",
      "Controle de acesso aos dados de cada usuário.",
      "Limitação de requisições.",
      "Medidas destinadas à proteção das credenciais dos serviços externos.",
      "Comunicação criptografada por HTTPS como requisito para disponibilização em produção.",
    ],
  },
  {
    id: "retention",
    icon: Clock,
    title: "10. Armazenamento e retenção",
    paragraphs: [
      "Os dados deverão ser mantidos pelo período necessário ao cumprimento das finalidades do tratamento e das obrigações legais aplicáveis.",
      "Na implementação atual, os dados cadastrais e financeiros são mantidos enquanto a conta existir, salvo exclusão individual dos registros financeiros ou outras hipóteses aplicáveis.",
      "Não existe atualmente uma rotina automática de exclusão de contas por inatividade.",
      "A exclusão da conta remove os registros associados do banco de dados ativo, incluindo os registros atuais de aceite e consentimento. Não há histórico separado desses registros nesta versão.",
      "Cópias de segurança e registros mantidos por fornecedores externos podem permanecer sujeitos a ciclos próprios de retenção e recuperação.",
      "A exclusão no banco de dados ativo não garante a eliminação imediata de cópias de segurança ou informações anteriormente processadas por terceiros.",
      "Determinadas informações poderão estar sujeitas à conservação por obrigação legal ou outras hipóteses previstas na legislação aplicável.",
      "Os prazos efetivos de retenção de logs e backups, as medidas aplicáveis à restauração de cópias e os procedimentos de conservação legal deverão ser definidos e verificados antes da disponibilização pública da plataforma.",
    ],
  },
  {
    id: "user-rights",
    icon: UserCheck,
    title: "11. Direitos dos usuários",
    paragraphs: [
      "Nos termos da LGPD, os usuários poderão solicitar, conforme aplicável:",
      "A plataforma disponibiliza funcionalidades de exportação, exclusão de conta e revogação do consentimento. Os demais direitos deverão ser atendidos por meio de um canal de privacidade, cujo procedimento será definido antes da disponibilização pública.",
    ],
    items: [
      "Confirmação da existência de tratamento.",
      "Acesso aos dados pessoais.",
      "Correção de informações incompletas ou incorretas.",
      "Anonimização, bloqueio ou eliminação de dados tratados irregularmente.",
      "Portabilidade dos dados.",
      "Informações sobre compartilhamento.",
      "Revogação do consentimento.",
      "Eliminação de dados tratados com base no consentimento, observadas as exceções legais.",
      "Informações sobre a possibilidade de não fornecer consentimento e suas consequências.",
      "Revisão de decisões exclusivamente automatizadas que afetem seus interesses.",
      "Peticionamento perante a Autoridade Nacional de Proteção de Dados.",
      "Oposição ao tratamento de dados realizado em desconformidade com a legislação, nas hipóteses aplicáveis.",
    ],
  },
  {
    id: "consent",
    icon: ShieldCheck,
    title: "12. Revogação do consentimento",
    paragraphs: [
      "O usuário poderá revogar sua autorização para utilização do Assistente IA na página Configurações, na área de privacidade e consentimentos.",
      "A revogação bloqueia novas solicitações que dependam desse consentimento, mas não cancela necessariamente solicitações já em processamento nem implica automaticamente a exclusão de informações anteriormente processadas por terceiros.",
    ],
  },
  {
    id: "data-export",
    icon: Database,
    title: "13. Exportação de dados",
    paragraphs: [
      "Na página Configurações, a opção Exportar meus dados permite solicitar um arquivo JSON com os dados cadastrais, registros atuais de aceite e consentimento e informações financeiras vinculadas à conta.",
      "A exportação não inclui senhas, hashes de senhas ou tokens de autenticação. O arquivo contém informações pessoais e financeiras e não possui criptografia própria; recomenda-se armazená-lo em local seguro.",
      "Essa funcionalidade não substitui os demais procedimentos de atendimento aos direitos previstos na LGPD.",
    ],
  },
  {
    id: "account-deletion",
    icon: Lock,
    title: "14. Exclusão da conta",
    paragraphs: [
      "Para solicitar a exclusão, acesse Configurações, selecione Excluir minha conta, informe a senha atual e digite EXCLUIR para confirmar.",
      "Após a confirmação pelo servidor, a conta e os registros financeiros associados são removidos do banco ativo e a sessão atual é encerrada. A operação não pode ser desfeita pela interface.",
      "Recomenda-se exportar os dados antes da exclusão. A eliminação de cópias de segurança e informações processadas por terceiros está sujeita às condições descritas na seção de armazenamento e retenção e às obrigações legais aplicáveis.",
    ],
  },
  {
    id: "privacy-access",
    icon: ShieldCheck,
    title: "15. Privacidade sem aceite dos termos vigentes",
    paragraphs: [
      "Usuários autenticados com aceite pendente dos Termos de Uso podem acessar a opção Gerenciar conta e privacidade, sem precisar aceitar os termos vigentes para consultar os documentos legais, exportar seus dados ou solicitar a exclusão da conta.",
      "A revogação do consentimento de IA também permanece disponível conforme a situação do consentimento. Os módulos financeiros e o Assistente IA permanecem bloqueados enquanto os termos vigentes não forem aceitos.",
      "Os demais direitos poderão ser solicitados pelo canal de privacidade, que deverá ser definido antes da disponibilização pública.",
    ],
  },
  {
    id: "children",
    icon: UserCheck,
    title: "16. Crianças e adolescentes",
    paragraphs: [
      "O tratamento de dados pessoais de crianças e adolescentes deverá observar seu melhor interesse e os requisitos legais aplicáveis.",
      "Quando exigido pela legislação, deverão ser adotados mecanismos de autorização dos responsáveis legais.",
      "O acesso desse público depende da implementação dos controles necessários. O Assistente IA deverá permanecer restrito a maiores de 18 anos, observadas também as demais condições do fornecedor.",
    ],
  },
 {
    id: "browser-storage",
    icon: Database,
    title: "17. Armazenamento no navegador",
    paragraphs: [
      "O FinanTech AI utiliza mecanismos de armazenamento no navegador, como sessionStorage e localStorage, para gerenciamento da sessão e determinadas preferências e funcionalidades.",
      "O token de autenticação é armazenado no sessionStorage e possui validade de uma hora.",
      "Ao sair da conta, a aplicação invalida a sessão local e realiza a remoção do token do armazenamento do navegador.",
      "O encerramento da sessão local não implica necessariamente a revogação imediata de um token anteriormente emitido pelo servidor.",
      "Preferências locais poderão permanecer no navegador até serem removidas pelo usuário ou pela aplicação.",
      "A utilização de dispositivos compartilhados exige cuidados adicionais. Recomenda-se encerrar a sessão após a utilização da plataforma.",
    ],
  },
  {
    id: "security-incidents",
    icon: ShieldCheck,
    title: "18. Incidentes de segurança",
    paragraphs: [
      "Incidentes de segurança envolvendo dados pessoais deverão ser avaliados quanto à natureza, extensão e possíveis impactos aos titulares.",
      "Quando exigido pela legislação aplicável, deverão ser realizadas as comunicações à Autoridade Nacional de Proteção de Dados e aos titulares afetados.",
      "Os procedimentos de identificação, contenção, investigação, registro e comunicação de incidentes deverão ser definidos antes da disponibilização pública da plataforma.",
    ],
  },
  {
    id: "updates",
    icon: FileText,
    title: "19. Alterações nesta política",
    paragraphs: [
      "Esta Política de Privacidade poderá ser atualizada em razão de alterações nas funcionalidades, nos serviços utilizados ou nas obrigações legais.",
      "Alterações relevantes deverão ser comunicadas aos usuários.",
    ],
  },
  {
    id: "contact",
    icon: Mail,
    title: "20. Contato",
    paragraphs: [
      "Para dúvidas ou solicitações relacionadas à proteção de dados pessoais, utilize o canal de privacidade da plataforma.",
      `E-mail: ${PRIVACY_CONFIG.contactEmail}`,
    ],
  },
];

// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================

export default function PrivacyPolicy({
  onBack,
}: PrivacyPolicyProps) {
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
            <ShieldCheck size={40} />
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Política de Privacidade
          </h1>

          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-500 sm:text-base">
            Saiba como suas informações são tratadas
            e quais são seus direitos relacionados
            à privacidade e à proteção de dados.
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs text-slate-500">
            <span className="rounded-full bg-blue-50 px-3 py-1 font-medium text-blue-700">
              Versão {PRIVACY_CONFIG.version}
            </span>

            <span>
              Atualização: {PRIVACY_CONFIG.updatedAt}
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
              Esta política está em desenvolvimento
              e deverá ser revisada e finalizada antes
              da disponibilização pública da plataforma.
            </p>
          </div>
        </div>

        {/* Conteúdo */}
        <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
          {/* Índice lateral */}
          <aside className="hidden lg:block">
            <nav
              aria-label="Índice da política de privacidade"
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

          {/* Seções */}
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
                          <li key={item}>{item}</li>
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
