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
  product: Pick<Product, "price_vnd">;
  showLabel?: boolean;
  large?: boolean;
}) {
  const { price_vnd: price } = product;
  if (price === null) return <p>Giá đang cập nhật</p>;

  return (
    <div className="space-y-1">
      {showLabel && (
        <p className="text-sm font-medium text-[#52645a]">Giá bán niêm yết</p>
      )}
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 tabular-nums">
        <span className={`font-bold leading-tight text-[#245c45] ${large ? "text-2xl" : "text-base"}`}>
          {money.format(price)}
        </span>
      </p>
    </div>
  );
}
