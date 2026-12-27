import { Mastra } from '@mastra/core/mastra';
import { InMemoryStore } from '@mastra/core/storage';
import { chargeWorkflow, notifyWorkflow } from './workflows/shared-run-id';

export const mastra = new Mastra({
  workflows: { 'wf-charge': chargeWorkflow, 'wf-notify': notifyWorkflow },
  storage: new InMemoryStore(),
  logger: false,
});
