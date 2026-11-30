import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Storefront from "../../components/storefront";
import { handbookArticles } from "../../lib/cam-nang";

export function generateStaticParams() {
  return handbookArticles.map(({ slug }) => ({ slug }));
}

export default async function HandbookArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = handbookArticles.find((item) => item.slug === slug);
  if (!article) notFound();
  const related = handbookArticles.filter((item) => article.related.includes(item.slug));

  return (
    <Storefront>
      <main className="mx-auto w-full max-w-[870px] px-5 py-10 md:px-8 md:py-16">
        <Link href="/cam-nang" className="font-semibold text-[#245c45] underline underline-offset-4">Cẩm nang cho ba mẹ</Link>
        <article className="mt-6 rounded-3xl border border-[#dce8d8] bg-white p-6 md:p-10">
          <p className="text-sm font-semibold text-[#245c45]">{article.category}</p>
          <h1 className="mt-3 font-display text-3xl leading-tight font-bold md:text-5xl">{article.title}</h1>
          <p className="mt-5 text-lg leading-8 text-[#496259]">{article.summary}</p>
          <Image
            src={article.image.src}
            alt={article.image.alt}
            width={article.image.width}
            height={article.image.height}
            sizes="(min-width: 870px) 725px, 90vw"
            className="mt-6 h-auto w-full rounded-2xl"
          />
          {article.sections.map(([heading, body]) => (
            <section key={heading} className="mt-8">
              <h2 className="font-display text-xl font-bold">{heading}</h2>
              <p className="mt-2 leading-8 text-[#496259]">{body}</p>
            </section>
          ))}
          <section className="mt-8 border-t border-[#dce8d8] pt-6">
            <h2 className="font-display text-xl font-bold">Nguồn tham khảo</h2>
            <ul className="mt-2 space-y-2">
              {article.sources.map(({ label, href }) => (
                <li key={href}><a href={href} className="font-semibold text-[#245c45] underline underline-offset-4">{label}</a></li>
              ))}
            </ul>
          </section>
        </article>
        <section className="mt-8">
          <h2 className="font-display text-xl font-bold">Đọc tiếp</h2>
          <ul className="mt-3 space-y-3">
            {related.map((item) => (
              <li key={item.slug}><Link href={`/cam-nang/${item.slug}`} className="font-semibold text-[#245c45] underline underline-offset-4">{item.title}</Link></li>
            ))}
          </ul>
        </section>
      </main>
    </Storefront>
  );
}
