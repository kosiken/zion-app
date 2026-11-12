import { redirect } from "next/navigation";
import Link from "next/link";
import { getSessionUser } from "@/lib/session";
import { LoginForm } from "@/components/LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const { denied } = await searchParams;
  const user = await getSessionUser().catch(() => null);
  if (user?.role && !denied) redirect("/");
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-(--container-sm) rounded-card border border-border bg-surface p-6">
        <p className="text-eyebrow font-body-medium uppercase text-accent">Zion · The City of God</p>
        <h1 className="mb-1 font-display text-title-sm text-primary">Content editor</h1>
        <p className="mb-4 text-sm text-secondary">Sign in with the Google account an owner invited.</p>
        {denied && (
          <p className="mb-3 rounded-control border border-border-accent bg-surface-raised p-2 text-sm text-accent">
            {user ? `Your account (UID ${user.uid}) no longer has editor access.` : "Editor access needed."}
          </p>
        )}
        <LoginForm />
        <p className="mt-6 text-sm text-secondary">
          <Link href="/privacy" className="text-accent underline">Zion TCOG privacy policy</Link>
        </p>
      </div>
    </main>
  );
}
