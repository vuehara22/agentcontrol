# LLM gateway

Synthetic provider adapters allow controlled faults and fallback without API credentials or an external dependency. Fault scenarios record which provider rejected the attempt and which handled the fallback.

```mermaid
sequenceDiagram
  participant C as Gateway
  participant P as Primary
  participant F as Fallback
  C->>P: Complete synthetic task
  P-->>C: Controlled timeout
  C->>F: Retry via eligible fallback
  F-->>C: Result
```

For external adapters, enforce model allowlists, normalize transient and permanent errors, cap end-to-end time and retries, and record provider usage against the same execution. Keep provider credentials server-side.
