'use client';

import { trpc } from '@/lib/trpc/client';
import { Dialog, Button, useToast } from '@/components/ui';
import { Globe } from 'lucide-react';

interface PublishDialogProps {
  skillId: string;
  open: boolean;
  onClose: () => void;
  onPublished: () => void;
}

export function PublishDialog({ skillId, open, onClose, onPublished }: PublishDialogProps) {
  const { toast } = useToast();

  const publishMutation = trpc.skillStore.publishSkill.useMutation({
    onSuccess: () => {
      toast('success', 'Skill published to the community!');
      onPublished();
      onClose();
    },
    onError: (err) => {
      toast('error', err.message || 'Failed to publish skill');
    },
  });

  return (
    <Dialog open={open} onClose={onClose} title="Publish Skill">
      <div className="flex flex-col items-center text-center py-2">
        <div className="w-12 h-12 rounded-xl bg-[var(--primary)]/10 flex items-center justify-center text-[var(--primary)] mb-4">
          <Globe size={24} />
        </div>

        <p className="text-sm text-[var(--foreground)] font-medium mb-2">
          Publish this skill to the community?
        </p>

        <p className="text-xs text-[var(--muted)] mb-6 max-w-sm">
          Once published, other SalesParrot users will be able to discover, install, and use this
          skill. Published skills cannot be unpublished. Make sure your skill is well-tested and
          documented before publishing.
        </p>

        <div className="flex gap-3 w-full">
          <Button
            variant="ghost"
            className="flex-1"
            onClick={onClose}
            disabled={publishMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            className="flex-1"
            onClick={() => publishMutation.mutate({ skillId })}
            loading={publishMutation.isPending}
          >
            Publish
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
