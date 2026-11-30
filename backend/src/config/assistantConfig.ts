
export const ASSISTANT_CONFIG = {
  timeoutMs: 30_000,
  maxOutputTokens: 700,
  temperature: 0.4,
  maxMessageLength: 1000,
  maxHistoryMessages: 10,
  maxHistoryMessageLength: 8000,
  requestsPerMinute: 5,
  requestsPerDay: 30,
} as const;
