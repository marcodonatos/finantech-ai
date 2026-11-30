
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import { prisma } from "./lib/prisma";

import authRoutes from "./routes/authRoutes";
import transactionRoutes from "./routes/transactionRoutes";
import goalRoutes from "./routes/goalRoutes";
import budgetRoutes from "./routes/budgetRoutes";
import investmentRoutes from "./routes/investmentRoutes";
import assistantRoutes from "./routes/assistantRoutes";
import aiConsentRoutes from "./routes/aiConsentRoutes";

dotenv.config();

const app = express();

// Configuração do CORS
app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "http://localhost:5174",
    ],
    methods: [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
      "OPTIONS",
    ],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
    ],
  })
);

// Processamento de requisições JSON
app.use(express.json());

// Rotas da aplicação
app.use("/api/auth", authRoutes);

app.use("/api/transactions", transactionRoutes);

app.use("/api/goals", goalRoutes);

app.use("/api/budgets", budgetRoutes);

app.use("/api/investments", investmentRoutes);

app.use("/api/ai-consent", aiConsentRoutes);

app.use("/api/assistant", assistantRoutes);

// Verificação da API
app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    message: "FinanTech AI API funcionando!",
    timestamp: new Date().toISOString(),
  });
});

// Verificação do banco de dados
app.get("/api/db-health", async (_req, res) => {
  try {
    const usersCount = await prisma.user.count();

    res.status(200).json({
      status: "ok",
      database: "connected",
      usersCount,
      message: "PostgreSQL conectado com sucesso!",
    });
  } catch (error) {
    console.error("Erro ao conectar ao PostgreSQL:", error);

    res.status(500).json({
      status: "error",
      database: "disconnected",
      message: "Não foi possível consultar o banco de dados.",
    });
  }
});

export default app;
