export type Product = {
  id: string;
  name: string;
  image: string;
  description: string;
  price_vnd: number | null;
  original_price_vnd: number | null;
};

export function getShortProductName(name: string) {
  return name.match(/^.+?\bBloomie\b/i)?.[0] ?? name;
}

const galleryImageCounts = new Map([
  ["bo-oc-van", 4],
  ["ghep-hinh-logic", 4],
  ["the-tu-vung", 4],
]);

export function getProductGalleryImages(id: string) {
  return Array.from({ length: galleryImageCounts.get(id) ?? 0 }, (_, index) =>
    `/product-gallery/${id}-${index + 1}.png`,
  );
}
