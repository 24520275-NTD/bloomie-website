import { ArrowLeft, Baby, Flower2, Heart, Leaf, Sprout, Sun, UserRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Video hướng dẫn Bộ Ốc Vặn | Bloomie",
  robots: { index: false },
};

function VideoBackground() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 mx-auto hidden max-w-[86rem] xl:block">
        <div className="absolute top-[22%] left-[3%] grid h-44 w-40 -rotate-9 place-items-center rounded-t-full rounded-b-[36px] border border-white/65 bg-[#f9e4dd] text-[#9a6255] 2xl:left-[2%]">
          <div className="relative flex items-end gap-1 pt-4">
            <UserRound className="size-12" strokeWidth={1.45} />
            <Baby className="size-9" strokeWidth={1.45} />
            <Heart className="absolute -top-3 right-0 size-5 fill-[#efb8aa] text-[#b97867]" strokeWidth={1.4} />
          </div>
        </div>
        <div className="absolute bottom-[16%] left-[5%] flex items-end gap-2 text-[#678960]">
          <Sprout className="size-12 -rotate-12" strokeWidth={1.3} />
          <Flower2 className="mb-3 size-7 rotate-12 text-[#bd796a]" strokeWidth={1.35} />
          <Leaf className="size-6 rotate-18 text-[#80a169]" strokeWidth={1.4} />
        </div>
        <div className="absolute top-[17%] right-[5%] grid size-28 rotate-12 place-items-center rounded-full border border-white/70 bg-[#fff1c8] text-[#c47c37]">
          <Sun className="size-15" strokeWidth={1.3} />
        </div>
        <Heart className="absolute top-[48%] right-[8%] size-7 rotate-12 fill-[#f2c6b9] text-[#c58c7c]" strokeWidth={1.2} />
        <div className="absolute right-[3%] bottom-[15%] flex items-end gap-2 rounded-full bg-[#d9e8cf] px-5 py-4 text-[#668860]">
          <Leaf className="size-7 -rotate-18" strokeWidth={1.4} />
          <Flower2 className="mb-1.5 size-9 text-[#b77062]" strokeWidth={1.35} />
          <Sprout className="size-10 rotate-12" strokeWidth={1.4} />
        </div>
      </div>
      <div className="absolute right-4 bottom-2.5 left-4 flex items-center justify-between text-[#789568] xl:hidden">
        <Heart className="ml-2 size-4 -rotate-12 fill-[#f0c7bc] text-[#c58c7c]" strokeWidth={1.35} />
        <Sprout className="mr-2 size-5 rotate-12" strokeWidth={1.45} />
      </div>
    </div>
  );
}

export default function ScrewKitVideoPage() {
  return (
    <main className="relative min-h-svh bg-[#e8f1dd] px-4 py-8 text-[#1f3d33] sm:px-8 sm:py-12">
      <VideoBackground />
      <div className="relative mx-auto max-w-3xl">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#cbdcc2] px-4 text-sm font-semibold text-[#245c45] hover:bg-[#dce8d3] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#245c45]"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Về trang chủ Bloomie
          </Link>
          <span aria-hidden="true" className="grid size-12 shrink-0 rotate-12 place-items-center rounded-full bg-[#fff0c8] text-[#c06b28] sm:size-16">
            <Sun className="size-7 sm:size-9" strokeWidth={1.6} />
          </span>
        </div>

        <section className="mt-4 rounded-[28px] border border-[#dce8d3] bg-[#fffdf8] p-3 shadow-[0_8px_24px_rgba(36,92,69,.07)] sm:p-5" aria-labelledby="video-title">
          <div className="flex items-center justify-between gap-2 px-1 pt-1 pb-4 sm:px-2 sm:pb-5">
            <h1 id="video-title" className="min-w-0 text-xl leading-tight font-bold sm:text-3xl">
              Video hướng dẫn Bộ Ốc Vặn Bloomie
            </h1>
            <div aria-hidden="true" className="relative flex h-12 w-20 shrink-0 items-end justify-center gap-1 rounded-2xl bg-[#fde8e2] pb-2 text-[#925445] sm:h-16 sm:w-24">
              <UserRound className="size-6 sm:size-8" strokeWidth={1.65} />
              <Baby className="size-5 sm:size-6" strokeWidth={1.65} />
              <Heart className="absolute top-1.5 right-2.5 size-3 fill-[#dfa498] text-[#ba7665] sm:top-2" />
            </div>
          </div>
          <video
            aria-labelledby="video-title"
            className="block max-h-[72svh] w-full rounded-2xl bg-[#1f3d33] object-contain"
            controls
            playsInline
            preload="metadata"
          >
            <source src="/hoc-lieu-videos/huong-dan-bo-oc-van.mp4" type="video/mp4" />
            Trình duyệt của bạn chưa hỗ trợ phát video.
          </video>
          <div aria-hidden="true" className="mt-3 flex items-end justify-between px-2 sm:px-3">
            <span className="flex items-end gap-1.5 text-[#557d52]">
              <Sprout className="size-6 sm:size-7" strokeWidth={1.6} />
              <Leaf className="mb-0.5 size-4 rotate-[-25deg] text-[#7b9c64]" strokeWidth={1.6} />
            </span>
            <span className="flex items-end gap-1.5">
              <Flower2 className="size-5 rotate-[-15deg] text-[#bc7569] sm:size-6" strokeWidth={1.6} />
              <Sprout className="size-5 text-[#557d52]" strokeWidth={1.6} />
            </span>
          </div>
        </section>
      </div>
    </main>
  );
}
