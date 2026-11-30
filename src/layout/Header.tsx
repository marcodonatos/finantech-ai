
import { Menu, LogOut } from "lucide-react";

import NotificationCenter from "./NotificationCenter";
import { useAuth } from "../hooks/useAuth";

interface HeaderProps {
  title: string;
  onMenuClick: () => void;
}

export default function Header({
  title,
  onMenuClick,
}: HeaderProps) {
  // Hooks devem ficar dentro do componente.
  const { user, logout } = useAuth();

  return (
    <header className="flex h-20 items-center justify-between border-b border-slate-200 bg-white px-5 md:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Abrir menu"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        >
          <Menu size={22} />
        </button>

        <div>
          <h2 className="text-lg font-bold text-slate-900 md:text-xl">
            {title}
          </h2>

          <p className="hidden text-xs text-slate-500 sm:block">
            Bem-vindo ao seu painel financeiro
          </p>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <NotificationCenter />

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-semibold text-slate-900">
              {user?.name}
            </p>

            <p className="max-w-44 truncate text-xs text-slate-500">
              {user?.email}
            </p>
          </div>

          <button
            type="button"
            onClick={logout}
            title="Sair da conta"
            aria-label="Sair da conta"
            className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
          >
            <LogOut size={18} />
            <span className="hidden sm:inline">
              Sair
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
