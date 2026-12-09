
import assert from "node:assert/strict";
import test from "node:test";

import jwt from "jsonwebtoken";

import {
  configureTestEnvironment,
} from "./testEnvironment";

import {
  createTestFixtures,
  type TestFixtures,
} from "./testFixtures";

// ==========================================
// FINANTECH AI - TEST FIXTURES VALIDATION
// ==========================================

test(
  "Cria, valida e remove as fixtures financeiras",
  {
    timeout: 120_000,
  },

  async () => {
    // ======================================
    // 1. VALIDAR AMBIENTE
    // ======================================

    configureTestEnvironment();

    const { prisma } = await import(
    "../src/lib/prisma.js"
    );

    let fixtures: TestFixtures | undefined;

    try {
      // ====================================
      // 2. CRIAR FIXTURES
      // ====================================

      fixtures = await createTestFixtures();

      assert.equal(
        fixtures.users.length,
        4,
        "Devem existir quatro usuarios."
      );

      const userIds = fixtures.users.map(
        (user) => user.id
      );

      const emails = fixtures.users.map(
        (user) => user.email
      );

      assert.equal(
        new Set(userIds).size,
        4,
        "Os IDs devem ser exclusivos."
      );

      assert.equal(
        new Set(emails).size,
        4,
        "Os e-mails devem ser exclusivos."
      );

      const secret =
        process.env.JWT_SECRET?.trim();

      assert.ok(
        secret,
        "JWT_SECRET deve estar configurado."
      );

      // ====================================
      // 3. VALIDAR CADA USUÁRIO
      // ====================================

      for (const fixture of fixtures.users) {
        const user = await prisma.user.findUnique({
          where: {
            id: fixture.id,
          },

          select: {
            id: true,
            email: true,
            password: true,

            termsAccepted: true,
            termsAcceptedAt: true,
            termsAcceptedVersion: true,

            aiConsent: true,
            aiConsentAt: true,
            aiConsentVersion: true,
          },
        });

        assert.ok(
          user,
          "Usuario ficticio nao encontrado."
        );

        assert.equal(
          user.email,
          fixture.email
        );

        assert.match(
          user.password,
          /^\$2[aby]\$\d{2}\$/
        );

        // ==================================
        // 4. TERMOS E CONSENTIMENTO
        // ==================================

        assert.equal(
          user.termsAccepted,
          true
        );

        assert.ok(user.termsAcceptedAt);

        assert.equal(
          user.termsAcceptedVersion,
          "1.0"
        );

        assert.equal(
          user.aiConsent,
          true
        );

        assert.ok(user.aiConsentAt);

        assert.equal(
          user.aiConsentVersion,
          "1.1"
        );

        // ==================================
        // 5. VALIDAR JWT
        // ==================================

       const decoded: string | jwt.JwtPayload = jwt.verify(
        fixture.token,
        secret,
        {
            algorithms: ["HS256"],
            maxAge: "1h",
        }
        );

        assert.equal(
          typeof decoded,
          "object"
        );

        assert.ok(
          typeof decoded !== "string"
        );

        assert.equal(
          decoded.sub,
          fixture.id
        );

        assert.ok(
          typeof decoded.iat === "number"
        );

        assert.ok(
          typeof decoded.exp === "number"
        );

        assert.equal(
          decoded.exp - decoded.iat,
          3600
        );

        // ==================================
        // 6. MOVIMENTAÇÕES FINANCEIRAS
        // ==================================

        const transactions =
          await prisma.transaction.findMany({
            where: {
              userId: fixture.id,
            },

            select: {
              userId: true,
              type: true,
              amount: true,
            },
          });

        assert.equal(
          transactions.length,
          2
        );

        assert.ok(
          transactions.every(
            (transaction) =>
              transaction.userId === fixture.id
          )
        );

        const income = transactions
          .filter(
            (transaction) =>
              transaction.type === "income"
          )
          .reduce(
            (total, transaction) =>
              total + Number(transaction.amount),
            0
          );

        const expenses = transactions
          .filter(
            (transaction) =>
              transaction.type === "expense"
          )
          .reduce(
            (total, transaction) =>
              total + Number(transaction.amount),
            0
          );

        assert.equal(
          income,
          fixture.income
        );

        assert.equal(
          expenses,
          fixture.expenses
        );

        assert.equal(
          income - expenses,
          fixture.balance
        );

        // ==================================
        // 7. ORÇAMENTOS
        // ==================================

        const budgets =
          await prisma.budget.findMany({
            where: {
              userId: fixture.id,
            },
          });

        assert.equal(budgets.length, 1);

        assert.equal(
          Number(budgets[0].limit),
          fixture.expenses + 500
        );

        // ==================================
        // 8. METAS
        // ==================================

        const goals =
          await prisma.goal.findMany({
            where: {
              userId: fixture.id,
            },
          });

        assert.equal(goals.length, 1);

        assert.equal(
          Number(goals[0].targetAmount),
          fixture.income * 2
        );

        assert.equal(
          Number(goals[0].currentAmount),
          fixture.income / 2
        );

        // ==================================
        // 9. INVESTIMENTOS
        // ==================================

        const investments =
          await prisma.investment.findMany({
            where: {
              userId: fixture.id,
            },
          });

        assert.equal(
          investments.length,
          1
        );

        assert.equal(
          Number(investments[0].averagePrice),
          100
        );

        assert.equal(
          Number(investments[0].currentPrice),
          110
        );
      }

      // ====================================
      // 10. CONTAGEM TOTAL
      // ====================================

      const userFilter = {
        id: {
          in: userIds,
        },
      };

      const financialFilter = {
        userId: {
          in: userIds,
        },
      };

      const counts = await Promise.all([
        prisma.user.count({
          where: userFilter,
        }),

        prisma.transaction.count({
          where: financialFilter,
        }),

        prisma.budget.count({
          where: financialFilter,
        }),

        prisma.goal.count({
          where: financialFilter,
        }),

        prisma.investment.count({
          where: financialFilter,
        }),
      ]);

      assert.deepEqual(
        counts,
        [4, 8, 4, 4, 4]
      );

      console.log(
        "[Fixtures] 24 registros ficticios validados."
      );

      // ====================================
      // 11. LIMPEZA CONTROLADA
      // ====================================

      await fixtures.cleanup();

      const remaining = await Promise.all([
        prisma.user.count({
          where: userFilter,
        }),

        prisma.transaction.count({
          where: financialFilter,
        }),

        prisma.budget.count({
          where: financialFilter,
        }),

        prisma.goal.count({
          where: financialFilter,
        }),

        prisma.investment.count({
          where: financialFilter,
        }),
      ]);

      assert.deepEqual(
        remaining,
        [0, 0, 0, 0, 0],
        "Nenhum registro criado deve permanecer."
      );

      // ====================================
      // 12. LIMPEZA IDEMPOTENTE
      // ====================================

      await fixtures.cleanup();

      console.log(
        "[Fixtures] Limpeza e exclusao em cascata validadas."
      );

    } finally {
      // ====================================
      // 13. FINALIZAÇÃO
      // ====================================

      try {
        if (fixtures) {
          await fixtures.cleanup();
        }
      } finally {
        await prisma.$disconnect();
      }
    }
  }
);
