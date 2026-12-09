import type { Metadata } from 'next'
import './styles.css'

export const metadata: Metadata = {
  title: 'AgentControl | Enterprise AI Control Plane',
  description: 'Enterprise AI infrastructure for MCP connectivity, agent security, LLM cost management, and observability.',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en-US"><body>{children}</body></html>
}
