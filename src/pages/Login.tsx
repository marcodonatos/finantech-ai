
import { useRef, useState, type FormEvent } from "react";

import {
  Wallet,
  Mail,
  LockKeyhole,
  UserRound,
  ArrowRight,
  LoaderCircle,
  Eye,
  EyeOff,
  AlertCircle,
  ChartNoAxesCombined,
  Target,
  BrainCircuit,
} from "lucide-react";

import { useAuth } from "../hooks/useAuth";

const features = [
  {
    icon: ChartNoAxesCombined,
    title: "Controle financeiro",
    description: "Acompanhe suas receitas e despesas em um só lugar.",
  },
  {
    icon: Target,
    title: "Planejamento inteligente",
    description: "Defina metas e acompanhe sua evolução financeira.",
  },
  {
    icon: Wallet,
    title: "Gestão de investimentos",
    description: "Organize sua carteira e acompanhe seus resultados.",
  },
  {
    icon: BrainCircuit,
    title: "Assistente com inteligência artificial",
    description: "Receba análises e orientações para suas finanças.",
  },
];

const inputClassName = `
  min-h-12 w-full min-w-0
  rounded-xl border border-slate-200
  bg-white py-3 pl-11 pr-4
  text-base text-slate-900
  outline-none transition
  placeholder:text-slate-400
  focus:border-blue-500
  focus:ring-2 focus:ring-blue-100
  disabled:cursor-not-allowed
  disabled:bg-slate-50
  disabled:opacity-70
  sm:text-sm
`;

export default function Login() {
  const { login, register } = useAuth();

  const [mode, setMode] = useState<"login" | "register">("login");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const submittingRef = useRef(false);

  const isRegister = mode === "register";

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (submittingRef.current) return;

    setError("");

    if (isRegister && name.trim().length < 2) {
      setError("Informe um nome válido.");
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);

    try {
      if (isRegister) {
        await register(
          name.trim(),
          email.trim(),
          password
        );
      } else {
        await login(
          email.trim(),
          password
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Ocorreu um erro inesperado. Tente novamente."
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  function changeMode() {
    if (submittingRef.current) return;

    setMode((current) =>
      current === "login" ? "register" : "login"
    );

    setError("");
    setPassword("");
    setShowPassword(false);
  }

  return (
    <main className="grid min-h-dvh w-full bg-slate-50 lg:grid-cols-2">

      {/* Painel institucional - Desktop */}
      <aside
        className="
          relative hidden min-h-dvh
          flex-col justify-between
          overflow-hidden bg-blue-700
          p-12 text-white
          lg:flex xl:p-16
        "
      >
        {/* Elementos decorativos */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-40 -top-40 h-96 w-96 rounded-full bg-white/10"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-48 -left-32 h-[500px] w-[500px] rounded-full bg-white/5"
        />

        {/* Identidade visual */}
        <div className="relative flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white text-blue-700">
            <Wallet size={28} strokeWidth={2.2} />
          </div>

          <div>
            <h2 className="text-2xl font-bold tracking-tight">
              FinanTech AI
            </h2>

            <p className="text-sm text-blue-200">
              AI Finance
            </p>
          </div>
        </div>

        {/* Apresentação da plataforma */}
        <div className="relative my-12 max-w-xl">

          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-medium">
            <BrainCircuit size={16} />
            Tecnologia e inteligência financeira
          </div>

          <h2 className="text-4xl font-bold leading-tight tracking-tight xl:text-5xl">
            Transforme sua vida financeira.
          </h2>

          <p className="mt-5 max-w-lg text-base leading-relaxed text-blue-100">
            Controle seus gastos, acompanhe seus
            investimentos e planeje seu futuro com
            inteligência artificial.
          </p>

          {/* Benefícios */}
          <div className="mt-10 space-y-6">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <div
                  key={feature.title}
                  className="flex items-start gap-4"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10">
                    <Icon size={23} />
                  </div>

                  <div className="min-w-0">
                    <h3 className="font-semibold text-white">
                      {feature.title}
                    </h3>

                    <p className="mt-1 text-sm leading-relaxed text-blue-200">
                      {feature.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="relative text-xs text-blue-200">
          © {new Date().getFullYear()} FinanTech AI.
          Controle financeiro inteligente.
        </p>
      </aside>

      {/* Painel de autenticação */}
      <section
        className="
          flex min-h-dvh min-w-0
          items-center justify-center
          px-4 py-6
          sm:px-8 sm:py-10
          lg:px-12
        "
      >
        <div className="w-full max-w-md">

          {/* Logo mobile */}
          <div className="mb-6 text-center lg:hidden">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-100 sm:h-16 sm:w-16">
              <Wallet size={28} strokeWidth={2.2} />
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              FinanTech AI
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Inteligência para sua vida financeira.
            </p>
          </div>

          {/* Formulário */}
          <div
            className="
              min-w-0 rounded-3xl
              border border-slate-200
              bg-white p-5 shadow-sm
              sm:p-8 lg:p-9
            "
          >
            <div className="mb-6">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-blue-600">
                {isRegister
                  ? "Comece agora"
                  : "Acesse sua conta"}
              </p>

              <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {isRegister
                  ? "Crie sua conta"
                  : "Bem-vindo de volta"}
              </h2>

              <p className="mt-2 text-sm leading-relaxed text-slate-500">
                {isRegister
                  ? "Comece a organizar suas finanças."
                  : "Entre para acessar seu painel financeiro."}
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              aria-busy={submitting}
              className="space-y-4"
            >

              {/* Nome */}
              {isRegister && (
                <label className="block text-sm font-medium text-slate-700">
                  Nome completo

                  <div className="relative mt-2">
                    <UserRound
                      size={18}
                      className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      type="text"
                      name="name"
                      required
                      minLength={2}
                      maxLength={100}
                      disabled={submitting}
                      value={name}
                      onChange={(event) =>
                        setName(event.target.value)
                      }
                      placeholder="Seu nome completo"
                      autoComplete="name"
                      className={inputClassName}
                    />
                  </div>
                </label>
              )}

              {/* E-mail */}
              <label className="block text-sm font-medium text-slate-700">
                E-mail

                <div className="relative mt-2">
                  <Mail
                    size={18}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type="email"
                    name="email"
                    required
                    disabled={submitting}
                    value={email}
                    onChange={(event) =>
                      setEmail(event.target.value)
                    }
                    placeholder="voce@email.com"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    inputMode="email"
                    className={inputClassName}
                  />
                </div>
              </label>

              {/* Senha */}
              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-sm font-medium text-slate-700"
                >
                  Senha
                </label>

                <div className="relative mt-2">
                  <LockKeyhole
                    size={18}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={isRegister ? 8 : 1}
                    disabled={submitting}
                    value={password}
                    onChange={(event) =>
                      setPassword(event.target.value)
                    }
                    placeholder="Sua senha"
                    autoComplete={
                      isRegister
                        ? "new-password"
                        : "current-password"
                    }
                    className={`${inputClassName} pr-14`}
                  />

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() =>
                      setShowPassword((current) => !current)
                    }
                    aria-label={
                      showPassword
                        ? "Ocultar senha"
                        : "Mostrar senha"
                    }
                    className="
                      absolute right-1 top-1/2
                      flex h-11 w-11 -translate-y-1/2
                      items-center justify-center
                      rounded-lg text-slate-400
                      transition hover:bg-slate-50
                      hover:text-blue-600
                      disabled:opacity-50
                    "
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>

                {isRegister && (
                  <p className="mt-2 text-xs leading-relaxed text-slate-500">
                    Utilize uma senha com pelo menos
                    8 caracteres.
                  </p>
                )}
              </div>

              {/* Mensagem de erro */}
              {error && (
                <div
                  role="alert"
                  className="
                    flex items-start gap-2
                    rounded-xl border border-rose-200
                    bg-rose-50 p-3
                    text-sm text-rose-700
                  "
                >
                  <AlertCircle
                    size={18}
                    className="mt-0.5 shrink-0"
                  />

                  <p className="min-w-0 leading-relaxed [overflow-wrap:anywhere]">
                    {error}
                  </p>
                </div>
              )}

              {/* Botão de autenticação */}
              <button
                type="submit"
                disabled={submitting}
                className="
                  flex min-h-12 w-full
                  items-center justify-center gap-2
                  rounded-xl bg-blue-600
                  px-5 py-3.5
                  text-sm font-semibold text-white
                  shadow-sm transition-colors
                  hover:bg-blue-700
                  disabled:cursor-not-allowed
                  disabled:opacity-60
                "
              >
                {submitting ? (
                  <LoaderCircle
                    size={19}
                    className="animate-spin"
                  />
                ) : (
                  <ArrowRight size={19} />
                )}

                {submitting
                  ? isRegister
                    ? "Criando conta..."
                    : "Entrando..."
                  : isRegister
                    ? "Criar conta"
                    : "Entrar"}
              </button>
            </form>

            {/* Alternância entre login e cadastro */}
            <div className="mt-6 border-t border-slate-100 pt-5 text-center">
              <p className="text-sm text-slate-500">
                {isRegister
                  ? "Já possui uma conta?"
                  : "Ainda não tem uma conta?"}
              </p>

              <button
                type="button"
                disabled={submitting}
                onClick={changeMode}
                className="
                  mt-3 flex min-h-11 w-full
                  items-center justify-center
                  rounded-xl border border-blue-200
                  bg-blue-50 px-4 py-2.5
                  text-sm font-semibold text-blue-600
                  transition hover:bg-blue-100
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
              >
                {isRegister
                  ? "Entrar na minha conta"
                  : "Cadastre-se gratuitamente"}
              </button>
            </div>
          </div>

          {/* Rodapé */}
          <div className="mt-6 text-center">
            <p className="text-xs font-medium text-slate-500">
              FinanTech AI
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Organize seu presente. Planeje seu futuro.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
