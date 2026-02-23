'use client';

import { useState } from 'react';
import { Card, Button, Badge, Input, Dialog, Tabs, Select } from '@/components/ui';
import { MailPlus } from 'lucide-react';

const roles = [
  { value: 'owner', label: 'Owner', description: 'Full access. Can delete workspace.' },
  { value: 'admin', label: 'Admin', description: 'All permissions except workspace deletion.' },
  { value: 'manager', label: 'Manager', description: 'Manage campaigns, playbooks, contacts. No billing or team changes.' },
  { value: 'operator', label: 'Operator', description: 'Run agents, view contacts. Cannot create or modify campaigns.' },
  { value: 'viewer', label: 'Viewer', description: 'Read-only access to dashboards and analytics.' },
];

const roleColors: Record<string, string> = {
  owner: 'bg-amber-500/10 text-amber-400',
  admin: 'bg-purple-500/10 text-purple-400',
  manager: 'bg-blue-500/10 text-blue-400',
  operator: 'bg-teal-500/10 text-teal-400',
  viewer: 'bg-zinc-500/10 text-zinc-400',
};

const demoMembers = [
  { id: 'm_1', name: 'Kiril M.', email: 'kiril@salesparrot.ai', role: 'owner', status: 'active', lastActive: 'Now', avatar: 'KM' },
  { id: 'm_2', name: 'Sarah Chen', email: 'sarah@acme.com', role: 'admin', status: 'active', lastActive: '10 min ago', avatar: 'SC' },
  { id: 'm_3', name: 'James Wilson', email: 'james@acme.com', role: 'manager', status: 'active', lastActive: '1 hr ago', avatar: 'JW' },
  { id: 'm_4', name: 'Maria Garcia', email: 'maria@acme.com', role: 'operator', status: 'active', lastActive: '3 hr ago', avatar: 'MG' },
];

const demoPendingInvites = [
  { id: 'inv_1', email: 'new-hire@acme.com', role: 'operator', sentAt: '2 days ago', expiresAt: '5 days' },
  { id: 'inv_2', email: 'contractor@agency.io', role: 'viewer', sentAt: '5 hr ago', expiresAt: '7 days' },
];

const demoAuditLog = [
  { id: 'a_1', actor: 'Kiril M.', action: 'connector.connected', resource: 'HubSpot', timestamp: '10 min ago' },
  { id: 'a_2', actor: 'Sarah Chen', action: 'campaign.created', resource: 'Q1 Outbound', timestamp: '1 hr ago' },
  { id: 'a_3', actor: 'Agent', action: 'contact.enriched', resource: 'john@techcorp.io', timestamp: '2 hr ago' },
  { id: 'a_4', actor: 'Kiril M.', action: 'team.member_invited', resource: 'new-hire@acme.com', timestamp: '2 days ago' },
  { id: 'a_5', actor: 'API Key', action: 'agent.run_started', resource: 'Playbook: Lead Qualification', timestamp: '3 days ago' },
];

export default function TeamPage() {
  const [activeTab, setActiveTab] = useState('members');
  const [showInvite, setShowInvite] = useState(false);
  const [inviteRole, setInviteRole] = useState('operator');
  const [showRoleEdit, setShowRoleEdit] = useState<string | null>(null);

  const editingMember = demoMembers.find((m) => m.id === showRoleEdit);

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
        <div>
          <h2 className="text-2xl font-bold" style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>Team</h2>
          <p className="text-sm text-[var(--muted)] mt-1">Manage team members, roles, permissions, and audit trail</p>
        </div>
        <Button onClick={() => setShowInvite(true)}>+ Invite Member</Button>
      </div>

      <div className="mb-6">
        <Tabs
          tabs={[
            { id: 'members', label: `Members (${demoMembers.length})` },
            { id: 'invites', label: `Pending Invites (${demoPendingInvites.length})` },
            { id: 'roles', label: 'Roles & Permissions' },
            { id: 'audit', label: 'Audit Log' },
          ]}
          activeTab={activeTab}
          onChange={setActiveTab}
        />
      </div>

      {activeTab === 'members' && (
        <div className="space-y-3">
          {demoMembers.map((member) => (
            <Card key={member.id}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#FF6B35]/20 to-[#FF6B35]/5 border border-[#FF6B35]/20 flex items-center justify-center">
                    <span className="text-xs font-bold text-[#FF6B35]">{member.avatar}</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold text-sm">{member.name}</h4>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${roleColors[member.role]}`}>{member.role}</span>
                    </div>
                    <p className="text-xs text-[var(--muted)]">{member.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right hidden sm:block">
                    <p className="text-xs text-[var(--muted)]">Last active</p>
                    <p className="text-xs font-medium">{member.lastActive}</p>
                  </div>
                  {member.role !== 'owner' && (
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => setShowRoleEdit(member.id)}>Edit Role</Button>
                      <Button size="sm" variant="ghost">Remove</Button>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {activeTab === 'invites' && (
        <div className="space-y-3">
          {demoPendingInvites.map((invite) => (
            <Card key={invite.id}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-white/[0.03] border border-white/[0.06] flex items-center justify-center">
                    <MailPlus size={18} />
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm">{invite.email}</h4>
                    <p className="text-xs text-[var(--muted)]">
                      Role: <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${roleColors[invite.role]}`}>{invite.role}</span>
                      <span className="ml-2">Sent {invite.sentAt}</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <p className="text-xs text-[var(--muted)] hidden sm:block">Expires in {invite.expiresAt}</p>
                  <Button size="sm" variant="outline">Resend</Button>
                  <Button size="sm" variant="ghost">Revoke</Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {activeTab === 'roles' && (
        <div className="space-y-4">
          <p className="text-sm text-[var(--muted)]">Each role has a fixed set of permissions. Enterprise plans can customize these per-role.</p>
          <div className="grid gap-4">
            {roles.map((role) => (
              <Card key={role.value} padding="sm">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${roleColors[role.value]}`}>{role.label}</span>
                    </div>
                    <p className="text-xs text-[var(--muted)] mt-2">{role.description}</p>
                  </div>
                  <p className="text-xs text-[var(--muted)]">
                    {demoMembers.filter((m) => m.role === role.value).length} member{demoMembers.filter((m) => m.role === role.value).length !== 1 ? 's' : ''}
                  </p>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {getPermissionsForRole(role.value).map((perm) => (
                    <span key={perm} className="px-2 py-0.5 rounded bg-white/[0.04] text-[10px] text-[var(--muted)] border border-white/[0.06]">{perm}</span>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'audit' && (
        <Card padding="sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--card-border)]">
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--muted)] uppercase">Actor</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--muted)] uppercase">Action</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--muted)] uppercase">Resource</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--muted)] uppercase">Time</th>
                </tr>
              </thead>
              <tbody>
                {demoAuditLog.map((entry) => (
                  <tr key={entry.id} className="border-b border-[var(--card-border)] last:border-0 hover:bg-white/[0.02]">
                    <td className="py-3 px-4 text-xs font-medium">{entry.actor}</td>
                    <td className="py-3 px-4 text-xs font-mono text-[var(--muted)]">{entry.action}</td>
                    <td className="py-3 px-4 text-xs">{entry.resource}</td>
                    <td className="py-3 px-4 text-xs text-[var(--muted)]">{entry.timestamp}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Invite Member Dialog */}
      <Dialog open={showInvite} onClose={() => setShowInvite(false)} title="Invite Team Member">
        <div className="space-y-4">
          <Input label="Email Address" type="email" placeholder="colleague@company.com" />
          <Select label="Role" value={inviteRole} onChange={setInviteRole} options={roles.filter((r) => r.value !== 'owner').map((r) => ({ value: r.value, label: r.label }))} />
          <div className="p-3 rounded-lg bg-white/[0.02] border border-[var(--card-border)]">
            <p className="text-xs text-[var(--muted)]">{roles.find((r) => r.value === inviteRole)?.description}</p>
          </div>
          <div className="flex justify-end gap-3 mt-4">
            <Button variant="ghost" onClick={() => setShowInvite(false)}>Cancel</Button>
            <Button onClick={() => setShowInvite(false)}>Send Invite</Button>
          </div>
        </div>
      </Dialog>

      {/* Edit Role Dialog */}
      <Dialog open={!!showRoleEdit} onClose={() => setShowRoleEdit(null)} title={`Edit Role — ${editingMember?.name ?? ''}`}>
        {editingMember && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#FF6B35]/20 to-[#FF6B35]/5 border border-[#FF6B35]/20 flex items-center justify-center">
                <span className="text-xs font-bold text-[#FF6B35]">{editingMember.avatar}</span>
              </div>
              <div>
                <h4 className="font-semibold text-sm">{editingMember.name}</h4>
                <p className="text-xs text-[var(--muted)]">{editingMember.email}</p>
              </div>
            </div>
            <Select
              label="New Role"
              value={editingMember.role}
              onChange={() => {}}
              options={roles.filter((r) => r.value !== 'owner').map((r) => ({ value: r.value, label: r.label }))}
            />
            <div className="flex justify-end gap-3 mt-4">
              <Button variant="ghost" onClick={() => setShowRoleEdit(null)}>Cancel</Button>
              <Button onClick={() => setShowRoleEdit(null)}>Update Role</Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}

function getPermissionsForRole(role: string): string[] {
  const perms: Record<string, string[]> = {
    owner: ['All Permissions', 'Delete Workspace', 'Transfer Ownership'],
    admin: ['Manage Team', 'Manage Billing', 'Manage Connectors', 'Run Agent', 'Manage Campaigns', 'Manage Playbooks', 'View Analytics', 'Manage Webhooks', 'Manage API Keys'],
    manager: ['Run Agent', 'Manage Campaigns', 'Manage Playbooks', 'Manage Contacts', 'View Analytics', 'Configure Connectors'],
    operator: ['Run Agent', 'View Contacts', 'View Campaigns', 'View Analytics'],
    viewer: ['View Dashboard', 'View Analytics', 'View Contacts'],
  };
  return perms[role] ?? [];
}
