# Resilience

Synthetic provider failures exercise a fallback path and breaker decisions. State used during a bounded demo exercise is short-lived. Production deployments must decide whether failure observations are worker-local or coordinated across horizontally scaled workers.

```mermaid
stateDiagram-v2
  [*] --> Closed
  Closed --> Open: Failure threshold
  Open --> HalfOpen: Cooldown elapsed
  HalfOpen --> Closed: Successful probe
  HalfOpen --> Open: Failed probe
```

An approval is bound to its session and agent, consumed before dispatch, and rejected if unavailable or replayed.

```mermaid
stateDiagram-v2
  [*] --> Pending
  Pending --> Consumed: Valid decision
  Pending --> Expired: Timeout or loss of instance
  Consumed --> Approved: Execute allowed operation
  Consumed --> Rejected: Reviewer rejects
```
