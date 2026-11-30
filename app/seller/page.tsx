"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Image from "next/image";
import NotificationBell from "@/components/notifikasi/NotificationBell";

type SellerProfile = {
  nama_lengkap: string;
  jenis_akun: string;
};

type CommunityReport = {
  id: string;
  judul_laporan: string;
  kronologi: string;
  status_laporan: "menunggu" | "ditinjau" | "selesai" | "ditolak";
  tanggal_dibuat: string;
  pembeli_id: string;
};


export default function SellerPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [loading, setLoading] = useState(true);
  const [nama, setNama] = useState("Penjual");
  const [namaToko, setNamaToko] = useState("");
  const [pesan, setPesan] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);

  const [laporan, setLaporan] = useState<CommunityReport[]>([]);
  const [loadingLaporan, setLoadingLaporan] = useState(true);

  // ==========================================
  // LOAD PROFIL, RIWAYAT, DAN FEED LAPORAN
  // ==========================================
  useEffect(() => {
    let aktif = true;

    async function loadSeller() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          router.replace("/login");
          return;
        }

        // PROFIL PENGGUNA
        const { data: profile, error: profileError } = await supabase
          .from("profil_pengguna")
          .select("nama_lengkap, jenis_akun")
          .eq("id", user.id)
          .maybeSingle();

        if (profileError || !profile) {
          if (aktif) setPesan("Profil pengguna tidak ditemukan.");
          return;
        }

        const sellerProfile = profile as SellerProfile;

        if (sellerProfile.jenis_akun !== "seller") {
          router.replace("/buyer");
          return;
        }

        if (!aktif) return;

        setNama(sellerProfile.nama_lengkap || "Penjual");

        // PROFIL TOKO
        const { data: store, error: storeError } = await supabase
          .from("profil_toko")
          .select("id, nama_toko, nama_lengkap")
          .eq("id", user.id)
          .maybeSingle();

        if (storeError) {
          console.error("Profil toko error:", storeError);
        }

        if (aktif && store) {
          setNamaToko(store.nama_toko || "");
        }


        // FEED LAPORAN
        const { data: reports, error: reportError } = await supabase
          .from("laporan")
          .select(
            "id, judul_laporan, kronologi, status_laporan, tanggal_dibuat, pembeli_id"
          )
          .eq("penjual_id", user.id)
          .order("tanggal_dibuat", { ascending: false });

        if (reportError) {
          console.error("Feed laporan error:", reportError);
          if (aktif) setLaporan([]);
        } else if (aktif) {
          setLaporan((reports || []) as CommunityReport[]);
        }
      } catch (error) {
        console.error("Load seller error:", error);
        if (aktif) setPesan("Gagal memuat halaman seller.");
      } finally {
        if (aktif) {
          setLoading(false);
          setLoadingLaporan(false);
        }
      }
    }

    loadSeller();

    return () => {
      aktif = false;
    };
  }, [router, supabase]);

  // ==========================================
  // LOGOUT
  // ==========================================
  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        console.error("Logout error:", error.message);
        setPesan("Gagal keluar dari akun.");
        setLoggingOut(false);
        return;
      }

      router.replace("/");
      router.refresh();
    } catch (error) {
      console.error("Logout error:", error);
      setPesan("Terjadi kesalahan saat keluar.");
      setLoggingOut(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f4f6fa]">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-[#e1e7f5] border-t-[#4f6bd8]" />
          <p className="text-sm font-medium text-[#647089]">
            Memuat halaman penjual...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f5f7fc] text-[#172033]">
      {/* HEADER */}
      <header className="sticky top-0 z-40 border-b border-[#e8ecf4] bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          {/* BRAND */}
          <Link href="/seller" className="flex shrink-0 items-center gap-3">
            <Image
              src="/assets/images/logo-trustx.svg"
              alt="Logo TrustX"
              width={42}
              height={42}
              priority
            />
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-[#162350]">
                TrustX
              </h1>
              <p className="text-[11px] font-medium text-[#8992a7]">
                Seller Workspace
              </p>
            </div>
          </Link>

          {/* DESKTOP NAV */}
          <nav className="hidden items-center gap-2 md:flex">
            <Link
              href="/seller"
              className="inline-flex items-center gap-2 rounded-xl bg-[#eef2ff] px-4 py-2.5 text-sm font-bold text-[#4f6bd8]"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="m3 10 9-7 9 7" />
                <path d="M5 9v11h14V9M9 20v-6h6v6" />
              </svg>
              Beranda
            </Link>

            <Link
              href="/seller/laporan"
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-[#647089] transition hover:bg-[#f1f4fa] hover:text-[#162350]"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <path d="M14 2v6h6M8 13h8M8 17h6" />
              </svg>
              Laporan
            </Link>

            <Link
              href="/seller/profil"
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-[#647089] transition hover:bg-[#f1f4fa] hover:text-[#162350]"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M5 21a7 7 0 0 1 14 0" />
              </svg>
              Profil
            </Link>
          </nav>

          {/* HEADER ACTION */}
          <div className="flex items-center gap-2 sm:gap-3">
          
              <NotificationBell />

            <Link
              href="/seller/profil"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-linear-to-br from-[#4f6bd8] to-[#162350] text-sm font-extrabold uppercase text-white shadow-sm transition hover:scale-105"
              title="Profil"
              aria-label="Profil"
            >
              {nama.slice(0, 1) || "S"}
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="hidden rounded-lg px-3 py-2 text-xs font-bold text-[#647089] transition hover:bg-red-50 hover:text-red-600 sm:block"
            >
              {loggingOut ? "Keluar..." : "Keluar"}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        {/* PESAN */}
        {pesan && (
          <div className="mb-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
            {pesan}
          </div>
        )}

        {/* HERO / WELCOME */}
        <section className="relative overflow-hidden rounded-[28px] bg-linear-to-br from-[#162350] via-[#22346b] to-[#3c56ad] px-6 py-8 text-white shadow-xl shadow-[#162350]/10 sm:px-10 sm:py-11 lg:px-12">
          <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-10 -top-14 h-56 w-56 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -bottom-32 right-36 h-64 w-64 rounded-full bg-[#6c88f5]/15 blur-2xl" />
          <div className="pointer-events-none absolute bottom-10 right-10 h-24 w-24 rounded-full bg-[#8ea6ff]/10 blur-xl" />

          <div className="relative z-10 grid items-center gap-8 lg:grid-cols-[1fr_auto]">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white/90 backdrop-blur-sm">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-4 w-4"
                >
                  <path d="M12 3 4.5 6v5c0 4.5 3 7.5 7.5 10 4.5-2.5 7.5-5.5 7.5-10V6L12 3Z" />
                  <path d="m9 12 2 2 4-4" />
                </svg>
                Ruang aman transaksi digital
              </span>

              <p className="mt-6 text-sm font-semibold tracking-wide text-[#c5d2ff] sm:text-base">
                Selamat datang kembali 👋
              </p>

              <h1 className="mt-2 wrap-break-word text-3xl font-extrabold capitalize leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                {nama}
              </h1>

              <div className="mt-3 inline-flex items-center gap-2">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-5 w-5 shrink-0 text-[#a9bcff]"
                >
                  <path d="M12 3 4.5 6v5c0 4.5 3 7.5 7.5 10 4.5-2.5 7.5-5.5 7.5-10V6L12 3Z" />
                  <path d="m9 12 2 2 4-4" />
                </svg>
                <span className="text-sm font-bold text-[#c5d2ff] sm:text-base">
                  Transaksi Aman bersama TrustX
                </span>
              </div>

              <p className="mt-4 max-w-lg text-sm leading-7 text-white/75 sm:text-base">
                Pastikan reputasi akun sebelum bertransaksi. Cari informasi,
                kenali riwayat laporan, dan jadilah bagian dari komunitas
                digital yang lebih aman.
              </p>

              <div className="mt-6 flex flex-wrap gap-2.5">
                {[
                  "Pengecekan akun",
                  "Laporan komunitas",
                  "Informasi transparan",
                ].map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/10 px-3 py-2 text-xs font-medium text-white/90 backdrop-blur-sm"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className="h-3.5 w-3.5 text-[#a9bcff]"
                    >
                      <path d="m5 12 4 4L19 6" />
                    </svg>
                    {item}
                  </span>
                ))}
              </div>
            </div>

            {/* HERO ILLUSTRATION */}
            <div className="hidden lg:flex lg:items-center lg:justify-center">
              <div className="relative flex h-56 w-56 items-center justify-center rounded-[36px] border border-white/15 bg-white/10 shadow-2xl backdrop-blur-sm">
                <div className="absolute inset-5 rounded-[28px] border border-white/10" />

                <div className="flex h-32 w-32 items-center justify-center rounded-full bg-linear-to-br from-[#7792ff] to-[#4f6bd8] shadow-2xl shadow-black/20">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    className="h-16 w-16 text-white"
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

        {/* STORE INFO */}
        <section className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e4e9f3] bg-white p-4 shadow-sm sm:p-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eef2ff] text-[#4f6bd8]">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                className="h-5 w-5"
              >
                <path d="M3 10h18l-2-6H5l-2 6Z" />
                <path d="M4 10v10h16V10" />
                <path d="M9 20v-6h6v6" />
              </svg>
            </div>

            <div className="min-w-0">
              <p className="text-xs font-medium text-[#8992a7]">Profil toko</p>
              <p className="truncate text-sm font-bold text-[#162350] sm:text-base">
                {namaToko}
              </p>
            </div>
          </div>

          <Link
            href="/seller/profil"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[#e3e7f0] bg-white px-4 py-2.5 text-sm font-semibold text-[#53617d] transition hover:border-[#cbd4ed] hover:bg-[#f5f7ff] hover:text-[#4f6bd8]"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              className="h-4 w-4"
            >
              <circle cx="12" cy="8" r="4" />
              <path d="M5 21a7 7 0 0 1 14 0" />
            </svg>
            Kelola Profil
          </Link>
        </section>

        {/* CEK REPUTASI GLOBAL */}
        <section className="mt-6">
          <Link
            href="/cek-reputasi"
            className="group relative block overflow-hidden rounded-3xl bg-linear-to-br from-[#162350] via-[#22346b] to-[#4f6bd8] p-6 text-white shadow-lg shadow-[#162350]/10 transition hover:-translate-y-1 hover:shadow-xl sm:p-8"
          >
            <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full border border-white/10" />
            <div className="pointer-events-none absolute -bottom-16 right-32 h-36 w-36 rounded-full bg-white/5 blur-2xl" />
            <div className="relative z-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div className="flex items-start gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/10">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-7 w-7 text-[#c5d2ff]">
                    <circle cx="11" cy="11" r="7" />
                    <path d="m20 20-4-4" />
                  </svg>
                </div>
                <div>
                  <span className="inline-flex rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-[#c5d2ff]">Fitur TrustX</span>
                  <h2 className="mt-3 text-xl font-extrabold text-white sm:text-2xl">Cek Reputasi Akun</h2>
                  <p className="mt-2 max-w-lg text-sm leading-6 text-white/75">
                    Periksa reputasi toko melalui nomor WhatsApp atau username X.
                    Lihat riwayat laporan komunitas sebelum melakukan transaksi.
                  </p>
                </div>
              </div>
              <div className="relative z-10 inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#162350] transition group-hover:bg-[#eef2ff] sm:w-auto">
                Mulai Pengecekan
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4 transition group-hover:translate-x-1">
                  <path d="M5 12h14" />
                  <path d="m13 6 6 6-6 6" />
                </svg>
              </div>
            </div>
          </Link>
        </section>

        {/* ACTION CARDS */}
        <section className="mt-6 grid gap-4 lg:grid-cols-2">
          {/* REPORT CARD */}
          <article className="group relative overflow-hidden rounded-[22px] border border-[#e4e9f3] bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg hover:shadow-[#162350]/5 sm:p-6">
            <div className="absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#eef2ff] transition group-hover:scale-110" />
            <div className="relative z-10 flex h-full flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#eef2ff] text-[#4f6bd8]">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
                    <path d="M4 4h16v13H4z" />
                    <path d="M8 8h8M8 11h5M9 17l3 3 3-3" />
                  </svg>
                </div>
                <h3 className="mt-4 text-base font-extrabold text-[#162350]"> 
                  Akun toko kamu dituduh keliru?
                </h3>
                <p className="mt-2 max-w-sm text-sm leading-6 text-[#7b879d]">
                  Gunakan hak jawab resmi untuk memberikan klarifikasi dan
                  memulihkan reputasi tokomu.
                </p>
              </div>

              <Link
                href="/seller/laporan"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[#e3e7f0] bg-white px-4 py-3 text-sm font-bold text-[#263861] transition hover:border-[#4f6bd8]/40 hover:bg-[#f5f7ff] hover:text-[#4f6bd8]"
              >
                Ajukan Sanggahan
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-4 w-4"
                >
                  <path d="M5 12h14" />
                  <path d="m13 6 6 6-6 6" />
                </svg>
              </Link>
            </div>
          </article>

          {/* COMMUNITY REPORT CARD */}
          <article className="group relative overflow-hidden rounded-[22px] bg-linear-to-br from-[#162350] to-[#2d427f] p-5 text-white shadow-md shadow-[#162350]/10 transition hover:-translate-y-1 hover:shadow-lg sm:p-6">
            <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-white/5" />
            <div className="absolute -bottom-16 right-20 h-32 w-32 rounded-full bg-[#4f6bd8]/20 blur-2xl" />
            <div className="relative z-10 flex h-full flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/10 text-[#c1ceff]">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
                    <path d="M4 5h16v14H4z" />
                    <path d="M8 9h8M8 12h8M8 15h5" />
                  </svg>
                </div>
                <h3 className="mt-4 text-base font-extrabold text-white">
                  Kena tipu atau transaksi sukses?
                </h3>
                <p className="mt-2 max-w-sm text-sm leading-6 text-white/65">
                  Bagikan pengalaman transaksi untuk membantu komunitas
                  pembeli dan penjual lebih aman.
                </p>
              </div>

              <Link
                href="/seller/lapor"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[#dce2ed] bg-white px-5 py-3 text-sm font-bold text-[#162350] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#eef2ff] hover:shadow-md active:translate-y-0"
              >
                <span className="text-lg leading-none">+</span>
                Buat Laporan
              </Link>
            </div>
          </article>
        </section>

        {/* COMMUNITY FEED */}
        <section className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-[#162350]">
                Feed Laporan Komunitas
              </h2>
              <p className="mt-1 text-sm text-[#8a95a9]">
                Laporan transaksi yang dibuat buyer dan ditujukan ke tokomu.
              </p>
            </div>

            <span className="inline-flex items-center gap-2 rounded-full border border-[#dcefe4] bg-[#f0faf4] px-3 py-1.5 text-xs font-bold text-[#328454]">
              <span className="h-2 w-2 rounded-full bg-green-500" />
              Laporan Terbaru
            </span>
          </div>

          <div className="mt-4 space-y-4">
            {loadingLaporan ? (
              <div className="rounded-[22px] border border-[#e4e9f3] bg-white p-10 text-center">
                <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-[#e1e7f5] border-t-[#4f6bd8]" />
                <p className="mt-3 text-sm text-[#8490a5]">
                  Memuat laporan buyer...
                </p>
              </div>
            ) : laporan.length === 0 ? (
              <div className="rounded-[22px] border border-[#e4e9f3] bg-white px-5 py-12 text-center shadow-sm">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#eef2ff] text-[#4f6bd8]">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    className="h-7 w-7"
                  >
                    <path d="M4 5h16v14H4z" />
                    <path d="M8 9h8M8 12h8M8 15h5" />
                  </svg>
                </div>

                <h3 className="mt-4 text-base font-bold text-[#263657]">
                  Belum ada laporan
                </h3>

                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#8a95a9]">
                  Laporan yang dibuat buyer untuk tokomu akan muncul di bagian ini.
                </p>
              </div>
            ) : (
              laporan.map((item) => {
                const statusStyle =
                  item.status_laporan === "menunggu"
                    ? "border-amber-200 bg-amber-50 text-amber-700"
                    : item.status_laporan === "ditinjau"
                    ? "border-blue-200 bg-blue-50 text-blue-700"
                    : item.status_laporan === "selesai"
                    ? "border-green-200 bg-green-50 text-green-700"
                    : "border-red-200 bg-red-50 text-red-700";

                const statusLabel =
                  item.status_laporan === "menunggu"
                    ? "Menunggu"
                    : item.status_laporan === "ditinjau"
                    ? "Sedang Ditinjau"
                    : item.status_laporan === "selesai"
                    ? "Selesai"
                    : "Ditolak";

                return (
                  <article
                    key={item.id}
                    className="overflow-hidden rounded-[22px] border border-[#e4e9f3] bg-white shadow-sm transition hover:shadow-md"
                  >
                    <div className="p-5 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#98a1b4]">
                          Laporan Buyer
                        </span>

                        <span
                          className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${statusStyle}`}
                        >
                          {statusLabel}
                        </span>
                      </div>

                      <h3 className="mt-3 text-base font-extrabold text-[#162350] sm:text-lg">
                        {item.judul_laporan}
                      </h3>

                      <p className="mt-3 whitespace-pre-line wrap-break-word text-sm leading-7 text-[#647089]">
                        {item.kronologi}
                      </p>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#edf0f6] pt-4">
                        <span className="text-xs text-[#98a1b4]">
                          {new Date(item.tanggal_dibuat).toLocaleString("id-ID", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </span>

                        <Link
                          href="/seller/laporan"
                          className="inline-flex items-center gap-2 rounded-xl bg-[#eef2ff] px-4 py-2.5 text-sm font-bold text-[#4f6bd8] transition hover:bg-[#dfe7ff]"
                        >
                          Lihat laporan
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            className="h-4 w-4"
                          >
                            <path d="M5 12h14" />
                            <path d="m13 6 6 6-6 6" />
                          </svg>
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>

        {/* FOOTER */}
        <footer className="mt-10 border-t border-[#e3e7f0] pt-6">
          <p className="text-center text-xs text-[#98a1b4]">
            © 2026 TrustX. Cek Dulu Sebelum Transaksi.
          </p>
        </footer>

        {/* MOBILE NAV */}
        <nav className="fixed bottom-0 left-0 right-0 z-50 grid grid-cols-3 border-t border-[#e3e7f0] bg-white/95 px-3 pb-[env(safe-area-inset-bottom)] pt-2 backdrop-blur-lg md:hidden">
          <Link
            href="/seller"
            className="flex flex-col items-center justify-center gap-1 rounded-xl bg-[#eef2ff] px-3 py-2 text-xs font-bold text-[#4f6bd8]"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path d="m3 10 9-7 9 7" />
              <path d="M5 9v11h14V9M9 20v-6h6v6" />
            </svg>
            <span className="text-[10px] font-semibold">Beranda</span>
          </Link>

          <Link
            href="/seller/laporan"
            className="flex flex-col items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs font-medium text-[#667089] transition hover:bg-[#f4f6fa]"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <path d="M14 2v6h6M8 13h8M8 17h5" />
            </svg>
            <span className="text-[10px] font-bold">Laporan</span>
          </Link>

          <Link
            href="/seller/profil"
            className="flex flex-col items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs font-medium text-[#667089] transition hover:bg-[#f4f6fa]"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <circle cx="12" cy="8" r="4" />
              <path d="M5 21a7 7 0 0 1 14 0" />
            </svg>
            <span className="text-[10px] font-semibold">Profil</span>
          </Link>
        </nav>
      </div>
    </main>
  );
}