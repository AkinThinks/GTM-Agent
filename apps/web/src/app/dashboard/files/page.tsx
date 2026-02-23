'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc/client';
import { Card, Button, Badge, Select, Skeleton, EmptyState } from '@/components/ui';
import { FileText, Image, Video, File, Download, Trash2, FolderOpen } from 'lucide-react';

// ─── Helpers ──────────────────────────────────────────────────────

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function formatDate(date: Date | string): string {
  const d = new Date(date);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// ─── Constants ────────────────────────────────────────────────────

const FILE_TYPE_ICONS: Record<string, React.ReactNode> = {
  document: <FileText size={16} />,
  pdf: <FileText size={16} />,
  image: <Image size={16} />,
  video: <Video size={16} />,
  spreadsheet: <FileText size={16} />,
  presentation: <FileText size={16} />,
  csv: <FileText size={16} />,
};

const FILE_TYPE_COLORS: Record<string, string> = {
  document: 'bg-blue-500/10 text-blue-400',
  pdf: 'bg-red-500/10 text-red-400',
  image: 'bg-purple-500/10 text-purple-400',
  video: 'bg-amber-500/10 text-amber-400',
  spreadsheet: 'bg-emerald-500/10 text-emerald-400',
  presentation: 'bg-orange-500/10 text-orange-400',
  csv: 'bg-teal-500/10 text-teal-400',
};

const FILE_TYPE_OPTIONS = [
  { value: '', label: 'All Types' },
  { value: 'document', label: 'Document' },
  { value: 'pdf', label: 'PDF' },
  { value: 'image', label: 'Image' },
  { value: 'video', label: 'Video' },
  { value: 'spreadsheet', label: 'Spreadsheet' },
  { value: 'presentation', label: 'Presentation' },
  { value: 'csv', label: 'CSV' },
];

const CREATED_BY_OPTIONS = [
  { value: '', label: 'All Creators' },
  { value: 'agent', label: 'Agent' },
  { value: 'user', label: 'User' },
];

// ─── Component ────────────────────────────────────────────────────

export default function FilesPage() {
  const [fileTypeFilter, setFileTypeFilter] = useState('');
  const [createdByFilter, setCreatedByFilter] = useState('');

  const files = trpc.files.list.useQuery({
    limit: 50,
    offset: 0,
    fileType: fileTypeFilter || undefined,
    createdBy: createdByFilter || undefined,
  });

  const utils = trpc.useUtils();

  const deleteFile = trpc.files.delete.useMutation({
    onSuccess: () => {
      utils.files.list.invalidate();
    },
  });

  const handleDownload = async (fileId: string) => {
    try {
      const result = await utils.files.getDownloadUrl.fetch({ id: fileId });
      if (result?.downloadUrl) {
        window.open(result.downloadUrl, '_blank');
      }
    } catch {
      // Download URL fetch failed silently
    }
  };

  const items = files.data?.items ?? [];
  const total = files.data?.total ?? 0;

  return (
    <div style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>
      {/* Header */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold">Files</h2>
        <p className="text-sm text-[var(--muted)] mt-1">
          Documents, images, and assets created by you or the agent
        </p>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-end gap-4 mb-6">
        <div className="w-48">
          <Select
            label="File Type"
            value={fileTypeFilter}
            onChange={setFileTypeFilter}
            options={FILE_TYPE_OPTIONS}
          />
        </div>
        <div className="w-48">
          <Select
            label="Created By"
            value={createdByFilter}
            onChange={setCreatedByFilter}
            options={CREATED_BY_OPTIONS}
          />
        </div>
        {(fileTypeFilter || createdByFilter) && (
          <button
            onClick={() => {
              setFileTypeFilter('');
              setCreatedByFilter('');
            }}
            className="text-xs text-[var(--primary)] hover:underline cursor-pointer pb-2.5"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Files table */}
      <Card padding="sm">
        {files.isLoading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4">
                <Skeleton className="h-9 w-9 rounded-lg" />
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-5 w-14 rounded-full" />
                <Skeleton className="h-4 w-24" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<FolderOpen size={28} />}
            title="No files yet"
            description={
              fileTypeFilter || createdByFilter
                ? 'No files match your current filters. Try adjusting or clearing them.'
                : 'Files created by you or the agent will appear here. Documents, reports, images, and more.'
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.06]">
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--muted)] uppercase tracking-wider">
                    File
                  </th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--muted)] uppercase tracking-wider">
                    Type
                  </th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--muted)] uppercase tracking-wider">
                    Size
                  </th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--muted)] uppercase tracking-wider">
                    Creator
                  </th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--muted)] uppercase tracking-wider">
                    Created
                  </th>
                  <th className="text-right py-3 px-4 text-xs font-medium text-[var(--muted)] uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((file) => {
                  const iconClass = FILE_TYPE_COLORS[file.fileType] ?? 'bg-white/10 text-[var(--muted)]';
                  const icon = FILE_TYPE_ICONS[file.fileType] ?? <File size={16} />;

                  return (
                    <tr
                      key={file.id}
                      className="border-b border-white/[0.04] hover:bg-white/[0.03] transition-colors"
                    >
                      {/* File name with icon */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${iconClass}`}
                          >
                            {icon}
                          </div>
                          <span className="font-medium text-[var(--foreground)] truncate max-w-[240px]">
                            {file.name}
                          </span>
                        </div>
                      </td>

                      {/* Type badge */}
                      <td className="py-3 px-4">
                        <Badge variant="default">{file.fileType}</Badge>
                      </td>

                      {/* Size */}
                      <td className="py-3 px-4 text-[var(--muted)]">
                        {file.fileSizeBytes ? formatFileSize(file.fileSizeBytes) : '--'}
                      </td>

                      {/* Creator */}
                      <td className="py-3 px-4">
                        {file.createdBy ? (
                          <Badge variant={file.createdBy === 'agent' ? 'info' : 'success'}>
                            {file.createdBy}
                          </Badge>
                        ) : (
                          <span className="text-[var(--muted)]">--</span>
                        )}
                      </td>

                      {/* Date */}
                      <td className="py-3 px-4 text-[var(--muted)] text-xs">
                        {formatDate(file.createdAt)}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleDownload(file.id)}
                            className="p-1.5 rounded-md hover:bg-white/5 text-[var(--muted)] hover:text-[var(--foreground)] transition-colors duration-200 cursor-pointer"
                            title="Download"
                          >
                            <Download size={14} />
                          </button>
                          <button
                            onClick={() => deleteFile.mutate({ id: file.id })}
                            className="p-1.5 rounded-md hover:bg-red-500/10 text-[var(--muted)] hover:text-red-400 transition-colors duration-200 cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Results count */}
        {total > 0 && (
          <div className="px-4 py-3 border-t border-white/[0.06] text-xs text-[var(--muted)]">
            Showing {items.length} of {total} files
          </div>
        )}
      </Card>
    </div>
  );
}
