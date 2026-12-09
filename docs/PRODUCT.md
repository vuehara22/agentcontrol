# Product

AI platform teams need to see which agents can invoke enterprise tools, under which policies, with what cost and review requirements. The initial customer profile is a mid-market or enterprise platform team running multiple tool-enabled workflows. Potential buyers include heads of AI, platform engineering and security. Day-to-day users include operational reviewers and engineers who investigate failures.

An operator selects an agent, reviews its tools, submits an execution and inspects the resulting evidence. A reviewer can resolve a sensitive synthetic operation. Engineering can reproduce a denial, budget block or provider fault with controlled fixtures.

The product hypothesis is that a single enforcement point can reduce duplicated approval and cost logic across agent integrations. A pilot would use one read-only agent and one human-reviewed write, with baseline measurements before enabling AgentControl. Suggested pilot measures include authorization decision coverage, time to explain a denial, review time and fallback completion rate. Discovery should confirm current ownership, audit needs, reviewer capacity and how agents identify themselves.

The scope covers a synthetic, inspectable vertical slice. Production adoption would require tenant identity, isolated worker credentials, durable approval and accounting, external provider verification, telemetry export and an availability target agreed during discovery.
