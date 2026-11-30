import { Smile, Sprout, Sun } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import learningPhoto from "../../public/assets/bo-dung-cu-hoc-tap.png";
import { featuredHandbookArticles } from "../lib/cam-nang";
import type { Product } from "../lib/products";
import AddToCart from "./add-to-cart";
import { Icon } from "./bloomie-icon";
import HandbookCards from "./handbook-cards";
import Storefront from "./storefront";

const heroThemes = [
  { label: "Học liệu", icon: "book" },
  { label: "Sáng tạo", icon: "pencil" },
  { label: "Trải nghiệm", icon: "spark" },
] as const;

const productSkills = new Map([
  ["bo-oc-van", "Tập cầm, nắm và xoay."],
  ["ghep-hinh-logic", "Tìm và ghép những hình liên quan."],
  ["the-tu-vung", "Gọi tên những điều quen thuộc."],
]);

const faqs = [
  ["Bloomie dành cho bé nào?", "Các bộ học cụ dành cho trẻ 3–5 tuổi cần luyện tập thêm về ngôn ngữ, tư duy hoặc vận động tinh. Nếu con đang được can thiệp, ba mẹ có thể hỏi giáo viên bộ nào phù hợp với mục tiêu hiện tại của con."],
  ["Bloomie có thay được buổi trị liệu không?", "Bloomie giúp ba mẹ có thêm hoạt động để thực hành cùng con tại nhà. Nếu ba mẹ lo về sự phát triển của con, hãy trao đổi với bác sĩ nhi hoặc chuyên viên phù hợp."],
  ["Mỗi ngày nên chơi cùng con bao lâu?", "Ba mẹ có thể thử bắt đầu với khoảng 10 phút, rồi chia nhỏ hoặc dừng sớm nếu con mệt hay khó tập trung."],
  ["Nếu bé hay đưa đồ vào miệng thì sao?", "Một số bộ có chi tiết nhỏ. Ba mẹ hãy chọn học cụ phù hợp với độ tuổi, ngồi cùng con khi chơi và cất gọn các chi tiết sau khi chơi."],
];

const priceFormat = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 });
const sectionWidth = "mx-auto w-full max-w-[1200px] px-5 md:px-8";
const button = "inline-flex min-h-12 items-center justify-center rounded-full px-6 py-3 font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#245c45]";
const primaryButton = `${button} bg-[#245c45] text-white hover:bg-[#1c4b38]`;
const secondaryButton = `${button} border border-[#245c45]/40 text-[#245c45] hover:bg-[#e8f1dd]`;

export default function BloomieHome({ products, productError }: { products: Product[]; productError: string | null }) {
  return (
    <Storefront home productIds={productError ? undefined : products.map(({ id }) => id)}>
      <main id="top">
        <section className="mx-auto grid w-full max-w-[1200px] items-center gap-8 px-6 py-8 md:px-8 md:py-12 lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] lg:gap-12 xl:py-20">
          <div className="min-w-0 [container-type:inline-size]">
            <div className="mb-4">
              <span aria-hidden="true" className="relative ml-1 grid size-12 place-items-center text-[#f58220]">
                <span className="absolute size-6 rounded-full bg-[#ffe4bc]" />
                <Sun className="relative size-12" strokeWidth={1.4} />
                <Smile className="absolute size-4 text-[#245c45]" strokeWidth={1.5} />
              </span>
              <p className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[.06em] text-[#245c45]">
                <span className="grid size-6 shrink-0 place-items-center rounded-full border border-[#d3e4ca] bg-[#e8f1dd]">
                  <Sprout aria-hidden="true" className="size-3.5" />
                </span>
                Cùng học hỏi, cùng lớn lên
              </p>
            </div>
            <h1 className="font-display text-[length:clamp(1.25rem,9cqi,4.5rem)] lg:text-[length:clamp(1.25rem,11.5cqi,4.5rem)] leading-[1.15] font-bold tracking-normal text-[#1f3d33]">
              <span className="block">Mỗi bé một nhịp,</span>{" "}
              <span className="block text-[#245c45]">Con lớn cùng</span>{" "}
              <span className="relative block w-fit text-[1.64em] leading-none text-[#245c45]">
                Bloomie
                <span aria-hidden="true" className="pointer-events-none absolute inset-x-[.03em] -bottom-[.12em] h-[.13em] rounded-[50%] border-t-[length:.052em] border-[#ffd0a5]" />
              </span>
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-8 text-[#496259] lg:max-w-xl lg:text-[1.3125rem]">
              Bloomie làm học cụ giúp ba mẹ luyện ngôn ngữ, tư duy và đôi tay cùng con ngay tại nhà, mỗi ngày một chút.
            </p>
            <div className="mt-7 grid gap-3 sm:flex sm:flex-wrap">
              <a href="#san-pham" className={primaryButton}>Xem học cụ</a>
              <Link href="/cam-nang" className={secondaryButton}>Đọc cẩm nang</Link>
            </div>
            <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#496259]">
              {["Bày tỏ yêu thương", "Đồng hành cùng bé"].map((label) => (
                <li key={label} className="flex items-center gap-2">
                  <span className="grid size-5 shrink-0 place-items-center rounded-full bg-[#e8f1dd] text-[#245c45]">
                    <Icon name="check" className="size-3" />
                  </span>
                  {label}
                </li>
              ))}
            </ul>
          </div>
          <figure className="w-full rounded-[40px] bg-[#e8f1dd] p-4 shadow-[0_12px_28px_rgba(31,61,51,.08)] sm:p-5">
            <Image
              src={learningPhoto}
              alt="Bộ dụng cụ học tập với bảng màu, thẻ học, bút chì và khối gỗ"
              sizes="(max-width: 1023px) 90vw, (max-width: 1199px) calc(45vw - 90.4px), 450px"
              preload
              className="aspect-[3/2] w-full rounded-[28px] object-cover lg:aspect-[4/3]"
            />
            <figcaption className="mt-4 sm:mt-5">
              <p className="font-display text-xl leading-tight font-bold text-[#245c45] sm:text-2xl">Mỗi ngày một khám phá</p>
              <p className="mt-1 leading-6 text-[#496259]">Chơi vui, học thật, đồng hành cùng Bloomie</p>
              <ul className="mt-3 flex flex-wrap justify-center gap-2">
                {heroThemes.map(({ label, icon }) => (
                  <li key={label} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#245c45] sm:text-sm">
                    <Icon name={icon} className="size-3.5 shrink-0" />
                    {label}
                  </li>
                ))}
              </ul>
            </figcaption>
          </figure>
        </section>

        <section id="san-pham" className="bg-[#e8f1dd] py-12 md:py-16" aria-labelledby="products-heading">
          <div id="danh-muc" className={sectionWidth}>
            <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 id="products-heading" className="font-display text-3xl font-bold tracking-tight md:text-4xl">Học cụ để chơi cùng con</h2>
                <p className="mt-2 max-w-xl leading-7 text-[#496259]">Chọn một bộ theo kỹ năng ba mẹ muốn luyện cùng con.</p>
              </div>
              <Link href="/san-pham" className="font-semibold text-[#245c45] underline underline-offset-4">Xem tất cả sản phẩm</Link>
            </div>
            {productError ? (
              <p role="alert" className="rounded-2xl bg-white p-4">{productError}</p>
            ) : products.length ? (
              <div className="grid gap-5 md:grid-cols-3">
                {products.slice(0, 3).map((product) => (
                  <article key={product.id} className="flex min-w-0 flex-col rounded-[30px] bg-white p-3 shadow-sm">
                    <Link href={`/san-pham/${encodeURIComponent(product.id)}`} className="group block rounded-[22px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245c45]">
                      {product.image?.startsWith("/") && !product.image.startsWith("//") && (
                        <Image src={product.image} alt="" width={640} height={640} sizes="(max-width: 767px) 90vw, (min-width: 1200px) 355px, 33vw" className="block h-auto w-full rounded-[22px]" />
                      )}
                      <h3 className="px-4 pt-3 font-display text-xl font-bold group-hover:underline">{product.name}</h3>
                    </Link>
                    <div className="flex flex-1 flex-col px-4 pt-1 pb-3">
                      <p className="font-semibold">{product.price_vnd === null ? "Giá đang cập nhật" : `${priceFormat.format(product.price_vnd)} đ`}</p>
                      {productSkills.has(product.id) && <p className="mt-1 leading-6 text-[#496259]">{productSkills.get(product.id)}</p>}
                      <div className="mt-auto"><AddToCart productId={product.id} compact /></div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p>Danh mục đang được cập nhật.</p>
            )}
          </div>
        </section>

        <section id="cam-nang" className={`${sectionWidth} py-12 md:py-16 lg:grid lg:min-h-svh lg:content-center lg:py-8`} aria-labelledby="handbook-heading">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="handbook-heading" className="font-display text-3xl font-bold tracking-tight md:text-4xl">Cẩm nang cho ba mẹ</h2>
              <p className="mt-2 max-w-xl leading-7 text-[#496259]">Đọc để hiểu thêm về con và tìm những việc có thể cùng con thử tại nhà.</p>
            </div>
            <Link href="/cam-nang" className="font-semibold text-[#245c45] underline underline-offset-4">Xem tất cả bài viết</Link>
          </div>
          <HandbookCards articles={featuredHandbookArticles} headingLevel="h3" />
        </section>

        <section id="loi-ich" className={`${sectionWidth} pb-12 md:pb-16`} aria-labelledby="about-heading">
          <div className="grid items-center gap-7 rounded-[32px] bg-[#245c45] p-6 text-white md:grid-cols-2 md:gap-10 md:p-10">
            <Image src={learningPhoto} alt="Học cụ để ba mẹ cùng con thực hành tại nhà" sizes="(min-width: 768px) 45vw, 90vw" className="w-full rounded-2xl" />
            <div>
              <h2 id="about-heading" className="font-display text-3xl leading-tight font-bold md:text-4xl">Về Bloomie</h2>
              <p className="mt-4 max-w-lg text-lg leading-8 text-[#f0f5e9]">Ngoài giờ học với cô, ở nhà mình nên chơi gì với con, và chơi thế nào? Bloomie ra đời từ câu hỏi ấy của ba mẹ.</p>
              <Link href="/ve-bloomie" className={`${button} mt-5 bg-white text-[#245c45] hover:bg-[#e8f1dd] focus-visible:outline-white`}>Đọc câu chuyện Bloomie</Link>
            </div>
          </div>
        </section>

        <section id="hoc-lieu" className={`${sectionWidth} pb-12 md:pb-16`} aria-labelledby="learning-heading">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-[#e8f1dd] px-6 py-5">
            <div>
              <h2 id="learning-heading" className="font-display text-xl font-bold">Học liệu đi kèm</h2>
              <p className="mt-1 leading-7 text-[#496259]">Nhập mã trên sản phẩm để mở bộ học liệu của bé.</p>
            </div>
            <Link href="/hoc-lieu" className={primaryButton}>Mở học liệu</Link>
          </div>
        </section>

        <section id="faq" className={`${sectionWidth} pb-12 md:pb-16`} aria-labelledby="faq-heading">
          <h2 id="faq-heading" className="mb-6 font-display text-3xl font-bold tracking-tight md:text-4xl">Ba mẹ thường hỏi</h2>
          <div className="grid gap-3">
            {faqs.map(([question, answer]) => (
              <details key={question} className="rounded-2xl border border-[#dce8d8] bg-white px-5">
                <summary className="cursor-pointer rounded-md py-4 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245c45]">{question}</summary>
                <p className="max-w-3xl pb-4 leading-7 text-[#496259]">{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section id="creator" className={`${sectionWidth} pb-12 md:pb-16`} aria-labelledby="creator-heading">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#dce8d8] px-6 py-5">
            <div>
              <h2 id="creator-heading" className="font-display text-xl font-bold">Cộng tác cùng Bloomie</h2>
              <p className="mt-1 leading-7 text-[#496259]">Bạn có hoạt động học và chơi muốn chia sẻ với ba mẹ?</p>
            </div>
            <Link href="/creator/dang-ky" className={secondaryButton}>Hồ sơ Creator</Link>
          </div>
        </section>
      </main>
    </Storefront>
  );
}
