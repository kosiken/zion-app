"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { contentTypes, GENERIC_TYPE_KEYS } from "@/lib/content";

export function Nav({ isOwner }: { isOwner: boolean }) {
  const pathname = usePathname();
  const links = [
    { href: "/trivia", label: contentTypes["trivia-sets"].label },
    { href: "/leaderboard", label: "Leaderboard" },
    ...GENERIC_TYPE_KEYS.map((key) => ({ href: `/${key}`, label: contentTypes[key].label })),
  ];
  if (isOwner) links.push({ href: "/editors", label: "Editors" });
  return (
    <nav className="mt-1 flex flex-wrap gap-1">
      {links.map(({ href, label }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            className={`rounded-pill px-3 py-1.5 text-sm font-medium ${active ? "bg-accent text-pine" : "text-secondary hover:bg-surface-raised hover:text-primary focus-visible:outline-2 focus-visible:outline-accent"}`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
