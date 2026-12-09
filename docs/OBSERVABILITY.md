# Observability

Scenario results contain a generated ID and ordered stages with messages and elapsed times. Application decisions, provider routing and actual tool work can be inspected from the returned execution. The interface can aggregate the visitor's current runs. Durable distributed collection requires an exporter, trace context propagation across service boundaries, tenant retention policy and an audit sink.

```mermaid
flowchart LR
  A[Scenario ID] --> B[Policy evidence]
  B --> C[Budget decision]
  C --> D[Tool or provider attempt]
  D --> E[Result and cost]
```

Use bounded dimensions such as status, tool family and provider alias for metrics. Put trace IDs in logs and traces, and keep raw payloads and secret values out of exported data.
