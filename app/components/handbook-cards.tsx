import Image from "next/image";
import Link from "next/link";
import type { handbookArticles } from "../lib/cam-nang";

export default function HandbookCards({
  articles,
  headingLevel: Heading = "h2",
}: {
  articles: typeof handbookArticles;
  headingLevel?: "h2" | "h3";
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {articles.map((article) => (
        <article key={article.slug} className="min-w-0">
          <Link
            href={`/cam-nang/${article.slug}`}
            className="group block h-full rounded-3xl border border-[#dce8d8] bg-white p-6 transition-colors hover:border-[#245c45] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#245c45]"
          >
            <div className="relative mb-4 aspect-[16/10] overflow-hidden rounded-2xl bg-[#E8F1DD]">
              <Image src={article.image.src} alt="" fill sizes="(min-width: 1200px) 330px, (min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw" className="object-cover" />
            </div>
            <p className="text-sm font-semibold text-[#245c45]">{article.category}</p>
            <Heading className="mt-3 font-display text-xl leading-snug font-bold group-hover:underline group-hover:underline-offset-4">
              {article.title}
            </Heading>
            <p className="mt-3 leading-7 text-[#496259]">{article.summary}</p>
          </Link>
        </article>
      ))}
    </div>
  );
}
