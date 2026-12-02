
import { Router } from "express";
import { z } from "zod";

import { prisma } from "../lib/prisma";

import {
  authMiddleware,
  type AuthRequest,
} from "../middlewares/authMiddleware";

import { termsMiddleware } from "../middlewares/termsMiddleware";

const router = Router();

// ==========================================
// 1. AUTENTICAÇÃO E TERMOS DE USO
// ==========================================

router.use(authMiddleware);
router.use(termsMiddleware);

// ==========================================
// ==========================================

router.use(authMiddleware);

// ==========================================
// 2. CONFIGURAÇÕES FINANCEIRAS
// ==========================================

const MAX_BUDGET_AMOUNT = 999_999_999_999.99;

// ==========================================
// 3. VALIDAÇÃO DOS DADOS
// ==========================================

const budgetIdSchema = z.uuid();

const monthSchema = z
  .string()
  .regex(
    /^\d{4}-(0[1-9]|1[0-2])$/,
    {
      message:
        "O mês deve estar no formato AAAA-MM.",
    }
  )
  .refine(
    (month) => Number(month.slice(0, 4)) >= 1,
    {
      message: "Ano inválido.",
    }
  );

const moneySchema = z
  .number()
  .finite()
  .positive()
  .min(0.01)
  .max(MAX_BUDGET_AMOUNT)
  .refine(
    (amount) =>
      Number(amount.toFixed(2)) === amount,
    {
      message:
        "O valor deve possuir no máximo duas casas decimais.",
    }
  );

const budgetSchema = z
  .object({
    category: z
      .string()
      .trim()
      .min(1)
      .max(100),

    limit: moneySchema,

    month: monthSchema,
  })
  .strict();

// ==========================================
// 4. FUNÇÕES AUXILIARES
// ==========================================

function getUserId(req: AuthRequest): string {
  if (!req.userId) {
    throw new Error("Usuário não autenticado.");
  }

  return req.userId;
}

function isUniqueConstraintError(
  error: unknown
): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

function logError(
  operation: string,
  error: unknown
): void {
  console.error(`Falha ao ${operation}:`, {
    name:
      error instanceof Error
        ? error.name
        : "UnknownError",
  });
}

// ==========================================
// 5. FORMATAÇÃO DOS ORÇAMENTOS
// ==========================================

function formatBudget(budget: {
  id: string;
  category: string;
  limit: unknown;
  month: string;
}) {
  return {
    id: budget.id,

    category: budget.category,

    limit: Number(budget.limit),

    month: budget.month,
  };
}

// ==========================================
// 6. GET - LISTAR ORÇAMENTOS
// ==========================================

router.get("/", async (req: AuthRequest, res) => {
  try {
    const userId = getUserId(req);

    const budgets = await prisma.budget.findMany({
      where: {
        userId,
      },

      orderBy: [
        {
          month: "desc",
        },
        {
          category: "asc",
        },
      ],
    });

    res.status(200).json(
      budgets.map(formatBudget)
    );
  } catch (error) {
    logError("listar orçamentos", error);

    res.status(500).json({
      message: "Erro ao buscar orçamentos.",
    });
  }
});

// ==========================================
// 7. POST - CRIAR OU ATUALIZAR ORÇAMENTO
// ==========================================

router.post("/", async (req: AuthRequest, res) => {
  const parsed = budgetSchema.safeParse(
    req.body
  );

  if (!parsed.success) {
    res.status(400).json({
      message: "Dados inválidos.",
      errors: parsed.error.flatten(),
    });

    return;
  }

  try {
    const userId = getUserId(req);

    const { category, limit, month } =
      parsed.data;

    const formattedLimit = limit.toFixed(2);

    const where = {
      userId_category_month: {
        userId,
        category,
        month,
      },
    };

    const saveBudget = () =>
      prisma.budget.upsert({
        where,

        update: {
          limit: formattedLimit,
        },

        create: {
          userId,
          category,
          limit: formattedLimit,
          month,
        },
      });

    // Trata possíveis conflitos de unicidade
    // em requisições simultâneas.
    const budget = await saveBudget().catch(
      async (error: unknown) => {
        if (!isUniqueConstraintError(error)) {
          throw error;
        }

        // Repete a operação uma única vez.
        return saveBudget();
      }
    );

    res.status(200).json(
      formatBudget(budget)
    );
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      res.status(409).json({
        message:
          "Conflito ao salvar orçamento. Tente novamente.",
      });

      return;
    }

    logError("salvar orçamento", error);

    res.status(500).json({
      message: "Erro ao salvar orçamento.",
    });
  }
});

// ==========================================
// 8. DELETE - EXCLUIR ORÇAMENTO
// ==========================================

router.delete(
  "/:id",
  async (req: AuthRequest, res) => {
    const parsedId = budgetIdSchema.safeParse(
      req.params.id
    );

    if (!parsedId.success) {
      res.status(400).json({
        message: "Identificador inválido.",
      });

      return;
    }

    try {
      const userId = getUserId(req);

      const deleted = await prisma.budget.deleteMany({
        where: {
          id: parsedId.data,
          userId,
        },
      });

      if (deleted.count === 0) {
        res.status(404).json({
          message: "Orçamento não encontrado.",
        });

        return;
      }

      res.status(204).send();
    } catch (error) {
      logError("excluir orçamento", error);

      res.status(500).json({
        message: "Erro ao excluir orçamento.",
      });
    }
  }
);

export default router;
