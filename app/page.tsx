import BloomieHome from "./components/bloomie-home";
import CreatorReferral from "./components/creator-referral";
import { getProducts } from "./lib/product-catalog";

export default function Home() {
  return (
    <>
      <CreatorReferral />
      <BloomieHome catalog={getProducts("browse")} />
    </>
  );
}
