import { redirect } from "next/navigation";
import Link from "next/link";
import { getSessionUser, isAdminEmail } from "@/lib/session";
import { LoginForm } from "@/components/LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const { denied } = await searchParams;
  const user = await getSessionUser().catch(() => null);
  if (user && !denied && (await isAdminEmail(user.email).catch(() => false))) redirect("/");
  return (
    <div className="center-screen">
      <div style={{ width: "100%", maxWidth: 400 }}>
        <LoginForm denied={!!denied} />
        <p className="muted small center" style={{ marginTop: 16 }}>
          <Link href="/privacy" className="link">Zion TCOG privacy policy</Link>
        </p>
      </div>
    </div>
  );
}
