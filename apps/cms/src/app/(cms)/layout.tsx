import { requireEditorPage } from "@/lib/session";
import { Nav } from "@/components/Nav";
import { SignOutButton } from "@/components/SignOutButton";

export const dynamic = "force-dynamic";

export default async function CmsLayout({ children }: { children: React.ReactNode }) {
  const editor = await requireEditorPage();
  return (
    <div className="mx-auto max-w-5xl p-4">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-3">
        <div>
          <p className="text-xs uppercase tracking-wide text-stone-500">Zion · Content</p>
          <Nav />
        </div>
        <div className="flex items-center gap-3 text-sm text-stone-600">
          <span>{editor.email}</span>
          <SignOutButton />
        </div>
      </header>
      {children}
    </div>
  );
}
