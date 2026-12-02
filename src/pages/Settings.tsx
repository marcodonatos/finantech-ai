
import { useEffect, useRef, useState } from "react";

import {
  Settings as SettingsIcon,
  UserRound,
  Mail,
  CalendarDays,
  ShieldCheck,
  FileText,
  BrainCircuit,
  Database,
  Download,
  ArrowLeftRight,
  Wallet,
  Target,
  TrendingUp,
  Trash2,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

import {
  accountService,
  type AccountInfo,
} from "../services/accountService";

import {
  getAIConsent,
  revokeAIConsent,
} from "../services/aiConsentService";

import DeleteAccountModal from "../components/DeleteAccountModal";

interface SettingsProps {
  onOpenLegalPage: (
    page: "privacy" | "terms"
  ) => void;
}

function formatDate(
  date: string | null
): string {
  if (!date) return "Não registrado";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Data indisponível";
  }

  return parsedDate.toLocaleDateString(
    "pt-BR"
  );
}

function getErrorMessage(
  error: unknown,
  fallback: string
): string {
  return error instanceof Error
    ? error.message
    : fallback;
}

export default function Settings({
  onOpenLegalPage,
}: SettingsProps) {
  const [account, setAccount] =
    useState<AccountInfo | null>(null);

  const [consent, setConsent] =
    useState<Awaited<ReturnType<typeof getAIConsent>> | null>(null);

  const [deleteModalOpen, setDeleteModalOpen] =
    useState(false);

  const [loading, setLoading] =
    useState(true);

  const [exporting, setExporting] =
    useState(false);

  const [revoking, setRevoking] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [consentError, setConsentError] =
    useState<string | null>(null);

  const [actionError, setActionError] =
    useState<string | null>(null);

  const [success, setSuccess] =
    useState<string | null>(null);

  const busyRef = useRef(false);

  const requestRef = useRef(0);

  // ==========================================
  // 1. CARREGAR INFORMAÇÕES DA CONTA
  // ==========================================

  async function loadAccount() {
    const requestId = ++requestRef.current;

    setLoading(true);
    setError(null);
    setConsentError(null);
    setAccount(null);
    setConsent(null);

    try {
      const [accountResult, consentResult] =
        await Promise.allSettled([
          accountService.getAccount(),
          getAIConsent(),
        ]);

      if (
        requestId !== requestRef.current
      ) {
        return;
      }

      if (
        accountResult.status === "fulfilled"
      ) {
        setAccount(accountResult.value);
      } else {
        setError(
          getErrorMessage(
            accountResult.reason,
            "Não foi possível carregar a conta."
          )
        );
      }

      if (
        consentResult.status === "fulfilled"
      ) {
        setConsent(consentResult.value);
      } else {
        setConsentError(
          getErrorMessage(
            consentResult.reason,
            "Não foi possível consultar o consentimento."
          )
        );
      }
    } finally {
      if (
        requestId === requestRef.current
      ) {
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    void loadAccount();

    return () => {
      requestRef.current++;
    };
  }, []);

  // ==========================================
  // 2. EXPORTAR DADOS
  // ==========================================

  async function handleExport() {
    if (busyRef.current) return;

    busyRef.current = true;

    setExporting(true);
    setActionError(null);
    setSuccess(null);

    try {
      await accountService.exportAccountData();

      setSuccess(
        "Download dos dados solicitado com sucesso."
      );
    } catch (error) {
      setActionError(
        getErrorMessage(
          error,
          "Não foi possível exportar seus dados."
        )
      );
    } finally {
      setExporting(false);
      busyRef.current = false;
    }
  }

  // ==========================================
  // 3. REVOGAR CONSENTIMENTO DE IA
  // ==========================================

  async function handleRevokeConsent() {
    if (
      busyRef.current ||
      !consent?.accepted
    ) {
      return;
    }

    const confirmed = window.confirm(
      "Deseja revogar o consentimento do Assistente IA? " +
      "O assistente ficará indisponível até uma nova autorização."
    );

    if (!confirmed) return;

    busyRef.current = true;

    setRevoking(true);
    setActionError(null);
    setSuccess(null);

    try {
      await revokeAIConsent();

      await loadAccount();

      setSuccess(
        "Revogação do consentimento solicitada com sucesso."
      );
    } catch (error) {
      setActionError(
        getErrorMessage(
          error,
          "Não foi possível revogar o consentimento."
        )
      );

      await loadAccount();
    } finally {
      setRevoking(false);
      busyRef.current = false;
    }
  }

  // ==========================================
  // 4. ESTADO DE CARREGAMENTO
  // ==========================================

  if (loading) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-3">
        <LoaderCircle className="h-8 w-8 animate-spin text-blue-600" />

        <p className="text-sm text-slate-500">
          Carregando configurações...
        </p>
      </div>
    );
  }

  // ==========================================
  // 5. TRATAMENTO DE ERROS
  // ==========================================

  if (error || !account) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <AlertCircle className="mx-auto mb-4 h-10 w-10 text-red-500" />

        <h2 className="text-lg font-semibold text-slate-900">
          Não foi possível carregar sua conta
        </h2>

        <p className="mt-2 text-sm text-slate-500">
          {error || "Informações indisponíveis."}
        </p>

        <button
          type="button"
          onClick={() => void loadAccount()}
          className="mx-auto mt-5 flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-700"
        >
          <RefreshCw size={16} />
          Tentar novamente
        </button>
      </div>
    );
  }

  const busy = exporting || revoking;

  const initials = account.user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((name) => name.charAt(0))
    .join("")
    .toUpperCase();

  const financialItems = [
    {
      label: "Movimentações",
      value: account.dataSummary.transactions,
      icon: ArrowLeftRight,
      color: "text-blue-600",
      background: "bg-blue-50",
    },
    {
      label: "Orçamentos",
      value: account.dataSummary.budgets,
      icon: Wallet,
      color: "text-amber-600",
      background: "bg-amber-50",
    },
    {
      label: "Metas financeiras",
      value: account.dataSummary.goals,
      icon: Target,
      color: "text-emerald-600",
      background: "bg-emerald-50",
    },
    {
      label: "Investimentos",
      value: account.dataSummary.investments,
      icon: TrendingUp,
      color: "text-violet-600",
      background: "bg-violet-50",
    },
  ];

  const totalRecords =
    account.dataSummary.transactions +
    account.dataSummary.budgets +
    account.dataSummary.goals +
    account.dataSummary.investments;

  // ==========================================
  // 6. INTERFACE
  // ==========================================

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 pb-8">

      {/* CABEÇALHO */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-100 p-3">
            <SettingsIcon className="h-6 w-6 text-blue-600" />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Configurações
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Gerencie sua conta, segurança e privacidade.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => void loadAccount()}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} />
          Atualizar
        </button>
      </div>

      {/* MENSAGENS */}

      {success && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
        >
          <CheckCircle2
            size={20}
            className="shrink-0"
          />

          {success}
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle
            size={20}
            className="shrink-0"
          />

          {actionError}
        </div>
      )}

      {/* MEU PERFIL */}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-6 flex items-center gap-3">
          <UserRound className="h-5 w-5 text-blue-600" />

          <h2 className="text-lg font-semibold text-slate-900">
            Meu perfil
          </h2>
        </div>

        <div className="mb-6 flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xl font-bold text-blue-600">
            {initials || "U"}
          </div>

          <div className="min-w-0">
            <h3 className="break-words text-lg font-semibold text-slate-900">
              {account.user.name}
            </h3>

            <p className="break-all text-sm text-slate-500">
              {account.user.email}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-600">
              <UserRound size={15} />
              Nome completo
            </label>

            <input
              value={account.user.name}
              readOnly
              aria-label="Nome completo"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700"
            />
          </div>

          <div>
            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-600">
              <Mail size={15} />
              E-mail
            </label>

            <input
              value={account.user.email}
              readOnly
              aria-label="E-mail"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700"
            />
          </div>

          <div>
            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-600">
              <CalendarDays size={15} />
              Membro desde
            </label>

            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
              {formatDate(account.user.createdAt)}
            </div>
          </div>
        </div>
      </section>

      {/* PRIVACIDADE */}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-6 flex items-center gap-3">
          <ShieldCheck className="h-5 w-5 text-blue-600" />

          <h2 className="text-lg font-semibold text-slate-900">
            Privacidade e consentimentos
          </h2>
        </div>

        {/* TERMOS DE USO */}

        <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-blue-50 p-3">
              <FileText className="h-5 w-5 text-blue-600" />
            </div>

            <div>
              <h3 className="font-medium text-slate-900">
                Termos de Uso
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Versão vigente: {account.terms.currentVersion}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Versão registrada:{" "}
                {account.terms.acceptedVersion || "Nenhuma"}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Último aceite:{" "}
                {formatDate(account.terms.acceptedAt)}
              </p>

              <button
                type="button"
                onClick={() => onOpenLegalPage("terms")}
                className="mt-3 text-sm font-medium text-blue-600 hover:underline"
              >
                Visualizar Termos de Uso
              </button>
            </div>
          </div>

          <span
            className={`w-fit rounded-full px-3 py-1 text-xs font-medium ${
              account.terms.accepted
                ? "bg-emerald-100 text-emerald-700"
                : "bg-amber-100 text-amber-700"
            }`}
          >
            {account.terms.accepted
              ? "Aceito"
              : "Aceite pendente"}
          </span>
        </div>

        {/* POLÍTICA DE PRIVACIDADE */}

        <div className="flex items-start gap-3 border-b border-slate-100 py-5">
          <div className="rounded-xl bg-blue-50 p-3">
            <ShieldCheck className="h-5 w-5 text-blue-600" />
          </div>

          <div>
            <h3 className="font-medium text-slate-900">
              Política de Privacidade
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Saiba como seus dados são tratados e protegidos.
            </p>

            <button
              type="button"
              onClick={() => onOpenLegalPage("privacy")}
              className="mt-3 text-sm font-medium text-blue-600 hover:underline"
            >
              Visualizar Política de Privacidade
            </button>
          </div>
        </div>

        {/* CONSENTIMENTO IA */}

        <div className="flex flex-col gap-4 pt-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-violet-50 p-3">
              <BrainCircuit className="h-5 w-5 text-violet-600" />
            </div>

            <div>
              <h3 className="font-medium text-slate-900">
                Assistente de Inteligência Artificial
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Gerencie a autorização de processamento
                de dados pelo assistente.
              </p>

              {consent && (
                <>
                  <p className="mt-2 text-xs text-slate-500">
                    Versão vigente: {consent.currentVersion}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    Último aceite:{" "}
                    {formatDate(consent.acceptedAt)}
                  </p>
                </>
              )}

              {consentError && (
                <p className="mt-2 text-sm text-red-600">
                  {consentError}
                </p>
              )}

              {consent?.accepted && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleRevokeConsent()}
                  className="mt-3 flex items-center gap-2 text-sm font-medium text-red-600 hover:underline disabled:opacity-50"
                >
                  {revoking && (
                    <LoaderCircle
                      size={15}
                      className="animate-spin"
                    />
                  )}

                  Revogar consentimento
                </button>
              )}

              {consent && !consent.accepted && (
                <p className="mt-3 text-xs text-slate-500">
                  Uma nova autorização pode ser realizada
                  na página do Assistente IA.
                </p>
              )}
            </div>
          </div>

          <span
            className={`w-fit shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
              !consent
                ? "bg-slate-100 text-slate-600"
                : consent.accepted
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-amber-100 text-amber-700"
            }`}
          >
            {!consent
              ? "Indisponível"
              : consent.accepted
                ? "Autorizado"
                : "Não autorizado"}
          </span>
        </div>
      </section>

      {/* MEUS DADOS */}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-6 flex items-center gap-3">
          <Database className="h-5 w-5 text-blue-600" />

          <h2 className="text-lg font-semibold text-slate-900">
            Meus dados
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {financialItems.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="rounded-xl border border-slate-200 p-4"
              >
                <div
                  className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${item.background}`}
                >
                  <Icon
                    size={20}
                    className={item.color}
                  />
                </div>

                <p className="text-2xl font-bold text-slate-900">
                  {item.value}
                </p>

                <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                  {item.label}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-slate-50 p-4">
          <div>
            <p className="text-sm text-slate-500">
              Total de registros financeiros
            </p>

            <p className="mt-1 text-xl font-bold text-slate-900">
              {totalRecords}
            </p>
          </div>

          <Database className="h-7 w-7 text-blue-600" />
        </div>

        <div className="mt-6 border-t border-slate-100 pt-5">
          <h3 className="font-medium text-slate-900">
            Exportar meus dados
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Baixe uma cópia dos seus dados pessoais e
            financeiros em formato JSON.
          </p>

          <p className="mt-2 text-xs text-slate-500">
            O arquivo contém informações pessoais e não
            é criptografado. Armazene-o em um local seguro.
          </p>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleExport()}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-50 sm:w-auto"
          >
            {exporting ? (
              <LoaderCircle
                size={18}
                className="animate-spin"
              />
            ) : (
              <Download size={18} />
            )}

            {exporting
              ? "Exportando dados..."
              : "Exportar meus dados"}
          </button>
        </div>
      </section>

      
        {/* ZONA DE PERIGO */}

        <section className="rounded-2xl border border-red-200 bg-white p-5 shadow-sm sm:p-6">

        <div className="mb-4 flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-red-600" />

            <h2 className="text-lg font-semibold text-red-600">
            Zona de perigo
            </h2>
        </div>

        <h3 className="font-medium text-slate-900">
            Excluir minha conta
        </h3>

        <p className="mt-2 text-sm leading-relaxed text-slate-500">
            A exclusão da conta removerá seu perfil e os
            registros financeiros associados no banco ativo.
            Essa ação não poderá ser desfeita.
        </p>

        <div className="mt-4 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
            Recomendamos exportar seus dados antes de
            solicitar a exclusão definitiva.
        </div>

        <button
            type="button"
            disabled={busy || deleteModalOpen}
            onClick={() => setDeleteModalOpen(true)}
            className="
            mt-5 flex w-full items-center
            justify-center gap-2 rounded-xl
            bg-red-600 px-5 py-3 text-sm
            font-medium text-white transition
            hover:bg-red-700
            disabled:cursor-not-allowed
            disabled:opacity-50 sm:w-auto
            "
        >
            <Trash2 size={18} />
            Excluir minha conta
        </button>

        </section>

        {/* MODAL DE EXCLUSÃO DA CONTA */}

        {deleteModalOpen && (
        <DeleteAccountModal
            onClose={() => setDeleteModalOpen(false)}
        />
        )}

    </div>
  );
}