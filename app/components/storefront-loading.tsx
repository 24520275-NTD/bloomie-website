import Storefront from "./storefront";

type Variant = "catalog" | "rows";

export function StorefrontSkeleton({ variant }: { variant: Variant }) {
  if (variant === "catalog") {
    return (
      <div aria-hidden="true" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((entry) => (
          <div key={entry} className="rounded-[30px] border border-[#dee7d8] bg-white p-3">
            <div className="aspect-[4/3] rounded-[21px] bg-[#e8f1dd]" />
            <div className="mx-3 mt-4 mb-3 h-6 w-3/5 rounded-lg bg-[#edf4e7]" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div aria-hidden="true" className="rounded-[24px] border border-[#dee7d8] bg-white p-6">
      <div className="h-6 w-3/5 rounded-lg bg-[#e8f1dd]" />
      <div className="mt-4 h-4 w-2/5 rounded-lg bg-[#edf4e7]" />
      <div className="mt-5 h-12 w-40 max-w-full rounded-full bg-[#edf4e7]" />
    </div>
  );
}

export default function StorefrontLoading({
  title,
  variant = "rows",
}: {
  title: string;
  variant?: Variant;
}) {
  return (
    <Storefront>
      <main className="mx-auto w-full max-w-[1200px] px-5 py-8 md:px-8 md:py-12">
        <p role="status" className="mb-5 text-sm font-semibold text-[#245c45]">
          Đang tải {title}…
        </p>
        {variant === "catalog" && (
          <div
            id="catalog-search"
            aria-hidden="true"
            className="mb-6 h-20 scroll-mt-12 rounded-[24px] bg-[#edf4e7]"
          />
        )}
        <StorefrontSkeleton variant={variant} />
      </main>
    </Storefront>
  );
}
