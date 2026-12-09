import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import {
  Trash2,
  AlertTriangle,
  AlertCircle,
  LockKeyhole,
  Eye,
  EyeOff,
  LoaderCircle,
  X,
} from "lucide-react";

import { accountService } from "../services/accountService";
import { useAuth } from "../hooks/useAuth";
import { getSessionSnapshot, isCurrentSession } from "../utils/authSession";

const MAX_PASSWORD_BYTES = 72;

// ==========================================
// 1. PROPRIEDADES
// ==========================================

interface DeleteAccountModalProps {
  onClose: () => void;
}

// ==========================================
// 2. COMPONENTE
// ==========================================

export default function DeleteAccountModal({
  onClose,
}: DeleteAccountModalProps) {
  const { logout } = useAuth();

  const [password, setPassword] = useState("");

  const [confirmation, setConfirmation] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [submitting, setSubmitting] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const submittingRef = useRef(false);
  const lifecycleRef = useRef(0);
  const mountedRef = useRef(false);
  const sessionRef = useRef<ReturnType<typeof getSessionSnapshot> | null>(null);

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const cancelButtonRef =
    useRef<HTMLButtonElement>(null);

  const passwordBytes = new TextEncoder().encode(password).byteLength;
  const passwordTooLong = passwordBytes > MAX_PASSWORD_BYTES;

  const canDelete =
    password.length > 0 &&
    !passwordTooLong &&
    confirmation === "EXCLUIR" &&
    !submitting;

  // ==========================================
  // 3. ABERTURA E ACESSIBILIDADE
  // ==========================================

  useEffect(() => {
    mountedRef.current = true;
    lifecycleRef.current++;
    sessionRef.current = getSessionSnapshot();
    const dialog = dialogRef.current;

    const previousFocus =
      document.activeElement;

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    cancelButtonRef.current?.focus();

    return () => {
      mountedRef.current = false;
      lifecycleRef.current++;
      sessionRef.current = null;
      dialog?.close();

      document.body.style.overflow =
        previousOverflow;

      if (
        previousFocus instanceof HTMLElement &&
        previousFocus.isConnected
      ) {
        previousFocus.focus();
      }
    };
  }, []);

  // ==========================================
  // 4. FECHAR MODAL
  // ==========================================

  function handleClose() {
    if (submittingRef.current) return;

    setPassword("");
    setConfirmation("");
    setShowPassword(false);
    setError(null);

    onClose();
  }

  // ==========================================
  // 5. EXCLUIR CONTA
  // ==========================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (
      submittingRef.current ||
      !canDelete
    ) {
      return;
    }

    const session = sessionRef.current;
    if (!session?.token || !isCurrentSession(session)) {
      setPassword("");
      setConfirmation("");
      setShowPassword(false);
      setError("Sua sessão foi alterada. Feche o modal e autentique-se novamente.");
      return;
    }

    const lifecycle = lifecycleRef.current;
    const isMounted = () => mountedRef.current && lifecycleRef.current === lifecycle;
    const isActive = () => isMounted() && isCurrentSession(session);

    submittingRef.current = true;
    setSubmitting(true);
    setError(null);
    setPassword("");
    setConfirmation("");
    setShowPassword(false);

    try {
      const result = await accountService.deleteAccount({
        password,
        confirmation: "EXCLUIR",
      });

      if (result.success !== true) {
        throw new Error("Não foi possível confirmar a exclusão.");
      }
    } catch (error) {
      if (isActive()) {
        const message = error instanceof Error && error.message.trim()
          ? error.message
          : "Não foi possível confirmar a exclusão da conta.";
        setError(`${message} Se houve falha de comunicação, verifique a situação da conta antes de tentar novamente.`);
      }
      if (isMounted()) {
        submittingRef.current = false;
        setSubmitting(false);
      }
      return;
    }

    // Mesmo após desmontagem, encerrar apenas a sessão da conta excluída.
    if (isCurrentSession(session)) {
      if (isMounted()) onClose();
      // Revalidar após o callback antes de encerrar a sessão.
      if (isCurrentSession(session)) logout();
    } else if (isMounted()) {
      submittingRef.current = false;
      setSubmitting(false);
      setError("A sessão foi alterada. Feche este modal.");
    }
  }

  // ==========================================
  // 6. INTERFACE
  // ==========================================

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="delete-account-title"
      aria-describedby="delete-account-description"
      aria-busy={submitting}
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      className="
        fixed inset-0 m-auto
        max-h-[90dvh]
        w-[calc(100%-2rem)]
        max-w-lg
        overflow-y-auto
        rounded-2xl
        border border-slate-200
        bg-white p-0
        text-slate-900
        shadow-2xl
        backdrop:bg-slate-900/60
        backdrop:backdrop-blur-sm
      "
    >
      <form
        onSubmit={handleSubmit}
        className="p-5 sm:p-6"
      >
        {/* CABEÇALHO */}

        <div className="mb-5 flex items-start justify-between">

          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
            <Trash2
              size={24}
              className="text-red-600"
            />
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={handleClose}
            aria-label="Fechar modal"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <X size={22} />
          </button>

        </div>

        <h2
          id="delete-account-title"
          className="text-xl font-bold text-slate-900"
        >
          Excluir minha conta
        </h2>

        <p
          id="delete-account-description"
          className="mt-2 text-sm leading-relaxed text-slate-500"
        >
          Não existe uma opção de desfazer esta operação pela plataforma.
          Sua conta e os registros associados serão removidos do banco de dados ativo.
        </p>

        {/* AVISO DE EXCLUSÃO */}

        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4">

          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-red-700">

            <AlertTriangle
              size={18}
              className="shrink-0"
            />

            Dados que serão excluídos

          </div>

          <ul className="list-disc space-y-1.5 pl-5 text-sm text-red-700">
            <li>Informações pessoais da conta</li>
            <li>Movimentações financeiras</li>
            <li>Orçamentos cadastrados</li>
            <li>Metas financeiras</li>
            <li>Investimentos cadastrados</li>
            <li>Registros de aceite e consentimento</li>
          </ul>

        </div>

        <p className="mt-3 text-xs leading-relaxed text-slate-500">
          Cópias de segurança, registros sujeitos a obrigações legais e dados
          mantidos por provedores externos podem seguir regras próprias de retenção.
        </p>

        <p className="mt-3 text-sm font-medium text-slate-600">
          Recomendamos exportar seus dados antes
          de continuar.
        </p>

        {/* MENSAGEM DE ERRO */}

        {error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            <AlertCircle
              size={18}
              className="mt-0.5 shrink-0"
            />

            {error}
          </div>
        )}

        {/* SENHA ATUAL */}

        <div className="mt-6">

          <label
            htmlFor="delete-account-password"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Confirme sua senha atual
          </label>

          <div className="relative">

            <LockKeyhole
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              id="delete-account-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError(null);
              }}
              disabled={submitting}
              autoComplete="current-password"
              placeholder="Digite sua senha"
              aria-invalid={passwordTooLong}
              aria-describedby="delete-account-password-help"
              required
              className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-12 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
            />

            <button
              type="button"
              disabled={submitting}
              onClick={() =>
                setShowPassword((previous) => !previous)
              }
              aria-pressed={showPassword}
              aria-label={
                showPassword
                  ? "Ocultar senha"
                  : "Mostrar senha"
              }
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-700"
            >
              {showPassword ? (
                <EyeOff size={18} />
              ) : (
                <Eye size={18} />
              )}
            </button>

          </div>
        </div>

        <p
          id="delete-account-password-help"
          className={`mt-2 text-xs ${passwordTooLong ? "text-red-600" : "text-slate-500"}`}
          role={passwordTooLong ? "alert" : undefined}
        >
          {passwordTooLong
            ? "A senha excede o limite de 72 bytes em UTF-8."
            : "A senha deve possuir no máximo 72 bytes em UTF-8."}
        </p>

        {/* CONFIRMAÇÃO TEXTUAL */}

        <div className="mt-5">

          <label
            htmlFor="delete-account-confirmation"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Digite{" "}
            <span className="font-bold text-red-600">
              EXCLUIR
            </span>{" "}
            para confirmar
          </label>

          <input
            id="delete-account-confirmation"
            type="text"
            value={confirmation}
            onChange={(event) => {
              setConfirmation(event.target.value);
              setError(null);
            }}
            disabled={submitting}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="EXCLUIR"
            maxLength={7}
            required
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-100 disabled:bg-slate-100"
          />

        </div>

        {/* BOTÕES */}

        <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row">

          <button
            ref={cancelButtonRef}
            type="button"
            disabled={submitting}
            onClick={handleClose}
            className="flex flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            Cancelar
          </button>

          <button
            type="submit"
            disabled={!canDelete}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? (
              <LoaderCircle
                size={18}
                className="animate-spin"
              />
            ) : (
              <Trash2 size={18} />
            )}

            {submitting
              ? "Excluindo conta..."
              : "Excluir minha conta"}
          </button>

        </div>

        {submitting && (
          <p
            role="status"
            className="mt-3 text-center text-xs text-slate-500"
          >
            Aguarde a confirmação do servidor.
          </p>
        )}

      </form>
    </dialog>
  );
}
