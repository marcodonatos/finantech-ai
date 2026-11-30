
import { Router } from "express";
import { z } from "zod";

import { prisma } from "../lib/prisma";
import {
  authMiddleware,
  type AuthRequest,
} from "../middlewares/authMiddleware";

const router = Router();

router.use(authMiddleware);

const transactionSchema = z.object({
  description: z.string().trim().min(1).max(200),
  category: z.string().trim().min(1).max(100),
  amount: z.number().finite().positive(),
  type: z.enum(["income", "expense"]),
  date: z.iso.date(),
});

function getUserId(req: AuthRequest): string {
  if (!req.userId) {
    throw new Error("Usuário não autenticado.");
  }

  return req.userId;
}

// GET - Listar movimentações
router.get("/", async (req: AuthRequest, res) => {
  try {
    const transactions = await prisma.transaction.findMany({
      where: {
        userId: getUserId(req),
      },
      orderBy: {
        date: "desc",
      },
    });

    res.json(transactions);
  } catch (error) {
    console.error("Erro ao listar movimentações:", error);

    res.status(500).json({
      message: "Erro ao buscar movimentações.",
    });
  }
});

// POST - Criar movimentação
router.post("/", async (req: AuthRequest, res) => {
  const parsed = transactionSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      message: "Dados inválidos.",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const transaction = await prisma.transaction.create({
      data: {
        ...parsed.data,
        date: new Date(`${parsed.data.date}T00:00:00.000Z`),
        userId: getUserId(req),
      },
    });

    res.status(201).json(transaction);
  } catch (error) {
    console.error("Erro ao criar movimentação:", error);

    res.status(500).json({
      message: "Erro ao cadastrar movimentação.",
    });
  }
});

// PUT - Atualizar movimentação
router.put("/:id", async (req: AuthRequest, res) => {
  const parsed = transactionSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      message: "Dados inválidos.",
      errors: parsed.error.flatten(),
    });
    return;
  }

  try {
    const updated = await prisma.transaction.updateMany({
      where: {
        id: String(req.params.id),
        userId: getUserId(req),
      },
      data: {
        ...parsed.data,
        date: new Date(`${parsed.data.date}T00:00:00.000Z`),
      },
    });

    if (updated.count === 0) {
      res.status(404).json({
        message: "Movimentação não encontrada.",
      });
      return;
    }

    const transaction = await prisma.transaction.findFirst({
      where: {
        id: String(req.params.id),
        userId: getUserId(req),
      },
    });

    res.json(transaction);
  } catch (error) {
    console.error("Erro ao atualizar movimentação:", error);

    res.status(500).json({
      message: "Erro ao atualizar movimentação.",
    });
  }
});

// DELETE - Excluir movimentação
router.delete("/:id", async (req: AuthRequest, res) => {
  try {
    const deleted = await prisma.transaction.deleteMany({
      where: {
        id: String(req.params.id),
        userId: getUserId(req),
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
    console.error("Erro ao excluir movimentação:", error);

    res.status(500).json({
      message: "Erro ao excluir movimentação.",
    });
  }
});

export default router;
