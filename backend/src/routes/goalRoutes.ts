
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

const MAX_AMOUNT = 999_999_999_999.99;
const MAX_AMOUNT_CENTS = 99_999_999_999_999;

// ==========================================
// 3. VALIDAÇÃO DOS DADOS
// ==========================================

const goalIdSchema = z.uuid();

const moneySchema = z
  .number()
  .finite()
  .positive()
  .min(0.01)
  .max(MAX_AMOUNT)
  .refine(
    (amount) =>
      Number(amount.toFixed(2)) === amount,
    {
      message:
        "O valor deve possuir no máximo duas casas decimais.",
    }
  );

const goalSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1)
      .max(200),

    targetAmount: moneySchema,

    deadline: z.iso.date(),
  })
  .strict();

const contributionSchema = z
  .object({
    amount: moneySchema,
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

function parseDate(date: string): Date {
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
// 5. FORMATAÇÃO DAS METAS
// ==========================================

function formatGoal(goal: {
  id: string;
  title: string;
  targetAmount: unknown;
  currentAmount: unknown;
  deadline: Date | null;
  createdAt: Date;
}) {
  return {
    id: goal.id,

    name: goal.title,

    targetAmount: Number(goal.targetAmount),

    currentAmount: Number(goal.currentAmount),

    deadline: goal.deadline
      ? goal.deadline.toISOString().slice(0, 10)
      : "",

    createdAt: goal.createdAt.toISOString(),
  };
}

// ==========================================
// 6. GET - LISTAR METAS
// ==========================================

router.get("/", async (req: AuthRequest, res) => {
  try {
    const userId = getUserId(req);

    const goals = await prisma.goal.findMany({
      where: {
        userId,
      },

      orderBy: {
        createdAt: "desc",
      },
    });

    res.status(200).json(
      goals.map(formatGoal)
    );
  } catch (error) {
    logError("listar metas", error);

    res.status(500).json({
      message: "Erro ao buscar metas.",
    });
  }
});

// ==========================================
// 7. POST - CRIAR META
// ==========================================

router.post("/", async (req: AuthRequest, res) => {
  const parsed = goalSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      message: "Dados inválidos.",
      errors: parsed.error.flatten(),
    });

    return;
  }

  try {
    const userId = getUserId(req);

    const goal = await prisma.goal.create({
      data: {
        title: parsed.data.name,

        targetAmount:
          parsed.data.targetAmount.toFixed(2),

        currentAmount: "0.00",

        deadline: parseDate(
          parsed.data.deadline
        ),

        userId,
      },
    });

    res.status(201).json(
      formatGoal(goal)
    );
  } catch (error) {
    logError("criar meta", error);

    res.status(500).json({
      message: "Erro ao cadastrar meta.",
    });
  }
});

// ==========================================
// 8. PUT - ATUALIZAR META
// ==========================================

router.put("/:id", async (req: AuthRequest, res) => {
  const parsedId = goalIdSchema.safeParse(
    req.params.id
  );

  if (!parsedId.success) {
    res.status(400).json({
      message: "Identificador inválido.",
    });

    return;
  }

  const parsed = goalSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      message: "Dados inválidos.",
      errors: parsed.error.flatten(),
    });

    return;
  }

  try {
    const userId = getUserId(req);

    const goal = await prisma.goal.update({
      where: {
        id: parsedId.data,
        userId,
      },

      data: {
        title: parsed.data.name,

        targetAmount:
          parsed.data.targetAmount.toFixed(2),

        deadline: parseDate(
          parsed.data.deadline
        ),
      },
    });

    res.status(200).json(
      formatGoal(goal)
    );
  } catch (error) {
    if (isRecordNotFound(error)) {
      res.status(404).json({
        message: "Meta não encontrada.",
      });

      return;
    }

    logError("atualizar meta", error);

    res.status(500).json({
      message: "Erro ao atualizar meta.",
    });
  }
});

// ==========================================
// 9. DELETE - EXCLUIR META
// ==========================================

router.delete(
  "/:id",
  async (req: AuthRequest, res) => {
    const parsedId = goalIdSchema.safeParse(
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

      const deleted = await prisma.goal.deleteMany({
        where: {
          id: parsedId.data,
          userId,
        },
      });

      if (deleted.count === 0) {
        res.status(404).json({
          message: "Meta não encontrada.",
        });

        return;
      }

      res.status(204).send();
    } catch (error) {
      logError("excluir meta", error);

      res.status(500).json({
        message: "Erro ao excluir meta.",
      });
    }
  }
);

// ==========================================
// 10. POST - CONTRIBUIR PARA UMA META
// ==========================================

router.post(
  "/:id/contribute",
  async (req: AuthRequest, res) => {
    const parsedId = goalIdSchema.safeParse(
      req.params.id
    );

    if (!parsedId.success) {
      res.status(400).json({
        message: "Identificador inválido.",
      });

      return;
    }

    const parsed = contributionSchema.safeParse(
      req.body
    );

    if (!parsed.success) {
      res.status(400).json({
        message: "Valor inválido.",
        errors: parsed.error.flatten(),
      });

      return;
    }

    try {
      const userId = getUserId(req);
      const id = parsedId.data;

      const amount =
        parsed.data.amount.toFixed(2);

      // Cálculo em centavos para evitar
      // imprecisões na subtração monetária.
      const amountCents = Math.round(
        parsed.data.amount * 100
      );

      const maxCurrentAmount = (
        (MAX_AMOUNT_CENTS - amountCents) / 100
      ).toFixed(2);

      const result = await prisma.$transaction(
        async (tx) => {
          const updated = await tx.goal.updateMany({
            where: {
              id,
              userId,

              currentAmount: {
                lte: maxCurrentAmount,
              },
            },

            data: {
              currentAmount: {
                increment: amount,
              },
            },
          });

          if (updated.count === 0) {
            const existingGoal =
              await tx.goal.findFirst({
                where: {
                  id,
                  userId,
                },

                select: {
                  id: true,
                },
              });

            if (!existingGoal) {
              return {
                status: "not_found",
              } as const;
            }

            return {
              status: "limit_exceeded",
            } as const;
          }

          const goal = await tx.goal.findFirst({
            where: {
              id,
              userId,
            },
          });

          if (!goal) {
            return {
              status: "not_found",
            } as const;
          }

          return {
            status: "success",
            goal,
          } as const;
        }
      );

      if (result.status === "not_found") {
        res.status(404).json({
          message: "Meta não encontrada.",
        });

        return;
      }

      if (result.status === "limit_exceeded") {
        res.status(400).json({
          message:
            "A contribuição excede o limite financeiro permitido.",
        });

        return;
      }

      res.status(200).json(
        formatGoal(result.goal)
      );
    } catch (error) {
      logError("registrar contribuição", error);

      res.status(500).json({
        message: "Erro ao registrar contribuição.",
      });
    }
  }
);

export default router;
