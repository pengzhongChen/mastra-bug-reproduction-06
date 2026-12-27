# Two workflows started with the same `runId` make one run lose its writes and re-run its side effects

`npm install && npm run repro`

No API keys, LLM provider, database or Docker services are needed; the reproduction uses `InMemoryStore`.

## What it does

1. `wf-charge` is started with the caller-supplied `runId` `order-123`. Its `charge` step records a
   side effect and then parks until the reproduction releases it.
2. While `wf-charge` is still in flight, `wf-notify` — a different workflow — is started with the
   **same** `runId`.
3. `wf-notify` completes. `wf-charge` is released and its own `start()` rejects with
   `STORAGE_RUN_FENCE_CONFLICT`.
4. The reproduction restarts the run `wf-charge` left behind.

## Expected output

```
core version          = 1.91.0
second workflow start = success
first workflow start  = threw STORAGE_RUN_FENCE_CONFLICT
first workflow error  = Rejected persistWorkflowSnapshot for run order-123: generation ... is no longer the run's current claim.
first snapshot status = running
calls                 = ["CHARGE","notify"]

--- restarting the run the first workflow left behind ---
restart status        = success
CHARGE executions     = 2
calls                 = ["CHARGE","notify","CHARGE"]
```

## Why it is a bug

- Run snapshots are stored per `(workflowName, runId)`, so the two workflows keep separate snapshots.
- Run ownership is stored per `runId` alone (`mastra_workflow_run_owners` has `runId` as its only
  primary-key column), so the second workflow takes the first workflow's ownership lease.
- The first workflow's next write is refused as if another process had taken its run over. Its
  snapshot stays `running` with no owner.
- A restart of that run re-executes the `charge` step, so the side effect happens twice.
