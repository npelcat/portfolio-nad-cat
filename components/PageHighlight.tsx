import Link from "next/link";
import { ArrowRight } from "lucide-react";

type PageHighlightProps = {
  badge: string;
  title: string;
  text: string;
  linkLabel: string;
  href: string;
  // The dot pulses only for pages that show live data.
  isLive?: boolean;
};

export default function PageHighlight({
  badge,
  title,
  text,
  linkLabel,
  href,
  isLive = false,
}: PageHighlightProps) {
  return (
    <div className="mb-12 flex flex-col gap-6 rounded-lg border border-line bg-surface p-6 md:flex-row md:items-end md:justify-between md:p-8">
      <div className="max-w-2xl">
        <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-accent">
          <span
            className={`h-2 w-2 rounded-full bg-accent ${isLive ? "animate-pulse-dot" : ""}`}
            aria-hidden="true"
          />
          {badge}
        </p>
        <h3 className="mt-3 text-lg font-medium tracking-tight md:text-xl">
          {title}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-fg-muted">
          {text}
        </p>
      </div>
      <Link
        href={href}
        className="inline-flex shrink-0 items-center gap-2 self-start text-sm font-medium text-accent underline-offset-4 hover:underline md:self-auto"
      >
        {linkLabel}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </div>
  );
}
