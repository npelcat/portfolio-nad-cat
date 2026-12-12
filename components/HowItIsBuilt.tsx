import { ExternalLink } from "lucide-react";
import Section from "@/components/ui/Section";
import { ENERGY_BUILD } from "@/content/energy";

export default function HowItIsBuilt() {
  return (
    <Section id="construction" title={ENERGY_BUILD.title}>
      <ul className="grid gap-x-12 gap-y-8 md:grid-cols-2">
        {ENERGY_BUILD.points.map((point) => (
          <li key={point.label} className="text-sm">
            <p className="font-medium">{point.label}</p>
            <p className="mt-1 leading-relaxed text-fg-muted">{point.text}</p>
          </li>
        ))}
      </ul>
      <a
        href={ENERGY_BUILD.githubHref}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-10 inline-flex items-center gap-2 text-sm font-medium text-accent underline-offset-4 hover:underline"
      >
        {ENERGY_BUILD.githubLabel}
        <ExternalLink className="h-4 w-4" aria-hidden="true" />
      </a>
    </Section>
  );
}
