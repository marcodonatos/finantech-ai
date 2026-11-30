
import { Router } from "express";
import { z } from "zod";

import { prisma } from "../lib/prisma";
import {
  authMiddleware,
  type AuthRequest,
} from "../middlewares/authMiddleware";

const router = Router();

router.use(authMiddleware);

const goalSchema = z.object({
  name: z.string().trim().min(1).max(200),
  targetAmount: z.number().finite().positive(),
  deadline: z.iso.date(),
});

const contributionSchema = z.object({
  amount: z.number().finite().positive(),
});

function getUserId(req: AuthRequest): string {
  if (!req.userId) {
    throw new Error("Usuário não autenticado.");
  }

  return req.userId;
}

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

// GET - Listar metas
router.get("/", async (req: AuthRequest, res) => {
  try {
    const goals = await prisma.goal.findMany({
      where: {
        userId: getUserId(req),
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    res.json(goals.map(formatGoal));
  } catch (error) {
    console.error("Erro ao listar metas:", error);

    res.status(500).json({
      message: "Erro ao buscar metas.",
    });
  }
});

// POST - Criar meta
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
    const goal = await prisma.goal.create({
      data: {
        title: parsed.data.name,
        targetAmount: parsed.data.targetAmount,
        currentAmount: 0,
        deadline: new Date(
          `${parsed.data.deadline}T00:00:00.000Z`
        ),
        userId: getUserId(req),
      },
    });

    res.status(201).json(formatGoal(goal));
  } catch (error) {
    console.error("Erro ao criar meta:", error);

    res.status(500).json({
      message: "Erro ao cadastrar meta.",
    });
  }
});

// PUT - Atualizar meta
router.put("/:id", async (req: AuthRequest, res) => {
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
    const id = String(req.params.id);

    const updated = await prisma.goal.updateMany({
      where: {
        id,
        userId,
      },
      data: {
        title: parsed.data.name,
        targetAmount: parsed.data.targetAmount,
        deadline: new Date(
          `${parsed.data.deadline}T00:00:00.000Z`
        ),
      },
    });

    if (updated.count === 0) {
      res.status(404).json({
        message: "Meta não encontrada.",
      });
      return;
    }

    const goal = await prisma.goal.findFirst({
      where: {
        id,
        userId,
      },
    });

    if (!goal) {
      res.status(404).json({
        message: "Meta não encontrada.",
      });
      return;
    }

    res.json(formatGoal(goal));
  } catch (error) {
    console.error("Erro ao atualizar meta:", error);

    res.status(500).json({
      message: "Erro ao atualizar meta.",
    });
  }
});

// DELETE - Excluir meta
router.delete("/:id", async (req: AuthRequest, res) => {
  try {
    const deleted = await prisma.goal.deleteMany({
      where: {
        id: String(req.params.id),
        userId: getUserId(req),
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
    console.error("Erro ao excluir meta:", error);

    res.status(500).json({
      message: "Erro ao excluir meta.",
    });
  }
});

// POST - Contribuir para uma meta
router.post(
  "/:id/contribute",
  async (req: AuthRequest, res) => {
    const parsed = contributionSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        message: "Valor inválido.",
        errors: parsed.error.flatten(),
      });
      return;
    }

    try {
      const userId = getUserId(req);
      const id = String(req.params.id);

      const goal = await prisma.$transaction(
        async (tx) => {
          const updated = await tx.goal.updateMany({
            where: {
              id,
              userId,
            },
            data: {
              currentAmount: {
                increment: parsed.data.amount,
              },
            },
          });

          if (updated.count === 0) {
            return null;
          }

          return tx.goal.findFirst({
            where: {
              id,
              userId,
            },
          });
        }
      );

      if (!goal) {
        res.status(404).json({
          message: "Meta não encontrada.",
        });
        return;
      }

      res.json(formatGoal(goal));
    } catch (error) {
      console.error(
        "Erro ao contribuir para meta:",
        error
      );

      res.status(500).json({
        message: "Erro ao registrar contribuição.",
      });
    }
  }
);

export default router;
