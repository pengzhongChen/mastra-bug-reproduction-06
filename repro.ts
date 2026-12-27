import { mastra } from './src/mastra';
import {
  calls,
  chargeHasStarted,
  chargeWorkflow,
  notifyWorkflow,
  releaseChargeStep,
} from './src/mastra/workflows/shared-run-id';

/**
 * Two different workflows are started with the same caller-supplied runId while
 * the first one is still executing. Nothing rejects the collision.
 */
const SHARED_RUN_ID = process.env.SHARED_RUN_ID ?? 'order-123';

const runA = await chargeWorkflow.createRun({ runId: SHARED_RUN_ID });
const startedA = runA.start({ inputData: { n: 1 } });

await chargeHasStarted;

const runB = await notifyWorkflow.createRun({ runId: SHARED_RUN_ID });
const resultB = await runB.start({ inputData: { n: 2 } });

releaseChargeStep();

let errorA: any = null;
try {
  await startedA;
} catch (error) {
  errorA = error;
}

const store = (await mastra.getStorage()!.getStore('workflows')) as any;
const snapshotA = await store.loadWorkflowSnapshot({ workflowName: 'wf-charge', runId: SHARED_RUN_ID });
const ownership = await store.getRunOwnership({ runId: SHARED_RUN_ID });

console.log('core version          =', (await import('@mastra/core/package.json', { with: { type: 'json' } })).default.version);
console.log('second workflow start =', resultB.status);
console.log('first workflow start  =', errorA ? `threw ${errorA.id}` : 'ok');
console.log('first workflow error  =', errorA?.message);
console.log('first snapshot status =', snapshotA?.status);
console.log('ownership owner       =', ownership?.ownerId);
console.log('calls                 =', JSON.stringify(calls));

console.log('');
console.log('--- restarting the run the first workflow left behind ---');

const restarted = await chargeWorkflow.createRun({ runId: SHARED_RUN_ID });
const restartResult = await restarted.restart();

console.log('restart status        =', restartResult.status);
console.log('CHARGE executions     =', calls.filter(call => call === 'CHARGE').length);
console.log('calls                 =', JSON.stringify(calls));

process.exit(0);
