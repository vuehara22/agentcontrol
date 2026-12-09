# Policy engine

The scenario engine looks up the selected synthetic agent and determines the scenario operation server-side. Policy intersects the assigned tools and the operation risk. Unknown inputs fail closed. Tool execution requires a policy allow and any required approval, plus budget availability. The response reports the decision reason and records the stages in which work occurred.

```mermaid
sequenceDiagram
  participant R as API route
  participant P as Policy
  participant G as Execution
  R->>P: Evaluate agent and selected operation
  P-->>R: Allow, deny or require review
  alt Authorized and approved when needed
    R->>G: Enforce budget and execute
  else Denied or waiting
    R-->>R: Return decision evidence
  end
```

The browser's selected identity is a sandbox input. Derive the initiating identity and reviewer identity from trusted authentication in production.
