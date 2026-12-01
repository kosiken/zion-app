import Link from "next/link";
import { msToLagosInput } from "@/lib/leaderboard";
import { requireAdminPage } from "@/lib/session";
import { CycleForm } from "@/components/CycleForm";

export default async function NewCyclePage() {
  await requireAdminPage();
  return (
    <>
      <header className="page-head">
        <div>
          <Link href="/leaderboard" className="link">← Leaderboard</Link>
          <h1>New cycle</h1>
          <p className="muted">Current Lagos time: {msToLagosInput(Date.now()).replace("T", " ")}</p>
        </div>
      </header>
      <CycleForm id={null} initial={{ title: "", startAt: "", endAt: "" }} status={null} />
    </>
  );
}
