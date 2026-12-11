
import { Menu, LogOut } from "lucide-react";

import NotificationCenter from "./NotificationCenter";
import { useAuth } from "../hooks/useAuth";
import { useSubscription } from "../hooks/useSubscription";

interface HeaderProps {
  title: string;
  onMenuClick: () => void;
}

// Gera as iniciais do nome do usuário
function getInitials(name?: string): string {
  if (!name?.trim()) {
    return "U";
  }

  const names = name.trim().split(/\s+/);

  if (names.length === 1) {
    return names[0].slice(0, 2).toUpperCase();
  }

  return (
    names[0][0] + names[names.length - 1][0]
  ).toUpperCase();
}

export default function Header({
  title,
  onMenuClick,
}: HeaderProps) {
  const { user, logout } = useAuth();

  const {
  plan,
  loading: subscriptionLoading,
  error: subscriptionError,
} = useSubscription();

  const initials = getInitials(user?.name);

  return (
    <header
      className="
        flex h-[72px] w-full items-center
        justify-between gap-3
        border-b border-slate-200
        bg-white px-4
        sm:px-6 lg:px-8 2xl:px-10
      "
    >
      {/* Título e navegação mobile */}
      <div className="flex min-w-0 items-center gap-3">

        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Abrir menu lateral"
          aria-controls="main-sidebar"
          className="
            flex h-10 w-10 shrink-0
            items-center justify-center
            rounded-xl text-slate-600
            transition-colors
            hover:bg-slate-100
            hover:text-slate-900
            lg:hidden
          "
        >
          <Menu size={22} aria-hidden="true" />
        </button>

        <div className="min-w-0">

          <h2 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg lg:text-xl">
            {title}
          </h2>

          <p className="mt-0.5 hidden truncate text-xs text-slate-500 sm:block">
            Bem-vindo ao seu painel financeiro
          </p>

        </div>
      </div>

      {/* Notificações e perfil */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-4">


      {/* Identificação do plano */}
      <div
        className={`hidden rounded-full px-3 py-1.5 text-xs font-semibold sm:inline-flex ${
          plan === "PREMIUM" &&
          !subscriptionLoading &&
          !subscriptionError
            ? "bg-blue-50 text-blue-700"
            : "bg-slate-100 text-slate-600"
        }`}
      >
        {subscriptionLoading
          ? "Consultando plano..."
          : subscriptionError || !plan
            ? "Plano indisponível"
            : plan === "PREMIUM"
              ? "Plano Premium"
              : "Plano Free"}
      </div>

      {/* Central de notificações */}
      <NotificationCenter />


        {/* Separador */}
        <div
          aria-hidden="true"
          className="hidden h-8 w-px bg-slate-200 sm:block"
        />

        {/* Perfil do usuário */}
        <div className="flex items-center gap-3">

          {/* Avatar */}
          <div
            aria-hidden="true"
            className="
              hidden h-10 w-10 shrink-0
              items-center justify-center
              rounded-full
              border border-blue-100
              bg-blue-50
              text-sm font-bold text-blue-700
              sm:flex
            "
          >
            {initials}
          </div>

          {/* Informações do usuário */}
          <div className="hidden min-w-0 lg:block">

            <p
              title={user?.name}
              className="max-w-44 truncate text-sm font-semibold text-slate-900"
            >
              {user?.name || "Usuário"}
            </p>

            <p
              title={user?.email}
              className="mt-0.5 max-w-48 truncate text-xs text-slate-500"
            >
              {user?.email}
            </p>

          </div>
        </div>

        {/* Botão de logout */}
        <button
          type="button"
          onClick={logout}
          title="Sair da conta"
          aria-label="Sair da conta"
          className="
            flex h-10 shrink-0
            items-center justify-center gap-2
            rounded-xl border border-slate-200
            px-3 text-sm font-medium text-slate-600
            transition-colors duration-200
            hover:border-red-200
            hover:bg-red-50
            hover:text-red-600
          "
        >
          <LogOut size={18} aria-hidden="true" />

          <span className="hidden sm:inline">
            Sair
          </span>
        </button>

      </div>
    </header>
  );
}
