# Deployment

Use Node.js 22 or newer. The Next.js application includes the backend route and in-process MCP transport.

```sh
npm ci
npm test
npm run build
npm start
```

The application serves HTTP on port 3000 by default. Run `docker compose up --build` to build and start the single-container runtime.

## GitHub

After reviewing the staged files and confirming the destination account, authenticate with GitHub and create the public repository.

```sh
gh auth status
git status --short
git diff --cached --stat
gh repo create agentcontrol --public --source=. --remote=origin --push
```

With a configured remote, verify its URL and use `git push -u origin main` instead. The GitHub workflow runs tests and builds on main pushes and pull requests.

## Vercel

Import the repository as a Next.js project from the intended Vercel account. Select the repository root and the Node.js 22 runtime. The synthetic demo needs no provider API keys. With an authenticated Vercel CLI, use `vercel link` and `vercel --prod` from the repository root. Check the resulting production URL and run an authorized tool and a denial.

Each tool execution creates its own in-memory MCP connection. Approval requests live in a bounded process-local store. A request routed to another Vercel instance, or after a cold replacement, fails closed and may need to be issued again. Use an atomic shared store for reliable approvals across production instances.

Deploy a separate persistent gateway or worker for long-running work, managed stdio subprocesses and long-lived MCP transports. Place it behind authenticated private ingress and use narrowly scoped connector credentials. A production implementation should use durable execution, budget and approval state, idempotency keys, bounded retriable work and queue backpressure.
