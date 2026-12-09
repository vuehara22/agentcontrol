# System design

The registry and policy logic form the control plane. The execution service and MCP sandbox form the data plane. The Next.js API is the synchronous ingress for demo scenarios. It selects a predefined tool or provider scenario and emits application outcomes with a trace. Opening an approval creates a separate decision lifecycle. Approved synthetic operations pass through governance again under the bound agent and scenario.

For a production topology, put long-running executions behind a bounded queue. Execution workers should persist transitions, respect cancellation and deadlines, and use connector-specific idempotency keys. Retry only work with known safe semantics. Use leases, dead-letter handling and backpressure as connector saturation approaches. Keep process-local breaker state scoped to a single provider instance or use an explicitly coordinated shared policy when failover requires it.

Atomic multi-tenant reservations require a serializable transaction or conditional debit in durable storage. Calculate remaining budget against both committed and reserved amounts. Add an expiry and reconciliation process to recover abandoned reservations. Use tenant and agent identity derived from upstream authentication to key rate limiting and quota accounting.

## Proposed production topology

```mermaid
flowchart LR
  A[External agent] --> I[Authenticated ingress]
  I --> S[(Tenant state)]
  I --> Q[Bounded work queue]
  Q --> W[Persistent workers]
  W --> M[Approved MCP transports]
  W --> P[Approved providers]
  W --> S
  I --> O[Telemetry pipeline]
  W --> O
```

Partition access by tenant, separate administrative and execution scopes, and limit application data in telemetry. Set retention and recovery targets, then test backup restoration and reconcile execution and spend records after recovery.
