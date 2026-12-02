
import { useRef, useState } from "react";

import {
  Wallet,
  ShieldCheck,
  FileText,
  LockKeyhole,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  LogOut,
  RefreshCw,
} from "lucide-react";

import { useAuth } from "../hooks/useAuth";

import { TERMS_VERSION } from "../config/terms";

interface TermsAcceptanceCardProps {
  onOpenLegalPage: (
    page: "privacy" | "terms"
  ) => void;
}

export default function TermsAcceptanceCard({
  onOpenLegalPage,
}: TermsAcceptanceCardProps) {
  const {
    user,
    logout,
    termsStatus,
    termsLoading,
    termsError,
    refreshTermsStatus,
    acceptCurrentTerms,
  } = useAuth();

  const [acceptedVersion, setAcceptedVersion] =
    useState<string | null>(null);

  const [localError, setLocalError] =
    useState<string | null>(null);

  const [submitting, setSubmitting] =
    useState(false);

  const submittingRef = useRef(false);

  // ==========================================
  // 1. VALIDAÇÃO DA VERSÃO
  // ==========================================

  const versionMatches =
    termsStatus?.currentVersion === TERMS_VERSION;

  const accepted =
    versionMatches &&
    acceptedVersion === TERMS_VERSION;

  const busy = termsLoading || submitting;

  const canAccept =
    !!termsStatus &&
    versionMatches &&
    accepted &&
    !busy &&
    !termsError;

  const error = localError || termsError;

  // ==========================================
  // 2. REGISTRAR ACEITE
  // ==========================================

  async function handleAccept() {
    if (submittingRef.current || !canAccept) {
      return;
    }

    submittingRef.current = true;

    setSubmitting(true);
    setLocalError(null);

    try {
      await acceptCurrentTerms(TERMS_VERSION);
    } catch (error) {
      setAcceptedVersion(null);

      setLocalError(
        error instanceof Error
          ? error.message
          : "Não foi possível registrar o aceite."
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  // ==========================================
  // 3. CONSULTAR NOVAMENTE
  // ==========================================

  async function handleRetry() {
    if (busy) return;

    setLocalError(null);
    setAcceptedVersion(null);

    await refreshTermsStatus();
  }

  // ==========================================
  // 4. INTERFACE
  // ==========================================

  return (
    <main className="flex min-h-dvh w-full items-center justify-center bg-slate-50 px-4 py-8 sm:px-6">

      <div className="w-full max-w-xl">

        {/* Identidade visual */}
        <div className="mb-7 text-center">

          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-100">
            <Wallet size={30} />
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            FinanTech AI
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Inteligência para sua vida financeira.
          </p>

        </div>

        {/* Card principal */}
        <section
          aria-busy={busy}
          className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"
        >

          {/* Cabeçalho */}
          <div className="mb-6">

            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <ShieldCheck size={28} />
            </div>

            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-blue-600">
              Segurança e transparência
            </p>

            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Termos de Uso
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Olá, {user?.name || "usuário"}!
              Para continuar utilizando os recursos
              do FinanTech AI, consulte e aceite
              a versão vigente dos nossos Termos de Uso.
            </p>

          </div>

          {/* Informações da versão */}
          <div className="mb-5 rounded-xl border border-blue-100 bg-blue-50 p-4">

            <div className="flex items-start gap-3">

              <FileText
                size={21}
                className="mt-0.5 shrink-0 text-blue-600"
              />

              <div className="min-w-0">

                <p className="text-sm font-semibold text-blue-900">
                  Versão vigente
                </p>

                <p className="mt-1 text-sm text-blue-700">
                  {termsStatus?.currentVersion ||
                    "Consultando..."}
                </p>

                {termsStatus?.acceptedVersion && (
                  <p className="mt-2 text-xs text-blue-700">
                    Última versão aceita:{" "}
                    {termsStatus.acceptedVersion}
                  </p>
                )}

              </div>

            </div>

          </div>

          {/* Documentos legais */}
          <div className="mb-6 space-y-3">

            <button
              type="button"
              disabled={submitting}
              onClick={() => onOpenLegalPage("terms")}
              className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-4 text-left transition hover:border-blue-200 hover:bg-blue-50 disabled:opacity-50"
            >

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <FileText size={20} />
              </div>

              <div className="min-w-0">

                <p className="text-sm font-semibold text-slate-800">
                  Termos de Uso
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Consulte as condições de utilização.
                </p>

              </div>

            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => onOpenLegalPage("privacy")}
              className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-4 text-left transition hover:border-blue-200 hover:bg-blue-50 disabled:opacity-50"
            >

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <LockKeyhole size={20} />
              </div>

              <div className="min-w-0">

                <p className="text-sm font-semibold text-slate-800">
                  Política de Privacidade
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Saiba como seus dados são tratados.
                </p>

              </div>

            </button>

          </div>

          {/* Aviso de desenvolvimento */}
          <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">
            Documentos preliminares — ambiente de
            desenvolvimento.
          </div>

          {/* Carregamento */}
          {busy && (
            <div
              role="status"
              className="mb-5 flex items-center gap-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-600"
            >
              <LoaderCircle
                size={19}
                className="shrink-0 animate-spin text-blue-600"
              />

              {submitting
                ? "Registrando seu aceite..."
                : "Consultando os Termos de Uso..."}
            </div>
          )}

          {/* Versão incompatível */}
          {termsStatus && !versionMatches && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-800"
            >
              O documento disponível nesta aplicação
              não corresponde à versão vigente.
              Atualize a página antes de continuar.
            </div>
          )}

          {/* Mensagem de erro */}
          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
            >
              <AlertCircle
                size={19}
                className="mt-0.5 shrink-0"
              />

              <p className="min-w-0 leading-relaxed">
                {error}
              </p>
            </div>
          )}

          {/* Nova tentativa */}
          {!busy &&
            (!termsStatus || error || !versionMatches) && (
              <button
                type="button"
                onClick={handleRetry}
                className="mb-5 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-700 transition hover:bg-blue-100"
              >
                <RefreshCw size={17} />
                Consultar novamente
              </button>
            )}

          {/* Checkbox de aceite */}
          <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50 p-4">

            <label className="flex items-start gap-3">

              <input
                type="checkbox"
                checked={accepted}
                disabled={
                  busy ||
                  !versionMatches ||
                  !!termsError
                }
                onChange={(event) => {
                  setAcceptedVersion(
                    event.target.checked
                      ? TERMS_VERSION
                      : null
                  );

                  setLocalError(null);
                }}
                className="mt-0.5 h-5 w-5 shrink-0 accent-blue-600 disabled:opacity-50"
              />

              <span className="text-sm leading-relaxed text-slate-700">
                Li e aceito os Termos de Uso do
                FinanTech AI, versão {TERMS_VERSION}.
              </span>

            </label>

          </div>

          {/* Botão de aceite */}
          <button
            type="button"
            disabled={!canAccept}
            onClick={handleAccept}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >

            {submitting ? (
              <LoaderCircle
                size={19}
                className="animate-spin"
              />
            ) : (
              <CheckCircle2 size={19} />
            )}

            {submitting
              ? "Registrando aceite..."
              : "Aceitar e continuar"}

          </button>

          {/* Logout */}
          <button
            type="button"
            onClick={logout}
            className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
          >
            <LogOut size={17} />
            Sair da conta
          </button>

          <p className="mt-5 text-center text-xs leading-relaxed text-slate-400">
            O aceite dos Termos de Uso não autoriza
            automaticamente o processamento de dados
            pelo Assistente IA.
          </p>

        </section>

        {/* Rodapé */}
        <footer className="mt-6 text-center">

          <p className="text-xs font-medium text-slate-500">
            © {new Date().getFullYear()} FinanTech AI
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Organize seu presente. Planeje seu futuro.
          </p>

        </footer>

      </div>

    </main>
  );
}
