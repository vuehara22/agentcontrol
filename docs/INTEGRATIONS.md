# Portfolio integration examples

Each example performs an authorized synthetic read, requests sensitive-operation approval and simulates a reviewer decision through the SDK. The examples run against the AgentControl sandbox and access only its built-in fixtures.

| Product | Example argument | Synthetic workflow |
| --- | --- | --- |
| CommerceOS AI | `commerce-agent` | Inventory lookup and refund review |
| LedgerGuard AI | `finance-agent` | Invoice lookup and invoice flag |
| SupplyFlow AI | `procurement-agent` | Supplier lookup and purchase draft |
| ComplianceIQ | `compliance-agent` | Policy lookup and redacted evidence export |

Start the app with `npm run dev`, then run the example with its argument.

```sh
node --import tsx examples/portfolio.ts commerce-agent
```

Set `AGENTCONTROL_URL` to use a different sandbox base URL. For future real integration, identify each product's service identity and tool permissions first. Implement the corresponding governed connector and route sensitive decisions to authenticated reviewers. Use AgentControl trace IDs to correlate decisions with the product's audit log.
