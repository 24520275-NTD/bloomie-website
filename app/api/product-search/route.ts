import { getProducts } from "../../lib/product-catalog";
import { getShortProductName } from "../../lib/products";

export async function GET() {
  const { products, error } = await getProducts("browse");
  if (error) return Response.json({ error }, { status: 503 });

  return Response.json(products.map(({ id, name }) => ({
    title: getShortProductName(name),
    keywords: name,
    href: `/san-pham/${encodeURIComponent(id)}`,
  })));
}
