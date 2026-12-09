# Budget engine

The demo uses integer cents and evaluates affordability before dispatch. The budget-limit scenario is a bounded reproducible exercise. Monetary amounts represent simulated usage and stay within the execution context.

For cross-execution spending authority, reserve worst-case estimated cost before dispatch and settle accounted cost at completion. Use atomic reserve and reconciliation by request ID to prevent concurrent overspend and double settlement.

```mermaid
stateDiagram-v2
  [*] --> Estimated
  Estimated --> Rejected: Insufficient available budget
  Estimated --> Reserved: Atomic reservation
  Reserved --> Settled: Confirmed usage
  Reserved --> Released: Confirmed no usage
  Reserved --> Reconcile: Uncertain or expired
```
