
"use client";

import Image from "next/image";
import Link from "next/link";

export default function LandingPage() {
  return (
    <main
      id="beranda"
      className="min-h-screen overflow-hidden bg-[#f4f6fa] text-[#172033]"
    >
      {/* HEADER / NAVBAR */}
      <header className="sticky top-0 z-50 border-b border-[#e3e7f0] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 lg:px-8">
          <Link href="/" className="flex shrink-0 items-center gap-3">
            <Image
              src="/assets/images/logo-trustx.svg"
              alt="Logo TrustX"
              width={42}
              height={42}
              priority
            />

            <span className="flex flex-col">
              <strong className="text-xl font-extrabold tracking-tight text-[#162350]">
                TrustX
              </strong>
              <small className="text-[11px] text-[#667089]">
                Cek Dulu Sebelum Transaksi
              </small>
            </span>
          </Link>

          
          {/* NAVBAR DESKTOP */}
          <nav
            className="hidden items-center gap-8 text-sm font-semibold text-[#667089] md:flex"
            aria-label="Navigasi utama"
          >
            <a
              href="#beranda"
              aria-current="page"
              className="inline-flex items-center gap-2 transition hover:text-[#4f6bd8]"
            >
              {/* ICON HOME */}
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <path d="m3 10 9-7 9 7" />
                <path d="M5 9v11h14V9" />
                <path d="M9 20v-6h6v6" />
              </svg>
              Beranda
            </a>

            <a
              href="#fitur"
              className="inline-flex items-center gap-2 transition hover:text-[#4f6bd8]"
            >
              {/* ICON FEATURES */}
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="8" height="8" rx="2" />
                <rect x="13" y="3" width="8" height="8" rx="2" />
                <rect x="3" y="13" width="8" height="8" rx="2" />
                <rect x="13" y="13" width="8" height="8" rx="2" />
              </svg>
              Fitur
            </a>

            <a
              href="#cara-kerja"
              className="inline-flex items-center gap-2 transition hover:text-[#4f6bd8]"
            >
              {/* ICON STEPS */}
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <circle cx="5" cy="5" r="2" />
                <circle cx="5" cy="12" r="2" />
                <circle cx="5" cy="19" r="2" />
                <path d="M11 5h10" />
                <path d="M11 12h10" />
                <path d="M11 19h10" />
              </svg>
              Cara Kerja
            </a>
          </nav>


          {/* AUTH BUTTON */}
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-xl px-3 py-2 text-sm font-bold text-[#162350] transition hover:bg-[#eef1f8]"
            >
              Masuk
            </Link>

            <Link
              href="/daftar"
              className="rounded-xl bg-[#4f6bd8] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#3d58c3]"
            >
              Daftar
            </Link>
          </div>
        </div>
      </header>

      
      {/* HERO */}
      <div className="mx-auto max-w-7xl px-4 pb-12 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        <section className="relative overflow-hidden rounded-[28px] bg-linear-to-br from-[#162350] via-[#22346b] to-[#3c56ad] px-6 py-8 text-white shadow-xl shadow-[#162350]/10 sm:px-10 sm:py-11 lg:px-12">
          {/* DECORATION */}
          <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-10 -top-14 h-56 w-56 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -bottom-32 right-36 h-64 w-64 rounded-full bg-[#6c88f5]/15 blur-2xl" />
          <div className="pointer-events-none absolute bottom-10 right-10 h-24 w-24 rounded-full bg-[#8ea6ff]/10 blur-xl" />

          {/* HERO GRID */}
          <div className="relative z-10 grid items-center gap-8 lg:grid-cols-[1fr_auto]">
            
            {/* HERO CONTENT */}
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white/90 backdrop-blur-sm">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <path d="M12 3 4.5 6v5c0 4.5 3 7.5 7.5 10 4.5-2.5 7.5-5.5 7.5-10V6L12 3Z" />
                  <path d="m9 12 2 2 4-4" />
                </svg>
                Ruang aman transaksi digital
              </span>

              <h2 className="mt-5 text-3xl font-extrabold leading-[1.2] tracking-tight sm:text-4xl lg:text-5xl">
                Cek Reputasi.
                <br />
                <span className="text-[#a9bcff]">
                  Transaksi Lebih Aman.
                </span>
              </h2>

              <p className="mt-4 max-w-lg text-sm leading-7 text-white/75 sm:text-base">
                Pastikan reputasi akun sebelum bertransaksi. Cari informasi,
                kenali riwayat laporan, dan jadilah bagian dari komunitas
                digital yang lebih aman.
              </p>
            </div>

            {/* HERO VISUAL */}
            <div className="hidden lg:flex lg:items-center lg:justify-center">
              <div className="relative flex h-56 w-56 items-center justify-center rounded-[36px] border border-white/15 bg-white/6 shadow-2xl backdrop-blur-sm">
                <div className="absolute inset-5 rounded-[28px] border border-white/10" />

                <div className="flex h-32 w-32 items-center justify-center rounded-full bg-linear-to-br from-[#7792ff] to-[#4f6bd8] shadow-2xl shadow-black/20">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    className="h-16 w-16 text-white"
                    aria-hidden="true"
                  >
                    <path d="M12 3 4.5 6v5c0 4.5 3 7.5 7.5 10 4.5-2.5 7.5-5.5 7.5-10V6L12 3Z" />
                    <path d="m8.5 12 2.5 2.5 5-5" />
                  </svg>
                </div>

                <div className="absolute -right-5 top-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-[#162350] shadow-lg">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="h-5 w-5 text-[#a9bcff]"
                    aria-hidden="true"
                  >
                    <circle cx="11" cy="11" r="7" />
                    <path d="m20 20-4-4" />
                  </svg>
                </div>

                <div className="absolute -bottom-4 -left-5 rounded-xl border border-white/15 bg-[#25376e] px-3 py-2 text-xs font-bold text-white shadow-lg">
                  Trust & Safety
                </div>
              </div>
            </div>

          </div>
        </section>

        {/* CEK REPUTASI GLOBAL */}
        <section id="cek-reputasi" className="mt-6">
          <Link
            href="/cek-reputasi"
            className="group relative block overflow-hidden rounded-3xl bg-linear-to-br from-[#162350] via-[#22346b] to-[#4f6bd8] p-6 text-white shadow-lg shadow-[#162350]/10 transition hover:-translate-y-1 hover:shadow-xl sm:p-8"
          >
            {/* DECORATION */}
            <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full border border-white/10" />
            <div className="pointer-events-none absolute -bottom-16 right-32 h-36 w-36 rounded-full bg-white/5 blur-2xl" />

            <div className="relative z-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div className="flex items-start gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/10">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.8}
                    className="h-7 w-7 text-[#c5d2ff]"
                    aria-hidden="true"
                  >
                    <circle cx="11" cy="11" r="7" />
                    <path d="m20 20-4-4" />
                  </svg>
                </div>

                <div>
                  <span className="inline-flex rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-[#c5d2ff]">
                    Fitur TrustX
                  </span>

                  <h2 className="mt-3 text-xl font-extrabold text-white sm:text-2xl">
                    Cek Reputasi Akun
                  </h2>

                  <p className="mt-2 max-w-lg text-sm leading-6 text-white/75">
                    Periksa reputasi toko melalui nomor WhatsApp atau username X.
                    Lihat riwayat laporan komunitas sebelum melakukan transaksi.
                  </p>
                </div>
              </div>

              {/* BUTTON */}
              <div className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#162350] transition group-hover:bg-[#eef2ff] sm:w-auto">
                Mulai Pengecekan
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  className="h-4 w-4 transition group-hover:translate-x-1"
                  aria-hidden="true"
                >
                  <path d="M5 12h14" />
                  <path d="m13 6 6 6-6 6" />
                </svg>
              </div>
              </div>
            </Link>
        </section>
      </div>



      {/* RINGKASAN MANFAAT */}
      <section
        aria-label="Manfaat menggunakan TrustX"
        className="mx-auto grid max-w-7xl gap-4 px-5 pb-16 sm:grid-cols-3 lg:px-8"
      >
        {[
          ["01", "Periksa informasi akun"],
          ["02", "Baca laporan komunitas"],
          ["03", "Ambil keputusan lebih bijak"],
        ].map(([number, label]) => (
          <div
            key={number}
            className="flex items-center gap-4 rounded-2xl border border-[#e3e7f0] bg-white p-5"
          >
            <span className="text-2xl font-extrabold text-[#4f6bd8]">
              {number}
            </span>
            <p className="text-sm font-bold text-[#162350]">{label}</p>
          </div>
        ))}
      </section>

      {/* FITUR UTAMA */}
      <section id="fitur" className="scroll-mt-24 bg-white py-16 md:py-20">
        <div className="mx-auto max-w-6xl px-5 lg:px-8">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <span className="mb-4 inline-block rounded-full bg-blue-50 px-4 py-2 text-[11px] font-extrabold uppercase tracking-widest text-blue-600">
              Fitur Utama
            </span>

            <h2 className="mb-4 text-2xl font-extrabold tracking-tight text-[#162350] sm:text-3xl md:text-4xl">
              Lebih Kenal Sebelum Percaya
            </h2>

            <p className="text-sm leading-7 text-[#667089]">
              TrustX menyediakan fitur untuk membantu pengguna mendapatkan
              informasi sebelum melakukan transaksi dengan akun yang belum dikenal.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: "⌕",
                number: "FITUR 01",
                title: "Cek Reputasi Akun",
                description:
                  "Periksa informasi akun untuk mengetahui apakah terdapat data atau laporan komunitas yang relevan.",
              },
              {
                icon: "≡",
                number: "FITUR 02",
                title: "Laporan Komunitas",
                description:
                  "Baca laporan yang dibagikan pengguna sebagai bahan pertimbangan sebelum melakukan transaksi.",
              },
              {
                icon: "⚖",
                number: "FITUR 03",
                title: "Klarifikasi Penjual",
                description:
                  "Penjual dapat mengajukan klarifikasi dan menyertakan bukti untuk membantu proses peninjauan laporan terhadap akunnya.",
              },
            ].map((feature) => (
              <article
                key={feature.number}
                className="group rounded-2xl border border-[#e3e7f0] bg-white p-7 shadow-sm transition-all duration-300 hover:-translate-y-2 hover:border-blue-200 hover:shadow-xl"
              >
                <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-3xl font-bold text-[#4f6bd8] transition group-hover:bg-[#4f6bd8] group-hover:text-white">
                  {feature.icon}
                </div>

                <span className="mb-3 block text-[10px] font-extrabold tracking-widest text-[#4f6bd8]">
                  {feature.number}
                </span>

                <h3 className="mb-3 text-lg font-extrabold text-[#162350]">
                  {feature.title}
                </h3>

                <p className="text-xs leading-7 text-[#667089]">
                  {feature.description}
                </p>
              </article>
            ))}
          </div>

          {/* DISCLAIMER */}
          <div className="mx-auto mt-8 flex max-w-4xl items-start gap-3 rounded-xl border border-[#e3e7f0] bg-[#eef1f8] p-5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-extrabold text-[#4f6bd8]">
              !
            </span>

            <p className="text-[11px] leading-6 text-[#667089]">
              Informasi dan laporan komunitas merupakan bahan pertimbangan,
              bukan jaminan bahwa suatu akun aman atau terbukti melakukan
              pelanggaran. Periksa bukti dan konteks sebelum mengambil keputusan.
            </p>
          </div>
        </div>
      </section>

      {/* CARA KERJA */}
      <section id="cara-kerja" className="scroll-mt-24 bg-[#f4f6fa] py-16 md:py-20">
        <div className="mx-auto max-w-6xl px-5 lg:px-8">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <span className="mb-4 inline-block rounded-full bg-blue-50 px-4 py-2 text-[11px] font-extrabold uppercase tracking-widest text-blue-600">
              Cara Kerja
            </span>

            <h2 className="mb-4 text-2xl font-extrabold tracking-tight text-[#162350] sm:text-3xl md:text-4xl">
              Tiga Langkah Menggunakan TrustX
            </h2>

            <p className="text-sm leading-7 text-[#667089]">
              Mulai dengan memeriksa informasi, meninjau hasil, lalu menentukan
              langkah berikutnya secara bijak.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                number: "1",
                title: "Masukkan Informasi Akun",
                description:
                  "Cari akun atau username yang ingin kamu periksa melalui fitur yang tersedia.",
              },
              {
                number: "2",
                title: "Tinjau Hasil Pemeriksaan",
                description:
                  "Baca informasi akun dan laporan komunitas yang tersedia dengan memperhatikan konteksnya.",
              },
              {
                number: "3",
                title: "Ambil Keputusan",
                description:
                  "Pertimbangkan informasi yang ditemukan sebelum melanjutkan transaksi online.",
              },
            ].map((step) => (
              <article
                key={step.number}
                className="rounded-2xl border border-[#e3e7f0] bg-white p-7 transition-all duration-300 hover:-translate-y-2 hover:border-blue-200 hover:shadow-xl"
              >
                <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-[#162350] text-lg font-extrabold text-white shadow-lg">
                  {step.number}
                </div>

                <h3 className="mb-3 text-base font-extrabold text-[#162350]">
                  {step.title}
                </h3>

                <p className="text-xs leading-7 text-[#667089]">
                  {step.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#162350] px-5 py-8 text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 text-center sm:flex-row sm:text-left">
          <div>
            <strong className="text-lg font-extrabold">TrustX</strong>
            <p className="mt-1 text-xs text-white/65">
              Cek Dulu Sebelum Transaksi.
            </p>
          </div>

          <p className="text-xs text-white/65">
            © 2026 TrustX. Informasi untuk membantu keputusan transaksi yang lebih
            bijak.
          </p>
        </div>
      </footer>

      {/* NAVBAR MOBILE */}
<nav
  className="fixed bottom-0 left-0 right-0 z-50 grid grid-cols-3 border-t border-[#e3e7f0] bg-white/95 px-3 pt-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg md:hidden"
  aria-label="Navigasi mobile"
>
  <a
    href="#beranda"
    className="flex flex-col items-center justify-center gap-1 py-2 text-xs font-semibold text-[#667089] transition hover:text-[#4f6bd8]"
  >
    {/* HOME */}
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path d="m3 10 9-7 9 7" />
      <path d="M5 9v11h14V9" />
      <path d="M9 20v-6h6v6" />
    </svg>
    <span>Beranda</span>
  </a>

  <a
    href="#fitur"
    className="flex flex-col items-center justify-center gap-1 py-2 text-xs font-semibold text-[#667089] transition hover:text-[#4f6bd8]"
  >
    {/* FEATURES */}
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="8" height="8" rx="2" />
      <rect x="13" y="3" width="8" height="8" rx="2" />
      <rect x="3" y="13" width="8" height="8" rx="2" />
      <rect x="13" y="13" width="8" height="8" rx="2" />
    </svg>
    <span>Fitur</span>
  </a>

  <a
    href="#cara-kerja"
    className="flex flex-col items-center justify-center gap-1 py-2 text-xs font-semibold text-[#667089] transition hover:text-[#4f6bd8]"
  >
    {/* STEPS */}
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <circle cx="5" cy="5" r="2" />
      <circle cx="5" cy="12" r="2" />
      <circle cx="5" cy="19" r="2" />
      <path d="M11 5h10" />
      <path d="M11 12h10" />
      <path d="M11 19h10" />
    </svg>
    <span>Cara Kerja</span>
  </a>
</nav>
</main>
  )
}