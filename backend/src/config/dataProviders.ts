
/**
 * FinanTech AI
 *
 * Governança de provedores externos
 * e transferência internacional de dados.
 *
 * Documento interno de revisão.
 *
 * Esta configuração não executa controles
 * de segurança nem autoriza o tratamento
 * de dados pessoais automaticamente.
 */

export const DATA_PROVIDERS = {
  version: "1.0",

  status: "draft",

  lastReviewedAt: null,

  responsible: null,

  privacyContact: null,

  automaticEnforcementImplemented: false,

  // ==========================================
  // 1. BANCO DE DADOS
  // ==========================================

  neon: {
    name: "Neon",

    purpose: "Banco de dados PostgreSQL",

    integrationStatus: "integrated",

    criticality: "critical",

    website: "https://neon.com/",

    documentation: "https://neon.com/docs",

    dataCategories: [
      "Informações cadastrais",
      "Hashes de senhas",
      "Movimentações financeiras",
      "Orçamentos",
      "Metas financeiras",
      "Investimentos",
      "Registros de aceite",
      "Registros de consentimento",
    ],

    hostingRegion: null,

    destinationCountries: [],

    internationalTransferApplicable: null,

    contractualRole: null,

    safeguards: {
      encryptionInTransitVerified: false,

      encryptionAtRestVerified: false,

      accessControlsVerified: false,

      backupPolicyVerified: false,

      backupRetentionDays: null,

      restoreProcedureVerified: false,

      residualDeletionVerified: false,

      incidentNotificationVerified: false,
    },

    compliance: {
      termsReviewed: false,

      privacyPolicyReviewed: false,

      dataProcessingAgreementVerified: false,

      subprocessorsReviewed: false,

      internationalTransferMechanism: null,

      internationalTransferVerified: false,

      retentionPolicyVerified: false,

      dataSubjectRightsSupportVerified: false,

      approvedForProduction: false,
    },
  },

  // ==========================================
  // 2. HOSPEDAGEM DO BACKEND
  // ==========================================

  render: {
    name: "Render",

    purpose: "Hospedagem do backend e da API",

    integrationStatus: "planned",

    criticality: "critical",

    website: "https://render.com/",

    documentation: "https://render.com/docs",

    dataCategories: [
      "Requisições autenticadas",
      "Informações cadastrais",
      "Dados financeiros",
      "Credenciais durante autenticação",
      "Endereços IP",
      "Registros técnicos de acesso",
    ],

    hostingRegion: null,

    destinationCountries: [],

    internationalTransferApplicable: null,

    contractualRole: null,

    safeguards: {
      httpsVerified: false,

      environmentVariablesProtected: false,

      accessControlsVerified: false,

      sensitiveLoggingPreventedVerified: false,

      logRetentionDays: null,

      logRetentionVerified: false,

      incidentNotificationVerified: false,
    },

    compliance: {
      termsReviewed: false,

      privacyPolicyReviewed: false,

      dataProcessingAgreementVerified: false,

      subprocessorsReviewed: false,

      internationalTransferMechanism: null,

      internationalTransferVerified: false,

      retentionPolicyVerified: false,

      dataSubjectRightsSupportVerified: false,

      approvedForProduction: false,
    },
  },

  // ==========================================
  // 3. HOSPEDAGEM DO FRONTEND
  // ==========================================

  vercel: {
    name: "Vercel",

    purpose: "Hospedagem do frontend React",

    integrationStatus: "planned",

    criticality: "high",

    website: "https://vercel.com/",

    documentation: "https://vercel.com/docs",

    dataCategories: [
      "Endereços IP",
      "Registros de acesso",
      "Informações técnicas do navegador",
      "Informações de distribuição de conteúdo",
    ],

    hostingRegion: null,

    destinationCountries: [],

    internationalTransferApplicable: null,

    contractualRole: null,

    safeguards: {
      httpsVerified: false,

      securityHeadersVerified: false,

      environmentVariablesReviewed: false,

      secretsAbsentFromFrontendVerified: false,

      analyticsConfigurationReviewed: false,

      trackingConfigurationReviewed: false,

      logRetentionVerified: false,

      incidentNotificationVerified: false,
    },

    compliance: {
      termsReviewed: false,

      privacyPolicyReviewed: false,

      dataProcessingAgreementVerified: false,

      subprocessorsReviewed: false,

      internationalTransferMechanism: null,

      internationalTransferVerified: false,

      retentionPolicyVerified: false,

      dataSubjectRightsSupportVerified: false,

      approvedForProduction: false,
    },
  },

  // ==========================================
  // 4. INTELIGÊNCIA ARTIFICIAL
  // ==========================================

  gemini: {
    name: "Google Gemini",

    purpose: "Assistente financeiro educacional",

    integrationStatus: "integrated",

    criticality: "critical",

    website: "https://ai.google.dev/",

    termsUrl: "https://ai.google.dev/gemini-api/terms",

    dataCategories: [
      "Perguntas do usuário",
      "Histórico da conversa",
      "Resumo financeiro",
      "Categorias de despesas",
      "Resumo de metas",
      "Resumo de investimentos",
      "Informações de orçamento",
    ],

    hostingRegion: null,

    destinationCountries: [],

    internationalTransferApplicable: null,

    contractualRole: null,

    restrictions: {
      explicitConsentRequired: true,

      consentRevocationRequired: true,

      developmentSyntheticDataOnly: true,

      realPersonalDataAllowed: false,

      realFinancialDataAllowed: false,

      confidentialDataAllowed: false,

      productionEnabled: false,

      ageEligibilityVerified: false,

      dataMinimizationReviewed: false,

      providerDataUsageVerified: false,

      providerRetentionVerified: false,

      providerHumanReviewPolicyVerified: false,
    },

    safeguards: {
      apiKeyProtectionVerified: false,

      requestLimitsVerified: false,

      consentEnforcementVerified: false,

      financialDataIsolationVerified: false,

      productionFeatureFlagVerified: false,

      incidentNotificationVerified: false,
    },

    compliance: {
      termsReviewed: false,

      privacyPolicyReviewed: false,

      dataProcessingAgreementVerified: false,

      subprocessorsReviewed: false,

      internationalTransferMechanism: null,

      internationalTransferVerified: false,

      retentionPolicyVerified: false,

      dataSubjectRightsSupportVerified: false,

      approvedForProduction: false,
    },
  },

  // ==========================================
  // 5. TRANSFERÊNCIA INTERNACIONAL
  // ==========================================

  internationalTransfers: {
    regulatoryReference:
      "Resolução CD/ANPD nº 19/2024",

    dataFlowsMapped: false,

    destinationCountriesVerified: false,

    legalBasisVerified: false,

    transferMechanismsVerified: false,

    contractualSafeguardsVerified: false,

    onwardTransfersReviewed: false,

    dataMinimizationVerified: false,

    privacyNoticeUpdated: false,

    legalReviewCompleted: false,
  },

  // ==========================================
  // 6. LIBERAÇÃO PARA PRODUÇÃO
  // ==========================================

  productionReadiness: {
    responsibleDefined: false,

    privacyContactDefined: false,

    providerContractsReviewed: false,

    retentionPoliciesVerified: false,

    internationalTransfersReviewed: false,

    incidentResponseProceduresVerified: false,

    privacyDocumentationFinalized: false,

    realUserDataApproved: false,

    productionReleaseApproved: false,
  },
} as const;
