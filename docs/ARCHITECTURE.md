# Architecture

```mermaid
flowchart LR
  Browser --> API[Next.js API]
  SDK[Demo SDK] --> API
  API --> Registry[Agent and tool registry]
  API --> Approval[Session-bound approvals]
  API --> Control[Execution and policy]
  Control --> Budget[Budget evaluation]
  Control --> MCP[In-process MCP client and server]
  Control --> Providers[Synthetic provider adapters]
  Control --> Trace[Request trace]
  Trace --> API
```

The browser renders scenario responses. The backend decides policy, budget and approval outcomes. The configured MCP server exposes only synthetic tools. The demo provider adapters simulate failure conditions without a service account.

The registry is seeded in code. Approval state lives within one process, while execution results are returned to the caller. See [system design](SYSTEM_DESIGN.md) for production storage and worker topology.
