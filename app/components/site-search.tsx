"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { handbookArticles } from "../lib/cam-nang";
import { searchText } from "../lib/search-text";
import { Icon } from "./bloomie-icon";

const sectionKeywords: Record<string, string> = {
  "#san-pham": "cửa hàng mua đồ chơi bộ học cụ",
  "#cam-nang": "bài viết hướng dẫn kiến thức cho ba mẹ",
  "#loi-ich": "giới thiệu câu chuyện sứ mệnh tầm nhìn",
  "#hoc-lieu": "mở học liệu mã kích hoạt video",
  "#creator": "cộng tác hợp tác đăng ký hồ sơ nhà sáng tạo",
};

const catalogResult = {
  title: "Tìm theo tên sản phẩm",
  href: "/san-pham#catalog-search",
  keywords: "danh mục cửa hàng bộ học cụ",
};

const extraResults = [
  { title: "Ba mẹ thường hỏi", href: "/#faq", keywords: "hỏi đáp câu hỏi faq" },
  catalogResult,
  ...handbookArticles.map(({ title, slug, category }) => ({
    title,
    href: `/cam-nang/${slug}`,
    keywords: category,
  })),
];

let productRequest: Promise<typeof extraResults> | undefined;
let productRequestTime = 0;

function loadProductResults() {
  if (!productRequest || Date.now() - productRequestTime >= 60_000) {
    productRequestTime = Date.now();
    productRequest = fetch("/api/product-search").then(async (response) => {
      if (!response.ok) throw new Error("Product search unavailable");
      return await response.json() as typeof extraResults;
    }).catch((error) => {
      productRequest = undefined;
      throw error;
    });
  }
  return productRequest;
}

export default function SiteSearch({
  sections,
}: {
  sections: readonly (readonly [title: string, hash: string])[];
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const dialogId = useId();
  const [query, setQuery] = useState("");
  const [productResults, setProductResults] = useState<typeof extraResults>([]);
  const [catalogStatus, setCatalogStatus] = useState<"loading" | "ready" | "error">("loading");
  const term = searchText(query.trim()).replace(/\s+/g, " ");
  const sectionResults = sections.map(([title, hash]) => ({
    title,
    href: `/${hash}`,
    keywords: sectionKeywords[hash] ?? "",
  }));
  const words = term.split(" ");
  const results = term
    ? [...productResults, ...sectionResults, ...extraResults].filter(({ title, keywords }) => {
        const text = searchText(`${title} ${keywords}`);
        return words.every((word) => text.includes(word));
      })
    : [...sectionResults, catalogResult];

  return (
    <>
      <button
        type="button"
        aria-label="Tìm kiếm trên Bloomie"
        aria-haspopup="dialog"
        aria-controls={dialogId}
        onClick={() => {
          dialog.current?.showModal();
          input.current?.focus();
          setCatalogStatus("loading");
          void loadProductResults().then((products) => {
            setProductResults(products);
            setCatalogStatus("ready");
          }).catch(() => setCatalogStatus("error"));
        }}
        className="grid size-11 place-items-center rounded-full text-[#245c45] transition-colors hover:bg-[#e8f1dd] active:bg-[#dce8d8] focus-visible:ring-3 focus-visible:ring-[#f58220]/50"
      >
        <Icon name="search" className="size-7 stroke-2" />
      </button>
      <dialog
        ref={dialog}
        id={dialogId}
        aria-labelledby={`${dialogId}-title`}
        className="fixed inset-x-0 top-[min(12dvh,5rem)] mx-auto max-h-[80dvh] w-[calc(100%_-_2rem)] max-w-lg overflow-y-auto rounded-3xl border border-[#DCEBD3] bg-[#fffdf8] p-5 text-[#1f3d33] shadow-xl backdrop:bg-[#1f3d33]/40 sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id={`${dialogId}-title`} className="font-display text-xl font-bold">Tìm kiếm trên Bloomie</h2>
          <button
            type="button"
            aria-label="Đóng tìm kiếm"
            onClick={() => dialog.current?.close()}
            className="grid size-11 shrink-0 place-items-center rounded-full text-[#245c45] hover:bg-[#e8f1dd]"
          >
            <Icon name="close" />
          </button>
        </div>
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            if (!results.length || !term) return;
            dialog.current?.close();
            router.push(results[0].href);
          }}
        >
          <label htmlFor={`${dialogId}-query`} className="sr-only">Nhập từ khóa</label>
          <input
            ref={input}
            id={`${dialogId}-query`}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Ví dụ: bộ ốc vặn, cẩm nang, creator"
            className="bloomie-field w-full"
          />
        </form>
        <p aria-live="polite" className="mt-4 text-sm text-[#4A5568]">
          {term
            ? results.length
              ? `${results.length} kết quả`
              : catalogStatus === "loading"
                ? "Đang tải danh mục sản phẩm…"
                : catalogStatus === "error"
                  ? "Chưa tải được danh mục sản phẩm."
                  : "Không tìm thấy kết quả. Hãy thử từ khóa khác."
            : "Gợi ý tìm kiếm"}
        </p>
        {results.length > 0 && (
          <ul className="mt-2 grid gap-1">
            {results.map(({ title, href }) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={() => dialog.current?.close()}
                  className="flex min-h-11 items-center justify-between gap-3 rounded-xl px-3 py-2 font-semibold text-[#245c45] hover:bg-[#e8f1dd]"
                >
                  {title}
                  <Icon name="arrow" className="size-4 shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </dialog>
    </>
  );
}
