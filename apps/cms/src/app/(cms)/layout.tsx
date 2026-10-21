import { requireEditorPage } from "@/lib/session";
import { Nav } from "@/components/Nav";
import { SignOutButton } from "@/components/SignOutButton";

export const dynamic = "force-dynamic";

export default async function CmsLayout({ children }: { children: React.ReactNode }) {
  const editor = await requireEditorPage();
  return (
    <div className="mx-auto max-w-(--container-5xl) p-4">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div>
          <p className="text-eyebrow font-body-medium uppercase text-accent">Zion · Content</p>
          <Nav isOwner={editor.role === "owner"} />
        </div>
        <div className="flex items-center gap-3 text-sm text-secondary">
          <span>{editor.email}</span>
          <SignOutButton />
        </div>
      </header>
      {children}
    </div>
  );
}
