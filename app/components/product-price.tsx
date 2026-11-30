import { Truck } from "lucide-react";
import type { Product } from "../lib/products";

const money = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
});

export default function ProductPrice({
  product,
  showLabel = false,
  large = false,
}: {
  product: Pick<Product, "price_vnd" | "original_price_vnd">;
  showLabel?: boolean;
  large?: boolean;
}) {
  const { price_vnd: price, original_price_vnd: original } = product;
  if (price === null) return <p>Giá đang cập nhật</p>;

  const hasDiscount = original != null && original > price;
  const discount = hasDiscount ? Math.round(((original - price) / original) * 100) : 0;

  return (
    <div className="space-y-1">
      {hasDiscount ? (
        <ul className="flex flex-wrap gap-1.5" aria-label="Ưu đãi">
          <li className="inline-flex items-center gap-1 rounded border border-[#b6e2e0] bg-[#e3f6f5] px-1.5 py-0.5 text-xs leading-tight font-semibold text-[#086b70]">
            <Truck aria-hidden="true" className="size-3.5 shrink-0" />
            Freeship
          </li>
          {discount > 0 && (
            <li className="rounded border border-[#f7c9d5] bg-[#fff0f4] px-1.5 py-0.5 text-xs leading-tight font-semibold text-[#a91f50]">
              Giảm {discount}%
            </li>
          )}
        </ul>
      ) : showLabel ? (
        <p className="text-sm font-medium text-[#52645a]">Giá bán niêm yết</p>
      ) : null}
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 tabular-nums">
        <span className={`font-bold leading-tight text-[#245c45] ${large ? "text-2xl" : "text-base"}`}>
          {money.format(price)}
        </span>
        {hasDiscount && (
          <span className="text-sm text-[#52645a]">
            <span className="sr-only">Giá gốc: </span>
            <del>{money.format(original)}</del>
          </span>
        )}
      </p>
    </div>
  );
}
