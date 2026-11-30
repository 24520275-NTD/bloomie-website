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

  const hasSubsidy = original != null && original > price;

  return (
    <div className="space-y-1">
      {(showLabel || hasSubsidy) && (
        <p className="text-sm font-medium text-[#52645a]">
          {hasSubsidy ? "Giá sàn trợ giá" : "Giá bán niêm yết"}
        </p>
      )}
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 tabular-nums">
        <span className={`font-bold leading-tight text-[#245c45] ${large ? "text-2xl" : "text-base"}`}>
          {money.format(price)}
        </span>
        {hasSubsidy && (
          <span className="text-sm text-[#52645a]">
            <span className="sr-only">Giá gốc: </span>
            <del>{money.format(original)}</del>
          </span>
        )}
      </p>
    </div>
  );
}
