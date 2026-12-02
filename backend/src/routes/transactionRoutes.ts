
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
// 2. CONFIGURAÇÕES FINANCEIRAS
// ==========================================

const MAX_TRANSACTION_AMOUNT = 999_999_999_999.99;

// ==========================================
// 3. VALIDAÇÃO DOS DADOS
// ==========================================

const transactionIdSchema = z.uuid();

const transactionSchema = z
  .object({
    description: z
      .string()
      .trim()
      .min(1)
      .max(200),

    category: z
      .string()
      .trim()
      .min(1)
      .max(100),

    amount: z
      .number()
      .finite()
      .positive()
      .min(0.01)
      .max(MAX_TRANSACTION_AMOUNT)
      .refine(
        (amount) => Number(amount.toFixed(2)) === amount,
        {
          message:
            "O valor deve possuir no máximo duas casas decimais.",
        }
      ),

    type: z.enum(["income", "expense"]),

    date: z.iso.date(),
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

function parseTransactionDate(date: string): Date {
  return new Date(`${date}T00:00:00.000Z`);
}

function isRecordNotFound(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2025"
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
// 5. GET - LISTAR MOVIMENTAÇÕES
// ==========================================

router.get("/", async (req: AuthRequest, res) => {
  try {
    const userId = getUserId(req);

    const transactions =
      await prisma.transaction.findMany({
        where: {
          userId,
        },

        orderBy: [
          {
            date: "desc",
          },
          {
            createdAt: "desc",
          },
        ],
      });

    res.status(200).json(transactions);
  } catch (error) {
    logError("listar movimentações", error);

    res.status(500).json({
      message: "Erro ao buscar movimentações.",
    });
  }
});

// ==========================================
// 6. POST - CRIAR MOVIMENTAÇÃO
// ==========================================

router.post("/", async (req: AuthRequest, res) => {
  const parsed = transactionSchema.safeParse(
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

    const transaction =
      await prisma.transaction.create({
        data: {
          description: parsed.data.description,
          category: parsed.data.category,
          amount: parsed.data.amount.toFixed(2),
          type: parsed.data.type,

          date: parseTransactionDate(
            parsed.data.date
          ),

          userId,
        },
      });

    res.status(201).json(transaction);
  } catch (error) {
    logError("criar movimentação", error);

    res.status(500).json({
      message: "Erro ao cadastrar movimentação.",
    });
  }
});

// ==========================================
// 7. PUT - ATUALIZAR MOVIMENTAÇÃO
// ==========================================

router.put("/:id", async (req: AuthRequest, res) => {
  const parsedId = transactionIdSchema.safeParse(
    req.params.id
  );

  if (!parsedId.success) {
    res.status(400).json({
      message: "Identificador inválido.",
    });

    return;
  }

  const parsed = transactionSchema.safeParse(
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

    const transaction =
      await prisma.transaction.update({
        where: {
          id: parsedId.data,
          userId,
        },

        data: {
          description: parsed.data.description,
          category: parsed.data.category,
          amount: parsed.data.amount.toFixed(2),
          type: parsed.data.type,

          date: parseTransactionDate(
            parsed.data.date
          ),
        },
      });

    res.status(200).json(transaction);
  } catch (error) {
    if (isRecordNotFound(error)) {
      res.status(404).json({
        message: "Movimentação não encontrada.",
      });

      return;
    }

    logError("atualizar movimentação", error);

    res.status(500).json({
      message: "Erro ao atualizar movimentação.",
    });
  }
});

// ==========================================
// 8. DELETE - EXCLUIR MOVIMENTAÇÃO
// ==========================================

router.delete(
  "/:id",
  async (req: AuthRequest, res) => {
    const parsedId =
      transactionIdSchema.safeParse(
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

      const deleted =
        await prisma.transaction.deleteMany({
          where: {
            id: parsedId.data,
            userId,
          },
        });

      if (deleted.count === 0) {
        res.status(404).json({
          message: "Movimentação não encontrada.",
        });

        return;
      }

      res.status(204).send();
    } catch (error) {
      logError("excluir movimentação", error);

      res.status(500).json({
        message: "Erro ao excluir movimentação.",
      });
    }
  }
);

export default router;
