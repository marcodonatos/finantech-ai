
import { useEffect, useRef, useState } from "react";

import {
  Bell,
  BellOff,
  X,
  Check,
  CheckCheck,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

import { useTransactions } from "../hooks/useTransactions";
import { useNotifications } from "../hooks/useNotifications";
import { useBudgetContext } from "../hooks/useBudgetContext";

const severityStyles = {
  danger: {
    bg: "bg-rose-50",
    text: "text-rose-600",
    icon: AlertCircle,
    label: "Importante",
  },
  warning: {
    bg: "bg-amber-50",
    text: "text-amber-600",
    icon: AlertTriangle,
    label: "Atenção",
  },
  success: {
    bg: "bg-emerald-50",
    text: "text-emerald-600",
    icon: CheckCircle2,
    label: "Positivo",
  },
};

export default function NotificationCenter() {
  const { transactions } = useTransactions();
  const { budgets } = useBudgetContext();

  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
  } = useNotifications(transactions, budgets);

  const [open, setOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  function closeNotifications() {
    setOpen(false);
    buttonRef.current?.focus();
  }

  useEffect(() => {
    if (!open) return;

    function handleOutsideClick(event: PointerEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }

    document.addEventListener(
      "pointerdown",
      handleOutsideClick
    );

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        handleOutsideClick
      );

      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      {/* Botão de notificações */}
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        aria-label={`Notificações: ${unreadCount} não lidas`}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={
          open ? "financial-notifications" : undefined
        }
        className={`relative flex h-10 w-10 items-center justify-center rounded-xl transition ${
          open
            ? "bg-blue-50 text-blue-600"
            : "text-slate-600 hover:bg-slate-100"
        }`}
      >
        <Bell size={21} />

        {unreadCount > 0 && (
          <span className="absolute right-0 top-0 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-rose-500 px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          id="financial-notifications"
          role="dialog"
          aria-labelledby="notifications-title"
          className="
            fixed inset-x-3 top-[76px] z-50
            flex max-h-[calc(100dvh-92px)] flex-col
            overflow-hidden rounded-2xl
            border border-slate-200 bg-white
            shadow-xl
            sm:absolute sm:inset-x-auto
            sm:right-0 sm:top-full sm:mt-3
            sm:w-[380px]
            sm:max-h-[min(520px,calc(100dvh-100px))]
          "
        >
          {/* Cabeçalho */}
          <div className="shrink-0 border-b border-slate-100 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Bell size={20} />
                </div>

                <div className="min-w-0">
                  <h3
                    id="notifications-title"
                    className="text-base font-bold text-slate-900"
                  >
                    Notificações
                  </h3>

                  <p className="mt-0.5 text-xs text-slate-500">
                    Acompanhe seus alertas financeiros
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeNotifications}
                aria-label="Fechar notificações"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={19} />
              </button>
            </div>

            {/* Contador e ação */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700">
                {unreadCount}{" "}
                {unreadCount === 1
                  ? "não lida"
                  : "não lidas"}
              </span>

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  className="flex items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold text-blue-600 transition hover:bg-blue-50"
                >
                  <CheckCheck size={16} />
                  Marcar todas como lidas
                </button>
              )}
            </div>
          </div>

          {/* Lista de notificações */}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <BellOff size={28} />
                </div>

                <h4 className="text-sm font-semibold text-slate-700">
                  Tudo tranquilo por aqui!
                </h4>

                <p className="mt-2 max-w-[240px] text-xs leading-relaxed text-slate-500">
                  Seus novos alertas financeiros aparecerão
                  nesta central.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {notifications.map((notification) => {
                  const style =
                    severityStyles[notification.severity];

                  const Icon = style.icon;

                  return (
                    <article
                      key={notification.id}
                      className={`p-4 transition-colors sm:p-5 ${
                        notification.read
                          ? "bg-white hover:bg-slate-50"
                          : "bg-blue-50/40 hover:bg-blue-50/70"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${style.bg} ${style.text}`}
                        >
                          <Icon size={20} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-sm font-semibold leading-5 text-slate-900 [overflow-wrap:anywhere]">
                              {notification.title}
                            </h4>

                            {!notification.read && (
                              <span
                                aria-label="Não lida"
                                className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-600"
                              />
                            )}
                          </div>

                          <span
                            className={`mt-1 inline-block text-[10px] font-semibold uppercase tracking-wide ${style.text}`}
                          >
                            {style.label}
                          </span>

                          <p className="mt-2 text-xs leading-relaxed text-slate-500 [overflow-wrap:anywhere]">
                            {notification.description}
                          </p>

                          {!notification.read ? (
                            <button
                              type="button"
                              onClick={() =>
                                markAsRead(notification.id)
                              }
                              className="mt-3 flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-2 text-xs font-medium text-blue-600 transition hover:bg-blue-100"
                            >
                              <Check size={14} />
                              Marcar como lida
                            </button>
                          ) : (
                            <div className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-400">
                              <CheckCheck size={14} />
                              Notificação lida
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Rodapé */}
          <div className="shrink-0 border-t border-slate-100 bg-slate-50/70 px-4 py-3 text-center">
            <p className="text-[11px] font-medium text-slate-500">
              FinanTech AI · Monitoramento financeiro
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
