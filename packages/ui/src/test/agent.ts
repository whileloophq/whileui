import { agentAct, type AgentStep } from '../core/agent-registry';

// The bridge runs outside any `act` scope, where React renders between steps on its own.
// Inside one, React holds every update until the scope ends, so this runs as an app does.
const reactGlobal = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };

/** Runs agent steps as the bridge does, rendering between them. */
export async function runAgent(steps: AgentStep[]) {
  const previous = reactGlobal.IS_REACT_ACT_ENVIRONMENT;
  reactGlobal.IS_REACT_ACT_ENVIRONMENT = false;
  try {
    return await agentAct(steps);
  } finally {
    reactGlobal.IS_REACT_ACT_ENVIRONMENT = previous;
  }
}
