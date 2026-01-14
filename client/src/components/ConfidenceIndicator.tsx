import React from 'react';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { AlertCircle, CheckCircle, AlertTriangle } from 'lucide-react';

interface ConfidenceIndicatorProps {
  confidence: number; // 0-100
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

function getConfidenceLevel(confidence: number): {
  level: 'high' | 'medium' | 'low';
  color: string;
  bgColor: string;
  icon: typeof CheckCircle;
  label: string;
  description: string;
} {
  if (confidence >= 80) {
    return {
      level: 'high',
      color: 'text-success',
      bgColor: 'bg-success',
      icon: CheckCircle,
      label: 'High Confidence',
      description: 'AI is highly confident in this extraction',
    };
  }
  if (confidence >= 50) {
    return {
      level: 'medium',
      color: 'text-warning',
      bgColor: 'bg-warning',
      icon: AlertTriangle,
      label: 'Medium Confidence',
      description: 'Review recommended - AI is moderately confident',
    };
  }
  return {
    level: 'low',
    color: 'text-destructive',
    bgColor: 'bg-destructive',
    icon: AlertCircle,
    label: 'Low Confidence',
    description: 'Manual verification required',
  };
}

export function ConfidenceIndicator({
  confidence,
  showLabel = false,
  size = 'md',
  className,
}: ConfidenceIndicatorProps) {
  const { level, color, bgColor, icon: Icon, label, description } = getConfidenceLevel(confidence);

  const sizeClasses = {
    sm: 'h-1.5',
    md: 'h-2',
    lg: 'h-3',
  };

  const iconSizes = {
    sm: 'h-3 w-3',
    md: 'h-4 w-4',
    lg: 'h-5 w-5',
  };

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className={cn('flex items-center gap-2', className)}>
          <Icon className={cn(iconSizes[size], color)} />
          <div className="flex-1 min-w-[60px]">
            <div className={cn('w-full bg-muted rounded-full overflow-hidden', sizeClasses[size])}>
              <div
                className={cn('h-full rounded-full transition-all duration-500', bgColor)}
                style={{ width: `${confidence}%` }}
              />
            </div>
          </div>
          {showLabel && (
            <span className={cn('text-xs font-medium', color)}>
              {confidence}%
            </span>
          )}
        </div>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-[200px]">
        <p className="font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </TooltipContent>
    </Tooltip>
  );
}
