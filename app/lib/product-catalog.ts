import { unstable_cache } from "next/cache";
import { connection } from "next/server";
import { getProductGalleryImages, type Product } from "./products";

async function requestProducts(url: string, key: string): Promise<Product[]> {
  const endpoint = new URL("/rest/v1/products", url);
  const productFields = "id,name,image,description,price_vnd";
  endpoint.searchParams.set("select", `${productFields},original_price_vnd`);
  endpoint.searchParams.set("is_active", "eq.true");
  endpoint.searchParams.set("order", "id.asc");

  const options = {
    headers: { apikey: key },
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  } satisfies RequestInit;
  let response = await fetch(endpoint, options);

  // Older databases can still serve the catalog before the pricing migration.
  if (response.status === 400) {
    const error = await response.json().catch(() => null);
    if (error?.code === "42703") {
      endpoint.searchParams.set("select", productFields);
      response = await fetch(endpoint, options);
    }
  }

  if (!response.ok) {
    throw new ProductResponseError("Products request failed: " + response.status);
  }

  const products: Product[] = await response.json();
  return products.map((product) => ({
    ...product,
    original_price_vnd: product.original_price_vnd ?? null,
    image: getProductGalleryImages(product.id)[0] ?? product.image,
  }));
}

class ProductResponseError extends Error {}

const getCachedProducts = unstable_cache(requestProducts, ["public-product-catalog"], {
  revalidate: 60,
});

export async function getProducts(mode: "fresh" | "browse" = "fresh"): Promise<{
  products: Product[];
  error: string | null;
}> {
  // Resolve at request time so an outage during build cannot freeze the error page.
  if (mode === "browse") await connection();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    return {
      products: [],
      error: "Website chưa được cấu hình kết nối dữ liệu.",
    };
  }

  try {
    const products = await (mode === "browse" ? getCachedProducts : requestProducts)(url, key);
    return { products, error: null };
  } catch (error) {
    if (error instanceof ProductResponseError) {
      console.error(error.message);
      return { products: [], error: "Chưa tải được sản phẩm. Vui lòng thử lại sau." };
    }
    return {
      products: [],
      error: "Kết nối dữ liệu tạm thời gián đoạn. Vui lòng thử lại.",
    };
  }
}
