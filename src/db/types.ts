/** Saved lists that power autocomplete. Grow automatically as forms are saved. */
export type ListKind = 'staff' | 'worker' | 'asset' | 'location' | 'project';

export type ListItem = {
  id: number;
  kind: ListKind;
  value: string;
  use_count: number;
  last_used_at: string | null;
};

/** One row of the 4Gas monitor issuance log: a single issue → return cycle. */
export type Checkout = {
  id: number;
  asset: string;
  issued_on: string; // YYYY-MM-DD
  location: string;
  job_number: string | null;
  project: string | null;
  issued_by: string; // staff member handing it out
  issued_to: string; // person taking the monitor into the field
  issue_signature: string; // serialized strokes (see lib/signature)

  returned_on: string | null; // YYYY-MM-DD, null while out
  returned_by: string | null; // person bringing it back
  received_by: string | null; // staff member checking it in
  damaged: number | null; // 0/1
  comments: string | null;
  return_signature: string | null;

  created_at: string;
  updated_at: string;
};

export type CheckoutStatus = 'out' | 'returned' | 'all';

export type CheckoutQuery = {
  status?: CheckoutStatus;
  search?: string;
  from?: string; // YYYY-MM-DD, compared to issued_on
  to?: string;
  damagedOnly?: boolean;
};
