# AgentControl

AgentControl is an AI operations sandbox for inspecting how tool-enabled agents are governed. Run a synthetic enterprise scenario to see policy decisions, MCP results, budget checks, approval state and provider routing in one trace.

![AgentControl landing page and sandbox](docs/screenshots/landing.png)

## Live demo

[Open the AgentControl sandbox](https://agentcontrol-pi.vercel.app).

## Run locally

Requires Node.js 22 or newer.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. The Next.js application serves the UI and API from the same process. Start the guided demo with an authorized read, then compare its trace with a restricted-payment denial. Request a sensitive action to exercise approval, or run the provider fallback, breaker, budget and evaluation scenarios.

```sh
npm test
npm run build
npm start
```

For the single-container runtime, use `docker compose up --build`.

## Architecture

The API resolves a synthetic agent and operation server-side. Policy fails closed and returns decision evidence. Tool execution goes through the official TypeScript MCP client and server over linked in-memory transports. The budget check runs before dispatch. Synthetic provider adapters exercise routing and circuit-breaker logic without external model credentials.

Approvals are single-use, session-bound and process-local. The system consumes a matching decision before executing its operation. Execution traces record the actual stages traversed by each scenario. The sandbox returns ephemeral execution results and uses fixed synthetic fixtures.

| Resource | Description |
| --- | --- |
| [Architecture](docs/ARCHITECTURE.md) | Implemented control and execution paths |
| [MCP gateway](docs/MCP_GATEWAY.md) | Protocol lifecycle and transport |
| [Policy](docs/POLICY_ENGINE.md) and [budget](docs/BUDGET_ENGINE.md) | Pre-execution controls |
| [Provider gateway](docs/LLM_GATEWAY.md) and [resilience](docs/RESILIENCE.md) | Synthetic faults, fallback and approval lifecycle |
| [Observability](docs/OBSERVABILITY.md), [evaluations](docs/EVALUATIONS.md) and [performance](docs/PERFORMANCE.md) | Execution evidence, regression checks and measured local latency |
| [Security](docs/SECURITY.md) and [threat model](docs/THREAT_MODEL.md) | Trust boundaries and residual risks |
| [SDK](docs/SDK.md) and [integrations](docs/INTEGRATIONS.md) | Developer entry points and portfolio examples |
| [Product](docs/PRODUCT.md) and [business case](docs/BUSINESS_CASE.md) | Target workflow and pilot design |
| [Deployment](docs/DEPLOYMENT.md) | Local, Docker, GitHub and Vercel |
| [System design](docs/SYSTEM_DESIGN.md) and [data model](docs/DATA_MODEL.md) | Production roadmap |

## API

The [OpenAPI document](public/openapi.yaml) is also served at `/openapi.yaml`. Check `GET /api/health` and `GET /api/registry` before calling a scenario.

```sh
curl -fsS http://localhost:3000/api/demo \
  -H 'Content-Type: application/json' \
  -d '{"scenario":"authorized","agentId":"finance-ops"}'
```

Scenario decisions are encoded in the response's `status` and `reason`. An approval response includes the ID required for resolution with the original session cookie.

## Deployment scope

The default deployment is a synthetic portfolio sandbox. Vercel requests can execute the in-process MCP transport, while approval continuity depends on reaching the original instance. Production use requires trusted tenant identity, durable approval and accounting, managed connector transport, authenticated review and telemetry retention. See the [production design](docs/SYSTEM_DESIGN.md).

**Valeria Uehara**, AI Product Engineer. [Portfolio](https://valeriauehara.com/)
