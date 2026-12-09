# MCP gateway

The gateway uses the official MCP TypeScript SDK over two linked in-memory transport endpoints. This allows the same client and server protocol flow in local Node and a Vercel request. The synthetic application registry controls the tool names available to the scenario engine. Connecting an arbitrary URL or subprocess is outside the public demo interface.

```mermaid
sequenceDiagram
  participant S as Scenario engine
  participant C as MCP client
  participant M as Synthetic MCP server
  S->>C: Invoke permitted tool
  C->>M: Initialize transport
  C->>M: tools/call with validated input
  M-->>C: Synthetic structured result
  C-->>S: Tool result
  C->>M: Close connection
```

In a persistent deployment, approve server identities and transports in configuration. For Streamable HTTP, authenticate connections, enforce the intended origin and validate target network policy at connection time. Give stdio processes narrowly scoped credentials and an isolated execution context.
