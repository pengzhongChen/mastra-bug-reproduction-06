import { createWorkflow, createStep } from '@mastra/core/workflows';
import { z } from 'zod';

const ioSchema = z.object({ n: z.number() });

/** Every step invocation, in call order, so a repeated side effect is visible. */
export const calls: string[] = [];

let releaseCharge!: () => void;
/** Holds the charge step in flight so the second workflow can start while it runs. */
export const chargeGate = new Promise<void>(resolve => {
  releaseCharge = resolve;
});
export const releaseChargeStep = () => releaseCharge();

let chargeStarted!: () => void;
export const chargeHasStarted = new Promise<void>(resolve => {
  chargeStarted = resolve;
});

const charge = createStep({
  id: 'charge',
  inputSchema: ioSchema,
  outputSchema: z.object({ tag: z.string() }),
  execute: async () => {
    calls.push('CHARGE');
    chargeStarted();
    await chargeGate;
    return { tag: 'charge' };
  },
});

const notify = createStep({
  id: 'notify',
  inputSchema: ioSchema,
  outputSchema: z.object({ tag: z.string() }),
  execute: async () => {
    calls.push('notify');
    return { tag: 'notify' };
  },
});

export const chargeWorkflow = createWorkflow({
  id: 'wf-charge',
  inputSchema: ioSchema,
  outputSchema: z.any(),
})
  .then(charge)
  .commit();

export const notifyWorkflow = createWorkflow({
  id: 'wf-notify',
  inputSchema: ioSchema,
  outputSchema: z.any(),
})
  .then(notify)
  .commit();
