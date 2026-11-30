
import { useState, type FormEvent } from "react";
import {
  Wallet,
  Mail,
  LockKeyhole,
  UserRound,
  ArrowRight,
  LoaderCircle,
} from "lucide-react";

import { useAuth } from "../hooks/useAuth";

export default function Login() {
  const { login, register } = useAuth();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting) return;

    setError("");
    setSubmitting(true);

    try {
      if (mode === "register") {
        await register(name, email, password);
      } else {
        await login(email, password);
      }
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Ocorreu um erro inesperado."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function changeMode() {
    setMode((current) =>
      current === "login" ? "register" : "login"
    );

    setError("");
    setPassword("");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-100">
            <Wallet size={30} />
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            FinanTech AI
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Inteligência para sua vida financeira.
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
          <h2 className="text-2xl font-bold text-slate-900">
            {mode === "login" ? "Bem-vindo de volta" : "Crie sua conta"}
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            {mode === "login"
              ? "Entre para acessar seu painel financeiro."
              : "Comece a organizar suas finanças."}
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            {mode === "register" && (
              <label className="block text-sm font-medium text-slate-700">
                Nome completo
                <div className="relative mt-2">
                  <UserRound
                    size={18}
                    className="absolute left-4 top-3.5 text-slate-400"
                  />
                  <input
                    required
                    minLength={2}
                    maxLength={100}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Seu nome"
                    autoComplete="name"
                    className="w-full rounded-xl border border-slate-200 py-3 pl-11 pr-4 outline-none focus:border-blue-500"
                  />
                </div>
              </label>
            )}

            <label className="block text-sm font-medium text-slate-700">
              E-mail
              <div className="relative mt-2">
                <Mail
                  size={18}
                  className="absolute left-4 top-3.5 text-slate-400"
                />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="voce@email.com"
                  autoComplete="email"
                  className="w-full rounded-xl border border-slate-200 py-3 pl-11 pr-4 outline-none focus:border-blue-500"
                />
              </div>
            </label>

            <label className="block text-sm font-medium text-slate-700">
              Senha
              <div className="relative mt-2">
                <LockKeyhole
                  size={18}
                  className="absolute left-4 top-3.5 text-slate-400"
                />
                <input
                  required
                  type="password"
                  minLength={mode === "register" ? 8 : 1}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Sua senha"
                  autoComplete={
                    mode === "login"
                      ? "current-password"
                      : "new-password"
                  }
                  className="w-full rounded-xl border border-slate-200 py-3 pl-11 pr-4 outline-none focus:border-blue-500"
                />
              </div>
            </label>

            {error && (
              <p
                role="alert"
                className="rounded-xl bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <LoaderCircle size={19} className="animate-spin" />
              ) : (
                <ArrowRight size={19} />
              )}

              {mode === "login" ? "Entrar" : "Criar conta"}
            </button>
          </form>

          <div className="mt-7 text-center text-sm text-slate-500">
            {mode === "login"
              ? "Ainda não tem uma conta?"
              : "Já possui uma conta?"}

            <button
              type="button"
              onClick={changeMode}
              className="ml-2 font-semibold text-blue-600 hover:text-blue-700"
            >
              {mode === "login" ? "Cadastre-se" : "Entrar"}
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">
          FinanTech AI — Controle financeiro inteligente
        </p>
      </div>
    </main>
  );
}
