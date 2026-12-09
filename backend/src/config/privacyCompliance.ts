
/**
 * FinanTech AI
 *
 * Consolidação da auditoria de privacidade.
 *
 * Referências:
 * - Lei nº 13.709/2018 (LGPD).
 * - Resolução CD/ANPD nº 15/2024.
 * - Resolução CD/ANPD nº 19/2024.
 *
 * Documento interno de governança.
 *
 * Esta configuração não certifica conformidade
 * legal nem executa controles automaticamente.
 */

export const PRIVACY_COMPLIANCE = {
  // ==========================================
  // 1. IDENTIFICAÇÃO
  // ==========================================

  application: "FinanTech AI",

  version: "1.0",

  status: "draft",

  lastReviewedAt: "2026-12-03",

  approvedAt: null,

  automaticEnforcementImplemented: false,

  legalComplianceCertified: false,

  // ==========================================
  // 2. GOVERNANÇA E RESPONSABILIDADES
  // ==========================================

  governance: {
    controller: null,

    privacyResponsible: null,

    securityResponsible: null,

    privacyContact: null,

    controllerDefined: false,

    responsibilitiesDefined: false,

    privacyContactAvailable: false,

    dataProcessingInventoryCompleted: false,

    legalBasisMappingCompleted: false,

    dataProtectionImpactAssessmentReviewed: false,

    legalReviewCompleted: false,
  },

  // ==========================================
  // 3. DOCUMENTAÇÃO DE PRIVACIDADE
  // ==========================================

  documentation: {
    privacyPolicy: {
      implemented: true,

      preliminary: true,

      approved: false,

      publiclyAccessibleVerified: false,
    },

    termsOfUse: {
      implemented: true,

      preliminary: true,

      versionControlImplemented: true,

      acceptanceRequired: true,

      acceptanceHistoryImplemented: false,

      approved: false,
    },

    dataRetention: {
      configurationFile: "dataRetention.ts",

      policyDocumented: true,

      retentionPeriodsVerified: false,

      automaticEnforcementImplemented: false,

      approved: false,
    },

    dataProviders: {
      configurationFile: "dataProviders.ts",

      policyDocumented: true,

      providerContractsVerified: false,

      approved: false,
    },

    incidentResponse: {
      configurationFile: "incidentResponse.ts",

      policyDocumented: true,

      operationalProcedureVerified: false,

      approved: false,
    },
  },

  // ==========================================
  // 4. MINIMIZAÇÃO DE DADOS
  // ==========================================

  dataMinimization: {
    collectOnlyNecessaryDataRequired: true,

    purposeLimitationRequired: true,

    passwordHashingImplemented: true,

    plaintextPasswordStorageProhibited: true,

    credentialsInExportsProhibited: true,

    sensitiveLoggingProhibited: true,

    unnecessaryDataSharingProhibited: true,

    collectedDataReviewed: false,

    processingPurposesReviewed: false,

    dataMinimizationVerified: false,
  },

  // ==========================================
  // 5. DIREITOS DOS TITULARES
  // ==========================================

  dataSubjectRights: {
    confirmationOfProcessing: {
      accountInformationImplemented: true,

      completeRequestProcedureDefined: false,
    },

    access: {
      implemented: true,

      verified: false,
    },

    correction: {
      selfServiceImplemented: false,

      manualRequestProcedureDefined: false,
    },

    portability: {
      jsonExportImplemented: true,

      completeLegalRequirementsVerified: false,
    },

    deletion: {
      implemented: true,

      passwordConfirmationRequired: true,

      textualConfirmationRequired: true,

      cascadeDeletionImplemented: true,

      backupResidualDeletionVerified: false,

      verified: false,
    },

    consentRevocation: {
      implemented: true,

      serverSideEnforcementImplemented: true,

      historicalConsentRecordsImplemented: false,

      verified: false,
    },

    anonymizationAndBlocking: {
      requestProcedureDefined: false,
    },

    opposition: {
      requestProcedureDefined: false,
    },

    informationAboutSharing: {
      providerInformationDocumented: true,

      completeProviderInformationVerified: false,
    },

    automatedDecisionReview: {
      applicabilityReviewed: false,

      requestProcedureDefined: false,
    },

    requestManagement: {
      privacyRightsIndependentOfCurrentTermsRequired:
        true,

      privacyRightsIndependentOfCurrentTermsVerified:
        false,

      identityVerificationProcedureDefined: false,

      requestTrackingImplemented: false,

      responseDeadlinesDefined: false,

      officialContactAvailable: false,
    },
  },

  // ==========================================
  // 6. AUTENTICAÇÃO E SEGURANÇA
  // ==========================================

  security: {
    authentication: {
      jwtImplemented: true,

      tokenExpirationImplemented: true,

      passwordHashingImplemented: true,

      userExistenceValidationImplemented: true,

      sessionGenerationControlImplemented: true,

      serverSideImmediateLogoutRevocationImplemented:
        false,

      verified: false,
    },

    authorization: {
      protectedRoutesImplemented: true,

      userScopedQueriesImplemented: true,

      termsMiddlewareImplemented: true,

      aiConsentMiddlewareImplemented: true,

      crossAccountIsolationVerified: false,
    },

    infrastructure: {
      rateLimitingImplemented: true,

      securityHeadersImplemented: true,

      corsConfigurationImplemented: true,

      inputValidationImplemented: true,

      requestSizeLimitsImplemented: true,

      productionHttpsVerified: false,

      productionSecretsVerified: false,

      productionAccessControlsVerified: false,

      dependencyAuditVerified: false,
    },
  },

  // ==========================================
  // 7. INTELIGÊNCIA ARTIFICIAL
  // ==========================================

  artificialIntelligence: {
    provider: "Google Gemini",

    integrationImplemented: true,

    separateConsentRequired: true,

    versionedConsentImplemented: true,

    consentRevocationImplemented: true,

    consentMiddlewareImplemented: true,

    financialContextMinimizationImplemented: true,

    financialContextAnonymizationGuaranteed: false,

    educationalPurposeDefined: true,

    financialOperationsAuthorized: false,

    developmentSyntheticDataOnly: true,

    realPersonalDataAllowed: false,

    realFinancialDataAllowed: false,

    confidentialDataAllowed: false,

    providerTermsVerified: false,

    providerRetentionVerified: false,

    providerDataUsageVerified: false,

    providerContractVerified: false,

    ageEligibilityVerified: false,

    financialRegulatoryReviewCompleted: false,

    productionEnabled: false,

    productionFeatureFlagVerified: false,

    productionApproved: false,
  },

  // ==========================================
  // 8. CRIANÇAS E ADOLESCENTES
  // ==========================================

  ageProtection: {
    targetAudienceDefined: false,

    ageEligibilityPolicyDefined: false,

    bestInterestAssessmentCompleted: false,

    parentalAuthorizationRequirementsReviewed: false,

    ageVerificationImplemented: false,

    legalReviewCompleted: false,
  },

  // ==========================================
  // 9. RETENÇÃO E EXCLUSÃO
  // ==========================================

  retention: {
    accountDeletionImplemented: true,

    financialDataDeletionImplemented: true,

    cascadeDeletionImplemented: true,

    sessionExpirationImplemented: true,

    inactiveAccountPolicyDefined: false,

    backupRetentionVerified: false,

    logRetentionVerified: false,

    legalRetentionRequirementsVerified: false,

    externalProviderRetentionVerified: false,

    deletedAccountRestoreProcedureVerified: false,

    automaticRetentionEnforcementImplemented: false,

    retentionPolicyApproved: false,
  },

  // ==========================================
  // 10. PROVEDORES EXTERNOS
  // ==========================================

  externalProviders: {
    neon: {
      integrationStatus: "integrated",

      contractVerified: false,

      hostingRegionVerified: false,

      retentionVerified: false,

      approvedForProduction: false,
    },

    render: {
      integrationStatus: "planned",

      contractVerified: false,

      hostingRegionVerified: false,

      retentionVerified: false,

      approvedForProduction: false,
    },

    vercel: {
      integrationStatus: "planned",

      contractVerified: false,

      dataProcessingLocationsVerified: false,

      retentionVerified: false,

      approvedForProduction: false,
    },

    gemini: {
      integrationStatus: "integrated",

      contractVerified: false,

      processingLocationsVerified: false,

      retentionVerified: false,

      approvedForProduction: false,
    },
  },

  // ==========================================
  // 11. TRANSFERÊNCIA INTERNACIONAL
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

    privacyNoticeFinalized: false,

    approved: false,
  },

  // ==========================================
  // 12. RESPOSTA A INCIDENTES
  // ==========================================

  incidentResponse: {
    regulatoryReference:
      "Resolução CD/ANPD nº 15/2024",

    policyDocumented: true,

    responsibilitiesDefined: false,

    emergencyContactsDefined: false,

    monitoringConfigured: false,

    incidentRegistryImplemented: false,

    evidenceStorageVerified: false,

    notificationProcedureVerified: false,

    recoveryProcedureTested: false,

    incidentSimulationCompleted: false,

    approved: false,
  },

  // ==========================================
  // 13. TESTES INTEGRADOS
  // ==========================================

  validation: {
    frontendTypecheckVerified: false,

    frontendBuildVerified: false,

    backendTypecheckVerified: false,

    backendBuildVerified: false,

    authenticationVerified: false,

    accountIsolationVerified: false,

    termsAcceptanceVerified: false,

    aiConsentVerified: false,

    aiConsentRevocationVerified: false,

    accountExportVerified: false,

    accountDeletionVerified: false,

    cascadeDeletionVerified: false,

    restrictedAccountPrivacyRightsVerified: false,

    sessionIsolationVerified: false,

    productionAssistantDisabledVerified: false,

    sensitiveDataExposureReviewVerified: false,

    finalPrivacyReviewCompleted: false,
  },

  // ==========================================
  // 14. BLOQUEADORES DE PRODUÇÃO
  // ==========================================

  productionBlockers: [
    {
      id: "PRIVACY-001",

      description:
        "Definir responsável pelo tratamento e canal de privacidade.",

      resolved: false,
    },

    {
      id: "PRIVACY-002",

      description:
        "Finalizar e aprovar Política de Privacidade e Termos de Uso.",

      resolved: false,
    },

    {
      id: "PRIVACY-003",

      description:
        "Documentar finalidades e bases legais do tratamento.",

      resolved: false,
    },

    {
      id: "PRIVACY-004",

      description:
        "Estabelecer procedimentos de atendimento aos titulares.",

      resolved: false,
    },

    {
      id: "PRIVACY-005",

      description:
        "Validar contratos e condições dos provedores utilizados.",

      resolved: false,
    },

    {
      id: "PRIVACY-006",

      description:
        "Validar transferências internacionais aplicáveis.",

      resolved: false,
    },

    {
      id: "PRIVACY-007",

      description:
        "Definir retenção de dados, logs e backups.",

      resolved: false,
    },

    {
      id: "PRIVACY-008",

      description:
        "Validar procedimentos de resposta a incidentes.",

      resolved: false,
    },

    {
      id: "PRIVACY-009",

      description:
        "Definir público-alvo e requisitos de proteção por idade.",

      resolved: false,
    },

    {
      id: "PRIVACY-010",

      description:
        "Confirmar desativação do Assistente IA em produção.",

      resolved: false,
    },

    {
      id: "PRIVACY-011",

      description:
        "Concluir testes integrados de segurança e privacidade.",

      resolved: false,
    },

    {
      id: "PRIVACY-012",

      description:
        "Concluir revisão jurídica antes de admitir usuários reais.",

      resolved: false,
    },
  ],

  // ==========================================
  // 15. LIBERAÇÃO DO PROJETO
  // ==========================================

  productionReadiness: {
    localDevelopmentAllowed: true,

    syntheticDataTestingAllowed: true,

    isolatedStagingTestingAllowed: true,

    realUserDataAllowed: false,

    privacyDocumentationApproved: false,

    securityReviewCompleted: false,

    legalReviewCompleted: false,

    productionBlockersResolved: false,

    publicProductionApproved: false,

    artificialIntelligenceProductionApproved: false,
  },
} as const;
