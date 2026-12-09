# Security

The public sandbox accepts fixed scenario and agent identifiers. Its MCP endpoints execute bounded synthetic operations. Tool selection and inputs are assigned server-side. Same-origin checks protect the browser mutation flow, and approval decisions require the creating session's HttpOnly cookie and a live, matching, unconsumed approval ID. Approval state can disappear on server restart and is unavailable on other instances.

Use `npm test` to exercise configured policy and integration checks. For external deployment, keep credentials in runtime secret storage, require authentication and tenant-aware authorization, and use tested durable approval and accounting stores. Monitor dependency advisories, apply response data allowlists, bind audit events to actor identities and redact secrets.
