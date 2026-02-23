'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc/client';
import { Card, Button, Input } from '@/components/ui';

export default function ContactsPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const limit = 20;

  const contacts = trpc.contacts.list.useQuery({
    limit,
    offset: page * limit,
    search: search || undefined,
  });

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Contacts</h2>

      {/* Search */}
      <div className="mb-4">
        <Input
          type="text"
          placeholder="Search by name, email, or company..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
        />
      </div>

      <Card>
        {contacts.isLoading ? (
          <p className="text-[var(--muted)]">Loading...</p>
        ) : contacts.data?.contacts.length === 0 ? (
          <p className="text-[var(--muted)]">No contacts found.</p>
        ) : (
          <>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[var(--muted)] border-b border-[var(--card-border)]">
                  <th className="pb-2">Name</th>
                  <th className="pb-2">Email</th>
                  <th className="pb-2">Title</th>
                  <th className="pb-2">Company</th>
                  <th className="pb-2">Score</th>
                </tr>
              </thead>
              <tbody>
                {contacts.data?.contacts.map((contact) => (
                  <tr key={contact.id} className="border-b border-[var(--card-border)]">
                    <td className="py-3 font-medium">
                      {contact.firstName} {contact.lastName}
                    </td>
                    <td className="py-3">{contact.email}</td>
                    <td className="py-3 text-[var(--muted)]">{contact.title}</td>
                    <td className="py-3">{contact.company}</td>
                    <td className="py-3 text-[var(--muted)]">
                      {contact.leadScore ?? 0}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex justify-between items-center mt-4 pt-4 border-t border-[var(--card-border)]">
              <Button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                variant="outline"
                size="sm"
              >
                Previous
              </Button>
              <span className="text-sm text-[var(--muted)]">
                {contacts.data?.total ?? 0} contacts total
              </span>
              <Button
                onClick={() => setPage((p) => p + 1)}
                disabled={(page + 1) * limit >= (contacts.data?.total ?? 0)}
                variant="outline"
                size="sm"
              >
                Next
              </Button>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
