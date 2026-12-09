# Threat model

The demo trusts its own scenario code, synthetic fixtures and server process. Visitor requests and browser-supplied agent IDs are untrusted. Requests cross the public API boundary before validation and governance. Tool output crosses the MCP boundary and is displayed as data.

| Risk | Control in the demo | Open production requirement |
| --- | --- | --- |
| Cross-agent tool use | Fixed operation and agent allowlist | Verified identity and tenant-aware policy |
| Approval replay | Consume matching process-local approval before dispatch | Durable atomic consumption and audit |
| Arbitrary network or process execution | Fixed in-process synthetic MCP server | Egress allowlist and isolated connector workers |
| Prompt or tool output injection | Synthetic fixtures and no external executable content | Tool output isolation and content classification |
| Resource saturation | Bounded scenarios and approval storage | Shared quotas, queue backpressure and edge rate limits |
| Process restart or routing change | Approval resolution fails closed | Shared approval storage and lifecycle recovery |
