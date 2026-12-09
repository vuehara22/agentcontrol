# Developer SDK

Use `AgentControlClient` from [src/lib/sdk.ts](../src/lib/sdk.ts) in a trusted Node.js application. The client preserves the sandbox session cookie for approval decisions within the same client instance. It applies a request deadline and surfaces transport errors as failures.

```ts
import { AgentControlClient } from './src/lib/sdk'

const client = new AgentControlClient('http://localhost:3000')
const registry = await client.registry()
const discovery = await client.discover('enterprise')
const trace = await client.run({ scenario: 'authorized', agentId: 'finance-ops' })
console.log(registry.agents.length, discovery.tools.length, trace.traces)
```

For a sensitive operation, first request `scenario: 'sensitive'`. Give the returned operation details and approval ID to the appropriate reviewer in the demo. Resolve within the same client with `client.decide(agentId, approvalId, decision)`, where the decision is `'approve'` or `'reject'`. The public sandbox has a synthetic reviewer role. A production adapter must obtain review from authenticated users with the required permission.

## MCP protocol examples

Start an example stdio server with `node --import tsx examples/mcp-server.ts enterprise` or `node --import tsx examples/mcp-server.ts commerce`. A stdio client should start the process and provide its input stream. Run `node --import tsx examples/mcp-smoke.ts` for a standalone protocol smoke test. These servers serve synthetic tools. For policy, budget and approvals, invoke through the AgentControl API.
