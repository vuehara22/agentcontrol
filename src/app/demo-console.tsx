'use client'

import {
  Activity, ArrowRight, Bot, CircleAlert, CircleCheck, CircleDollarSign, Clock3,
  FlaskConical, GitBranch, Globe2, ListChecks, Play, RotateCcw, ShieldAlert, ShieldCheck, Terminal,
} from 'lucide-react'
import { useState } from 'react'
import { agents, mcpServers, tools } from '../lib/registry'
import type { DemoResult, Scenario } from '../lib/contracts'

type ApprovalChoice = 'approve' | 'reject'
type SessionResult = DemoResult & { agentId: string; scenario: Scenario }

const actions = [
  { scenario: 'authorized', label: 'Run authorized call', description: 'Invoke an allowed read tool.', icon: Play },
  { scenario: 'unauthorized', label: 'Test a denied call', description: 'Attempt a tool outside the agent’s grant.', icon: ShieldAlert },
  { scenario: 'sensitive', label: 'Request sensitive action', description: 'Pause execution for a human decision.', icon: ListChecks },
  { scenario: 'fallback', label: 'Simulate provider timeout', description: 'Route the request to a backup provider.', icon: GitBranch },
  { scenario: 'breaker', label: 'Exercise circuit breaker', description: 'Inject repeated provider failures.', icon: Activity },
  { scenario: 'budget', label: 'Exceed budget', description: 'Check enforcement before invocation.', icon: CircleDollarSign },
] as const

function duration(result: SessionResult) {
  return result.traces.at(-1)?.elapsedMs ?? 0
}

function record(value: unknown) {
  return value !== null && typeof value === 'object' ? value as Record<string, unknown> : {}
}

function countTokens(output: unknown) {
  const result = record(output)
  const usage = record(result.usage ?? record(result.result).usage)
  return (typeof usage.inputTokens === 'number' ? usage.inputTokens : 0)
    + (typeof usage.outputTokens === 'number' ? usage.outputTokens : 0)
}

function percentile(samples: number[], fraction: number) {
  if (!samples.length) return '—'
  return `${samples[Math.ceil(samples.length * fraction) - 1].toFixed(1)} ms`
}

function Status({ status }: { status: SessionResult['status'] }) {
  const label = status === 'pending' ? 'Approval pending' : status === 'success' ? 'Succeeded' : status
  return <span className={`result-status status-${status}`}><span />{label}</span>
}

export function DemoConsole() {
  const [agentId, setAgentId] = useState(agents[0].id)
  const [selected, setSelected] = useState<SessionResult>()
  const [history, setHistory] = useState<SessionResult[]>([])
  const [loading, setLoading] = useState<Scenario>()
  const [error, setError] = useState('')
  const agent = agents.find((item) => item.id === agentId) ?? agents[0]
  const pending = history.filter((result) => result.status === 'pending')
  const complete = history.filter((result) => result.status !== 'pending')
  const times = complete.map(duration).sort((a, b) => a - b)
  const successes = complete.filter((result) => result.status === 'success').length
  const denials = complete.filter((result) => result.status === 'denied').length
  const failures = complete.filter((result) => result.status === 'error').length
  const spend = complete.reduce((total, result) => total + result.costCents, 0)
  const tokens = complete.reduce((total, result) => total + countTokens(result.output), 0)
  const evaluation = history.find((result) => result.scenario === 'evaluate')
  const evaluationOutput = record(evaluation?.output)
  const evaluationCases = Array.isArray(evaluationOutput.cases) ? evaluationOutput.cases.map(record) : []
  const fallback = record(history.find((result) => result.scenario === 'fallback')?.output)
  const breaker = record(history.find((result) => result.scenario === 'breaker')?.output)
  const budget = record(history.map((result) => record(result.output).budget).find(Boolean))
  const utilization = typeof budget.limitCents === 'number' && typeof budget.spentCents === 'number'
    ? budget.limitCents > 0 ? `${Math.round(100 * budget.spentCents / budget.limitCents)}%` : '0¢ limit'
    : '—'
  const latency = times.length ? `${(times.reduce((total, time) => total + time, 0) / times.length).toFixed(1)} ms` : '—'

  async function run(scenario: Scenario, decision?: ApprovalChoice, request?: SessionResult) {
    setLoading(scenario)
    setError('')
    try {
      const response = await fetch('/api/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scenario, agentId: request?.agentId ?? agentId, approvalId: request?.approvalId, approval: decision }),
      })
      const result = await response.json()
      if (response.status === 409 && request) {
        setHistory((previous) => previous.filter((item) => item.id !== request.id))
        setSelected((previous) => previous?.id === request.id ? undefined : previous)
      }
      if (!response.ok || !Array.isArray(result.traces)) {
        throw new Error(result.error ?? result.message ?? result.reason ?? 'The execution service could not complete this request.')
      }
      const entry: SessionResult = { ...result, scenario, agentId: request?.agentId ?? agentId }
      setSelected(entry)
      setHistory((previous) => [entry, ...previous.filter((item) => item.id !== request?.id)])
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The execution service is unavailable.')
    } finally {
      setLoading(undefined)
    }
  }

  async function reset() {
    setSelected(undefined)
    setHistory([])
    setError('')
    setAgentId(agents[0].id)
  }

  return (
    <section id="demo" className="below-section demo-section" aria-labelledby="demo-title">
      <div className="section-heading demo-heading">
        <div><div className="eyebrow"><Terminal size={15} /> Interactive sandbox</div><h2 id="demo-title">Enterprise Agent Security &amp; Reliability Simulation</h2><p>Choose an agent and run scenarios against the execution service. Results reflect this browser session.</p></div>
        <button type="button" className="button button-secondary" onClick={reset} disabled={Boolean(loading)}><RotateCcw size={15} /> Reset demo</button>
      </div>
      <div className="metrics-grid">
        {[
          { label: 'Executions', value: complete.length, detail: `${successes} succeeded · ${failures} failed`, icon: Activity },
          { label: 'Blocked requests', value: denials, detail: 'Denied by the execution service', icon: ShieldCheck },
          { label: 'Pending approvals', value: pending.length, detail: 'Awaiting a human decision', icon: ListChecks },
          { label: 'Estimated usage cost', value: `$${(spend / 100).toFixed(2)}`, detail: `${tokens} simulated model tokens`, icon: CircleDollarSign },
        ].map(({ label, value, detail, icon: Icon }) => (
          <div className="metric-card" key={label}><div><span>{label}</span><Icon size={17} /></div><strong>{value}</strong><small>{detail}</small></div>
        ))}
      </div>
      <div className="console-grid">
        <section className="console-panel" aria-labelledby="scenario-title">
          <div className="panel-head"><Bot size={18} /><h3 id="scenario-title">Run a scenario</h3></div>
          <div className="panel-body">
            <label className="agent-picker" htmlFor="agent"><span>Registered agent</span>
              <select id="agent" disabled={Boolean(loading)} value={agentId} onChange={(event) => setAgentId(event.target.value)}>
                {agents.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
            <p className="agent-description">{agent.description}</p>
            <div className="permissions" aria-label="Allowed tools">{agent.tools.map((tool) => <code key={tool}>{tool}</code>)}</div>
            <div className="scenario-list">
              {actions.map(({ scenario, label, description, icon: Icon }) => (
                <button type="button" className="scenario-button" key={scenario} disabled={Boolean(loading) || (scenario === 'sensitive' && pending.some((item) => item.agentId === agent.id))} onClick={() => run(scenario)}>
                  <span className="scenario-icon"><Icon size={17} /></span>
                  <span><strong>{loading === scenario ? 'Running…' : label}</strong><small>{description}</small></span>
                  <ArrowRight size={16} className="scenario-arrow" />
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="console-panel" aria-labelledby="trace-title">
          <div className="panel-head"><Terminal size={18} /><h3 id="trace-title">Execution explorer</h3>{selected && <Status status={selected.status} />}</div>
          <div className="panel-body explorer-body" aria-busy={Boolean(loading)}>
            {error && <p className="alert-error" role="alert"><CircleAlert size={17} />{error}</p>}
            {selected ? (
              <>
                <div className="trace-overview"><div><small>Execution ID</small><code>{selected.id}</code></div><div><small>Elapsed time</small><strong>{duration(selected).toFixed(1)} ms</strong></div></div>
                <p className="decision-message">{selected.reason}</p>
                {selected.status === 'pending' && selected.approvalId && (
                  <div className="approval-actions">
                    <button className="button button-primary" disabled={Boolean(loading)} type="button" onClick={() => run('sensitive', 'approve', selected)}><CircleCheck size={16} /> Approve</button>
                    <button className="button button-secondary" disabled={Boolean(loading)} type="button" onClick={() => run('sensitive', 'reject', selected)}>Reject</button>
                  </div>
                )}
                <ol className="trace-list">
                  {selected.traces.map((trace, index) => <li key={`${trace.stage}-${index}`}><span className="trace-marker" /><div><strong>{trace.stage}</strong><p>{trace.message}</p></div><code>+{trace.elapsedMs.toFixed(1)} ms</code></li>)}
                </ol>
                {selected.output !== undefined && <details className="trace-output"><summary>View response</summary><pre>{JSON.stringify(selected.output, null, 2)}</pre></details>}
              </>
            ) : (
              <div className="empty-state"><span className="empty-icon"><Activity size={29} /></span><h4>{loading ? 'Executing scenario…' : 'No execution selected'}</h4><p>{loading ? 'Waiting for the execution service.' : 'Run a scenario to inspect the policy decision, tool response, and trace.'}</p></div>
            )}
            {history.length > 0 && (
              <div className="history"><h4>Session history</h4>
                {history.map((item) => (
                  <button type="button" key={item.id} className="history-row" aria-pressed={selected?.id === item.id} onClick={() => setSelected(item)}>
                    <code>{item.id.slice(0, 12)}</code><span>{actions.find((action) => action.scenario === item.scenario)?.label ?? 'Run evaluation'}</span><Status status={item.status} />
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
      <div className="console-foot">
        <span><Globe2 size={14} /> {agents.length} agents · {mcpServers.length} MCP servers · {tools.length} tools</span>
        <span><Clock3 size={14} /> Avg {latency} · P50 {percentile(times, 0.5)} · P95 {percentile(times, 0.95)}{times.length >= 100 && ` · P99 ${percentile(times, 0.99)}`}</span>
        <span><CircleDollarSign size={14} /> Latest budget utilization {utilization}</span>
        {typeof fallback.provider === 'string' && <span><GitBranch size={14} /> Latest fallback {fallback.provider}</span>}
        {Array.isArray(breaker.transitions) && <span><Activity size={14} /> Circuit {breaker.transitions.join(' → ')}</span>}
      </div>
      <section id="evaluation" className="evaluation-panel" aria-labelledby="evaluation-title">
        <span className="architecture-icon"><FlaskConical size={20} /></span>
        <div><h3 id="evaluation-title">Evaluation lab</h3><p>{evaluation?.reason ?? 'Run the security and reliability checks against the execution service.'}</p></div>
        <button type="button" className="button button-secondary" disabled={Boolean(loading)} onClick={() => run('evaluate')}>
          {loading === 'evaluate' ? 'Running…' : 'Run evaluation suite'} <ArrowRight size={16} />
        </button>
        {evaluationCases.length > 0 && (
          <ul className="evaluation-cases" aria-label="Evaluation outcomes">
            {evaluationCases.map((item) => (
              <li key={String(item.name)}>
                <span>{String(item.name)}</span>
                <span className="evaluation-expected">Expected {String(item.expected)} · Observed {String(item.actual)}</span>
                <Status status={item.passed === true ? 'success' : 'error'} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  )
}
