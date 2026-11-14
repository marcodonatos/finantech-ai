
import { useEffect, useRef, useState } from "react";
import {
  Bell,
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

  useEffect(() => {
    if (!open) return;

    function handleOutsideClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );
    };
  }, [open]);

  const severityStyles = {
    danger: {
      bg: "bg-red-50",
      text: "text-red-600",
      icon: AlertCircle,
    },
    warning: {
      bg: "bg-amber-50",
      text: "text-amber-600",
      icon: AlertTriangle,
    },
    success: {
      bg: "bg-emerald-50",
      text: "text-emerald-600",
      icon: CheckCircle2,
    },
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        aria-label={`Notificações: ${unreadCount} não lidas`}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="relative rounded-xl p-2 text-slate-600 hover:bg-slate-100"
      >
        <Bell size={21} />

        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-xs font-bold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notificações financeiras"
          className="absolute right-0 top-full z-50 mt-3 w-[min(360px,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl sm:w-96"
        >
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900">
                Notificações financeiras
              </h3>

              <p className="text-xs text-slate-500">
                {unreadCount} não lidas
              </p>
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar notificações"
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
            >
              <X size={18} />
            </button>
          </div>

          {notifications.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              Nenhuma notificação disponível.
            </div>
          ) : (
            <div className="max-h-80 space-y-3 overflow-y-auto">
              {notifications.map((notification) => {
                const style =
                  severityStyles[notification.severity];

                const Icon = style.icon;

                return (
                  <article
                    key={notification.id}
                    className={`rounded-xl border p-3 ${
                      notification.read
                        ? "border-slate-100 bg-slate-50 opacity-70"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`rounded-lg p-2 ${style.bg} ${style.text}`}
                      >
                        <Icon size={18} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-semibold text-slate-900">
                          {notification.title}
                        </h4>

                        <p className="mt-1 text-xs leading-5 text-slate-500">
                          {notification.description}
                        </p>

                        {!notification.read && (
                          <button
                            type="button"
                            onClick={() =>
                              markAsRead(notification.id)
                            }
                            className="mt-2 flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
                          >
                            <Check size={14} />
                            Marcar como lida
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllAsRead}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-600 hover:bg-blue-100"
            >
              <CheckCheck size={17} />
              Marcar todas como lidas
            </button>
          )}
        </div>
      )}
    </div>
  );
}
