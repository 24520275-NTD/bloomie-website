import HandbookCards from "../components/handbook-cards";
import Storefront from "../components/storefront";
import { handbookArticles } from "../lib/cam-nang";

export const metadata = { title: "Cẩm nang cho ba mẹ | Bloomie" };

export default function HandbookPage() {
  return (
    <Storefront>
      <main className="mx-auto w-full max-w-[1200px] px-5 py-12 md:px-8 md:py-16">
        <h1 className="font-display text-4xl font-bold tracking-tight md:text-5xl">Cẩm nang cho ba mẹ</h1>
        <p className="mt-4 mb-9 max-w-2xl text-lg leading-8 text-[#496259]">
          Cùng tìm hiểu cách con phát triển, những việc ba mẹ có thể thử tại nhà và khi nào nên hỏi thêm chuyên gia.
        </p>
        <HandbookCards articles={handbookArticles} />
      </main>
    </Storefront>
  );
}
