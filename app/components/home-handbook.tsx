import { ArrowRight, Clock3, HeartHandshake, Smartphone, Sprout } from "lucide-react";
import Image, { type ImageProps } from "next/image";
import Link from "next/link";
import { featuredHandbookArticles } from "../lib/cam-nang";

const topics = [
  { icon: Sprout, chip: "bg-[#D5E8CB] text-[#244A32]", cover: "bg-[#E8F1DD]" },
  { icon: Smartphone, chip: "bg-[#FFF1CB] text-[#654915]", cover: "bg-[#FCF4E4]" },
  { icon: HeartHandshake, chip: "bg-[#E4F3E9] text-[#245C45]", cover: "bg-[#EEF6E8]" },
] as const;

type ArticleImage = Pick<ImageProps, "src" | "alt">;

export default function HomeHandbook({
  images,
}: {
  images?: Partial<Record<string, ArticleImage>>;
}) {
  return (
    <section
      id="cam-nang"
      aria-labelledby="handbook-heading"
      className="min-h-0! bg-[#FCF4E4] py-12 md:py-16 lg:py-20! xl:py-24!"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5 md:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-2 text-sm font-bold tracking-widest text-[#245C45]">CẨM NANG</p>
            <h2 id="handbook-heading" className="font-display text-[32px] leading-tight font-bold tracking-normal text-[#1F3D33] lg:text-[40px]">
              Cẩm nang cho ba mẹ
            </h2>
            <p className="mt-2 max-w-2xl text-lg leading-7 text-[#4A5568]">
              Đọc để hiểu thêm về con và tìm những việc có thể cùng con thử tại nhà.
            </p>
          </div>
          <Link href="/cam-nang" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#245C45] px-5 py-2 text-sm font-bold text-[#245C45] hover:bg-white">
            Xem tất cả bài viết
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:auto-rows-fr lg:grid-cols-[1.05fr_1fr]">
          {featuredHandbookArticles.map((article, index) => {
            const featured = index === 0;
            const { icon: TopicIcon, chip, cover } = topics[index];
            const image = images?.[article.slug];
            const titleId = `home-handbook-${article.slug}`;

            return (
              <article key={article.slug} className={featured ? "min-w-0 md:col-span-2 lg:col-span-1 lg:row-span-2" : "min-w-0"}>
                <Link
                  href={`/cam-nang/${article.slug}`}
                  aria-labelledby={titleId}
                  className={`group flex h-full gap-4 rounded-[32px] border border-[#DCEBD3] bg-white p-4 shadow-sm hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#245C45] motion-safe:transition-[translate,box-shadow] motion-safe:duration-200 motion-safe:hover:-translate-y-1 ${featured ? "flex-col sm:p-5" : "flex-col md:flex-row"}`}
                >
                  <div className={`relative grid shrink-0 place-items-center overflow-hidden rounded-[24px] ${cover} ${featured ? "h-[240px]" : "h-40 md:size-[120px]"}`}>
                    {image ? (
                      <Image src={image.src} alt={image.alt} fill sizes={featured ? "(min-width: 1200px) 530px, (min-width: 1024px) 50vw, 100vw" : "(min-width: 768px) 120px, 100vw"} className="object-cover" />
                    ) : (
                      <span aria-hidden="true" className={`grid place-items-center rounded-full bg-white/80 text-[#245C45] ${featured ? "size-24" : "size-14"}`}>
                        <TopicIcon className={featured ? "size-12" : "size-7"} strokeWidth={1.5} />
                      </span>
                    )}
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col items-start">
                    <p className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold ${chip}`}>
                      <TopicIcon aria-hidden="true" className="size-4 shrink-0" />
                      {article.category}
                    </p>
                    <h3 id={titleId} className={`mt-2 font-display leading-snug font-bold text-[#1F3D33] ${featured ? "text-2xl" : "text-lg"}`}>
                      {article.title}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-[#4A5568]">{article.summary}</p>

                    <div className={`mt-auto flex w-full items-center gap-3 pt-3 text-sm ${featured ? "justify-between" : ""}`}>
                      {featured && (
                        <span className="inline-flex items-center gap-1.5 text-[#4A5568]">
                          <Clock3 aria-hidden="true" className="size-4" />
                          5 phút đọc
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1.5 font-bold text-[#245C45]">
                        Đọc tiếp
                        <ArrowRight aria-hidden="true" className="size-4 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:translate-x-1" />
                      </span>
                    </div>
                  </div>
                </Link>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
