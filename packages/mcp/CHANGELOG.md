# @thewhileloop/whileui-mcp

## 0.2.0

### Minor Changes

- 2db005a: - `list_components` now includes each entry's import subpath (e.g. `@thewhileloop/whileui/charts`,
  `@thewhileloop/whileui/datepicker`, `@thewhileloop/whileui/agent`).
  - `get_component_docs` returns an API section for every indexed component, block, chart,
    behaviour hook, template and agent bridge entry.
  - Added live dev-app tools (`app_snapshot`, `app_audit`, `app_read`, `app_act`) that speak
    to iOS, Android and web apps running `installAgentBridge()` through `@thewhileloop/whileui/agent/client`.

## 0.1.0

### Minor Changes

- 4019cba: First release. An MCP server that answers from the catalog inside the installed
  `@thewhileloop/whileui`: `list_components`, `get_component_docs`, `get_theme_tokens` and
  `get_guide`. A name it does not know gets the closest components, including familiar
  names from other libraries (`TextField`, `Snackbar`, `BottomSheet`), and a copy-paste
  template comes with the link to copy it from. Run it from a project that has WhileUI installed:
  `claude mcp add whileui -- npx -y @thewhileloop/whileui-mcp`.
