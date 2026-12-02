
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

const MAX_PRICE = 999_999_999_999.99;

// Limite conservador para preservar a precisão
// de oito casas decimais usando JavaScript Number.
const MAX_QUANTITY = 9_999_999;

// ==========================================
// 3. VALIDAÇÃO DOS DADOS
// ==========================================

const investmentIdSchema = z.uuid();

const priceSchema = z
  .number()
  .finite()
  .nonnegative()
  .max(MAX_PRICE)
  .refine(
    (price) => Number(price.toFixed(2)) === price,
    {
      message:
        "O preço deve possuir no máximo duas casas decimais.",
    }
  );

const quantitySchema = z
  .number()
  .finite()
  .positive()
  .min(0.00000001)
  .max(MAX_QUANTITY)
  .refine(
    (quantity) =>
      Number(quantity.toFixed(8)) === quantity,
    {
      message:
        "A quantidade deve possuir no máximo oito casas decimais.",
    }
  );

const investmentSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1)
      .max(150),

    ticker: z
      .string()
      .trim()
      .max(30)
      .transform((ticker) =>
        ticker.toUpperCase()
      ),

    category: z
      .string()
      .trim()
      .min(1)
      .max(100),

    quantity: quantitySchema,

    averagePrice: priceSchema,

    currentPrice: priceSchema,
  })
  .strict();

// ==========================================
// 4. FUNÇÕES AUXILIARES
// ==========================================

function isRecordNotFound(
  error: unknown
): boolean {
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

function formatInvestmentData(
  data: z.infer<typeof investmentSchema>
) {
  return {
    name: data.name,

    ticker: data.ticker,

    category: data.category,

    quantity: data.quantity.toFixed(8),

    averagePrice:
      data.averagePrice.toFixed(2),

    currentPrice:
      data.currentPrice.toFixed(2),
  };
}

// ==========================================
// 5. FORMATAÇÃO DOS INVESTIMENTOS
// ==========================================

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

    averagePrice: Number(
      investment.averagePrice
    ),

    currentPrice: Number(
      investment.currentPrice
    ),

    createdAt:
      investment.createdAt.toISOString(),
  };
}

// ==========================================
// 6. GET - LISTAR INVESTIMENTOS
// ==========================================

router.get("/", async (req: AuthRequest, res) => {
  if (!req.userId) {
    res.status(401).json({
      message: "Usuário não autenticado.",
    });

    return;
  }

  try {
    const investments =
      await prisma.investment.findMany({
        where: {
          userId: req.userId,
        },

        orderBy: {
          createdAt: "desc",
        },
      });

    res.status(200).json(
      investments.map(formatInvestment)
    );
  } catch (error) {
    logError("listar investimentos", error);

    res.status(500).json({
      message: "Erro ao buscar investimentos.",
    });
  }
});

// ==========================================
// 7. POST - CADASTRAR INVESTIMENTO
// ==========================================

router.post("/", async (req: AuthRequest, res) => {
  if (!req.userId) {
    res.status(401).json({
      message: "Usuário não autenticado.",
    });

    return;
  }

  const parsed = investmentSchema.safeParse(
    req.body
  );

  if (!parsed.success) {
    res.status(400).json({
      message: "Dados do investimento inválidos.",
      errors: parsed.error.flatten(),
    });

    return;
  }

  try {
    const investment =
      await prisma.investment.create({
        data: {
          ...formatInvestmentData(
            parsed.data
          ),

          userId: req.userId,
        },
      });

    res.status(201).json(
      formatInvestment(investment)
    );
  } catch (error) {
    logError("cadastrar investimento", error);

    res.status(500).json({
      message: "Erro ao cadastrar investimento.",
    });
  }
});

// ==========================================
// 8. PUT - ATUALIZAR INVESTIMENTO
// ==========================================

router.put("/:id", async (req: AuthRequest, res) => {
  if (!req.userId) {
    res.status(401).json({
      message: "Usuário não autenticado.",
    });

    return;
  }

  const parsedId =
    investmentIdSchema.safeParse(
      req.params.id
    );

  if (!parsedId.success) {
    res.status(400).json({
      message: "Identificador inválido.",
    });

    return;
  }

  const parsed = investmentSchema.safeParse(
    req.body
  );

  if (!parsed.success) {
    res.status(400).json({
      message: "Dados do investimento inválidos.",
      errors: parsed.error.flatten(),
    });

    return;
  }

  try {
    const investment =
      await prisma.investment.update({
        where: {
          id: parsedId.data,
          userId: req.userId,
        },

        data: formatInvestmentData(
          parsed.data
        ),
      });

    res.status(200).json(
      formatInvestment(investment)
    );
  } catch (error) {
    if (isRecordNotFound(error)) {
      res.status(404).json({
        message: "Investimento não encontrado.",
      });

      return;
    }

    logError("atualizar investimento", error);

    res.status(500).json({
      message: "Erro ao atualizar investimento.",
    });
  }
});

// ==========================================
// 9. DELETE - EXCLUIR INVESTIMENTO
// ==========================================

router.delete(
  "/:id",
  async (req: AuthRequest, res) => {
    if (!req.userId) {
      res.status(401).json({
        message: "Usuário não autenticado.",
      });

      return;
    }

    const parsedId =
      investmentIdSchema.safeParse(
        req.params.id
      );

    if (!parsedId.success) {
      res.status(400).json({
        message: "Identificador inválido.",
      });

      return;
    }

    try {
      const result =
        await prisma.investment.deleteMany({
          where: {
            id: parsedId.data,
            userId: req.userId,
          },
        });

      if (result.count === 0) {
        res.status(404).json({
          message:
            "Investimento não encontrado.",
        });

        return;
      }

      res.status(204).send();
    } catch (error) {
      logError("excluir investimento", error);

      res.status(500).json({
        message:
          "Erro ao excluir investimento.",
      });
    }
  }
);

export default router;
