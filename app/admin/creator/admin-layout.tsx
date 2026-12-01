"use client";

import {
  ArrowLeft,
  ClipboardList,
  Files,
  Menu,
  Settings,
  WalletCards,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "./order-ledger.css";

const items = [
  { href: "/admin/creator", label: "Hồ sơ Creator", icon: Files },
  { href: "/admin/creator/don-hang", label: "Đơn hàng", icon: ClipboardList },
  { href: "/admin/creator/doi-soat", label: "Đối soát", icon: WalletCards },
  { href: "/admin/creator/cau-hinh", label: "Cấu hình", icon: Settings },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [openAtPath, setOpenAtPath] = useState<string | null>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const open = openAtPath === pathname;
  const active =
    items
      .slice(1)
      .find(
        ({ href }) => pathname === href || pathname.startsWith(href + "/"),
      ) ?? items[0];

  return (
    <div className="creator-ledger">
      <aside
        className="cl-nav"
        onKeyDown={(event) => {
          if (event.key === "Escape" && open) {
            setOpenAtPath(null);
            menuButton.current?.focus();
          }
        }}
      >
        <div className="cl-nav-top">
          <Link
            className="cl-brand"
            href="/admin/creator"
            onClick={() => setOpenAtPath(null)}
          >
            <strong>Bloomie</strong>
            <small>Quản trị Creator</small>
          </Link>
          <button
            type="button"
            ref={menuButton}
            className="cl-menu-toggle"
            aria-controls="creator-admin-nav"
            aria-label={open ? "Đóng menu quản trị" : "Mở menu quản trị"}
            aria-expanded={open}
            onClick={() => setOpenAtPath(open ? null : pathname)}
          >
            {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
        </div>
        <div id="creator-admin-nav" className="cl-nav-content" data-open={open}>
          <nav aria-label="Quản trị Creator">
            {items.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                aria-current={active.href === href ? "page" : undefined}
                onClick={() => setOpenAtPath(null)}
              >
                <Icon size={20} aria-hidden="true" />
                {label}
              </Link>
            ))}
          </nav>
          <Link className="cl-home" href="/">
            <ArrowLeft size={18} aria-hidden="true" /> Về trang chủ Bloomie
          </Link>
        </div>
      </aside>
      <main className="cl-body">{children}</main>
    </div>
  );
}
