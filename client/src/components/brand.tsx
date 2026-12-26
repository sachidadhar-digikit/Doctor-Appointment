import type { SpecialtyIcon as IconName } from '@dbys/shared';
import {
  Activity,
  Baby,
  Bone,
  Brain,
  Ear,
  Eye,
  Heart,
  Smile,
  Sparkles,
  Stethoscope,
  Syringe,
  Venus,
} from 'lucide-react';
import type { ComponentType, SVGProps } from 'react';
import { Link } from 'react-router';
import { cn } from '@/lib/utils';

export function Logo({
  to = '/',
  compact,
  className,
}: {
  to?: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <Link
      to={to}
      className={cn('inline-flex items-center gap-2 rounded-lg', className)}
      aria-label="dbys home"
    >
      <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden>
        <circle cx="16" cy="16" r="16" className="fill-brand" />
        <circle cx="13.6" cy="19.4" r="5.4" fill="none" className="stroke-accent" strokeWidth="3.6" />
        <rect x="18.6" y="6.4" width="3.8" height="20" rx="1.9" className="fill-brand-ink" />
      </svg>
      {!compact && <span className="font-display text-2xl font-bold tracking-tight">dbys</span>}
    </Link>
  );
}

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

const stroke = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const;

// Lucide has no tooth or stomach, so these are drawn to match it.
const Tooth: Icon = (props) => (
  <svg {...stroke} {...props}>
    <path d="M12 5.5C10.5 4 9 3.5 7.5 3.5 5 3.5 3.5 5.5 3.5 8c0 2 .8 3.3 1.4 5 .7 2.2.8 7.5 2.9 7.5 2 0 1.7-5.5 4.2-5.5s2.2 5.5 4.2 5.5c2.100 0 2.200-5.300 2.900-7.500.6-1.7 1.400-3 1.400-5 0-2.500-1.500-4.500-4-4.500-1.500 0-3 .5-4.500 2z" />
  </svg>
);

const Stomach: Icon = (props) => (
  <svg {...stroke} {...props}>
    <path d="M9 2v5c0 2 1 3 3 3 .5-2 2-3.5 4-3.500 2.500 0 4 2.500 4 5.500 0 5-4 9-9 9-3 0-5-1.500-5-3.500 0-1.500 1-2.500 2.500-2.500H11" />
  </svg>
);

const SPECIALTY: Record<IconName, Icon> = {
  stethoscope: Stethoscope,
  heart: Heart,
  sparkles: Sparkles,
  baby: Baby,
  bone: Bone,
  venus: Venus,
  ear: Ear,
  eye: Eye,
  brain: Brain,
  smile: Smile,
  tooth: Tooth,
  stomach: Stomach,
  activity: Activity,
  syringe: Syringe,
};

export function SpecialtyIcon({ name, className }: { name: IconName; className?: string }) {
  const Component = SPECIALTY[name] ?? Stethoscope;
  return <Component className={className} aria-hidden />;
}
