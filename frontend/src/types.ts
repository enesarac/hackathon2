export type QualityPreference = 'low' | 'medium' | 'high';

export interface EstimateRequest {
  prompt: string;
  max_budget_usd: number;
  quality_preference: QualityPreference;
}

export interface ModelRecommendation {
  model_id: string;
  model_name: string;
  provider: string;
  quality_score: number;
  estimated_input_tokens: number;
  estimated_output_tokens: number;
  estimated_cost_usd: number;
  reasoning: string;
  confidence_score: number;
  selection_method: string;
}

export interface AlternativeModel {
  model_id: string;
  model_name: string;
  provider: string;
  quality_score: number;
  estimated_cost_usd: number;
  within_budget: boolean;
}

export interface EstimateResponse {
  success: boolean;
  recommendation: ModelRecommendation;
  alternatives: AlternativeModel[];
  message: string;
}

export interface ExecuteRequest {
  prompt: string;
  model_id: string;
  system_prompt?: string;
}

export interface ExecuteResponse {
  success: boolean;
  model_id: string;
  response: string;
  input_tokens: number;
  output_tokens: number;
  actual_cost_usd: number;
  message: string;
}

export interface ModelInfo {
  id: string;
  name: string;
  provider: string;
  input_price_per_1m: number;
  output_price_per_1m: number;
  quality_score: number;
  context_window: number;
  description: string;
}

export type AppState = 'idle' | 'estimating' | 'awaiting_confirmation' | 'executing' | 'completed' | 'error';

// ==================== Kurumsal Çözüm - GPU Latency Prediction ====================

export type GPUModelType = 'L40S' | 'RTX4090';

export interface PredictLatencyRequest {
  prompt_tokens: number;
  gpu_model: GPUModelType;
  output_tokens?: number; // default: 512
  concurrency?: number;   // default: 1
}

export interface PredictLatencyResponse {
  success: boolean;
  gpu_model: string;
  prompt_tokens: number;
  output_tokens: number;
  concurrency: number;
  predicted_latency_ms: number;
  predicted_latency_seconds: number;
  message: string;
}

export interface GPUModelInfo {
  id: GPUModelType;
  name: string;
  description: string;
}

export type TabType = 'individual' | 'enterprise';

// ==================== Token Counting ====================

export interface CountTokensRequest {
  text: string;
}

export interface CountTokensResponse {
  success: boolean;
  text_length: number;
  token_count: number;
  tokenizer: string;
  message: string;
}

export type TokenInputMode = 'prompt' | 'manual';
