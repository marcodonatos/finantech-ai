
import { useState } from "react";
import {
  Bot,
  Send,
  User,
  Sparkles,
  TrendingUp,
  Wallet,
  Lightbulb,
} from "lucide-react";

import { useTransactions } from "../hooks/useTransactions";

interface Message {
  id: number;
  role: "assistant" | "user";
  content: string;
}

const suggestions = [
  "Como estão minhas finanças?",
  "Quanto gastei este mês?",
  "Qual minha maior categoria de gastos?",
  "Como posso economizar?",
];

const currency = (value: number) =>
  value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

function getMonth(date: string): string | null {
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return date.slice(0, 7);
  }

  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(date);

  return match ? `${match[3]}-${match[2]}` : null;
}

export default function Assistant() {
  const { transactions } = useTransactions();

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      role: "assistant",
      content:
        "Olá! Sou o assistente financeiro do FinanTech AI. Posso analisar suas movimentações e ajudar você a entender melhor seus gastos.",
    },
  ]);

  const [input, setInput] = useState("");

  function generateResponse(question: string): string {
    const today = new Date();

    const currentMonth = `${today.getFullYear()}-${String(
      today.getMonth() + 1
    ).padStart(2, "0")}`;

    const monthlyTransactions = transactions.filter(
      (item) => getMonth(item.date) === currentMonth
    );

    const income = monthlyTransactions
      .filter((item) => item.type === "income")
      .reduce((total, item) => total + item.amount, 0);

    const expenses = monthlyTransactions
      .filter((item) => item.type === "expense")
      .reduce((total, item) => total + item.amount, 0);

    const balance = income - expenses;

    const expensesByCategory = monthlyTransactions
      .filter((item) => item.type === "expense")
      .reduce<Record<string, number>>((acc, item) => {
        acc[item.category] =
          (acc[item.category] ?? 0) + item.amount;

        return acc;
      }, {});

    const largestCategory = Object.entries(
      expensesByCategory
    ).sort((a, b) => b[1] - a[1])[0];

    const normalized = question
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

    if (monthlyTransactions.length === 0) {
      return "Ainda não encontrei movimentações neste mês. Cadastre receitas e despesas para receber análises financeiras.";
    }

    if (
      normalized.includes("maior categoria") ||
      normalized.includes("categoria de gastos")
    ) {
      return largestCategory
        ? `Sua maior categoria de despesas neste mês é ${largestCategory[0]}, com ${currency(largestCategory[1])}.`
        : "Você ainda não registrou despesas neste mês.";
    }

    if (
      normalized.includes("quanto gastei") ||
      normalized.includes("despesas")
    ) {
      return `Você registrou ${currency(expenses)} em despesas neste mês.`;
    }

    if (
      normalized.includes("economizar") ||
      normalized.includes("economia")
    ) {
      if (!largestCategory) {
        return "Comece registrando suas despesas para identificar oportunidades de economia.";
      }

      return `Uma possibilidade é revisar os gastos com ${largestCategory[0]}, que somam ${currency(largestCategory[1])} neste mês. Avalie quais despesas são essenciais antes de definir cortes.`;
    }

    if (
      normalized.includes("financas") ||
      normalized.includes("saldo") ||
      normalized.includes("receitas")
    ) {
      return (
        `Neste mês, suas receitas somam ${currency(income)}, ` +
        `suas despesas são ${currency(expenses)} e ` +
        `seu saldo é ${currency(balance)}. ` +
        (balance >= 0
          ? "Até agora, suas receitas cobrem suas despesas."
          : "Suas despesas ultrapassam suas receitas. Vale revisar seu orçamento.")
      );
    }

    return "Posso ajudar com o resumo das suas finanças, despesas do mês, maior categoria de gastos e sugestões de economia. Escolha uma das perguntas sugeridas.";
  }

  function sendMessage(text: string) {
    const question = text.trim();

    if (!question) return;

    const response = generateResponse(question);

    setMessages((previous) => [
      ...previous,
      {
        id: Date.now(),
        role: "user",
        content: question,
      },
      {
        id: Date.now() + 1,
        role: "assistant",
        content: response,
      },
    ]);

    setInput("");
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          Assistente Financeiro
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Entenda seus gastos e descubra oportunidades de economia.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-slate-100 p-5">
          <div className="rounded-xl bg-blue-600 p-3 text-white">
            <Bot size={24} />
          </div>

          <div>
            <h3 className="font-bold text-slate-900">
              FinanTech Assistant
            </h3>
            <p className="text-xs text-slate-500">
              Análises automáticas dos seus dados financeiros
            </p>
          </div>

          <Sparkles className="ml-auto text-blue-500" size={20} />
        </div>

        <div className="h-[420px] space-y-5 overflow-y-auto p-5">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex gap-3 ${
                message.role === "user"
                  ? "flex-row-reverse"
                  : ""
              }`}
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                  message.role === "assistant"
                    ? "bg-blue-100 text-blue-600"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {message.role === "assistant" ? (
                  <Bot size={18} />
                ) : (
                  <User size={18} />
                )}
              </div>

              <div
                className={`max-w-[85%] rounded-2xl p-4 text-sm leading-relaxed ${
                  message.role === "assistant"
                    ? "bg-slate-100 text-slate-800"
                    : "bg-blue-600 text-white"
                }`}
              >
                {message.content}
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-slate-100 p-4">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              sendMessage(input);
            }}
            className="flex gap-3"
          >
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Pergunte sobre suas finanças..."
              className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"
            />

            <button
              type="submit"
              disabled={!input.trim()}
              className="rounded-xl bg-blue-600 px-4 text-white hover:bg-blue-700 disabled:opacity-50"
              aria-label="Enviar mensagem"
            >
              <Send size={20} />
            </button>
          </form>
        </div>
      </div>

      <div>
        <h3 className="mb-3 font-semibold text-slate-900">
          Perguntas sugeridas
        </h3>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {suggestions.map((suggestion, index) => {
            const Icon = [
              Wallet,
              TrendingUp,
              Sparkles,
              Lightbulb,
            ][index];

            return (
              <button
                key={suggestion}
                onClick={() => sendMessage(suggestion)}
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 text-left text-sm text-slate-700 transition hover:border-blue-400 hover:bg-blue-50"
              >
                <Icon size={19} className="text-blue-600" />
                {suggestion}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
