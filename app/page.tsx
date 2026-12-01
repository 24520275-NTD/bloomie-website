import BloomieHome from "./components/bloomie-home";
import CreatorReferral from "./components/creator-referral";
import { getProducts } from "./lib/products";

export default async function Home() {
  const { products, error } = await getProducts();
  return <><CreatorReferral /><BloomieHome products={products} productError={error} /></>;
}
