"use client";

import { Heart } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { changeFavorite, useFavorites } from "../lib/favorites";

export default function FavoriteButton({
  productId,
  name,
  showLabel = false,
  className = "",
}: {
  productId: string;
  name: string;
  showLabel?: boolean;
  className?: string;
}) {
  const { status, userId, ids, pending, retry } = useFavorites();
  const [failure, setFailure] = useState<{ userId: string; message: string } | null>(null);
  const saved = ids.includes(productId);
  const label = saved ? "Bỏ yêu thích" : "Yêu thích";
  const icon = <Heart size={19} aria-hidden="true" className={saved ? "fill-current" : ""} />;
  const buttonClass = `inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-[#dce8d8] bg-white text-sm font-semibold text-[#245c45] motion-safe:transition-colors hover:bg-[#e8f1dd] aria-pressed:border-[#f7c9d5] aria-pressed:bg-[#fff0f4] aria-pressed:text-[#a91f50] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245c45] disabled:opacity-60 ${showLabel ? "px-4" : ""}`;
  const message = failure && failure.userId === userId ? failure.message : "";

  return (
    <div className={className}>
      {status === "guest" ? (
        <Link
          href={`/dang-nhap?favorite=${encodeURIComponent(productId)}`}
          aria-label={`Đăng nhập để lưu ${name}`}
          title="Đăng nhập để lưu sản phẩm yêu thích"
          className={buttonClass}
        >
          {icon}
          {showLabel && <span>Đăng nhập để lưu</span>}
        </Link>
      ) : (
        <button
          type="button"
          aria-label={status === "error" ? `Thử tải lại yêu thích cho ${name}` : `Yêu thích ${name}`}
          aria-pressed={status === "ready" ? saved : undefined}
          title={status === "error" ? "Chưa tải được yêu thích. Bấm để thử lại." : label}
          disabled={status === "loading" || status === "unavailable" || pending.has(productId)}
          onClick={async () => {
            setFailure(null);
            if (status === "error") {
              retry();
              return;
            }
            if (!userId) return;
            try {
              await changeFavorite(productId, !saved);
            } catch {
              setFailure({ userId, message: "Chưa cập nhật được yêu thích. Bạn thử lại nhé." });
            }
          }}
          className={buttonClass}
        >
          {icon}
          {showLabel && <span>{status === "error" ? "Tải lại yêu thích" : label}</span>}
        </button>
      )}
      {message && (
        <p role="alert" className="mt-1 w-max max-w-48 rounded-lg border border-[#f7c9d5] bg-white p-2 text-xs text-[#b42318]">
          {message}
        </p>
      )}
    </div>
  );
}
