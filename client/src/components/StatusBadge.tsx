import React from 'react';
import { cn } from '@/lib/utils';
import { Check, X, Loader2, Clock, AlertTriangle } from 'lucide-react';

type Status = 'completed' | 'failed' | 'processing' | 'pending' | 'warning';

interface StatusBadgeProps {
  status: Status;
  label?: string;
  className?: string;
}

const statusConfig: Record<Status, {
  icon: typeof Check;
  color: string;
  bg: string;
  defaultLabel: string;
}> = {
  completed: {
    icon: Check,
    color: 'text-success',
    bg: 'bg-success/10',
    defaultLabel: 'Completed',
  },
  failed: {
    icon: X,
    color: 'text-destructive',
    bg: 'bg-destructive/10',
    defaultLabel: 'Failed',
  },
  processing: {
    icon: Loader2,
    color: 'text-primary',
    bg: 'bg-primary/10',
    defaultLabel: 'Processing',
  },
  pending: {
    icon: Clock,
    color: 'text-muted-foreground',
    bg: 'bg-muted',
    defaultLabel: 'Pending',
  },
  warning: {
    icon: AlertTriangle,
    color: 'text-warning',
    bg: 'bg-warning/10',
    defaultLabel: 'Warning',
  },
};

export function StatusBadge({ status, label, className }: StatusBadgeProps) {
  const config = statusConfig[status];
  const Icon = config.icon;
  const isSpinning = status === 'processing';

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium',
        config.bg,
        config.color,
        className
      )}
    >
      <Icon className={cn('h-3 w-3', isSpinning && 'animate-spin')} />
      {label || config.defaultLabel}
    </span>
  );
}
