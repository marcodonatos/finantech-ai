
import { useRef, useState } from "react";
import {
  ShieldCheck,
  CheckCircle2,
  Lock,
  Loader2,
  AlertCircle,
  Info,
  Globe2,
  FileText,
} from "lucide-react";

interface AIConsentCardProps {
  version: string;
  loading: boolean;
  error: string | null;
  onAccept: () => Promise<void>;
}

// ==========================================
// 1. DADOS PROCESSADOS PELO ASSISTENTE
// ==========================================

const sharedData = [
  "Resumo de receitas, despesas e saldo financeiro",
  "Categorias e valores de gastos",
  "Progresso das metas financeiras",
  "Resumo e distribuição dos investimentos",
  "Orçamentos mensais e limites de gastos",
  "Perguntas e histórico recente da conversa",
];

// ==========================================
// 2. COMPONENTE DE CONSENTIMENTO
// ==========================================

export default function AIConsentCard({
  version,
  loading,
  error,
  onAccept,
}: AIConsentCardProps) {
  const [acceptedVersion, setAcceptedVersion] =
    useState<string | null>(null);

  const [submitting, setSubmitting] =
    useState(false);

  const [localError, setLocalError] =
    useState<string | null>(null);

  const submittingRef = useRef(false);

  const accepted =
    version.trim().length > 0 &&
    acceptedVersion === version;

  const busy = loading || submitting;

  const displayError = error || localError;

  // ==========================================
  // REGISTRAR AUTORIZAÇÃO
  // ==========================================

  async function handleAccept(): Promise<void> {
    if (
      !accepted ||
      busy ||
      submittingRef.current
    ) {
      return;
    }

    submittingRef.current = true;

    setSubmitting(true);
    setLocalError(null);

    try {
      await onAccept();
    } catch {
      setLocalError(
        "Não foi possível concluir o registro da autorização. Tente novamente."
      );
    } finally {
      submittingRef.current = false;

      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full min-w-0 max-w-2xl rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-8">

      {/* Cabeçalho */}
      <div className="mb-6 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
          <ShieldCheck size={32} />
        </div>

        <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
          Sua privacidade importa
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          Para utilizar o Assistente IA do FinanTech AI,
          precisamos da sua autorização para processar
          determinadas informações financeiras por meio
          do Google Gemini.
        </p>
      </div>

      {/* Finalidade do processamento */}
      <section className="mb-5 rounded-xl border border-slate-200 p-4">
        <div className="mb-2 flex items-center gap-2">
          <FileText
            size={20}
            className="shrink-0 text-blue-600"
          />

          <h3 className="font-semibold text-slate-900">
            Finalidade do processamento
          </h3>
        </div>

        <p className="text-sm leading-relaxed text-slate-600">
          As informações poderão ser processadas pelo
          FinanTech AI e pelo Google Gemini para gerar
          explicações educativas sobre o contexto financeiro
          apresentado, identificar possibilidades de economia,
          auxiliar na organização financeira e responder
          às perguntas enviadas.
        </p>
      </section>

      {/* Dados compartilhados */}
      <section className="space-y-3 border-y border-slate-100 py-5">
        <h3 className="font-semibold text-slate-900">
          Dados que poderão ser processados
        </h3>

        {sharedData.map((item) => (
          <div
            key={item}
            className="flex items-start gap-3 text-sm text-slate-600"
          >
            <CheckCircle2
              size={18}
              className="mt-0.5 shrink-0 text-emerald-500"
            />

            <span>{item}</span>
          </div>
        ))}
      </section>

      {/* Segurança e minimização */}
      <section className="my-5 flex items-start gap-3 rounded-xl bg-blue-50 p-4">
        <Lock
          size={20}
          className="mt-0.5 shrink-0 text-blue-600"
        />

        <div className="min-w-0 space-y-2">
          <h3 className="text-sm font-semibold text-blue-900">
            Proteção das suas informações
          </h3>

          <p className="text-sm leading-relaxed text-blue-800">
            O FinanTech AI não inclui intencionalmente
            senhas, tokens de autenticação ou e-mails de
            cadastro no contexto enviado ao assistente.
          </p>

          <p className="text-sm leading-relaxed text-blue-800">
            A plataforma busca limitar as informações enviadas
            ao contexto necessário para responder às solicitações.
            A redução dos dados compartilhados não garante
            sua anonimização.
          </p>

          <p className="text-sm leading-relaxed text-blue-800">
            Não informe CPF, senhas, números de cartões,
            dados bancários ou outras informações
            pessoais nas mensagens da conversa.
          </p>
        </div>
      </section>

      {/* Processamento por terceiros */}
      <section className="mb-5 flex items-start gap-3 rounded-xl border border-slate-200 p-4">
        <Globe2
          size={20}
          className="mt-0.5 shrink-0 text-slate-600"
        />

        <div className="min-w-0 space-y-2">
          <h3 className="text-sm font-semibold text-slate-900">
            Processamento por terceiros
          </h3>

          <p className="text-sm leading-relaxed text-slate-600">
            O Google Gemini é um serviço externo de
            inteligência artificial. As informações
            enviadas poderão ser processadas em
            infraestrutura localizada fora do Brasil.
          </p>

          <p className="text-sm leading-relaxed text-slate-600">
            As condições de armazenamento, retenção e
            utilização das informações pelo Google
            dependem dos termos e das configurações
            aplicáveis ao serviço contratado.
          </p>

          <a
            href="https://ai.google.dev/gemini-api/terms"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-sm font-medium text-blue-600 underline hover:text-blue-800"
          >
            Consultar os termos da API do Google Gemini
          </a>
        </div>
      </section>

      {/* Restrições de utilização */}
      <section className="mb-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
        <AlertCircle
          size={20}
          className="mt-0.5 shrink-0 text-amber-600"
        />

        <div className="min-w-0 space-y-2">
          <h3 className="text-sm font-semibold text-amber-900">
            Restrições de utilização
          </h3>

          <p className="text-sm leading-relaxed text-amber-800">
            A integração atual está destinada a testes
            com informações fictícias.
          </p>

          <p className="text-sm leading-relaxed text-amber-800">
            Não utilize dados pessoais, financeiros reais
            ou informações confidenciais durante os testes.
          </p>

          <p className="text-sm leading-relaxed text-amber-800">
            A modalidade gratuita do Google Gemini possui
            restrições relacionadas ao processamento
            de informações pessoais e confidenciais.
          </p>

          <p className="text-sm leading-relaxed text-amber-800">
            A disponibilização para usuários reais depende
            da conclusão das adequações legais,
            contratuais e técnicas necessárias.
          </p>

          <p className="text-sm leading-relaxed text-amber-800">
            O assistente é destinado exclusivamente
            a pessoas com 18 anos ou mais.
          </p>

          <p className="text-sm leading-relaxed text-amber-800">
            A autorização concedida nesta página não
            elimina as restrições aplicáveis ao serviço.
          </p>
        </div>
      </section>

      {/* Limitações da inteligência artificial */}
      <section className="mb-5 flex items-start gap-3 rounded-xl bg-amber-50 p-4">
        <Info
          size={20}
          className="mt-0.5 shrink-0 text-amber-600"
        />

        <div className="min-w-0 space-y-2">
          <h3 className="text-sm font-semibold text-amber-900">
            Limitações do Assistente IA
          </h3>

          <p className="text-sm leading-relaxed text-amber-800">
            As respostas possuem caráter educativo e
            informativo. A inteligência artificial pode
            apresentar erros, informações incompletas
            ou desatualizadas.
          </p>

          <p className="text-sm leading-relaxed text-amber-800">
            O assistente não executa operações
            financeiras e não substitui a orientação
            de profissionais qualificados.
          </p>
        </div>
      </section>

      {/* Liberdade de escolha */}
      <section className="mb-5 rounded-xl border border-slate-200 p-4">
        <h3 className="mb-2 text-sm font-semibold text-slate-900">
          Você está no controle
        </h3>

        <div className="space-y-2 text-sm leading-relaxed text-slate-600">
          <p>
            A autorização é opcional e independente
            do aceite dos Termos de Uso.
          </p>

          <p>
            Você poderá continuar utilizando as demais
            funcionalidades disponíveis do FinanTech AI
            sem autorizar o Assistente IA.
          </p>

          <p>
            Você poderá revogar sua autorização
            na página do assistente ou na página
            Configurações.
          </p>

          <p>
            Após a confirmação da revogação pelo servidor,
            novas solicitações dependerão de uma nova
            autorização válida.
          </p>

          <p>
            A revogação não garante o cancelamento
            de solicitações que já estejam em processamento.
          </p>

          <p>
            A revogação também não implica a exclusão
            automática de informações anteriormente
            processadas pelo Google.
          </p>

          <p>
            Consulte a Política de Privacidade para
            conhecer as condições de tratamento
            das informações e os seus direitos.
          </p>
        </div>
      </section>

      {/* Autorização expressa */}
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <input
          type="checkbox"
          checked={accepted}
          disabled={busy || !version.trim()}
          onChange={(event) => {
            setAcceptedVersion(
              event.target.checked
                ? version
                : null
            );

            setLocalError(null);
          }}
          className="mt-1 h-4 w-4 shrink-0 accent-blue-600"
        />

        <span className="text-sm leading-relaxed text-slate-700">
          Declaro que li e compreendi as informações
          apresentadas e autorizo, de forma livre e
          específica, o processamento dos dados descritos
          pelo FinanTech AI e pelo Google Gemini para
          as finalidades informadas, observadas as
          restrições de utilização do serviço.
        </span>
      </label>


      {/* Mensagem de erro */}
      {displayError && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700"
        >
          <AlertCircle
            size={18}
            className="shrink-0"
          />

          <span className="min-w-0 [overflow-wrap:anywhere]">
            {displayError}
          </span>
        </div>
      )}

      {/* Botão de autorização */}
      <button
        type="button"
        disabled={!accepted || busy}
        aria-busy={busy}
        onClick={() => {
          void handleAccept();
        }}
        className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? (
          <>
            <Loader2
              size={18}
              className="animate-spin"
              aria-hidden="true"
            />

            Registrando autorização...
          </>
        ) : (
          "Registrar autorização"
        )}
      </button>


      {/* Versionamento */}
      <p className="mt-4 text-center text-xs text-slate-500">
        Termo de autorização — versão {version}
      </p>

      <p className="mt-2 text-center text-xs leading-relaxed text-slate-500">
        Sua autorização poderá ser revogada a qualquer
        momento.
      </p>
    </div>
  );
}
