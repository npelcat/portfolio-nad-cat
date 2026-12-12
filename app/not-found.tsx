import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/ui/ButtonLink";

export const metadata: Metadata = {
  title: "Page introuvable",
};

export default function NotFound() {
  return (
    // min-h keeps the footer low on large screens, like on the other pages.
    <div className="container-page min-h-[70vh] pt-28 pb-20 md:pt-32">
      <p className="font-mono text-xs uppercase tracking-widest text-fg-muted">
        Erreur 404
      </p>
      <h1 className="mt-4 text-4xl font-medium leading-[1.1] tracking-tight md:text-5xl">
        Page introuvable
      </h1>
      <p className="mt-6 max-w-xl text-fg-muted">
        Cette page n&apos;existe pas ou a été déplacée.
      </p>
      <Link href="/" className={`${buttonClass()} mt-10`}>
        Retour à l&apos;accueil
      </Link>
    </div>
  );
}
