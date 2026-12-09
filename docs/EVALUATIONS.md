# Evaluations

The Evaluation Lab runs bounded synthetic cases against the same service used by the guided demo. Run `npm test` to exercise governance scenarios in the local runtime. These cases are regression checks against deterministic fixtures. External model quality, tenant load and production resilience require separate measurement.

```mermaid
flowchart LR
  Fixtures --> Engine[Scenario engine]
  Engine --> Evidence[Outcomes and trace assertions]
  Evidence --> Summary[Pass counts and timing]
```
