import type { EstimateRequest, EstimateResponse, ExecuteRequest, ExecuteResponse, ModelInfo } from './types';

const API_BASE = 'http://localhost:8000';

export async function fetchModels(): Promise<ModelInfo[]> {
  const response = await fetch(`${API_BASE}/models`);
  if (!response.ok) {
    throw new Error('Failed to fetch models');
  }
  const data = await response.json();
  return data.models;
}

export async function estimateRequest(request: EstimateRequest): Promise<EstimateResponse> {
  const response = await fetch(`${API_BASE}/estimate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
    throw new Error(error.detail || 'Failed to get estimate');
  }
  
  return response.json();
}

export async function executeRequest(request: ExecuteRequest): Promise<ExecuteResponse> {
  const response = await fetch(`${API_BASE}/execute`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
    throw new Error(error.detail || 'Failed to execute request');
  }
  
  return response.json();
}

export async function checkHealth(): Promise<{
  status: string;
  configured_providers: Record<string, boolean>;
}> {
  const response = await fetch(`${API_BASE}/health`);
  if (!response.ok) {
    throw new Error('Backend not available');
  }
  return response.json();
}

// ==================== Kurumsal Çözüm - GPU Latency Prediction ====================

import type { PredictLatencyRequest, PredictLatencyResponse, GPUModelInfo } from './types';

export async function fetchGPUModels(): Promise<GPUModelInfo[]> {
  const response = await fetch(`${API_BASE}/gpu-models`);
  if (!response.ok) {
    throw new Error('Failed to fetch GPU models');
  }
  const data = await response.json();
  return data.gpu_models;
}

export async function predictLatency(request: PredictLatencyRequest): Promise<PredictLatencyResponse> {
  const response = await fetch(`${API_BASE}/predict-latency`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
    throw new Error(error.detail || 'Failed to predict latency');
  }
  
  return response.json();
}

// ==================== Token Counting ====================

import type { CountTokensRequest, CountTokensResponse } from './types';

export async function countTokens(request: CountTokensRequest): Promise<CountTokensResponse> {
  const response = await fetch(`${API_BASE}/count-tokens`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
    throw new Error(error.detail || 'Failed to count tokens');
  }
  
  return response.json();
}
