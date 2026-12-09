import { arch, availableParallelism, platform, release } from 'node:os'
import { performance } from 'node:perf_hooks'
import { NextRequest } from 'next/server'
import { POST } from '../src/app/api/demo/route'
import { BudgetLedger } from '../src/lib/budget'
import type { Trace } from '../src/lib/contracts'
import { runScenario } from '../src/lib/governance'
import { invokeTool } from '../src/lib/mcp'
import { evaluatePolicy } from '../src/lib/policy'
import { agents } from '../src/lib/registry'

function summarize(label: string, elapsed: number[], operationsPerSample = 1) {
  const values = elapsed.map(ms => ms / operationsPerSample).sort((a, b) => a - b)
  return {
    operation: label,
    samples: values.length,
    operationsPerSample,
    medianMs: Number(values[Math.ceil(values.length * 0.5) - 1].toFixed(6)),
    p95Ms: Number(values[Math.ceil(values.length * 0.95) - 1].toFixed(6)),
  }
}

function measure(label: string, samples: number, repetitions: number, fn: () => void) {
  const elapsed = []
  for (let sample = -3; sample < samples; sample++) {
    const start = performance.now()
    for (let count = 0; count < repetitions; count++) fn()
    if (sample >= 0) elapsed.push(performance.now() - start)
  }
  return summarize(label, elapsed, repetitions)
}

async function measureAsync(label: string, samples: number, fn: () => Promise<void>) {
  const elapsed = []
  for (let sample = -3; sample < samples; sample++) {
    const start = performance.now()
    await fn()
    if (sample >= 0) elapsed.push(performance.now() - start)
  }
  return summarize(label, elapsed)
}

async function main() {
  const request = { agentId: 'finance-ops', tool: 'invoice.lookup', args: { id: 'INV-001' } }
  const results = [
    measure('policy evaluation', 40, 200, () => {
      evaluatePolicy(request, 'benchmark', agents)
    }),
    measure('budget reserve/reconcile', 40, 200, () => {
      const ledger = new BudgetLedger(10)
      const reservation = ledger.reserve(1)
      if (!reservation) throw new Error('Benchmark reservation failed')
      ledger.reconcile(reservation, 1)
    }),
    measure('trace stage recording', 40, 200, () => {
      const started = performance.now()
      const traces: Trace[] = []
      traces.push({
        stage: 'benchmark',
        message: 'Synthetic trace stage',
        elapsedMs: Math.round((performance.now() - started) * 100) / 100,
      })
      if (traces.length !== 1) throw new Error('Benchmark trace failed')
    }),
    await measureAsync('MCP setup and tool invocation', 40, async () => {
      if (!(await invokeTool(request.tool, request.args)).synthetic) throw new Error('Unexpected tool response')
    }),
    await measureAsync('governed MCP execution', 40, async () => {
      if ((await runScenario('authorized', request.agentId)).status !== 'success') throw new Error('Tool run failed')
    }),
    await measureAsync('evaluation suite', 20, async () => {
      if ((await runScenario('evaluate', request.agentId)).status !== 'success') throw new Error('Evaluation failed')
    }),
    await measureAsync('8 concurrent demo route requests', 20, async () => {
      const responses = await Promise.all(Array.from({ length: 8 }, () =>
        POST(new NextRequest('http://localhost:3000/api/demo', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ scenario: 'authorized', agentId: request.agentId }),
        })),
      ))
      const scenarios = await Promise.all(responses.map(response => response.json()))
      if (scenarios.some(result => result.status !== 'success')) throw new Error('Concurrent route request failed')
    }),
  ]
  console.log({ node: process.version, platform: platform(), arch: arch(), kernel: release(), availableParallelism: availableParallelism() })
  console.table(results)
}

main().catch((error: unknown) => {
  console.error(error)
  process.exitCode = 1
})
