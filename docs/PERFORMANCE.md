# Local performance sample

Run `node --import tsx tests/benchmark.ts` from the repository root. The suite uses three warm-up samples per operation and bounded synthetic requests. It measures the MCP connector and governed execution independently, since subtracting their latencies would mix different process and garbage-collection conditions.

Recorded on Linux x64 with Node.js v24.22.3 and two available logical execution slots.

| Operation | Samples | Operations per sample | Median (ms) | p95 (ms) |
| --- | ---: | ---: | ---: | ---: |
| Policy evaluation | 40 | 200 | 0.001464 | 0.001697 |
| Budget reserve and reconcile | 40 | 200 | 0.000363 | 0.000803 |
| Trace stage recording | 40 | 200 | 0.000129 | 0.000287 |
| MCP setup and tool invocation | 40 | 1 | 0.470339 | 0.834278 |
| Governed MCP execution | 40 | 1 | 0.439362 | 0.658033 |
| Evaluation suite | 20 | 1 | 0.537721 | 0.597771 |
| Eight concurrent demo route requests | 20 | 1 batch | 3.530635 | 7.609136 |

For batched microbenchmarks, latency is the batch duration divided by the number of operations. The concurrency row measures wall time to complete the whole batch, including response parsing. Route calls execute in-process and omit socket, internet, startup, persistent-state and external provider latency. Use a separate workload and measurements for capacity planning.
