import { StateGraph, END, START } from '@langchain/langgraph';
import { AgentState } from './state.js';
import { plannerNode } from './nodes/planner.js';
import { toolRouterNode } from './nodes/tool-router.js';
import { executorNode } from './nodes/executor.js';
import { reviewerNode } from './nodes/reviewer.js';
import { humanApprovalNode } from './nodes/human-approval.js';
import { reporterNode } from './nodes/reporter.js';
import { afterToolRouter, afterReviewer, afterHumanApproval } from './edges/routing.js';

export function createAgentGraph() {
  const graph = new StateGraph(AgentState)
    .addNode('planner', plannerNode)
    .addNode('tool_router', toolRouterNode)
    .addNode('executor', executorNode)
    .addNode('reviewer', reviewerNode)
    .addNode('human_approval', humanApprovalNode)
    .addNode('reporter', reporterNode)

    // START → planner
    .addEdge(START, 'planner')

    // planner → tool_router
    .addEdge('planner', 'tool_router')

    // tool_router → conditional (approval check or executor)
    .addConditionalEdges('tool_router', afterToolRouter, {
      executor: 'executor',
      human_approval: 'human_approval',
    })

    // executor → reviewer
    .addEdge('executor', 'reviewer')

    // reviewer → conditional (continue, replan, done, error)
    .addConditionalEdges('reviewer', afterReviewer, {
      tool_router: 'tool_router',
      planner: 'planner',
      reporter: 'reporter',
      human_approval: 'human_approval',
    })

    // human_approval → conditional (approved → executor, denied → reviewer)
    .addConditionalEdges('human_approval', afterHumanApproval, {
      executor: 'executor',
      reviewer: 'reviewer',
    })

    // reporter → END
    .addEdge('reporter', END);

  return graph.compile();
}

export type AgentGraph = ReturnType<typeof createAgentGraph>;
