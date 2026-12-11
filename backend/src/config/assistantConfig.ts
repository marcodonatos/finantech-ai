
export const ASSISTANT_CONFIG = {
  // ==========================================
  // 1. CONFIGURAÇÕES DO MODELO
  // ==========================================

  timeoutMs: 30_000,
  maxOutputTokens: 700,
  temperature: 0.4,

  // ==========================================
  // 2. LIMITES DE MENSAGENS
  // ==========================================

  maxMessageLength: 1_000,
  maxHistoryMessages: 10,
  maxHistoryMessageLength: 4_000,

  // ==========================================
  // 3. LIMITES DE CONTEXTO
  // ==========================================

  maxHistoryBytes: 24 * 1024,
  maxPromptBytes: 64 * 1024,

  // ==========================================
  // 4. LIMITES INDIVIDUAIS
  // ==========================================

  requestsPerMinute: 5,
  requestsPerDay: 30,

  // ==========================================
  // 5. LIMITES GLOBAIS
  // ==========================================

  globalRequestsPerMinute: 10,
  globalRequestsPerDay: 100,
  globalRequestsPerMonth: 3_000,

  // ==========================================
  // 6. CONTROLE DE CONCORRÊNCIA
  // ==========================================

  maxConcurrentRequestsPerUser: 1,
  maxGlobalConcurrentRequests: 3,

  // ==========================================
  // 7. LIMITES DO CONTEXTO FINANCEIRO
  // ==========================================

  maxContextGoals: 100,
  maxContextInvestments: 500,
  maxContextBudgets: 100,
  maxContextExpenseCategories: 200,
  maxContextTransactions: 5_000,

} as const;
