import { Heart } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import FavoriteButton from "../components/favorite-button";
import ProductPrice from "../components/product-price";
import type { useFavorites } from "../lib/favorites";
import { getShortProductName, type Product } from "../lib/products";

export default function AccountFavorites({
  userId,
  favorites,
  products,
  catalogError,
}: {
  userId: string;
  favorites: ReturnType<typeof useFavorites>;
  products: Product[];
  catalogError: string | null;
}) {
  const status = favorites.userId === userId ? favorites.status : "loading";
  const productsById = new Map(products.map((product) => [product.id, product]));

  return (
    <section id="yeu-thich" aria-labelledby="account-favorites-title" className="scroll-mt-6">
      <h2 id="account-favorites-title" className="acct-heading mb-4 text-[28px] leading-tight font-bold">Sản phẩm yêu thích</h2>
      {status === "error" ? (
        <div className="acct-card bg-white p-5">
          <p role="alert">Chưa tải được danh sách yêu thích.</p>
          <button type="button" onClick={favorites.retry} className="acct-btn acct-light mt-3">Thử lại</button>
        </div>
      ) : status !== "ready" ? (
        <p role="status">Đang tải sản phẩm yêu thích.</p>
      ) : favorites.ids.length === 0 ? (
        <div className="acct-card bg-white p-5">
          <p role="status">Bạn chưa lưu sản phẩm nào.</p>
          <Link href="/san-pham" className="acct-btn acct-primary mt-3">Khám phá sản phẩm</Link>
        </div>
      ) : (
        <>
          <p role="status" className="sr-only">{favorites.ids.length} sản phẩm đã lưu</p>
          {catalogError && <p className="mb-3 text-sm text-[#4a5568]">Chưa tải được thông tin sản phẩm. Hãy tải lại trang để thử lại.</p>}
          <ul className="grid gap-3">
            {favorites.ids.map((id) => {
              const product = productsById.get(id);
              const name = product ? getShortProductName(product.name) : id;
              const image = product?.image;
              return (
                <li key={id} className="acct-card flex min-w-0 flex-wrap items-center gap-3 bg-white p-4 sm:flex-nowrap">
                  <div className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#e8f1dd] text-[#245c45]">
                    {image?.startsWith("/") && !image.startsWith("//") ? (
                      <Image src={image} alt="" fill sizes="64px" className="object-contain" />
                    ) : (
                      <Heart size={19} aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 basis-32 space-y-1 wrap-break-word">
                    {product ? (
                      <>
                        <Link href={`/san-pham/${encodeURIComponent(id)}`} className="font-bold hover:underline">{name}</Link>
                        <ProductPrice product={product} />
                      </>
                    ) : (
                      <>
                        <p className="font-semibold">{id}</p>
                        <p className="text-sm text-[#4a5568]">{catalogError ? "Chưa tải được thông tin" : "Sản phẩm hiện không có trong danh mục"}</p>
                      </>
                    )}
                  </div>
                  <FavoriteButton productId={id} name={name} showLabel className="max-w-full" />
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
