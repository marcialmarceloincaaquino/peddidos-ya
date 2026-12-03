"use client";

import type { UserRole } from "@pedidos-ya/shared";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface NavLink {
  href: string;
  label: string;
}

const BASE_LINKS: NavLink[] = [
  { href: "/dashboard", label: "Resumen" },
  { href: "/orders", label: "Pedidos" },
  { href: "/products", label: "Productos" },
  { href: "/settings", label: "Configuración" },
];

const ADMIN_LINKS: NavLink[] = [
  { href: "/drivers", label: "Repartidores" },
  { href: "/merchants", label: "Comercios" },
];

function LinkList({ links, pathname, horizontal }: { links: NavLink[]; pathname: string; horizontal?: boolean }) {
  return (
    <>
      {links.map((link) => {
        const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`shrink-0 rounded-lg px-3 py-2 text-sm font-medium transition ${
              active
                ? "bg-brand-50 text-brand-700"
                : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
            } ${horizontal ? "" : "block"}`}
          >
            {link.label}
          </Link>
        );
      })}
    </>
  );
}

export function Sidebar({ role }: { role: UserRole }) {
  const pathname = usePathname();
  const links = role === "admin" ? [...BASE_LINKS, ...ADMIN_LINKS] : BASE_LINKS;

  return (
    <>
      <aside className="hidden w-64 shrink-0 border-r border-neutral-200 bg-white p-5 md:flex md:flex-col">
        <div className="mb-8 px-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-600">Peddidos Llallagua - Norte Potosí</p>
          <p className="mt-1 text-sm font-semibold text-neutral-900">
            {role === "admin" ? "Administración" : "Mi comercio"}
          </p>
        </div>
        <nav className="flex flex-col gap-1">
          <LinkList links={links} pathname={pathname} />
        </nav>
        <p className="mt-auto px-2 pt-8 text-xs text-neutral-400">
          v0.1 · Express + PostGIS
        </p>
      </aside>

      <nav className="flex gap-1 overflow-x-auto border-b border-neutral-200 bg-white px-3 py-2 md:hidden">
        <LinkList links={links} pathname={pathname} horizontal />
      </nav>
    </>
  );
}
