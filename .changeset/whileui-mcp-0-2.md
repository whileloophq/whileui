---
'@thewhileloop/whileui-mcp': minor
---

- `list_components` now includes each entry's import subpath (e.g. `@thewhileloop/whileui/charts`,
  `@thewhileloop/whileui/datepicker`, `@thewhileloop/whileui/agent`).
- `get_component_docs` returns an API section for every indexed component, block, chart,
  behaviour hook, template and agent bridge entry.
- Added live dev-app tools (`app_snapshot`, `app_audit`, `app_read`, `app_act`) that speak
  to iOS, Android and web apps running `installAgentBridge()` through `@thewhileloop/whileui/agent/client`.
