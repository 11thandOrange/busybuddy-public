import type { Widget } from '@busybuddy/shared';
import { Icon, ArrowUpRight } from './Icon';

interface WidgetCardProps {
  widget: Widget;
  active: boolean;
  onActivate: () => void;
  onOpen: () => void;
}

export function WidgetCard({ widget, active, onActivate, onOpen }: WidgetCardProps) {
  return (
    <button
      type="button"
      onMouseEnter={onActivate}
      onFocus={onActivate}
      onClick={onOpen}
      aria-pressed={active}
      className={`group flex items-center gap-4 rounded-card border-2 bg-card p-6 text-left transition-colors hover:border-ink ${
        active ? 'border-ink' : 'border-card'
      }`}
    >
      <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-button bg-honey">
        <Icon svg={widget.icon} className="[&_svg]:h-[22px] [&_svg]:w-[22px]" />
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="font-display text-xl font-bold leading-tight">{widget.name}</span>
        <span className="text-muted">{widget.short}</span>
      </span>
      <span
        className={`ml-auto transition-opacity ${active ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
      >
        <ArrowUpRight />
      </span>
    </button>
  );
}
