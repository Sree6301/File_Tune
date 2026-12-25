export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://kaveriai.in").replace(/\/+$/, "");
export const OPERATOR = "Kaveri AI Tech";
export const REGISTRATION = "UDYAM-AP-24-0070682";

export const EMAIL = {
  support: "support@kaveriai.in",
  privacy: "privacy@kaveriai.in",
  grievance: "grievance@kaveriai.in",
  security: "security@kaveriai.in",
} as const;

export const MAX_FILE_BYTES = 4 * 1024 * 1024;
export const FILE_TYPES = ".pdf,.docx,.xlsx,.xls,.csv,.tsv,.txt,.md,.json,.jsonl";
export const REFUSAL = "I couldn't find this in your approved documents.";
