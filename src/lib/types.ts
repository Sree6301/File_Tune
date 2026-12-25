export type User = { email: string; role: string; org: string };

export type Doc = {
  id: string;
  kb_id: string;
  name: string;
  status: "indexed" | "failed" | string;
  error: string;
  pii_redacted: number;
  created_at: string;
  assistants?: { id: string; name: string }[];
};

export type Assistant = {
  id: string;
  name: string;
  description: string;
  instructions: string;
  model: string;
  kb_id: string;
  language: string;
  style: string;
  tools: string;
  created_at: string;
};

export type Deploy = {
  id: string;
  assistant_id: string;
  api_key: string;
  status: string;
  calls: number;
  allowed_origins: string;
};

/** An assistant together with the files it reads and its live address, if any. */
export type AssistantView = Assistant & { files: Doc[]; live: Deploy | null; ready: number; failed: number };

export type Citation = { doc: string; quote: string };
export type TestResult = { ok: boolean; reply?: string; refused?: boolean; error?: string; citations?: Citation[] };
export type SuggestedQuestion = { q: string; label: string };

export type Question = {
  id: string;
  question: string;
  answer: string;
  status: "answered" | "no_answer" | "corrected" | "failed";
  corrected_answer: string;
  created_at: string;
  kb_id: string;
  assistant_id: string;
  assistant_name: string;
};
export type QuestionList = { questions: Question[]; month: { asked: number; answered: number; no_answer: number; failed: number } };

export type Usage = { period: string; used: number; limit: number; warning: string };
export type Correction = { id: string; question: string; approved_answer: string };

export type Layout = { kind: "pairs" | "chat" | "text"; question: string; answer: string };
export type Dataset = {
  id: string;
  name: string;
  row_count: number;
  status: string;
  created_at: string;
  duplicates_removed: number;
  pii_redacted: number;
  report?: { columns?: string[]; layout?: Partial<Layout>; incomplete_rows?: number };
};
export type DatasetPreview = { dataset: Dataset; preview_rows?: { instruction: string; input?: string; output: string }[] };

export type VaultEntry = { connected: boolean; username: string; can_chat?: boolean };
export type Vault = { huggingface: VaultEntry; kaggle: VaultEntry };

export type Model = { id: string; label: string; provider: string };
export type Provider = { provider: string; connected: boolean; default_model?: string; models: string[] };

export type Agent = { id: string; name: string; instructions: string; kb_id: string; model: string; tools: string };
export type AgentRun = { answer: string; latency_ms: number; steps: { tool: string; input: string; output: string }[] };

export type TrainingSample = { question: string; before: string; after: string; expected: string };
export type LocalReport = {
  test_loss_before: number | null;
  test_loss_after: number | null;
  test_rows: number;
  train_rows: number;
  epochs: number;
  seconds: number;
  samples: TrainingSample[];
};
export type BaseModel = { id: string; downloads: number; likes: number; params: number; license: string; gated: boolean; trainable: boolean; problem: string };
export type KaggleUsage = { connected: boolean; available: boolean; username?: string; used_hours?: number; total_hours?: number; left_hours?: number; resets_at?: string };
export type Method = "qlora" | "lora" | "dora" | "full";
export type Bits = "4bit" | "8bit" | "16bit";
export type Preset = "fast" | "balanced" | "quality";
export type Target = "kaggle" | "colab" | "computer";
export type RunStatus = "waiting" | "queued" | "running" | "collecting" | "done" | "failed" | "stopped";
export type RunRow = { id: string; name: string; base_model: string; target: Target | "local"; status: RunStatus; created_at: string; repo: string };
export type TrainPlan = {
  settings: { epochs: number; learning_rate: number; lora_rank: number; max_seq_len: number };
  estimate: { memory_gb: number; card_gb: number; fits: boolean; batch: number; effective_batch: number; hours: number };
  rows_used: number;
  rows_total: number;
  kaggle: Partial<KaggleUsage>;
  warnings: string[];
};
export type Run = Omit<RunRow, "target"> & {
  target: Target;
  dataset_id: string;
  error: string;
  kaggle_ref: string;
  note: string;
  settings: { method: Method; quantization: Bits; export: "merged" | "adapter"; epochs: number; learning_rate: number; lora_rank: number; max_seq_len: number; private: boolean; rows: number };
  live: { phase: string; step: number; steps: number; loss?: number; epoch: number; elapsed: number; seconds_left?: number; device?: string; points: [number, number][] } | null;
  report: { test_loss_before: number | null; test_loss_after: number | null; train_rows: number; test_rows: number; seconds: number; method_label: string; stopped_early: boolean; samples: TrainingSample[] } | null;
  hub: { repo: string; url: string; private: boolean; downloads: number; likes: number; license: string; base_model: string; files: { name: string; bytes: number }[] } | null;
  checks: { id: string; ok: boolean | null; label: string; detail: string }[];
};
export type Plan = { id: "free" | "plus" | "pro"; name: string; rupees: number; questions: number; assistants: number; agents: number; trainings: number; rows: number };
export type MyPlan = {
  plan: Plan;
  until: number;
  used: { questions: number; assistants: number; agents: number; trainings: number };
  payments: { payment_id: string; plan: string; amount: number; status: string; created_at: number }[];
  can_pay: boolean;
};
export type LocalRun = {
  id: string;
  name: string;
  status: string;
  phase: string;
  step?: number;
  steps?: number;
  seconds_left?: number | null;
  error?: string;
  base_model: string;
  dataset_id: string;
  report?: LocalReport;
  artifacts: { model_id?: string; ollama_name?: string; ollama_error?: string };
};

export type LocalPull = { model: string; state: "running" | "done" | "failed" | "cancelled"; done_mb?: number; total_mb?: number; step?: string; error?: string };
export type LocalTrainer = { ready: boolean; installing: boolean; error: string; last_line: string };
export type LocalStatus =
  | { local: false }
  | {
      local: true;
      cpu: string;
      cores: number;
      ram_total_gb: number;
      ram_free_gb: number;
      disk_free_gb: number;
      gpu: string;
      ollama: { installed: boolean; running: boolean; version: string; models: { name: string; gb: number; params: string }[] };
      suggested: { name: string; about: string; gb: number }[];
      trainer: LocalTrainer;
      trainable: { id: string; label: string; about: string; need_gb: number }[];
      pulls: LocalPull[];
    };
