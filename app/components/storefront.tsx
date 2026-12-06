"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, use, useState, type ReactNode } from "react";
import AccountNav from "./account-nav";
import SiteSearch from "./site-search";
import { Icon } from "./bloomie-icon";
import { useCart } from "../lib/cart";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "../home.css";

const navigation = [
  ["Sản phẩm", "#san-pham"],
  ["Cẩm nang", "#cam-nang"],
  ["Về Bloomie", "#loi-ich"],
  ["Học liệu", "#hoc-lieu"],
  ["Creator", "#creator"],
] as const;

function StorefrontCartLink({
  active,
  productIds,
}: {
  active: boolean;
  productIds?: string[] | Promise<string[] | undefined>;
}) {
  const ids = productIds && !Array.isArray(productIds) ? use(productIds) : productIds;
  const { cart } = useCart();
  const count = (ids ?? Object.keys(cart)).reduce(
    (total, id) => total + (cart[id] ?? 0),
    0,
  );
  return (
    <Link
      href="/gio-hang"
      aria-current={active ? "page" : undefined}
      aria-label={count ? `Giỏ hàng, ${count} sản phẩm` : "Giỏ hàng"}
      className="relative grid size-11 place-items-center rounded-full text-[#245c45] transition-colors hover:bg-[#e8f1dd] focus-visible:ring-3 focus-visible:ring-[#f58220]/50"
    >
      <Icon name="bag" className="size-7" />
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute top-0 right-0 grid h-5 min-w-5 place-items-center rounded-full bg-[#f58220] px-1 text-xs font-bold text-white ring-2 ring-[#fffdf8]"
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}

export default function Storefront({
  children,
  home = false,
  productIds,
}: {
  children: ReactNode;
  home?: boolean;
  productIds?: string[] | Promise<string[] | undefined>;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const showHeader = !["/dang-nhap", "/dang-ky", "/quen-mat-khau", "/dat-lai-mat-khau"].includes(pathname);
  function homeLink(href: string) {
    if (home || !href.startsWith("#")) return href;
    return "/" + href;
  }

  return (
    <div className="bloomie-storefront flex min-h-screen flex-col bg-[#fffdf8] text-[#1f3d33]">
      {showHeader && (
        <header className="border-b border-[#1f3d33]/8 bg-[#fffdf8]/95">
          <div className="flex min-h-16 w-full flex-wrap items-center justify-between gap-x-2 gap-y-2 px-3 py-2 sm:px-5 lg:grid lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
            <Link
              href={home ? "#top" : "/"}
              className="group rounded-md text-[25px] font-extrabold tracking-[-.04em] outline-none focus-visible:ring-3 focus-visible:ring-[#f58220]/50 lg:justify-self-center"
              aria-label="Bloomie - Trang chủ"
            >
              bloomie
              <span className="text-[#f58220] transition-colors group-hover:text-[#d96d12]">
                .
              </span>
            </Link>
            <nav
              className="hidden items-center gap-4 lg:flex xl:gap-6"
              aria-label="Điều hướng chính"
            >
              {navigation.map(([item, href]) => (
                <Link
                  key={item}
                  href={homeLink(href)}
                  aria-current={
                    !home && pathname === homeLink(href) ? "page" : undefined
                  }
                  className="rounded-sm py-2 text-base font-bold whitespace-nowrap text-[#346b56] outline-none transition-colors decoration-2 underline-offset-[6px] hover:text-[#245c45] hover:underline focus-visible:ring-3 focus-visible:ring-[#f58220]/50"
                >
                  {item}
                </Link>
              ))}
            </nav>
            <div className="flex items-center gap-1 sm:gap-2 lg:justify-self-center xl:gap-4">
              <SiteSearch sections={navigation} />
              <Suspense fallback={<StorefrontCartLink active={pathname === "/gio-hang"} />}>
                <StorefrontCartLink active={pathname === "/gio-hang"} productIds={productIds} />
              </Suspense>
              <AccountNav />
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="flex size-11 items-center justify-center rounded-full text-[#245c45] outline-none transition hover:bg-[#e8f1dd] active:scale-95 focus-visible:ring-3 focus-visible:ring-[#f58220]/50 lg:hidden"
                aria-label={menuOpen ? "Đóng menu" : "Mở menu"}
                aria-expanded={menuOpen}
              >
                <Icon name={menuOpen ? "close" : "menu"} />
              </button>
            </div>
          </div>
          {menuOpen && (
            <nav
              className="border-t border-[#1f3d33]/8 px-5 py-4 lg:hidden"
              aria-label="Điều hướng mobile"
            >
              {navigation.map(([item, href]) => (
                <Link
                  onClick={() => setMenuOpen(false)}
                  key={item}
                  href={homeLink(href)}
                  className="block rounded-xl px-3 py-3 text-base font-medium outline-none transition hover:bg-[#e8f1dd] focus-visible:ring-3 focus-visible:ring-[#f58220]/50"
                >
                  {item}
                </Link>
              ))}
            </nav>
          )}
        </header>
      )}
      {children}
      <footer className="mt-auto rounded-t-[40px] bg-[#e8f1dd] pt-20 pb-8">
        <div className="mx-auto w-full max-w-[1200px] px-5 md:px-8">
          <div className="grid items-start gap-8 sm:grid-cols-3 lg:grid-cols-12 lg:gap-x-12">
            <div className="sm:col-span-3 lg:col-span-5">
              <Link
                href={home ? "#top" : "/"}
                className="rounded-md font-display text-2xl font-extrabold tracking-[-.04em] outline-none focus-visible:ring-3 focus-visible:ring-[#f58220]/50"
              >
                bloomie<span className="text-[#f58220]">.</span>
              </Link>
              <p className="mt-4 max-w-[360px] text-base leading-[1.6] text-[#4a5568]">
                Học liệu cho trẻ gặp khó khăn trong phát triển trí tuệ, để ba mẹ
                cùng con luyện từng kỹ năng theo nhịp của mình.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                {[
                  {
                    label: "Facebook",
                    href: "https://www.facebook.com/profile.php?id=61596397149518",
                    openInNewTab: true,
                    path: "M14 21v-8h3l.5-3H14V8c0-.9.3-1.5 1.6-1.5H18V3.8a17 17 0 0 0-2.4-.2C13 3.6 11 5.2 11 8v2H8v3h3v8h3Z",
                  },
                  {
                    label: "TikTok",
                    href: "https://www.tiktok.com/",
                    openInNewTab: true,
                    path: "M14 3h3a4 4 0 0 0 4 4v3a7 7 0 0 1-4-1.3V16a5 5 0 1 1-5-5v3a2 2 0 1 0 2 2V3Z",
                  },
                  {
                    label: "Shopee",
                    href: "https://shopee.vn/bloomie111?mmp_pid=an_17392010082&uls_trackid=57a513ot01i6&utm_campaign=-&utm_content=-&utm_medium=affiliates&utm_source=an_17392010082&utm_term=fygmbrt39vgf",
                    openInNewTab: true,
                    path: "M15.941 17.963c.23-1.879-.98-3.077-4.175-4.097c-1.548-.528-2.277-1.22-2.26-2.171c.065-1.056 1.048-1.825 2.352-1.85a5.3 5.3 0 0 1 2.883.89c.116.072.197.06.263-.04c.09-.144.315-.493.39-.62c.051-.08.061-.186-.068-.28c-.185-.137-.704-.415-.983-.532a6.5 6.5 0 0 0-2.511-.514c-1.91.008-3.413 1.215-3.54 2.826q-.122 1.746 1.73 2.827c.263.152 1.68.716 2.244.892c1.774.552 2.695 1.542 2.478 2.697c-.197 1.047-1.299 1.724-2.818 1.744c-1.203-.046-2.287-.537-3.127-1.19l-.141-.11c-.104-.08-.218-.075-.287.03c-.05.077-.376.547-.458.67c-.077.108-.035.168.045.234c.35.293.817.613 1.134.775a6.7 6.7 0 0 0 2.829.727a4.9 4.9 0 0 0 2.075-.354c1.095-.465 1.803-1.394 1.945-2.554M12 1.401c-2.068 0-3.754 1.95-3.833 4.39h7.665C15.751 3.35 14.066 1.4 12 1.4m7.851 22.598l-.08.001l-15.784-.002c-1.074-.04-1.863-.91-1.971-1.991l-.01-.195l-.707-15.526a.46.46 0 0 1 .45-.494h4.975C6.845 2.568 9.16 0 12 0s5.153 2.569 5.275 5.79h4.968a.46.46 0 0 1 .458.483l-.773 15.588l-.007.131c-.094 1.094-.979 1.977-2.07 2.006",
                  },
                  {
                    label: "Instagram",
                    href: "https://www.instagram.com/welcomebloomie?exln=MW52anhzbzVuMmQwcQ%3D%3D&utm_source=qr",
                    openInNewTab: true,
                    path: "M7.03.084c-1.277.06-2.149.264-2.91.563a5.9 5.9 0 0 0-2.124 1.388a5.9 5.9 0 0 0-1.38 2.127C.321 4.926.12 5.8.064 7.076s-.069 1.688-.063 4.947s.021 3.667.083 4.947c.061 1.277.264 2.149.563 2.911c.308.789.72 1.457 1.388 2.123a5.9 5.9 0 0 0 2.129 1.38c.763.295 1.636.496 2.913.552c1.278.056 1.689.069 4.947.063s3.668-.021 4.947-.082c1.28-.06 2.147-.265 2.91-.563a5.9 5.9 0 0 0 2.123-1.388a5.9 5.9 0 0 0 1.38-2.129c.295-.763.496-1.636.551-2.912c.056-1.28.07-1.69.063-4.948c-.006-3.258-.02-3.667-.081-4.947c-.06-1.28-.264-2.148-.564-2.911a5.9 5.9 0 0 0-1.387-2.123a5.9 5.9 0 0 0-2.128-1.38c-.764-.294-1.636-.496-2.914-.55C15.647.009 15.236-.006 11.977 0S8.31.021 7.03.084m.14 21.693c-1.17-.05-1.805-.245-2.228-.408a3.7 3.7 0 0 1-1.382-.895a3.7 3.7 0 0 1-.9-1.378c-.165-.423-.363-1.058-.417-2.228c-.06-1.264-.072-1.644-.08-4.848c-.006-3.204.006-3.583.061-4.848c.05-1.169.246-1.805.408-2.228c.216-.561.477-.96.895-1.382a3.7 3.7 0 0 1 1.379-.9c.423-.165 1.057-.361 2.227-.417c1.265-.06 1.644-.072 4.848-.08c3.203-.006 3.583.006 4.85.062c1.168.05 1.804.244 2.227.408c.56.216.96.475 1.382.895s.681.817.9 1.378c.165.422.362 1.056.417 2.227c.06 1.265.074 1.645.08 4.848c.005 3.203-.006 3.583-.061 4.848c-.051 1.17-.245 1.805-.408 2.23c-.216.56-.477.96-.896 1.38a3.7 3.7 0 0 1-1.378.9c-.422.165-1.058.362-2.226.418c-1.266.06-1.645.072-4.85.079s-3.582-.006-4.848-.06m9.783-16.192a1.44 1.44 0 1 0 1.437-1.442a1.44 1.44 0 0 0-1.437 1.442M5.839 12.012a6.161 6.161 0 1 0 12.323-.024a6.162 6.162 0 0 0-12.323.024M8 12.008A4 4 0 1 1 12.008 16A4 4 0 0 1 8 12.008",
                  },
                ].map(({ label, href, path, openInNewTab }) => (
                  <a
                    key={label}
                    href={href}
                    target={openInNewTab ? "_blank" : undefined}
                    rel={openInNewTab ? "noopener noreferrer" : undefined}
                    aria-label={label}
                    className="grid size-11 place-items-center rounded-full bg-white text-[#245c45] transition-colors hover:bg-[#f4f8ed]"
                  >
                    <svg
                      aria-hidden="true"
                      className="size-5"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path fillRule="evenodd" d={path} />
                    </svg>
                  </a>
                ))}
              </div>
            </div>
            {(
              [
                [
                  "Khám phá",
                  [
                    ["Cẩm nang", "/cam-nang"],
                    ["Sản phẩm", "/san-pham"],
                  ],
                ],
                [
                  "Tài khoản",
                  [
                    ["Thông tin tài khoản", "/tai-khoan"],
                    ["Giỏ hàng", "/gio-hang"],
                  ],
                ],
                [
                  "Cộng tác",
                  [
                    ["Hồ sơ Creator", "/creator/dang-ky"],
                    ["Hỏi đáp", "#faq"],
                  ],
                ],
              ] as const
            ).map(([heading, links]) => (
              <div
                key={heading}
                className="min-w-0 lg:col-span-2 lg:last:col-span-3"
              >
                <h3 className="font-display text-lg font-bold text-[#1f3d33]">
                  {heading}
                </h3>
                <ul className="mt-6 space-y-4">
                  {links.map(([label, href]) => (
                    <li key={href}>
                      <Link
                        href={homeLink(href)}
                        className="block text-base leading-[1.6] text-[#4a5568] no-underline transition-colors hover:text-[#245c45]"
                      >
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-12 flex flex-col gap-2 border-t border-[#1f3d33]/12 pt-6 text-sm text-[#4a5568] sm:flex-row sm:items-center sm:justify-between sm:gap-6">
            <p>© 2026 Bloomie</p>
            <p>Thiết kế với sự tận tâm dành cho trẻ em Việt.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
