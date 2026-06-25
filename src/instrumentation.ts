export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { server } = await import('./mocks/server');
    server.listen({ onUnhandledRequest: 'bypass' });
    console.info('🛡️ MSW is intercepting external LLM requests on the server...');

    // Boot evaluation background worker loop
    const { startEvaluationWorker } = await import('./lib/eval/orchestrator');
    startEvaluationWorker().catch((err) => {
      console.error('Failed to start evaluation background worker:', err);
    });
  }
}
