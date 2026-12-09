# Data model

The current implementation uses seeded agent and tool metadata, process-local approval records and per-execution results. These relationships describe a proposed durable relational implementation.

```mermaid
erDiagram
  TENANT ||--o{ AGENT : owns
  AGENT ||--o{ EXECUTION : initiates
  EXECUTION ||--o{ TRACE_EVENT : records
  EXECUTION ||--o| APPROVAL : requests
  EXECUTION ||--o| RESERVATION : accounts
  MCP_SERVER ||--o{ TOOL : exposes
  TOOL ||--o{ EXECUTION : targets
```

Persist tenant keys on authorization and accounting tables. Use a unique decision or idempotency key, store the approved action hash and reviewer identity, and enforce append-only audit events separately from mutable work state.
