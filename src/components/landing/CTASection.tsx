
import {
  ArrowRight,
  TrendingUp,
  CheckCircle,
} from "lucide-react";

interface CTASectionProps {
  onLogin: () => void;
  onRegister: () => void;
}

const highlights = [
  "Cadastro gratuito",
  "Sem cartão de crédito",
  "Acesso pelo navegador",
];

export default function CTASection({
  onLogin,
  onRegister,
}: CTASectionProps) {
  return (
    <section className="bg-white pb-20 sm:pb-24 lg:pb-28">

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        <div className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 via-blue-700 to-blue-900 px-5 py-16 text-center text-white shadow-xl shadow-blue-200/50 sm:px-12 sm:py-20 lg:py-24">

          {/* Elementos decorativos */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-32 -top-32 -z-10 h-96 w-96 rounded-full bg-white/10"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-48 -left-32 -z-10 h-[500px] w-[500px] rounded-full bg-white/5"
          />

          <div className="relative mx-auto max-w-3xl">

            {/* Ícone */}
            <div className="mx-auto mb-7 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/20 bg-white/10">

              <TrendingUp
                size={34}
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </div>

            <p className="text-xs font-semibold uppercase tracking-widest text-blue-200 sm:text-sm">
              Comece sua jornada financeira
            </p>

            <h2 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
              Seu futuro financeiro começa agora.
            </h2>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-blue-100 sm:text-lg">
              Dê o primeiro passo para organizar suas
              finanças, acompanhar seus investimentos
              e transformar seus objetivos em conquistas.
            </p>

            {/* Botões */}
            <div className="mt-9 flex flex-col justify-center gap-4 sm:flex-row">

              <button
                type="button"
                onClick={onRegister}
                className="inline-flex min-h-14 items-center justify-center gap-2 rounded-xl bg-white px-7 py-4 text-sm font-bold text-blue-700 shadow-lg transition hover:bg-blue-50 sm:text-base"
              >
                Criar minha conta grátis

                <ArrowRight
                  size={20}
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={onLogin}
                className="inline-flex min-h-14 items-center justify-center rounded-xl border border-white/30 bg-white/10 px-7 py-4 text-sm font-semibold text-white transition hover:bg-white/20 sm:text-base"
              >
                Já tenho uma conta
              </button>
            </div>

            {/* Benefícios */}
            <div className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-3">

              {highlights.map((highlight) => (
                <div
                  key={highlight}
                  className="flex items-center gap-2"
                >
                  <CheckCircle
                    size={16}
                    aria-hidden="true"
                    className="shrink-0 text-blue-200"
                  />

                  <span className="text-xs font-medium text-blue-100 sm:text-sm">
                    {highlight}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
