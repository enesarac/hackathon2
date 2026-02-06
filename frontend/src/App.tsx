import { useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Header,
  InputForm,
  RecommendationCard,
  ResultDisplay,
  ErrorMessage,
  BackgroundEffects,
  TabNavigation,
  EnterpriseForm,
  LatencyResult,
} from './components';
import { estimateRequest, executeRequest, predictLatency } from './api';
import type {
  AppState,
  EstimateRequest,
  EstimateResponse,
  ExecuteResponse,
  TabType,
  PredictLatencyRequest,
  PredictLatencyResponse,
} from './types';

function App() {
  // Tab state
  const [activeTab, setActiveTab] = useState<TabType>('individual');
  
  // Individual solution state
  const [appState, setAppState] = useState<AppState>('idle');
  const [currentPrompt, setCurrentPrompt] = useState('');
  const [estimate, setEstimate] = useState<EstimateResponse | null>(null);
  const [result, setResult] = useState<ExecuteResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null);
  
  // Enterprise solution state
  const [enterpriseState, setEnterpriseState] = useState<'idle' | 'loading' | 'completed' | 'error'>('idle');
  const [latencyResult, setLatencyResult] = useState<PredictLatencyResponse | null>(null);
  const [enterpriseError, setEnterpriseError] = useState<string | null>(null);

  const handleEstimate = useCallback(async (request: EstimateRequest) => {
    setAppState('estimating');
    setError(null);
    setCurrentPrompt(request.prompt);

    try {
      const response = await estimateRequest(request);
      setEstimate(response);
      setSelectedModelId(response.recommendation.model_id);
      setAppState('awaiting_confirmation');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get estimate');
      setAppState('error');
    }
  }, []);

  const handleConfirm = useCallback(async () => {
    if (!estimate || !selectedModelId) return;

    setAppState('executing');
    setError(null);

    try {
      const response = await executeRequest({
        prompt: currentPrompt,
        model_id: selectedModelId,
      });
      setResult(response);
      setAppState('completed');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to execute request');
      setAppState('error');
    }
  }, [estimate, selectedModelId, currentPrompt]);

  const handleCancel = useCallback(() => {
    setAppState('idle');
    setEstimate(null);
    setSelectedModelId(null);
  }, []);

  const handleReset = useCallback(() => {
    setAppState('idle');
    setEstimate(null);
    setResult(null);
    setError(null);
    setCurrentPrompt('');
    setSelectedModelId(null);
  }, []);

  const handleSelectAlternative = useCallback((modelId: string) => {
    setSelectedModelId(modelId);
    if (estimate) {
      // Update the recommendation to show the selected alternative
      const alt = estimate.alternatives.find(a => a.model_id === modelId);
      if (alt) {
        setEstimate({
          ...estimate,
          recommendation: {
            ...estimate.recommendation,
            model_id: alt.model_id,
            model_name: alt.model_name,
            provider: alt.provider,
            quality_score: alt.quality_score,
            estimated_cost_usd: alt.estimated_cost_usd,
            reasoning: `User selected alternative model: ${alt.model_name}`,
          },
        });
      }
    }
  }, [estimate]);

  // Enterprise solution handlers
  const handlePredictLatency = useCallback(async (request: PredictLatencyRequest) => {
    setEnterpriseState('loading');
    setEnterpriseError(null);

    try {
      const response = await predictLatency(request);
      setLatencyResult(response);
      setEnterpriseState('completed');
    } catch (err) {
      setEnterpriseError(err instanceof Error ? err.message : 'Latency tahmini başarısız');
      setEnterpriseState('error');
    }
  }, []);

  const handleEnterpriseReset = useCallback(() => {
    setEnterpriseState('idle');
    setLatencyResult(null);
    setEnterpriseError(null);
  }, []);

  return (
    <div className="min-h-screen relative">
      <BackgroundEffects />
      
      <div className="relative z-10 container mx-auto px-4 py-8 max-w-3xl">
        <Header activeTab={activeTab} />

        {/* Tab Navigation */}
        <div className="mt-8">
          <TabNavigation activeTab={activeTab} onTabChange={setActiveTab} />
        </div>

        <main className="space-y-8">
          <AnimatePresence mode="wait">
            {/* ==================== INDIVIDUAL SOLUTION TAB ==================== */}
            {activeTab === 'individual' && (
              <motion.div
                key="individual-tab"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.3 }}
              >
                <AnimatePresence mode="wait">
                  {/* Input Form - Always show when idle or estimating */}
                  {(appState === 'idle' || appState === 'estimating') && (
                    <motion.div
                      key="input-form"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                    >
                      <InputForm
                        onSubmit={handleEstimate}
                        isLoading={appState === 'estimating'}
                      />
                    </motion.div>
                  )}

                  {/* Recommendation Card */}
                  {(appState === 'awaiting_confirmation' || appState === 'executing') && estimate && (
                    <motion.div
                      key="recommendation"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                    >
                      <RecommendationCard
                        recommendation={estimate.recommendation}
                        alternatives={estimate.alternatives}
                        onConfirm={handleConfirm}
                        onCancel={handleCancel}
                        onSelectAlternative={handleSelectAlternative}
                        isLoading={appState === 'executing'}
                      />
                    </motion.div>
                  )}

                  {/* Result Display */}
                  {appState === 'completed' && result && (
                    <motion.div
                      key="result"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                    >
                      <ResultDisplay result={result} onReset={handleReset} />
                    </motion.div>
                  )}

                  {/* Error Message */}
                  {appState === 'error' && error && (
                    <motion.div
                      key="error"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                    >
                      <ErrorMessage message={error} onRetry={handleReset} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}

            {/* ==================== ENTERPRISE SOLUTION TAB ==================== */}
            {activeTab === 'enterprise' && (
              <motion.div
                key="enterprise-tab"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
              >
                <AnimatePresence mode="wait">
                  {/* Enterprise Form */}
                  {(enterpriseState === 'idle' || enterpriseState === 'loading') && (
                    <motion.div
                      key="enterprise-form"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                    >
                      <EnterpriseForm
                        onSubmit={handlePredictLatency}
                        isLoading={enterpriseState === 'loading'}
                      />
                    </motion.div>
                  )}

                  {/* Latency Result */}
                  {enterpriseState === 'completed' && latencyResult && (
                    <motion.div
                      key="latency-result"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                    >
                      <LatencyResult result={latencyResult} onReset={handleEnterpriseReset} />
                    </motion.div>
                  )}

                  {/* Enterprise Error */}
                  {enterpriseState === 'error' && enterpriseError && (
                    <motion.div
                      key="enterprise-error"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                    >
                      <ErrorMessage message={enterpriseError} onRetry={handleEnterpriseReset} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Footer */}
        <footer className="mt-16 text-center text-surface-500 text-sm">
          {activeTab === 'individual' ? (
            <>
              <p>
                OptiMind, bütçeniz ve kalite tercihlerinize göre akıllıca en uygun LLM'i seçer.
              </p>
              <p className="mt-2">
                Desteklenen: OpenAI GPT • Google Gemini • xAI Grok
              </p>
            </>
          ) : (
            <>
              <p>
                OptiMind, ML modeli ile GPU üzerinde inference süresini tahmin eder.
              </p>
              <p className="mt-2">
                Desteklenen GPU'lar: NVIDIA L40S • NVIDIA RTX 4090
              </p>
            </>
          )}
        </footer>
      </div>
    </div>
  );
}

export default App;
