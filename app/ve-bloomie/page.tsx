import Image from "next/image";
import Link from "next/link";
import Storefront from "../components/storefront";
import learningPhoto from "../../public/assets/bo-dung-cu-hoc-tap.png";

export const metadata = { title: "Về Bloomie | Bloomie" };

const story = [
  ["Câu chuyện của Bloomie", "Bloomie bắt đầu từ một câu hỏi của ba mẹ: ngoài giờ học với cô, ở nhà mình nên chơi gì với con, và chơi thế nào? Chúng mình làm học cụ để ba mẹ có thể tự bắt đầu một trò vừa sức, đồng thời tiếp nối những gì con đang học cùng giáo viên."],
  ["Vì sao là Bloomie?", "Trong tiếng Anh, bloom có nghĩa là nở hoa. Có bông nở sớm, có bông cần thêm nắng và thời gian. Bloomie chọn tên này vì tin rằng mỗi em bé lớn lên theo một nhịp riêng."],
  ["Sứ mệnh", "Trao cho gia đình học cụ và cách thực hành để ba mẹ đồng hành cùng con mỗi ngày tại nhà."],
  ["Tầm nhìn", "Trở thành nơi ba mẹ có thể tìm cả học cụ phù hợp lẫn kiến thức để hiểu con và chơi cùng con."],
];

export default function AboutBloomiePage() {
  return (
    <Storefront>
      <main className="mx-auto w-full max-w-[1030px] px-5 py-12 md:px-8 md:py-16">
        <div className="grid items-center gap-8 md:grid-cols-2">
          <div>
            <p className="font-semibold text-[#245c45]">Về Bloomie</p>
            <h1 className="mt-3 font-display text-4xl leading-tight font-bold md:text-5xl">Mỗi bé một nhịp, Bloomie cùng con lớn.</h1>
            <p className="mt-5 text-lg leading-8 text-[#496259]">Học cụ để ba mẹ cùng con 3–5 tuổi luyện ngôn ngữ, tư duy và đôi tay tại nhà.</p>
          </div>
          <Image src={learningPhoto} alt="Học cụ và đồ dùng để ba mẹ chơi cùng con" sizes="(min-width: 768px) 45vw, 90vw" className="h-auto w-full rounded-3xl" />
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {story.map(([heading, copy]) => (
            <section key={heading} className="rounded-3xl border border-[#dce8d8] bg-white p-6">
              <h2 className="font-display text-xl font-bold">{heading}</h2>
              <p className="mt-3 leading-7 text-[#496259]">{copy}</p>
            </section>
          ))}
        </div>
        <Link href="/san-pham" className="mt-8 inline-flex rounded-full bg-[#245c45] px-6 py-3 font-semibold text-white hover:bg-[#1c4b38]">Xem học cụ</Link>
      </main>
    </Storefront>
  );
}
