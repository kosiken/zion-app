"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { contentTypes, TYPE_KEYS } from "@/lib/content";

export function Nav() {
  const pathname = usePathname();
  return (
    <nav className="mt-1 flex flex-wrap gap-1">
      {TYPE_KEYS.map((key) => {
        const active = pathname === `/${key}` || pathname.startsWith(`/${key}/`);
        return (
          <Link
            key={key}
            href={`/${key}`}
            className={`rounded-md px-3 py-1.5 text-sm font-medium ${active ? "bg-stone-900 text-white" : "text-stone-700 hover:bg-stone-200"}`}
          >
            {contentTypes[key].label}
          </Link>
        );
      })}
    </nav>
  );
}
