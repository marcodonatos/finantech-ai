
import { Router } from "express";
import { z } from "zod";

import { prisma } from "../lib/prisma";
import {
  authMiddleware,
  type AuthRequest,
} from "../middlewares/authMiddleware";

const router = Router();

router.use(authMiddleware);

const investmentSchema = z.object({
  name: z.string().trim().min(1).max(150),
  ticker: z.string().trim().max(30),
  category: z.string().trim().min(1).max(100),
  quantity: z.number().finite().positive(),
  averagePrice: z.number().finite().nonnegative(),
  currentPrice: z.number().finite().nonnegative(),
});

function formatInvestment(investment: {
  id: string;
  name: string;
  ticker: string;
  category: string;
  quantity: unknown;
  averagePrice: unknown;
  currentPrice: unknown;
  createdAt: Date;
}) {
  return {
    id: investment.id,
    name: investment.name,
    ticker: investment.ticker,
    category: investment.category,
    quantity: Number(investment.quantity),
    averagePrice: Number(investment.averagePrice),
    currentPrice: Number(investment.currentPrice),
    createdAt: investment.createdAt.toISOString(),
  };
}

// Listar investimentos
router.get("/", async (req: AuthRequest, res) => {
  if (!req.userId) {
    res.status(401).json({
      message: "Usuário não autenticado.",
    });
    return;
  }

  try {
    const investments = await prisma.investment.findMany({
      where: { userId: req.userId },
      orderBy: { createdAt: "desc" },
    });

    res.json(investments.map(formatInvestment));
  } catch (error) {
    console.error("Erro ao listar investimentos:", error);

    res.status(500).json({
      message: "Erro ao buscar investimentos.",
    });
  }
});

// Cadastrar investimento
router.post("/", async (req: AuthRequest, res) => {
  if (!req.userId) {
    res.status(401).json({
      message: "Usuário não autenticado.",
    });
    return;
  }

  const parsed = investmentSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      message: "Dados do investimento inválidos.",
    });
    return;
  }

  try {
    const investment = await prisma.investment.create({
      data: {
        ...parsed.data,
        userId: req.userId,
      },
    });

    res.status(201).json(formatInvestment(investment));
  } catch (error) {
    console.error("Erro ao cadastrar investimento:", error);

    res.status(500).json({
      message: "Erro ao cadastrar investimento.",
    });
  }
});

// Atualizar investimento
router.put("/:id", async (req: AuthRequest, res) => {
  if (!req.userId) {
    res.status(401).json({
      message: "Usuário não autenticado.",
    });
    return;
  }

  const parsed = investmentSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      message: "Dados do investimento inválidos.",
    });
    return;
  }

  try {
    const result = await prisma.investment.updateMany({
      where: {
        id: String(req.params.id),
        userId: req.userId,
      },
      data: parsed.data,
    });

    if (result.count === 0) {
      res.status(404).json({
        message: "Investimento não encontrado.",
      });
      return;
    }

    const investment = await prisma.investment.findFirst({
      where: {
        id: String(req.params.id),
        userId: req.userId,
      },
    });

    if (!investment) {
      res.status(404).json({
        message: "Investimento não encontrado.",
      });
      return;
    }

    res.json(formatInvestment(investment));
  } catch (error) {
    console.error("Erro ao atualizar investimento:", error);

    res.status(500).json({
      message: "Erro ao atualizar investimento.",
    });
  }
});

// Excluir investimento
router.delete("/:id", async (req: AuthRequest, res) => {
  if (!req.userId) {
    res.status(401).json({
      message: "Usuário não autenticado.",
    });
    return;
  }

  try {
    const result = await prisma.investment.deleteMany({
      where: {
        id: String(req.params.id),
        userId: req.userId,
      },
    });

    if (result.count === 0) {
      res.status(404).json({
        message: "Investimento não encontrado.",
      });
      return;
    }

    res.status(204).send();
  } catch (error) {
    console.error("Erro ao excluir investimento:", error);

    res.status(500).json({
      message: "Erro ao excluir investimento.",
    });
  }
});

export default router;
