
/**
 * FinanTech AI
 *
 * Configuração documental da política
 * de retenção e tratamento de dados.
 *
 * Este arquivo documenta as regras
 * e pendências do sistema.
 *
 * Não executa rotinas automáticas
 * de exclusão, anonimização ou retenção.
 *
 * A existência de uma configuração
 * não comprova sua implementação.
 */

export const DATA_RETENTION = {
  // ==========================================
  // 1. IDENTIFICAÇÃO DA POLÍTICA
  // ==========================================

  version: "1.0",

  status: "draft",

  automaticEnforcementImplemented: false,

  // ==========================================
  // 2. MINIMIZAÇÃO DE DADOS
  // ==========================================

  dataMinimization: {
    collectOnlyNecessaryData: true,

    reviewCompleted: false,

    allowPasswordExport: false,

    allowTokenExport: false,

    allowCredentialLogging: false,
  },

  // ==========================================
  // 3. DADOS DA CONTA
  // ==========================================

  account: {
    retainWhileActive: true,

    deleteOnAccountDeletion: true,

    automaticInactiveAccountDeletion: false,

    inactiveAccountRetentionDays: null,

    inactiveAccountPolicyDefined: false,
  },

  // ==========================================
  // 4. DADOS FINANCEIROS
  // ==========================================

  financialData: {
    retainWhileActive: true,

    allowIndividualDeletion: true,

    deleteOnAccountDeletion: true,
  },

  // ==========================================
  // 5. AUTENTICAÇÃO
  // ==========================================

  authentication: {
    jwtExpirationSeconds: 60 * 60,

    verifyAccountExistence: true,

    immediateServerTokenRevocation: false,

    retainPasswordHashWhileAccountActive: true,

    deletePasswordHashOnAccountDeletion: true,
  },

  // ==========================================
  // 6. CONSENTIMENTO
  // ==========================================

  consent: {
    allowAIConsentRevocation: true,

    deleteOnAccountDeletion: true,

    historicalRetentionImplemented: false,
  },

  // ==========================================
  // 7. ACEITES LEGAIS
  // ==========================================

  legalAcceptance: {
    deleteOnAccountDeletion: true,

    historicalRetentionImplemented: false,

    legalRetentionRequirementsVerified: false,
  },

  // ==========================================
  // 8. LOGS OPERACIONAIS
  // ==========================================

  operationalLogs: {
    proposedRetentionDays: 30,

    retentionVerified: false,

    allowSensitiveDataLogging: false,

    allowPasswordLogging: false,

    allowTokenLogging: false,

    allowFinancialDataLogging: false,

    legalAccessLogRequirementsVerified: false,
  },

  // ==========================================
  // 9. BACKUPS
  // ==========================================

  backups: {
    provider: "Neon",

    retentionDays: null,

    retentionVerified: false,

    immediateIndividualDeletionGuaranteed: false,

    residualDataRetentionReviewed: false,

    deletedAccountRestoreProcedureDefined: false,
  },

  // ==========================================
  // 10. EXCEÇÕES LEGAIS
  // ==========================================

  legalExceptions: {
    legalRetentionRequirementsVerified: false,

    retentionProcedureImplemented: false,

    restrictedAccessProcedureImplemented: false,

    deletionAfterLegalRetentionImplemented: false,
  },

  // ==========================================
  // 11. PROVEDORES EXTERNOS
  // ==========================================

  externalProviders: {
    database: "Neon",

    backend: "Render",

    frontend: "Vercel",

    artificialIntelligence: "Google Gemini",

    retentionVerified: false,

    contractualRequirementsVerified: false,

    providerPrivacyReviewCompleted: false,
  },

  // ==========================================
  // 12. TRANSFERÊNCIA INTERNACIONAL
  // ==========================================

  internationalDataTransfer: {
    applicable: null,

    providerRegionsVerified: false,

    destinationCountriesVerified: false,

    legalMechanismsVerified: false,

    contractualSafeguardsVerified: false,
  },

  // ==========================================
  // 13. INTELIGÊNCIA ARTIFICIAL
  // ==========================================

  artificialIntelligence: {
    provider: "Google Gemini",

    requireExplicitConsent: true,

    allowConsentRevocation: true,

    allowRealUserDataInDevelopment: false,

    allowPersonalDataInFreeTier: false,

    allowConfidentialDataInFreeTier: false,

    allowFinancialUserDataInFreeTier: false,

    productionEnabled: false,

    providerRetentionVerified: false,

    providerDataUsageVerified: false,

    contractualSafeguardsVerified: false,

    productionPrivacyReviewCompleted: false,
  },

  // ==========================================
  // 14. DIREITOS DE PRIVACIDADE
  // ==========================================

  privacy: {
    allowDataExport: true,

    allowAccountDeletion: true,

    requirePasswordConfirmation: true,

    requireTextConfirmation: true,

    requireCurrentTermsForPrivacyRights: false,

    privacyContactDefined: false,

    dataSubjectRequestProcedureDefined: false,
  },

  // ==========================================
  // 15. INCIDENTES DE SEGURANÇA
  // ==========================================

  securityIncidents: {
    responseProcedureDefined: false,

    notificationProcedureDefined: false,

    incidentRegisterImplemented: false,
  },

  // ==========================================
  // 16. LIBERAÇÃO PARA PRODUÇÃO
  // ==========================================

  productionReadiness: {
    privacyPolicyFinalized: false,

    termsOfUseFinalized: false,

    dataControllerIdentified: false,

    privacyContactDefined: false,

    legalBasesVerified: false,

    retentionPeriodsVerified: false,

    providerReviewCompleted: false,

    internationalTransferReviewed: false,

    incidentResponseReviewed: false,

    legalReviewCompleted: false,
  },

} as const;
