
import { randomUUID } from "node:crypto";

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import {
  configureTestEnvironment,
} from "./testEnvironment";

// ==========================================
// FINANTECH AI - TEST FIXTURES
// ==========================================

export interface TestUser {
  readonly id: string;
  readonly email: string;
  readonly token: string;
  readonly income: number;
  readonly expenses: number;
  readonly balance: number;
}

export interface TestFixtures {
  readonly users: readonly TestUser[];
  cleanup(): Promise<void>;
}

// ==========================================
// 1. DADOS FICTÍCIOS
// ==========================================

const profiles = [
  {
    name: "Usuario Teste A",
    income: 5000,
    expenses: 1200,
  },
  {
    name: "Usuario Teste B",
    income: 8000,
    expenses: 2500,
  },
  {
    name: "Usuario Teste C",
    income: 3500,
    expenses: 900,
  },
  {
    name: "Usuario Teste D",
    income: 12000,
    expenses: 4200,
  },
] as const;

// ==========================================
// 2. DATA FINANCEIRA
// ==========================================

function getCurrentMonthDate(): Date {
  const parts = new Intl.DateTimeFormat(
    "en-US",
    {
      timeZone: "America/Sao_Paulo",
      year: "numeric",
      month: "2-digit",
    }
  ).formatToParts(new Date());

  const year = Number(
    parts.find(
      (part) => part.type === "year"
    )?.value
  );

  const month = Number(
    parts.find(
      (part) => part.type === "month"
    )?.value
  );

  return new Date(
    Date.UTC(year, month - 1, 1)
  );
}

// ==========================================
// 3. CRIAR FIXTURES
// ==========================================

export async function createTestFixtures():
  Promise<TestFixtures> {

  // Validar antes de importar o Prisma.

  configureTestEnvironment();

    const { prisma } = await import(
    "../src/lib/prisma.js"
    );

  const secret =
    process.env.JWT_SECRET?.trim();

  if (
    !secret ||
    Buffer.byteLength(secret, "utf8") < 32
  ) {
    throw new Error(
      "[Fixtures] JWT_SECRET invalido."
    );
  }

  const executionId = randomUUID();

  const passwordHash = await bcrypt.hash(
    randomUUID(),
    12
  );

  const createdUserIds: string[] = [];

  const users: TestUser[] = [];

  const financialDate =
    getCurrentMonthDate();

  const month =
    financialDate.toISOString().slice(0, 7);

  // ========================================
  // 4. LIMPEZA CONTROLADA
  // ========================================

  async function cleanup(): Promise<void> {
    if (createdUserIds.length === 0) {
      return;
    }

    await prisma.user.deleteMany({
      where: {
        id: {
          in: [...createdUserIds],
        },
      },
    });

    createdUserIds.length = 0;
  }

  // ========================================
  // 5. CRIAR USUÁRIOS
  // ========================================

  try {
    for (
      let index = 0;
      index < profiles.length;
      index++
    ) {
      const profile = profiles[index];

      const userId = randomUUID();

      const email =
        `test-${executionId}-${index}` +
        "@example.com";

      const now = new Date();

      const user = await prisma.user.create({
        data: {
          id: userId,

          name: profile.name,

          email,

          password: passwordHash,

          termsAccepted: true,

          termsAcceptedAt: now,

          termsAcceptedVersion: "1.0",

          aiConsent: true,

          aiConsentAt: now,

          aiConsentVersion: "1.1",
        },

        select: {
          id: true,
          email: true,
        },
      });

      createdUserIds.push(user.id);

      // ====================================
      // 6. MOVIMENTAÇÕES
      // ====================================

      await prisma.transaction.createMany({
        data: [
          {
            userId: user.id,

            description:
              "Receita ficticia de teste",

            category: "Salario",

            type: "income",

            amount: profile.income,

            date: financialDate,
          },
          {
            userId: user.id,

            description:
              "Despesa ficticia de teste",

            category: "Alimentacao",

            type: "expense",

            amount: profile.expenses,

            date: financialDate,
          },
        ],
      });

      // ====================================
      // 7. ORÇAMENTO
      // ====================================

      await prisma.budget.create({
        data: {
          userId: user.id,

          category: "Alimentacao",

          limit: profile.expenses + 500,

          month,
        },
      });

      // ====================================
      // 8. META FINANCEIRA
      // ====================================

      await prisma.goal.create({
        data: {
          userId: user.id,

          title: "Meta ficticia",

          targetAmount:
            profile.income * 2,

          currentAmount:
            profile.income / 2,
        },
      });

      // ====================================
      // 9. INVESTIMENTO
      // ====================================

      await prisma.investment.create({
        data: {
          userId: user.id,

          name: "Investimento ficticio",

          ticker: `TEST${index + 1}`,

          category: "Renda Fixa",

          quantity: (index + 1) * 10,

          averagePrice: 100,

          currentPrice: 110,
        },
      });

      // ====================================
      // 10. GERAR JWT
      // ====================================

      const token = jwt.sign(
        {},
        secret,
        {
          subject: user.id,

          algorithm: "HS256",

          expiresIn: "1h",
        }
      );

      users.push(
        Object.freeze({
          id: user.id,

          email: user.email,

          token,

          income: profile.income,

          expenses: profile.expenses,

          balance:
            profile.income -
            profile.expenses,
        })
      );
    }

    return Object.freeze({
      users: Object.freeze([...users]),
      cleanup,
    });

  } catch {
    try {
      await cleanup();
    } catch {
      throw new Error(
        "[Fixtures] Falha na criacao e " +
        "na limpeza dos registros de teste."
      );
    }

    throw new Error(
      "[Fixtures] Falha ao criar " +
      "os registros ficticios."
    );
  }
}
