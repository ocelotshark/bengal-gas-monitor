export type MemoryKind = 'asset' | 'issuer' | 'receiver' | 'project';

export type MemoryItem = {
  id: number;
  kind: MemoryKind;
  value: string;
  created_at: string;
  updated_at: string;
};

export type IssuanceRecord = {
  id: number;
  asset_id: string;
  issued_at: string;
  location: string;
  job_number: string | null;
  project_name: string | null;
  issuer_name: string;
  receiver_name: string;
  issue_signature: string;
  returned_at: string | null;
  damaged: number | null;
  comments: string | null;
  return_receiver_name: string | null;
  return_signature: string | null;
  created_at: string;
  updated_at: string;
};

export type IssuanceFilter = {
  receiver?: string;
  issuer?: string;
  location?: string;
  jobNumber?: string;
  project?: string;
  dateFrom?: string;
  dateTo?: string;
  status?: 'issued' | 'returned' | 'all';
};
