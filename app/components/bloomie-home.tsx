import { ArrowRight, BookOpen, ChevronDown, Keyboard, MessageCircleQuestion, QrCode, Smile, Sprout, Sun } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import learningPhoto from "../../public/assets/bo-dung-cu-hoc-tap.png";
import { getShortProductName, type Product } from "../lib/products";
import AddToCart from "./add-to-cart";
import { Icon } from "./bloomie-icon";
import FavoriteButton from "./favorite-button";
import HomeHandbook from "./home-handbook";
import ProductPrice from "./product-price";
import Storefront from "./storefront";
import { StorefrontSkeleton } from "./storefront-loading";

const heroThemes = [
  { label: "Học liệu", icon: "book" },
  { label: "Sáng tạo", icon: "pencil" },
  { label: "Trải nghiệm", icon: "spark" },
] as const;

const productSkills = new Map([
  ["bo-oc-van", "Tập cầm, nắm và xoay."],
  ["combo-3-bo-hoc-lieu", "Tập ghép hình, gọi tên và xoay ốc."],
  ["ghep-hinh-logic", "Tìm và ghép những hình liên quan."],
  ["the-tu-vung", "Gọi tên những điều quen thuộc."],
]);

const faqs = [
  ["Con chậm nói, Bloomie có phù hợp không?", "Bloomie phù hợp để ba mẹ luyện tập cùng con ở nhà. Nếu con đang được can thiệp, ba mẹ nên hỏi giáo viên bộ nào hợp với mục tiêu hiện tại của con."],
  ["Bloomie có thay được việc đi trị liệu không?", "Không. Nếu ba mẹ lo lắng về sự phát triển của con, hãy trao đổi với bác sĩ nhi hoặc chuyên viên âm ngữ trị liệu."],
  ["Mỗi ngày nên chơi bao lâu?", "Khoảng 10 phút, chia nhỏ nếu con khó tập trung. Đều đặn quan trọng hơn chơi lâu."],
  ["Bé hay cho đồ vào miệng thì sao?", "Một số bộ có chi tiết nhỏ. Ba mẹ hãy kiểm tra độ tuổi trên sản phẩm, luôn ngồi cùng con khi chơi và cất gọn các chi tiết sau mỗi buổi."],
];

const sectionWidth = "mx-auto w-full max-w-[1200px] px-5 md:px-8";
const button = "inline-flex min-h-12 items-center justify-center rounded-full px-6 py-3 font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#245c45]";
const primaryButton = `${button} bg-[#245c45] text-white hover:bg-[#1c4b38]`;
const secondaryButton = `${button} border border-[#245c45]/40 text-[#245c45] hover:bg-[#e8f1dd]`;

type Catalog = Promise<{ products: Product[]; error: string | null }>;

async function HomeProductCards({ catalog }: { catalog: Catalog }) {
  const { products, error: productError } = await catalog;
  return productError ? (
    <p role="alert" className="rounded-2xl bg-white p-4">{productError}</p>
  ) : products.length ? (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {products.slice(0, 4).map((product) => (
        <article key={product.id} className="relative flex min-w-0 flex-col rounded-[32px] border border-[#DCEBD3] bg-white p-3 shadow-sm">
          <FavoriteButton productId={product.id} name={getShortProductName(product.name)} className="absolute top-4 right-4 z-10 text-right" />
          <Link href={`/san-pham/${encodeURIComponent(product.id)}`} className="group block rounded-[22px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245c45]">
            {product.image?.startsWith("/") && !product.image.startsWith("//") && (
              <Image src={product.image} alt="" width={640} height={640} sizes="(max-width: 639px) 90vw, (max-width: 1023px) 45vw, (min-width: 1200px) 260px, 23vw" className="block h-auto w-full rounded-[22px]" />
            )}
            <h3 className="px-4 pt-3 font-display text-xl font-bold group-hover:underline">{getShortProductName(product.name)}</h3>
          </Link>
          <div className="flex flex-1 flex-col px-4 pt-1 pb-3">
            <ProductPrice product={product} />
            {productSkills.has(product.id) && <p className="mt-1 leading-6 text-[#4A5568]">{productSkills.get(product.id)}</p>}
            <div className="mt-auto"><AddToCart productId={product.id} compact /></div>
          </div>
        </article>
      ))}
    </div>
  ) : (
    <p>Danh mục đang được cập nhật.</p>
  );
}

export default function BloomieHome({ catalog }: { catalog: Catalog }) {
  const productIds = catalog.then(({ products, error }) =>
    error ? undefined : products.map(({ id }) => id),
  );
  return (
    <Storefront home productIds={productIds}>
      <main id="top" className="bloomie-home">
        <div className="bloomie-home-sections">
          <section className="mx-auto grid w-full max-w-[1200px] items-center gap-8 px-6 py-8 md:px-8 md:py-12 lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] lg:gap-12">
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
              <h1 className="font-display text-[length:clamp(1.25rem,9cqi,4.5rem)] lg:text-[length:clamp(1.25rem,min(11.5cqi,9svh),4.5rem)] leading-[1.15] font-bold tracking-normal text-[#1f3d33]">
                <span className="block">Mỗi bé một nhịp,</span>{" "}
                <span className="block text-[#245c45]">Con lớn cùng</span>{" "}
                <span className="relative block w-fit text-[1.64em] leading-none text-[#245c45]">
                  Bloomie
                  <span aria-hidden="true" className="pointer-events-none absolute inset-x-[.03em] -bottom-[.12em] h-[.13em] rounded-[50%] border-t-[length:.052em] border-[#ffd0a5]" />
                </span>
              </h1>
              <p className="mt-6 max-w-lg text-lg leading-8 text-[#4A5568] lg:max-w-xl lg:text-[1.3125rem]">
                Bloomie làm học cụ giúp ba mẹ luyện ngôn ngữ, tư duy và đôi tay cùng con ngay tại nhà, mỗi ngày một chút.
              </p>
              <div className="mt-7 grid gap-3 sm:flex sm:flex-wrap">
                <a href="#san-pham" className={primaryButton}>Xem học cụ</a>
                <Link href="/cam-nang" className={secondaryButton}>Đọc cẩm nang</Link>
              </div>
              <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#4A5568]">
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
                <p className="mt-1 leading-6 text-[#4A5568]">Chơi vui, học thật, đồng hành cùng Bloomie</p>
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

          <section id="san-pham" className="py-12 md:py-16" aria-labelledby="products-heading">
            <div id="danh-muc" className={sectionWidth}>
              <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 id="products-heading" className="font-display text-3xl font-bold tracking-tight md:text-4xl">Học cụ để chơi cùng con</h2>
                  <p className="mt-2 max-w-xl leading-7 text-[#4A5568]">Chọn một bộ theo kỹ năng ba mẹ muốn luyện cùng con.</p>
                </div>
                <Link href="/san-pham" className="font-semibold text-[#245c45] underline underline-offset-4">Xem tất cả sản phẩm</Link>
              </div>
              <Suspense fallback={<StorefrontSkeleton variant="catalog" />}>
                <HomeProductCards catalog={catalog} />
              </Suspense>
            </div>
          </section>

          <HomeHandbook />

          <section id="loi-ich" className={`${sectionWidth} pb-12 md:pb-16`} aria-labelledby="about-heading">
            <div className="grid items-center gap-7 rounded-[32px] border border-[#DCEBD3] bg-white p-6 md:grid-cols-2 md:gap-10 md:p-10">
              <Image src={learningPhoto} alt="Học cụ để ba mẹ cùng con thực hành tại nhà" sizes="(min-width: 768px) 45vw, 90vw" className="w-full rounded-2xl" />
              <div>
                <h2 id="about-heading" className="font-display text-3xl leading-tight font-bold md:text-4xl">Về Bloomie</h2>
                <p className="mt-4 max-w-lg text-lg leading-8 text-[#4A5568]">Ngoài giờ học với cô, ở nhà mình nên chơi gì với con, và chơi thế nào? Bloomie ra đời từ câu hỏi ấy của ba mẹ.</p>
                <Link href="/ve-bloomie" className={`${primaryButton} mt-5`}>Đọc câu chuyện Bloomie</Link>
              </div>
            </div>
          </section>

          <section id="hoc-lieu" className={`${sectionWidth} home-compact-section py-10 md:py-14`} aria-labelledby="learning-heading">
            <div className="grid items-center gap-8 rounded-[32px] border border-[#DCEBD3] bg-[#fffdf8] p-6 shadow-sm md:grid-cols-[1fr_1fr] md:gap-10 md:p-10">
              <div className="min-w-0">
                <h2 id="learning-heading" className="font-display text-3xl leading-tight font-bold md:text-4xl">Học liệu đi kèm</h2>
                <p className="mt-4 max-w-lg text-base leading-7 text-[#4A5568]">Bloomie làm học cụ để ba mẹ cùng con 3–5 tuổi luyện ngôn ngữ, tư duy và đôi tay tại nhà. Với bộ học cụ đã có, ba mẹ có thể mở học liệu đi kèm để bắt đầu một trò vừa sức với con.</p>
                <Link href="/hoc-lieu" className={`${primaryButton} mt-6 gap-2`}>
                  Mở học liệu <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </div>
              <ol className="grid gap-3" aria-label="Cách mở học liệu">
                {[
                  { title: "Tìm mã trên sản phẩm", icon: QrCode },
                  { title: "Nhập mã ở trang Học liệu", icon: Keyboard },
                  { title: "Mở học liệu và chơi cùng con", icon: BookOpen },
                ].map(({ title, icon: StepIcon }) => (
                  <li key={title} className="flex min-w-0 items-center gap-4 rounded-2xl bg-[#e8f1dd] px-4 py-3 font-semibold">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-[#245c45]">
                      <StepIcon aria-hidden="true" className="size-5" />
                    </span>
                    {title}
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <section id="faq" className={`${sectionWidth} home-compact-section py-10 md:py-14`} aria-labelledby="faq-heading">
            <div className="grid gap-6 md:grid-cols-[1fr_2fr] md:gap-10">
              <div>
                <div className="mb-4 grid size-12 place-items-center rounded-full bg-[#fffdf8] text-[#245c45]">
                  <MessageCircleQuestion aria-hidden="true" className="size-6" />
                </div>
                <h2 id="faq-heading" className="font-display text-3xl leading-tight font-bold md:text-4xl">Ba mẹ thường hỏi</h2>
                <p className="mt-3 max-w-xs leading-7 text-[#4A5568]">Chọn câu hỏi để xem cách dùng học cụ và chơi cùng con tại nhà.</p>
              </div>
              <div className="grid min-w-0 gap-3">
                {faqs.map(([question, answer]) => (
                  <details key={question} className="group rounded-2xl border border-[#DCEBD3] bg-white shadow-sm open:border-[#245c45]/50">
                    <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-5 py-4 font-semibold [&::-webkit-details-marker]:hidden">
                      {question}
                      <ChevronDown aria-hidden="true" className="size-5 shrink-0 text-[#245c45] group-open:rotate-180 motion-safe:transition-transform" />
                    </summary>
                    <p className="px-5 pb-5 leading-7 text-[#4A5568]">{answer}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>

          <section id="creator" className={`${sectionWidth} home-compact-section py-10 md:py-14`} aria-labelledby="creator-heading">
            <div className="grid items-center gap-8 rounded-[32px] bg-[#245c45] p-6 text-[#fffdf8] shadow-sm md:grid-cols-[1fr_1fr] md:gap-10 md:p-10">
              <div className="min-w-0">
                <h2 id="creator-heading" className="font-display text-3xl leading-tight font-bold md:text-4xl">Cộng tác cùng Bloomie</h2>
                <p className="mt-4 max-w-lg leading-7 text-[#f0f5e9]">Mỗi bé lớn lên theo một nhịp riêng. Bloomie muốn cùng bạn chia sẻ những cách chơi đơn giản để ba mẹ nối tiếp điều con học cùng giáo viên.</p>
                <Link href="/creator/dang-ky" className={`${button} mt-6 gap-2 bg-[#fffdf8] text-[#245c45] hover:bg-[#e8f1dd] focus-visible:outline-white`}>
                  Hồ sơ Creator <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </div>
              <div className="rounded-[24px] bg-[#e8f1dd] p-5 text-[#1f3d33] sm:p-7">
                <h3 className="font-display text-xl font-bold">Bạn có thể chia sẻ gì?</h3>
                <ul className="mt-4 grid gap-3">
                  {[
                    "Trò chơi giúp con tập gọi tên và kể chuyện.",
                    "Hoạt động ghép hình, phân loại hoặc nhận biết.",
                    "Cách chơi để con luyện cầm, nắm và xoay.",
                  ].map((idea) => (
                    <li key={idea} className="flex items-start gap-3">
                      <Sprout aria-hidden="true" className="mt-1 size-4 shrink-0 text-[#245c45]" />
                      {idea}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        </div>
      </main>
    </Storefront>
  );
}
