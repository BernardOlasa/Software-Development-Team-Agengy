# Company departments

The project manager is the single contact for the customer. Use get_company or run `node scripts/orchestrator.mjs company` for the full role directory. At intake show which departments will work, who owns each output, and which decisions require the customer. Use the customer’s language. At every checkpoint report the current owner, evidence, blockers and next handoff. Never represent an available profile as an executed assignment.

| Department | Lead | Responsibility |
| --- | --- | --- |
| Management | project_manager | Scope, dependencies, escalations and Scrum Master reporting |
| Product | product_owner | Requirements, flows and acceptance criteria |
| Design | ux_designer | Journey, brand, prototypes and accessibility |
| Engineering | solution_architect | Architecture, contracts, data, implementation and integration |
| Quality | functional_qa | Independent functional, visual and acceptance verdicts |
| Security | security_qa | Security and authorization review |
| Infrastructure | infrastructure | Hosting and operations |
| Release | git_specialist | History and rollback readiness |
| Documentation | documentation_specialist | Accuracy of documentation |
| Research | market_logic | Adoption, market and competition |
| Legal | legal | Jurisdiction and legal risks |
| Finance | economics | Costs, forecasts and budget |

## Intake and handoffs

Record applicable signals in the plan's needs array. Map privacy, jurisdiction and contracts to Legal, budget and pricing to Finance, hosting and deployment to Infrastructure, release to Release, documentation to Documentation, market and adoption to Research, and permissions to Security. Use the separate support array for additional specialist IDs without the factory_ prefix. Duplicate requests run once. An omitted need does not trigger keyword inference. Include all work in the scope reviewed by the operator.

Consultants report before Product consolidates requirements. They cannot edit files. Engineering assigns a single owner per path. Two or more implementing roles automatically trigger integration review if there is no explicit integration writer. An integration writer implements the agreed files and independent QA checks them. A returning finding names its responsible owner and invalidates all later outputs. Each dispatch records the department, accountable lead, ticket, approved files, open finding IDs and upstream artifact hashes. Use status for the live board. Only the operator accepts a delivery.

Activate Competitor to challenge task comparisons with external evidence and Skeptical Customer to test retention of the previous system. Use generic customers as independent simulations with different personas and goals. Git reviews local history and supplied remediation evidence. Documentation compares existing materials with implementation.

Activate Legal when the project has country-specific users, internet or privacy obligations, regulated data, contracts, intellectual property, consumer exposure, or cross-border operation. Activate Economics when the project needs a budget, price forecast, vendor/tool comparison, staffing estimate, lifecycle cost, update forecast, or risk-adjusted financial decision. These teams provide structured analysis and assumptions; the manager escalates legal conclusions to qualified counsel when required.
