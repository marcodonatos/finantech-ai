
import { Router } from "express";
import { z } from "zod";

import { prisma } from "../lib/prisma";

import {
  authMiddleware,
  type AuthRequest,
} from "../middlewares/authMiddleware";

const router = Router();

router.use(authMiddleware);

const budgetSchema = z.object({
  category: z.string().trim().min(1).max(100),
  limit: z.number().finite().positive(),
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
});

function getUserId(req: AuthRequest): string {
  if (!req.userId) {
    throw new Error("Usuário não autenticado.");
  }

  return req.userId;
}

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

// Listar orçamentos
router.get("/", async (req: AuthRequest, res) => {
  try {
    const budgets = await prisma.budget.findMany({
      where: {
        userId: getUserId(req),
      },
      orderBy: {
        month: "desc",
      },
    });

    res.json(budgets.map(formatBudget));
  } catch (error) {
    console.error("Erro ao listar orçamentos:", error);

    res.status(500).json({
      message: "Erro ao buscar orçamentos.",
    });
  }
});

// Criar ou atualizar orçamento
router.post("/", async (req: AuthRequest, res) => {
  const parsed = budgetSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      message: "Dados inválidos.",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const userId = getUserId(req);

    const { category, limit, month } = parsed.data;

    const budget = await prisma.budget.upsert({
      where: {
        userId_category_month: {
          userId,
          category,
          month,
        },
      },
      update: {
        limit,
      },
      create: {
        userId,
        category,
        limit,
        month,
      },
    });

    res.json(formatBudget(budget));
  } catch (error) {
    console.error("Erro ao salvar orçamento:", error);

    res.status(500).json({
      message: "Erro ao salvar orçamento.",
    });
  }
});

// Excluir orçamento
router.delete("/:id", async (req: AuthRequest, res) => {
  try {
    const deleted = await prisma.budget.deleteMany({
      where: {
        id: String(req.params.id),
        userId: getUserId(req),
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
    console.error("Erro ao excluir orçamento:", error);

    res.status(500).json({
      message: "Erro ao excluir orçamento.",
    });
  }
});

export default router;
