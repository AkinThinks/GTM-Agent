'use client';

import { useState } from 'react';
import { Card, Button, Badge, Input, Dialog, Tabs, Select, EmptyState } from '@/components/ui';
import { FileCode2, Terminal, Box } from 'lucide-react';

const runtimeOptions = [
  { value: 'node20', label: 'Node.js 20' },
  { value: 'python3', label: 'Python 3.12' },
  { value: 'bash', label: 'Bash' },
  { value: 'deno', label: 'Deno' },
];

const runtimeIcons: Record<string, React.ReactNode> = {
  node20: <FileCode2 size={18} className="text-emerald-400" />,
  python3: <FileCode2 size={18} className="text-yellow-400" />,
  bash: <Terminal size={18} className="text-slate-400" />,
  deno: <Box size={18} className="text-blue-400" />,
};

const demoTools = [
  {
    id: 'ct_1', name: 'Lead Scorer', description: 'Custom ML-based lead scoring using company firmographics',
    runtime: 'python3', status: 'active' as const, executions: 342, avgDurationMs: 1200,
    lastRun: '5 min ago', createdAt: 'Feb 1, 2026',
  },
  {
    id: 'ct_2', name: 'Slack Notifier', description: 'Send formatted lead alerts to Slack channels',
    runtime: 'node20', status: 'active' as const, executions: 128, avgDurationMs: 450,
    lastRun: '12 min ago', createdAt: 'Feb 5, 2026',
  },
  {
    id: 'ct_3', name: 'CSV Parser', description: 'Parse uploaded CSV files and import contacts',
    runtime: 'node20', status: 'draft' as const, executions: 3, avgDurationMs: 2100,
    lastRun: '2 days ago', createdAt: 'Feb 10, 2026',
  },
];

const demoExecutions = [
  { id: 'ex_1', toolName: 'Lead Scorer', status: 'success' as const, durationMs: 1150, exitCode: 0, timestamp: '5 min ago' },
  { id: 'ex_2', toolName: 'Slack Notifier', status: 'success' as const, durationMs: 380, exitCode: 0, timestamp: '12 min ago' },
  { id: 'ex_3', toolName: 'Lead Scorer', status: 'success' as const, durationMs: 1340, exitCode: 0, timestamp: '1 hr ago' },
  { id: 'ex_4', toolName: 'CSV Parser', status: 'error' as const, durationMs: 5000, exitCode: 1, timestamp: '2 days ago' },
  { id: 'ex_5', toolName: 'Lead Scorer', status: 'success' as const, durationMs: 980, exitCode: 0, timestamp: '2 days ago' },
];

const templateCode: Record<string, string> = {
  python3: `import json, os

# Parse input from environment
input_data = json.loads(os.environ.get('TOOL_INPUT', '{}'))

# Your tool logic here
result = {
    "message": "Hello from custom Python tool!",
    "input_received": input_data,
}

# Output must be JSON on the last line of stdout
print(json.dumps(result))`,
  node20: `// Parse input from environment
const input = JSON.parse(process.env.TOOL_INPUT || '{}');

// Your tool logic here
const result = {
  message: 'Hello from custom Node.js tool!',
  inputReceived: input,
};

// Output must be JSON on the last line of stdout
console.log(JSON.stringify(result));`,
  bash: `#!/bin/bash
# Input is available as $TOOL_INPUT environment variable
INPUT="$TOOL_INPUT"

# Your tool logic here
echo "Processing input: $INPUT"

# Output must be JSON on the last line of stdout
echo '{"message": "Hello from custom Bash tool!", "status": "ok"}'`,
  deno: `// Parse input from environment
const input = JSON.parse(Deno.env.get('TOOL_INPUT') || '{}');

// Your tool logic here
const result = {
  message: 'Hello from custom Deno tool!',
  inputReceived: input,
};

// Output must be JSON on the last line of stdout
console.log(JSON.stringify(result));`,
};

export default function CustomToolsPage() {
  const [activeTab, setActiveTab] = useState('tools');
  const [showCreate, setShowCreate] = useState(false);
  const [createRuntime, setCreateRuntime] = useState('node20');
  const [showDetail, setShowDetail] = useState<string | null>(null);

  const selectedTool = demoTools.find((t) => t.id === showDetail);

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
        <div>
          <h2 className="text-2xl font-bold" style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>Custom Tools</h2>
          <p className="text-sm text-[var(--muted)] mt-1">Upload scripts that your agent can execute in sandboxed Docker containers</p>
        </div>
        <Button onClick={() => setShowCreate(true)}>+ Create Tool</Button>
      </div>

      <div className="mb-6">
        <Tabs
          tabs={[
            { id: 'tools', label: `My Tools (${demoTools.length})` },
            { id: 'executions', label: 'Execution History' },
          ]}
          activeTab={activeTab}
          onChange={setActiveTab}
        />
      </div>

      {activeTab === 'tools' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {demoTools.map((tool) => (
            <Card key={tool.id} hover onClick={() => setShowDetail(tool.id)}>
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <span>{runtimeIcons[tool.runtime]}</span>
                  <div>
                    <h4 className="font-semibold text-sm">{tool.name}</h4>
                    <p className="text-[10px] text-[var(--muted)]">{runtimeOptions.find((r) => r.value === tool.runtime)?.label}</p>
                  </div>
                </div>
                <Badge variant={tool.status === 'active' ? 'success' : 'warning'}>{tool.status}</Badge>
              </div>
              <p className="text-xs text-[var(--muted)] leading-relaxed mb-3">{tool.description}</p>
              <div className="flex items-center justify-between text-[10px] text-[var(--muted)] pt-3 border-t border-[var(--card-border)]">
                <span>{tool.executions} runs</span>
                <span>avg {tool.avgDurationMs}ms</span>
                <span>Last: {tool.lastRun}</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      {activeTab === 'executions' && (
        <Card padding="sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--card-border)]">
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--muted)] uppercase">Tool</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--muted)] uppercase">Status</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--muted)] uppercase">Duration</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--muted)] uppercase">Exit Code</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--muted)] uppercase">Time</th>
                </tr>
              </thead>
              <tbody>
                {demoExecutions.map((exec) => (
                  <tr key={exec.id} className="border-b border-[var(--card-border)] last:border-0 hover:bg-white/[0.02]">
                    <td className="py-3 px-4 text-xs font-medium">{exec.toolName}</td>
                    <td className="py-3 px-4">
                      <Badge variant={exec.status === 'success' ? 'success' : 'error'}>{exec.status}</Badge>
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-[var(--muted)]">{exec.durationMs}ms</td>
                    <td className="py-3 px-4 text-xs font-mono">{exec.exitCode}</td>
                    <td className="py-3 px-4 text-xs text-[var(--muted)]">{exec.timestamp}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Create Tool Dialog */}
      <Dialog open={showCreate} onClose={() => setShowCreate(false)} title="Create Custom Tool">
        <div className="space-y-4">
          <p className="text-sm text-[var(--muted)]">Write a script that your agent can invoke. It runs in an isolated Docker container with resource limits.</p>
          <Input label="Tool Name" placeholder="e.g., Lead Scorer" />
          <Input label="Description" placeholder="What does this tool do?" />
          <Select label="Runtime" value={createRuntime} onChange={setCreateRuntime} options={runtimeOptions} />
          <div>
            <label className="text-sm font-medium text-[var(--muted)]">Source Code</label>
            <div className="mt-1.5 rounded-lg border border-[var(--card-border)] overflow-hidden">
              <div className="bg-white/[0.02] px-3 py-1.5 border-b border-[var(--card-border)] flex items-center justify-between">
                <span className="text-[10px] text-[var(--muted)] font-mono">{runtimeIcons[createRuntime]} {runtimeOptions.find((r) => r.value === createRuntime)?.label}</span>
                <span className="text-[10px] text-[var(--muted)]">Sandboxed execution</span>
              </div>
              <pre className="p-3 text-xs font-mono text-[var(--muted)] leading-relaxed max-h-48 overflow-y-auto whitespace-pre-wrap">
                {templateCode[createRuntime]}
              </pre>
            </div>
          </div>
          <Input label="Dependencies (comma-separated)" placeholder="e.g., axios, lodash" />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Max Execution (ms)" placeholder="30000" />
            <Input label="Max Memory (MB)" placeholder="256" />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="rounded border-[var(--card-border)]" />
            <span className="text-[var(--muted)]">Allow network access</span>
          </label>
          <div className="flex justify-end gap-3 mt-4">
            <Button variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={() => setShowCreate(false)}>Create Tool</Button>
          </div>
        </div>
      </Dialog>

      {/* Tool Detail Dialog */}
      <Dialog open={!!showDetail} onClose={() => setShowDetail(null)} title={selectedTool?.name ?? ''}>
        {selectedTool && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 mb-2">
              <span>{runtimeIcons[selectedTool.runtime]}</span>
              <div>
                <h3 className="font-bold">{selectedTool.name}</h3>
                <p className="text-sm text-[var(--muted)]">{selectedTool.description}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="text-center p-3 rounded-lg bg-white/[0.02] border border-[var(--card-border)]">
                <p className="text-lg font-bold">{selectedTool.executions}</p>
                <p className="text-[10px] text-[var(--muted)]">Total Runs</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-white/[0.02] border border-[var(--card-border)]">
                <p className="text-lg font-bold">{selectedTool.avgDurationMs}ms</p>
                <p className="text-[10px] text-[var(--muted)]">Avg Duration</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-white/[0.02] border border-[var(--card-border)]">
                <p className="text-lg font-bold">{selectedTool.lastRun}</p>
                <p className="text-[10px] text-[var(--muted)]">Last Run</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-white/[0.02] border border-[var(--card-border)]">
                <p className="text-lg font-bold">{selectedTool.createdAt}</p>
                <p className="text-[10px] text-[var(--muted)]">Created</p>
              </div>
            </div>
            <div className="rounded-lg border border-[var(--card-border)] overflow-hidden">
              <div className="bg-white/[0.02] px-3 py-1.5 border-b border-[var(--card-border)]">
                <span className="text-[10px] text-[var(--muted)] font-mono">{runtimeIcons[selectedTool.runtime]} {runtimeOptions.find((r) => r.value === selectedTool.runtime)?.label}</span>
              </div>
              <pre className="p-3 text-xs font-mono text-[var(--muted)] leading-relaxed max-h-40 overflow-y-auto whitespace-pre-wrap">
                {templateCode[selectedTool.runtime]}
              </pre>
            </div>
            <div className="flex justify-end gap-3 mt-4">
              <Button size="sm" variant="danger">Delete</Button>
              <Button size="sm" variant="outline">Edit</Button>
              <Button size="sm" onClick={() => setShowDetail(null)}>Test Run</Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
