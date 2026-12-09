'use client'

import { useState } from 'react'

const inputs = [
  ['agents', 'Deployed agents', 12, undefined],
  ['spend', 'Monthly LLM spend ($)', 8000, undefined],
  ['avoidable', 'Avoidable model consumption (%)', 15, 100],
  ['debugHours', 'Monthly debugging hours', 80, undefined],
  ['debugReduction', 'Debugging time reduction (%)', 30, 100],
  ['hourly', 'Hourly engineering cost ($)', 110, undefined],
  ['governanceHours', 'Monthly governance review hours', 40, undefined],
  ['governanceReduction', 'Governance automation (%)', 25, 100],
  ['investment', 'Implementation investment ($)', 30000, undefined],
  ['operatingCost', 'Monthly infrastructure cost ($)', 1000, undefined],
] as const

type Key = typeof inputs[number][0]
const defaults = Object.fromEntries(inputs.map(([key, , value]) => [key, value])) as Record<Key, number>
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })

export function ImpactCalculator() {
  const [values, setValues] = useState(defaults)
  const annualSpendReduction = 12 * values.spend * values.avoidable / 100
  const debuggingHours = 12 * values.debugHours * values.debugReduction / 100
  const governanceHours = 12 * values.governanceHours * values.governanceReduction / 100
  const grossBenefit = annualSpendReduction + (debuggingHours + governanceHours) * values.hourly
  const annualOperatingCost = 12 * values.operatingCost
  const netBenefit = grossBenefit - annualOperatingCost
  const payback = netBenefit > 0 ? `${number.format(12 * values.investment / netBenefit)} months` : 'No payback'

  return (
    <div className="impact-grid">
      <div className="console-panel impact-inputs">
        <div className="panel-head"><h3>Operating assumptions</h3></div>
        <div className="impact-fields">
          {inputs.map(([key, label, , max]) => (
            <label key={key}>{label}<input type="number" min="0" max={max} step={key === 'agents' ? 1 : 'any'} value={values[key]} onChange={(event) => {
              const value = Math.max(0, Math.min(max ?? Number.MAX_SAFE_INTEGER, Number(event.target.value) || 0))
              setValues((previous) => ({ ...previous, [key]: key === 'agents' ? Math.floor(value) : value }))
            }} /></label>
          ))}
        </div>
      </div>
      <div className="console-panel impact-results">
        <div className="panel-head"><h3>Illustrative annual impact</h3></div>
        <div className="impact-highlight"><small>Estimated net annual benefit</small><strong>{currency.format(netBenefit)}</strong><span>{values.agents} deployed agents · {payback}</span></div>
        <dl>
          <div><dt>LLM cost reduction</dt><dd>{currency.format(annualSpendReduction)}</dd></div>
          <div><dt>Engineering capacity recovered</dt><dd>{number.format(debuggingHours)} hours</dd></div>
          <div><dt>Governance capacity recovered</dt><dd>{number.format(governanceHours)} hours</dd></div>
          <div><dt>Gross economic benefit</dt><dd>{currency.format(grossBenefit)}</dd></div>
          <div><dt>Infrastructure operating cost</dt><dd>{currency.format(annualOperatingCost)}</dd></div>
        </dl>
        <details className="assumptions">
          <summary>Formulas and assumptions</summary>
          <p>Annual model savings multiply monthly spend by the avoidable share and 12 months. Recovered hours use the same annualization with the corresponding reduction rates. Enter distinct debugging and governance hours to avoid counting work twice.</p>
          <p>Gross benefit adds the value of recovered hours at the entered hourly rate. Net benefit subtracts annual operating cost. Payback divides the initial investment by the equivalent positive monthly net benefit.</p>
          <p>These estimates are hypothetical. Recovered labor is capacity, with cash savings limited to measured spending reductions.</p>
        </details>
      </div>
    </div>
  )
}
