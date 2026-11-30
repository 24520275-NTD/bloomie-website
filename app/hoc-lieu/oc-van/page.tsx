import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Video hướng dẫn Bộ Ốc Vặn | Bloomie",
  robots: { index: false },
};

export default function ScrewKitVideoPage() {
  return (
    <main className="min-h-svh bg-[#fffdf8] px-4 py-8 text-[#1f3d33] sm:px-8 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-full border border-[#cbdcc2] px-4 text-sm font-semibold text-[#245c45] hover:bg-[#e8f1dd] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#245c45]"
        >
          Về trang chủ Bloomie
        </Link>
        <h1 className="mt-6 text-2xl leading-tight font-bold sm:text-4xl">
          Video hướng dẫn Bộ Ốc Vặn Bloomie
        </h1>
        <video
          aria-label="Hướng dẫn chơi cùng Bộ Ốc Vặn Bloomie"
          className="mt-5 block max-h-[72svh] w-full rounded-2xl bg-[#1f3d33] object-contain"
          controls
          playsInline
          preload="metadata"
        >
          <source src="/hoc-lieu-videos/huong-dan-bo-oc-van.mp4" type="video/mp4" />
          Trình duyệt của bạn chưa hỗ trợ phát video.
        </video>
      </div>
    </main>
  );
}
