
/**
 * FinanTech AI
 *
 * Política interna de resposta a incidentes
 * de segurança da informação.
 *
 * Referências:
 * - Lei nº 13.709/2018 (LGPD), art. 48.
 * - Resolução CD/ANPD nº 15/2024.
 *
 * Documento preliminar de governança.
 *
 * Esta configuração não implementa
 * monitoramento, notificações automáticas
 * ou mecanismos de contenção.
 */

export const INCIDENT_RESPONSE = {
  // ==========================================
  // 1. IDENTIFICAÇÃO DA POLÍTICA
  // ==========================================

  version: "1.0",

  status: "draft",

  lastReviewedAt: "2026-12-03",

  approvedAt: null,

  automaticEnforcementImplemented: false,

  // ==========================================
  // 2. RESPONSABILIDADES
  // ==========================================

  responsibilities: {
    controller: null,

    securityResponsible: null,

    privacyResponsible: null,

    incidentResponseResponsible: null,

    legalResponsible: null,

    emergencyContact: null,

    privacyContact: null,

    responsibilitiesDefined: false,

    emergencyAvailabilityVerified: false,
  },

  // ==========================================
  // 3. ESCOPO
  // ==========================================

  scope: {
    frontend: true,

    backend: true,

    database: true,

    authentication: true,

    financialData: true,

    artificialIntelligence: true,

    externalProviders: true,

    sourceCode: true,

    credentials: true,

    backups: true,

    deploymentInfrastructure: true,
  },

  // ==========================================
  // 4. CLASSIFICAÇÃO DE GRAVIDADE
  // ==========================================

  severity: {
    critical: {
      priority: "immediate",

      examples: [
        "Exposição de dados pessoais ou financeiros",
        "Comprometimento do banco de dados",
        "Exposição de credenciais privilegiadas",
        "Acesso indevido em larga escala",
        "Falha grave de isolamento entre usuários",
      ],
    },

    high: {
      priority: "urgent",

      examples: [
        "Acesso não autorizado suspeito",
        "Envio indevido de dados a provedores",
        "Falha de autorização com impacto potencial",
        "Comprometimento de conta individual",
        "Alteração não autorizada de dados",
      ],
    },

    medium: {
      priority: "prioritized",

      examples: [
        "Tentativas suspeitas de autenticação",
        "Indisponibilidade parcial",
        "Comportamento anormal da API",
        "Falhas recorrentes de segurança",
      ],
    },

    low: {
      priority: "monitoring",

      examples: [
        "Erros técnicos sem impacto identificado",
        "Eventos isolados sem exposição confirmada",
      ],
    },
  },

  // ==========================================
  // 5. IDENTIFICAÇÃO E MONITORAMENTO
  // ==========================================

  detection: {
    automatedMonitoringImplemented: false,

    automatedAlertsImplemented: false,

    centralizedLoggingImplemented: false,

    securityEventMonitoringImplemented: false,

    providerAlertsConfigured: false,

    vulnerabilityReportingChannelDefined: false,

    manualReportingProcedureVerified: false,

    monitoredEvents: [
      "Falhas de autenticação",
      "Acessos não autorizados",
      "Erros de autorização",
      "Requisições anormais",
      "Exposição de credenciais",
      "Falhas de isolamento de dados",
      "Alterações inesperadas no banco",
      "Indisponibilidade dos serviços",
      "Processamento indevido por IA",
    ],
  },

  // ==========================================
  // 6. CONTENÇÃO
  // ==========================================

  containment: {
    immediateAssessmentRequired: true,

    preserveEvidenceRequired: true,

    restrictAffectedAccessRequired: true,

    compromisedCredentialRotationRequired: true,

    isolateAffectedServicesWhenNecessary: true,

    disableAssistantWhenNecessary: true,

    verifyDatabaseAccessRequired: true,

    reviewDeploymentConfigurationRequired: true,

    containmentProcedureTested: false,

    assistantDisableProcedureTested: false,

    credentialRotationProcedureTested: false,

    globalSessionInvalidationProcedureTested: false,
  },

  // ==========================================
  // 7. INVESTIGAÇÃO
  // ==========================================

  investigation: {
    identifyRootCauseRequired: true,

    identifyAffectedSystemsRequired: true,

    identifyAffectedDataRequired: true,

    identifyAffectedUsersRequired: true,

    determineExposurePeriodRequired: true,

    assessConfidentialityImpactRequired: true,

    assessIntegrityImpactRequired: true,

    assessAvailabilityImpactRequired: true,

    assessRiskToDataSubjectsRequired: true,

    reviewExternalProvidersRequired: true,

    investigationProcedureVerified: false,
  },

  // ==========================================
  // 8. PRESERVAÇÃO DE EVIDÊNCIAS
  // ==========================================

  evidence: {
    restrictedAccessRequired: true,

    encryptionRequired: true,

    integrityProtectionRequired: true,

    accessHistoryRequired: true,

    dataMinimizationRequired: true,

    unnecessaryPersonalDataProhibited: true,

    plaintextPasswordStorageProhibited: true,

    plaintextTokenStorageProhibited: true,

    apiKeyStorageInReportsProhibited: true,

    publicRepositoryStorageProhibited: true,

    secureStorageLocation: null,

    evidenceRetentionPolicyVerified: false,

    secureStorageVerified: false,

    chainOfCustodyProcedureVerified: false,
  },

  // ==========================================
  // 9. COMUNICAÇÃO DE INCIDENTES
  // ==========================================

  notification: {
    regulatoryReference:
      "Resolução CD/ANPD nº 15/2024",

    legalReference:
      "Lei nº 13.709/2018, art. 48",

    authority: "ANPD",

    authorityCommunicationUrl:
      "https://www.gov.br/anpd/pt-br/canais_atendimento/agente-de-tratamento/comunicado-de-incidente-de-seguranca-cis",

    notificationCriteria: {
      confirmedIncidentRequired: true,

      personalDataAffectedRequired: true,

      relevantRiskOrDamageRequired: true,

      individualRiskAssessmentRequired: true,
    },

    deadlines: {
      authorityGeneralBusinessDays: 3,

      dataSubjectsGeneralBusinessDays: 3,

      startsWhenControllerKnowsPersonalDataAffected:
        true,

      specificLegalDeadlinesMustBeReviewed: true,

      differentiatedDeadlineAssumed: false,

      automaticDeadlineCalculationImplemented: false,
    },

    communication: {
      preliminaryNotificationWhenApplicable: true,

      complementaryNotificationWhenApplicable: true,

      clearLanguageRequired: true,

      directCommunicationWhenPossible: true,

      documentNotificationDecisionRequired: true,

      documentDelayReasonsRequired: true,

      documentNonNotificationReasonsRequired: true,

      notificationEvidenceRequired: true,

      authorityNotificationProcedureVerified: false,

      dataSubjectNotificationProcedureVerified: false,

      communicationTemplatesApproved: false,
    },
  },

  // ==========================================
  // 10. REGISTRO DOS INCIDENTES
  // ==========================================

  incidentRecords: {
    personalDataIncidentRegistrationRequired: true,

    includeNonNotifiedPersonalDataIncidents: true,

    minimumRetentionYears: 5,

    retentionStartsAtRegistration: true,

    additionalLegalRetentionReviewRequired: true,

    restrictedAccessRequired: true,

    secureDeletionAfterRetentionRequired: true,

    automaticRetentionImplemented: false,

    incidentRegistryImplemented: false,

    storageLocation: null,

    requiredFields: [
      "Identificador do incidente",
      "Data de identificação",
      "Data de conhecimento do impacto em dados pessoais",
      "Data de registro",
      "Descrição do incidente",
      "Classificação de gravidade",
      "Sistemas afetados",
      "Categorias de dados afetados",
      "Quantidade de titulares afetados",
      "Avaliação dos riscos",
      "Possíveis danos aos titulares",
      "Medidas de contenção",
      "Medidas de correção e mitigação",
      "Decisão sobre comunicação",
      "Justificativa da ausência de comunicação",
      "Forma e conteúdo das comunicações",
      "Responsáveis pelas ações",
      "Resultado da investigação",
      "Data de encerramento",
    ],
  },

  // ==========================================
  // 11. PROVEDORES EXTERNOS
  // ==========================================

  externalProviders: {
    neon: {
      incidentContactVerified: false,

      notificationTermsVerified: false,

      recoveryProcedureVerified: false,
    },

    render: {
      incidentContactVerified: false,

      notificationTermsVerified: false,

      recoveryProcedureVerified: false,
    },

    vercel: {
      incidentContactVerified: false,

      notificationTermsVerified: false,

      recoveryProcedureVerified: false,
    },

    gemini: {
      incidentContactVerified: false,

      notificationTermsVerified: false,

      dataExposureProcedureVerified: false,

      serviceDisableProcedureVerified: false,
    },
  },

  // ==========================================
  // 12. RECUPERAÇÃO
  // ==========================================

  recovery: {
    rootCauseCorrectionRequired: true,

    vulnerabilityCorrectionRequired: true,

    affectedCredentialRotationRequired: true,

    accessControlReviewRequired: true,

    dataIntegrityVerificationRequired: true,

    backupValidationRequired: true,

    deletedAccountRestoreReviewRequired: true,

    functionalTestsRequired: true,

    securityTestsRequired: true,

    controlledServiceRestorationRequired: true,

    postRecoveryMonitoringRequired: true,

    recoveryTimeObjectiveHours: null,

    recoveryPointObjectiveHours: null,

    backupRestoreTested: false,

    recoveryProcedureTested: false,
  },

  // ==========================================
  // 13. ENCERRAMENTO E PREVENÇÃO
  // ==========================================

  closure: {
    finalReportRequired: true,

    rootCauseDocumentationRequired: true,

    correctiveActionsRequired: true,

    preventiveActionsRequired: true,

    residualRiskAssessmentRequired: true,

    lessonsLearnedRequired: true,

    policyReviewRequired: true,

    responsibleApprovalRequired: true,
  },

  // ==========================================
  // 14. SIMULAÇÕES E TREINAMENTO
  // ==========================================

  testing: {
    syntheticDataOnly: true,

    tabletopExerciseRequired: true,

    credentialExposureScenarioTested: false,

    unauthorizedAccessScenarioTested: false,

    crossAccountExposureScenarioTested: false,

    databaseRecoveryScenarioTested: false,

    aiDataExposureScenarioTested: false,

    notificationProcedureTested: false,

    lastExerciseAt: null,

    nextExerciseAt: null,
  },

  // ==========================================
  // 15. LIBERAÇÃO PARA PRODUÇÃO
  // ==========================================

  productionReadiness: {
    responsibilitiesDefined: false,

    emergencyContactsDefined: false,

    monitoringConfigured: false,

    incidentRegistryAvailable: false,

    evidenceStorageAvailable: false,

    notificationProcedureApproved: false,

    providerContactsVerified: false,

    recoveryProcedureTested: false,

    incidentSimulationCompleted: false,

    legalReviewCompleted: false,

    productionApproved: false,
  },
} as const;
