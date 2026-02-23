export type FileType =
  | 'pdf'
  | 'csv'
  | 'xlsx'
  | 'png'
  | 'jpg'
  | 'docx'
  | 'pptx'
  | 'md'
  | 'json'
  | 'other';

export type FileCreator = 'agent' | 'user';

export const FILE_TYPES: FileType[] = [
  'pdf', 'csv', 'xlsx', 'png', 'jpg', 'docx', 'pptx', 'md', 'json', 'other',
];

export interface FileRecord {
  id: string;
  tenantId: string;
  name: string;
  fileType: FileType;
  storagePath: string;
  fileSizeBytes: number;
  createdBy: FileCreator;
  relatedTaskId: string | null;
  relatedContactId: string | null;
  relatedCampaignId: string | null;
  createdAt: string;
}
