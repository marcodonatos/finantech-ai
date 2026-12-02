
/**
 * FinanTech AI
 * Configuração da política de retenção de dados.
 *
 * Este arquivo documenta as regras do sistema.
 * Não executa rotinas automáticas de exclusão.
 */

export const DATA_RETENTION = {
  version: "1.0",

  status: "draft",

  account: {
    retainWhileActive: true,

    deleteOnAccountDeletion: true,

    automaticInactiveAccountDeletion: false,
  },

  financialData: {
    retainWhileActive: true,

    allowIndividualDeletion: true,

    deleteOnAccountDeletion: true,
  },

  authentication: {
    jwtExpirationSeconds: 60 * 60,

    verifyAccountExistence: true,
  },

  consent: {
    allowAIConsentRevocation: true,

    deleteOnAccountDeletion: true,
  },

  legalAcceptance: {
    deleteOnAccountDeletion: true,

    historicalRetentionImplemented: false,
  },

  operationalLogs: {
    proposedRetentionDays: 30,

    retentionVerified: false,

    allowSensitiveDataLogging: false,
  },

  backups: {
    provider: "Neon",

    retentionDays: null,

    retentionVerified: false,
  },

  externalProviders: {
    database: "Neon",

    backend: "Render",

    frontend: "Vercel",

    artificialIntelligence: "Google Gemini",

    retentionVerified: false,
  },

  privacy: {
    allowDataExport: true,

    allowAccountDeletion: true,

    requirePasswordConfirmation: true,

    requireTextConfirmation: true,

    requireCurrentTermsForPrivacyRights: false,
  },

} as const;

