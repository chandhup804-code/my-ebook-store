import { createFileRoute, Link } from "@tanstack/react-router";
import { SignInControls } from "@/components/auth-buttons";
import { SitePage } from "@/components/site-shell";

export const Route = createFileRoute("/auth-error")({
  validateSearch: (s: Record<string, unknown>): { error?: string; error_description?: string } => {
    const e = s["error"];
    const d = s["error_description"];
    return { ...(typeof e === "string" ? { error: e } : {}), ...(typeof d === "string" ? { error_description: d.slice(0, 300) } : {}) };
  },
  head: () => ({
    meta: [
      { title: "Sign-in did not complete | My Ebook Store" },
      { name: "description", content: "Sign-in did not complete. Please try again." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthError,
});

function AuthError() {
  const { error, error_description } = Route.useSearch();
  return (
    <SitePage>
      <section className="container-page max-w-lg py-24 text-center">
        <h1 className="text-2xl font-extrabold">Sign-in did not complete</h1>
        <p className="mt-3 text-muted-foreground">
          {error === "access_denied" ? "This account is not allowed to sign in." : (error_description ?? "Something interrupted the sign-in. Please try again.")}
        </p>
        <div className="mt-6 flex justify-center"><SignInControls size="default" /></div>
        <Link to="/" className="mt-6 inline-block text-sm font-semibold text-primary hover:underline">Back to the store</Link>
      </section>
    </SitePage>
  );
}
