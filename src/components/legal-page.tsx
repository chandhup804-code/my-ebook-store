import type { ReactNode } from "react";
import { SitePage } from "@/components/site-shell";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <SitePage>
      <article className="container-page max-w-3xl py-12">
        <h1 className="text-3xl font-extrabold">{title}</h1>
        <div className="mt-8 space-y-6 leading-relaxed text-muted-foreground [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-foreground [&_li]:ml-5 [&_li]:list-disc">
          {children}
        </div>
      </article>
    </SitePage>
  );
}
