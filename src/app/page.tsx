import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Boxes, CircleDollarSign,
  GitBranch, Network, ShieldCheck, Workflow,
} from 'lucide-react'
import { DemoConsole } from './demo-console'
import { ImpactCalculator } from './impact-calculator'

const architecture = [
  { title: 'Agent identity', text: 'Each request names a registered synthetic agent. Its registry entry defines the callable tools and determines which data domain the request can reach.', icon: Boxes },
  { title: 'Governance', text: 'The execution service evaluates the agent’s tool grants. It checks budget before invocation and pauses sensitive requests for a human decision.', icon: ShieldCheck },
  { title: 'MCP gateway', text: 'The MCP client connects to a synthetic server through the official SDK. Discovery and invocation use the same protocol as an external integration.', icon: Network },
  { title: 'Provider routing', text: 'The demo injects synthetic provider failures to exercise fallback and circuit-breaker behavior without external model credentials.', icon: GitBranch },
  { title: 'Execution telemetry', text: 'The console displays timing and outcome information from actual request stages. Evaluation scenarios run against the execution service.', icon: Activity },
  { title: 'Deployment boundary', text: 'The web demo executes synthetic workflows. A production gateway would need durable state, tenant identity, and a persistent runtime for long-lived connectors.', icon: Workflow },
]

export default function Home() {
  return (
    <>
      <header className="site-header">
        <div className="site-width header-inner">
          <a className="wordmark" href="#top"><span className="brand-icon"><Network size={18} strokeWidth={2.4} /></span>AgentControl</a>
          <nav aria-label="Main navigation">
            <a href="#architecture">Infrastructure</a>
            <a href="#evaluation">Evaluations</a>
            <a href="#impact">Business impact</a>
          </nav>
          <a className="header-link" href="#demo">Launch demo <ArrowUpRight size={15} /></a>
        </div>
      </header>
      <main id="top">
        <section className="hero">
          <div className="site-width hero-grid">
            <div className="hero-copy">
              <div className="eyebrow"><span className="status-dot" /> Enterprise AI infrastructure</div>
              <h1>Govern every agent.<br />Control every tool.<br /><span>Observe every execution.</span></h1>
              <p>The enterprise AI control plane for MCP connectivity, agent security, LLM cost management, and production-grade observability.</p>
              <div className="hero-actions">
                <a className="button button-primary" href="#demo">Launch interactive demo <ArrowRight size={17} /></a>
                <a className="button button-secondary" href="#architecture">Explore infrastructure <ArrowDownRight size={17} /></a>
              </div>
              <p className="hero-note">Functional portfolio prototype · Synthetic enterprise environment</p>
            </div>
            <div className="hero-diagram" aria-label="AgentControl request flow">
              <div className="diagram-head"><span><Workflow size={17} /> Execution path</span><span className="diagram-protocol">MCP</span></div>
              <div className="diagram-body">
                <div className="diagram-node"><span className="node-icon"><Boxes size={20} /></span><div><strong>Enterprise agent</strong><small>Identity and tool request</small></div></div>
                <div className="diagram-line" />
                <div className="diagram-node node-active"><span className="node-icon"><ShieldCheck size={21} /></span><div><strong>AgentControl</strong><small>Policy, budget, and approvals</small></div></div>
                <div className="diagram-line" />
                <div className="diagram-node"><span className="node-icon"><Network size={20} /></span><div><strong>MCP target</strong><small>Tool discovery and execution</small></div></div>
              </div>
              <div className="diagram-footer"><Activity size={16} /> Every decision emits trace evidence</div>
            </div>
          </div>
        </section>

        <div className="site-width">
          <DemoConsole />

          <section id="architecture" className="below-section" aria-labelledby="architecture-title">
            <div className="section-heading"><div className="eyebrow"><Network size={15} /> Infrastructure</div><h2 id="architecture-title">Inside the execution path</h2><p>Explore how the control plane routes a request from an enterprise agent to a monitored tool invocation.</p></div>
            <div className="architecture-grid">
              {architecture.map(({ title, text, icon: Icon }) => (
                <details key={title} className="architecture-card">
                  <summary><span className="architecture-icon"><Icon size={19} /></span>{title}<ArrowDownRight size={16} className="architecture-arrow" /></summary>
                  <p>{text}</p>
                </details>
              ))}
            </div>
          </section>

          <section id="impact" className="below-section" aria-labelledby="impact-title">
            <div className="section-heading"><div className="eyebrow"><CircleDollarSign size={15} /> Business impact</div><h2 id="impact-title">Estimate the economics of governance</h2><p>Model avoidable model spend and engineering capacity with assumptions tailored to your operations.</p></div>
            <ImpactCalculator />
          </section>

          <section className="contact-panel" aria-labelledby="contact-title">
            <div><h2 id="contact-title">Build an AI control plane for your workflows</h2><p>Scope an implementation around your agents, tools, regulatory requirements, and deployment environment.</p></div>
            <a className="button button-primary" href="https://valeriauehara.com/">Discuss your implementation <ArrowUpRight size={17} /></a>
          </section>
        </div>
      </main>
      <footer className="site-width site-footer">
        <a className="wordmark" href="#top"><span className="brand-icon"><Network size={16} /></span>AgentControl</a>
        <a href="https://valeriauehara.com/">Valeria Uehara · AI Product Engineer <ArrowUpRight size={14} /></a>
      </footer>
    </>
  )
}
