import type { Metadata } from "next";
import { getProducts } from "../lib/product-catalog";
import AccountDashboard from "./account-dashboard";

export const metadata: Metadata = { title: "Tài khoản | Bloomie" };

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ confirmation?: string | string[] }>;
}) {
  const [{ confirmation }, { products, error }] = await Promise.all([
    searchParams,
    getProducts("browse"),
  ]);

  const productImages = Object.fromEntries(
    products.map(({ id, image }) => [id, image]),
  );

  return (
    <AccountDashboard
      confirmationFailed={confirmation === "failed"}
      productImages={productImages}
      products={products}
      catalogError={error}
    />
  );
}
