import type { ReactNode } from 'react';
import { actions, type Decision, type Tone, type View } from './gate.ts';

export const viewNames: Record<View, string> = { guided: 'Guided', compact: 'Compact' };

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function ActionStatus({ record }: { record: Decision }) {
  return <Badge tone={record.action === 'approve' ? 'green' : 'amber'}>{actions[record.action].status}</Badge>;
}
