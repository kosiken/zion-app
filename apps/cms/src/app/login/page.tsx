import { redirect } from "next/navigation";
import { getSessionUser, isEditor } from "@/lib/session";
import { LoginForm } from "@/components/LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const { denied } = await searchParams;
  const user = await getSessionUser().catch(() => null);
  if (user && !denied && (await isEditor(user.uid).catch(() => false))) redirect("/");
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
        <p className="text-xs uppercase tracking-wide text-stone-500">Zion · The City of God</p>
        <h1 className="mb-1 text-xl font-semibold">Content editor</h1>
        <p className="mb-4 text-sm text-stone-600">Sign in with your Firebase editor account.</p>
        {denied && (
          <p className="mb-3 rounded bg-amber-50 p-2 text-sm text-amber-800">
            {user ? `Your account (UID ${user.uid}) no longer has editor access.` : "Editor access needed."}
          </p>
        )}
        <LoginForm />
      </div>
    </main>
  );
}
