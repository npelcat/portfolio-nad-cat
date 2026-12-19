import { ExternalLink } from "lucide-react";
import Section from "@/components/ui/Section";

type HowItIsBuiltProps = {
  title: string;
  points: { label: string; text: string }[];
  githubLabel: string;
  githubHref: string;
};

export default function HowItIsBuilt({ title, points, githubLabel, githubHref }: HowItIsBuiltProps) {
  return (
    <Section id="construction" title={title}>
      <ul className="grid gap-x-12 gap-y-8 md:grid-cols-2">
        {points.map((point) => (
          <li key={point.label} className="text-sm">
            <p className="font-medium">{point.label}</p>
            <p className="mt-1 leading-relaxed text-fg-muted">{point.text}</p>
          </li>
        ))}
      </ul>
      <a
        href={githubHref}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-10 inline-flex items-center gap-2 text-sm font-medium text-accent underline-offset-4 hover:underline"
      >
        {githubLabel}
        <ExternalLink className="h-4 w-4" aria-hidden="true" />
      </a>
    </Section>
  );
}
