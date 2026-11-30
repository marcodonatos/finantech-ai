
import { useState } from "react";
import {
  ShieldCheck,
  CheckCircle2,
  Lock,
  Loader2,
  AlertCircle,
} from "lucide-react";

interface AIConsentCardProps {
  version: string;
  loading: boolean;
  error: string | null;
  onAccept: () => Promise<void>;
}

const sharedData = [
  "Resumo de receitas e despesas",
  "Categorias de gastos",
  "Progresso das metas financeiras",
  "Resumo dos investimentos",
  "Orçamentos mensais",
  "Perguntas e histórico recente da conversa",
];

export default function AIConsentCard({
  version,
  loading,
  error,
  onAccept,
}: AIConsentCardProps) {
  const [accepted, setAccepted] = useState(false);

  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
          <ShieldCheck size={32} />
        </div>

        <h2 className="text-2xl font-bold text-slate-900">
          Sua privacidade importa
        </h2>

        <p className="mt-2 text-sm text-slate-500">
          Autorize o processamento das informações
          financeiras pelo Google Gemini para utilizar
          nosso Assistente IA.
        </p>
      </div>

      <div className="space-y-3 border-y border-slate-100 py-5">
        <h3 className="font-semibold text-slate-900">
          Dados que poderão ser processados
        </h3>

        {sharedData.map((item) => (
          <div
            key={item}
            className="flex items-center gap-3 text-sm text-slate-600"
          >
            <CheckCircle2
              size={18}
              className="shrink-0 text-emerald-500"
            />

            <span>{item}</span>
          </div>
        ))}
      </div>

      <div className="my-5 flex items-start gap-3 rounded-xl bg-blue-50 p-4">
        <Lock
          size={20}
          className="shrink-0 text-blue-600"
        />

        <p className="text-sm text-blue-800">
          O sistema não envia intencionalmente senhas,
          tokens ou e-mails de cadastro. Evite inserir
          informações pessoais ou bancárias nas mensagens.
          O processamento pelo Google segue os termos
          aplicáveis ao serviço utilizado.
        </p>
      </div>

      <label className="flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          checked={accepted}
          disabled={loading}
          onChange={(event) =>
            setAccepted(event.target.checked)
          }
          className="mt-1 h-4 w-4 accent-blue-600"
        />

        <span className="text-sm text-slate-700">
          Li e autorizo o processamento das informações
          descritas pelo Google Gemini.
        </span>
      </label>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700"
        >
          <AlertCircle
            size={18}
            className="shrink-0"
          />
          {error}
        </div>
      )}

      <button
        type="button"
        disabled={!accepted || loading}
        onClick={() => {
          void onAccept();
        }}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? (
          <>
            <Loader2
              size={18}
              className="animate-spin"
            />
            Registrando autorização...
          </>
        ) : (
          "Autorizar e acessar o assistente"
        )}
      </button>

      <p className="mt-4 text-center text-xs text-slate-400">
        Termo de autorização — versão {version}
      </p>

      <p className="mt-2 text-center text-xs text-slate-500">
        Você poderá revogar sua autorização a qualquer
        momento.
      </p>
    </div>
  );
}
