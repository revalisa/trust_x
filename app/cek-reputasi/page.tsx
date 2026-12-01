
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import Image from "next/image";

type SearchType = "whatsapp" | "x";

type Store = {
  id: string;
  nama_toko: string;
};

type Report = {
  id: string;
  judul_laporan: string;
  status_laporan: string;
  tanggal_dibuat: string;
};

type SellerSearchResult = {
  store_id: string;
  nama_toko: string;
};

type ReputationSummary = {
  total_laporan: number;
  laporan_valid: number;
  pelapor_valid: number;
  laporan_dalam_proses: number;
  laporan_ditolak: number;
  reputasi: string;
  terindikasi_penipuan: boolean;
};

export default function CekReputasiPage() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();

  const [searchType, setSearchType] = useState<SearchType>("whatsapp");
  const [searchValue, setSearchValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [summaryError, setSummaryError] = useState("");
  const [store, setStore] = useState<Store | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [summary, setSummary] = useState<ReputationSummary | null>(null);
  const [searched, setSearched] = useState(false);

  // ==========================================
  // KEMBALI KE BERANDA SESUAI ROLE
  // ==========================================
  async function handleKembali() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/");
      return;
    }

    const { data: profile } = await supabase
      .from("profil_pengguna")
      .select("jenis_akun")
      .eq("id", user.id)
      .maybeSingle();

    if (profile?.jenis_akun === "seller") {
      router.push("/seller");
    } else if (profile?.jenis_akun === "buyer") {
      router.push("/buyer");
    } else {
      router.push("/");
    }
  }

  // ==========================================
  // CEK REPUTASI
  // ==========================================
  async function handleSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const value = searchValue.trim();
    const username = value.replace(/^@/, "").trim().toLowerCase();

    // Validasi input
    if (!value) {
      setError(
        searchType === "whatsapp"
          ? "Masukkan nomor WhatsApp terlebih dahulu."
          : "Masukkan username X terlebih dahulu."
      );

      setStore(null);
      setReports([]);
      setSummary(null);
      setSearched(false);
      return;
    }

    if (searchType === "whatsapp" && !/^[+0-9\s()-]+$/.test(value)) {
      setError("Format nomor WhatsApp tidak valid.");
      setStore(null);
      setReports([]);
      setSummary(null);
      setSearched(false);
      return;
    }

    if (searchType === "x" && !/^[a-zA-Z0-9_]{1,15}$/.test(username)) {
      setError("Username X tidak valid.");
      setStore(null);
      setReports([]);
      setSummary(null);
      setSearched(false);
      return;
    }

    setLoading(true);
    setError("");
    setSummaryError("");
    setStore(null);
    setReports([]);
    setSummary(null);
    setSearched(false);

    try {
      let storeData: Store | null = null;

      // ==========================================
      // 1. CARI SELLER
      // ==========================================

      if (searchType === "whatsapp") {
        const nomor = value.replace(/\D/g, "");

        if (nomor.length < 7) {
          setError("Nomor WhatsApp terlalu pendek.");
          return;
        }

        // Normalisasi nomor ke format 62 dan 0
        const nomor62 = nomor.startsWith("0")
          ? "62" + nomor.slice(1)
          : nomor.startsWith("62")
              ? nomor
              : "62" + nomor;

        const nomor0 = nomor.startsWith("62")
          ? "0" + nomor.slice(2)
          : nomor.startsWith("0")
              ? nomor
              : "0" + nomor;

        const candidates = Array.from(
          new Set([nomor, nomor62, nomor0])
        );

        // Coba beberapa format nomor
        for (const candidate of candidates) {
          const { data, error: searchError } = await supabase.rpc(
            "cari_reputasi_seller",
            {
              p_tipe: "whatsapp",
              p_nilai: candidate,
            }
          );

          if (searchError) throw searchError;

          const found = (data as SellerSearchResult[] | null)?.[0];

          if (found) {
            storeData = {
              id: found.store_id,
              nama_toko: found.nama_toko,
            };
            break;
          }
        }
      } else {
        // ==========================================
        // CARI SELLER X
        // ==========================================
        const { data, error: searchError } = await supabase.rpc(
          "cari_reputasi_seller_x",
          {
            p_username: username,
          }
        );

        if (searchError) throw searchError;

        const found = (data as SellerSearchResult[] | null)?.[0];

        if (found) {
          storeData = {
            id: found.store_id,
            nama_toko: found.nama_toko,
          };
        }
      }

      // ==========================================
      // 2. SELLER TIDAK DITEMUKAN
      // ==========================================
      if (!storeData) {
        setError("Akun tidak ditemukan di database TrustX.");
        setSearched(true);
        return;
      }

      setStore(storeData);

      // ==========================================
      // 3. AMBIL DAFTAR LAPORAN & RINGKASAN
      // ==========================================
      const [reportResult, summaryResult] = await Promise.all([
        supabase.rpc("cek_reputasi_laporan", {
          p_penjual_id: storeData.id,
        }),
        supabase.rpc("ringkasan_reputasi_seller", {
          p_penjual_id: storeData.id,
        }),
      ]);

      // Error pengambilan daftar laporan
      if (reportResult.error) {
        throw reportResult.error;
      }

      // Simpan daftar laporan
      setReports((reportResult.data || []) as Report[]);

      // Error ringkasan reputasi ditangani secara terpisah
      if (summaryResult.error) {
        console.error("Ringkasan reputasi error:", summaryResult.error);
        setSummaryError(
          "Ringkasan reputasi belum dapat dimuat. Daftar laporan tetap ditampilkan."
        );
      } else {
        const summaryData = (
          summaryResult.data as ReputationSummary[] | null
        )?.[0];

        setSummary(summaryData || null);

        if (!summaryData) {
          setSummaryError("Data ringkasan reputasi tidak tersedia.");
        }
      }

      setSearched(true);
    } catch (err) {
      console.error("Cek reputasi error:", err);

      setError(
        "Terjadi kesalahan saat mengecek reputasi. Silakan coba kembali."
      );

      setStore(null);
      setReports([]);
      setSummary(null);
      setSearched(false);
    } finally {
      setLoading(false);
    }
  }

  // ==========================================
  // RESET PENCARIAN
  // ==========================================
  function handleReset() {
    setSearchValue("");
    setStore(null);
    setReports([]);
    setSummary(null);
    setError("");
    setSummaryError("");
    setSearched(false);
  }

  // ==========================================
  // STATISTIK STATUS LAPORAN
  // ==========================================
  const statusCount = {
    menunggu: reports.filter((r) => r.status_laporan === "menunggu").length,
    ditinjau: reports.filter((r) => r.status_laporan === "ditinjau").length,
    selesai: reports.filter((r) => r.status_laporan === "selesai").length,
    ditolak: reports.filter((r) => r.status_laporan === "ditolak").length,
  };

  // ==========================================
  // LABEL STATUS
  // ==========================================
  function statusLabel(status: string) {
    switch (status) {
      case "menunggu":
        return "Menunggu";
      case "ditinjau":
        return "Sedang Ditinjau";
      case "selesai":
        return "Selesai Ditinjau";
      case "ditolak":
        return "Ditolak";
      default:
        return status;
    }
  }

  // ==========================================
  // STYLE STATUS
  // ==========================================
  function statusStyle(status: string) {
    switch (status) {
      case "menunggu":
        return "border-amber-200 bg-amber-50 text-amber-700";
      case "ditinjau":
        return "border-blue-200 bg-blue-50 text-blue-700";
      case "selesai":
        return "border-emerald-200 bg-emerald-50 text-emerald-700";
      case "ditolak":
        return "border-red-200 bg-red-50 text-red-700";
      default:
        return "border-gray-200 bg-gray-100 text-gray-600";
    }
  }

  // ==========================================
  // STYLE REPUTASI
  // ==========================================
  const reputationStyle = summary?.terindikasi_penipuan
    ? {
        container: "border-red-200 bg-red-50",
        icon: "bg-red-100 text-red-600",
        title: "text-red-700",
        description: "text-red-600",
      }
    : summary?.pelapor_valid && summary.pelapor_valid > 0
      ? {
          container: "border-amber-200 bg-amber-50",
          icon: "bg-amber-100 text-amber-600",
          title: "text-amber-700",
          description: "text-amber-700",
        }
      : {
          container: "border-emerald-200 bg-emerald-50",
          icon: "bg-emerald-100 text-emerald-600",
          title: "text-emerald-700",
          description: "text-emerald-700",
        };

  // ==========================================
  // LABEL REPUTASI
  // ==========================================
  const reputationLabel = summary?.reputasi || "Belum tersedia";

  return (
    <main className="min-h-screen bg-[#f5f7fc] text-[#172033]">
      {/* HEADER */}
      <header className="border-b border-[#e5eaf3] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/assets/images/logo-trustx.svg"
              alt="Logo TrustX"
              width={42}
              height={42}
              priority
            />

            <div>
              <p className="text-lg font-extrabold tracking-tight text-[#162350]">
                TrustX
              </p>
              <p className="text-[10px] font-medium text-[#8992a7]">
                Cek Dulu Sebelum Transaksi
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={handleKembali}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#53617e] transition hover:text-[#162350]"
          >
            ← Kembali ke Beranda
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
        {/* HERO */}
        <section className="relative overflow-hidden rounded-[28px] bg-linear-to-br from-[#162350] via-[#22346b] to-[#3c56ad] px-6 py-8 text-white shadow-xl shadow-[#162350]/10 sm:px-10 sm:py-10">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -bottom-20 right-32 h-48 w-48 rounded-full bg-[#829bff]/15 blur-3xl" />

          <div className="relative z-10">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/90">
              Pemeriksaan Reputasi Akun
            </span>

            <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Cek Reputasi Akun
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-7 text-white/75 sm:text-base">
              Cari tahu riwayat laporan komunitas suatu akun sebelum melakukan
              transaksi. Gunakan nomor WhatsApp atau username X untuk melakukan
              pemeriksaan.
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              {[
                "Informasi komunitas",
                "Transaksi lebih aman",
                "Transparansi",
              ].map((item) => (
                <span
                  key={item}
                  className="rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-xs font-medium text-white/90"
                >
                  ✓ {item}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* FORM CEK REPUTASI */}
        <section className="mt-6 rounded-3xl border border-[#e3e8f2] bg-white p-5 shadow-sm sm:p-7">
          <div>
            <h2 className="text-xl font-extrabold text-[#162350]">
              Periksa Akun
            </h2>
            <p className="mt-1 text-sm text-[#7c879d]">
              Pilih metode pencarian dan masukkan akun yang ingin kamu periksa.
            </p>
          </div>

          {/* TAB */}
          <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-[#f3f5fa] p-1.5">
            <button
              type="button"
              onClick={() => {
                setSearchType("whatsapp");
                setError("");
              }}
              className={`flex items-center justify-center gap-2 rounded-lg px-3 py-3 text-sm font-bold transition ${
                searchType === "whatsapp"
                  ? "bg-white text-[#162350] shadow-sm"
                  : "text-[#7b879d] hover:text-[#162350]"
              }`}
            >
              WhatsApp
            </button>

            <button
              type="button"
              onClick={() => {
                setSearchType("x");
                setError("");
              }}
              className={`flex items-center justify-center gap-2 rounded-lg px-3 py-3 text-sm font-bold transition ${
                searchType === "x"
                  ? "bg-white text-[#162350] shadow-sm"
                  : "text-[#7b879d] hover:text-[#162350]"
              }`}
            >
              Username X
            </button>
          </div>

          {/* INPUT */}
          <form onSubmit={handleSearch} className="mt-5">
            <label
              htmlFor="reputation-search"
              className="mb-2 block text-sm font-bold text-[#263657]"
            >
              {searchType === "whatsapp" ? "Nomor WhatsApp" : "Username X"}
            </label>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                {searchType === "whatsapp" ? (
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#98a2b6]"
                  >
                    <path d="M21 11.5a8.2 8.2 0 0 1-12.3 7L4 20l1.5-3.7A8.2 8.2 0 1 1 21 11.5Z" />
                    <path d="M9 8.5c.5 2 2 3.5 4.5 4.5l1-1 2 1c.2 1-1 2-2 2-3.5-.5-7-4-7.5-7.5 0-1 1-2.2 2-2l1 2-1 1Z" />
                  </svg>
                ) : (
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-[#98a2b6]">
                    @
                  </span>
                )}

                <input
                  id="reputation-search"
                  type={searchType === "whatsapp" ? "tel" : "text"}
                  value={searchValue}
                  onChange={(e) => setSearchValue(e.target.value)}
                  placeholder={
                    searchType === "whatsapp"
                      ? "Contoh: 081234567890"
                      : "Contoh: toko_online"
                  }
                  className={`w-full rounded-xl border border-[#e1e7f0] bg-[#fbfcff] py-3.5 text-sm text-[#162350] outline-none transition placeholder:text-[#a0a9ba] focus:border-[#4f6bd8] focus:ring-4 focus:ring-[#4f6bd8]/10 ${
                    searchType === "whatsapp"
                      ? "pl-12 pr-4"
                      : "pl-10 pr-4"
                  }`}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#162350] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#2a3c75] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Memeriksa...
                  </>
                ) : (
                  <>
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      className="h-4 w-4"
                    >
                      <circle cx="11" cy="11" r="7" />
                      <path d="m20 20-4-4" />
                    </svg>
                    Cek Reputasi
                  </>
                )}
              </button>
            </div>

            <p className="mt-2 text-xs leading-5 text-[#929db0]">
              {searchType === "whatsapp"
                ? "Masukkan nomor WhatsApp dengan atau tanpa kode negara."
                : "Masukkan username X. Simbol @ boleh disertakan atau tidak."}
            </p>
          </form>

          {/* ERROR */}
          {error && (
            <div className="mt-4 flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="mt-0.5 h-5 w-5 shrink-0 text-red-500"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 8v5M12 16h.01" />
              </svg>
              <p className="text-sm leading-6 text-red-600">{error}</p>
            </div>
          )}
        </section>

        {/* ==========================================
            HASIL
        ========================================== */}
        {searched && store && !loading && (
          <section className="mt-8">
            {/* HASIL HEADER */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#4f6bd8]">
                  Hasil Pemeriksaan
                </p>
                <h2 className="mt-1 text-xl font-extrabold text-[#162350] sm:text-2xl">
                  Hasil Cek Reputasi
                </h2>
              </div>

              <button
                type="button"
                onClick={handleReset}
                className="rounded-xl border border-[#e1e7f0] bg-white px-4 py-2.5 text-sm font-bold text-[#53617d] transition hover:bg-[#f4f6fa]"
              >
                Cek Akun Lain
              </button>
            </div>

            {/* STORE */}
            <div className="rounded-2xl border border-[#e3e8f2] bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#eef2ff] text-[#4f6bd8]">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    className="h-6 w-6"
                  >
                    <path d="M3 10h18l-2-6H5l-2 6Z" />
                    <path d="M4 10v10h16V10M9 20v-6h6v6" />
                  </svg>
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#8992a7]">
                    Akun yang diperiksa
                  </p>
                  <h3 className="mt-1 wrap-break-word text-xl font-extrabold text-[#162350]">
                    {store.nama_toko}
                  </h3>
                  <p className="mt-2 break-all text-sm text-[#647089]">
                    {searchType === "whatsapp"
                      ? "WhatsApp: "
                      : "Username X: "}
                    {searchValue}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#eef2ff] px-3 py-1 text-xs font-bold text-[#4f6bd8]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#4f6bd8]" />
                    Akun terdaftar di TrustX
                  </span>
                </div>
              </div>
            </div>

            {/* ==========================================
                RINGKASAN REPUTASI OTOMATIS
            ========================================== */}
            <div
              className={`mt-4 rounded-2xl border p-5 shadow-sm sm:p-6 ${
                summary
                  ? reputationStyle.container
                  : "border-[#e3e8f2] bg-white"
              }`}
            >
              {summary ? (
                <>
                  <div className="flex items-start gap-4">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${reputationStyle.icon}`}
                    >
                      {summary.terindikasi_penipuan ? (
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          className="h-6 w-6"
                        >
                          <path d="M12 3 2.8 20h18.4L12 3Z" />
                          <path d="M12 9v4M12 16h.01" />
                        </svg>
                      ) : summary.pelapor_valid > 0 ? (
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          className="h-6 w-6"
                        >
                          <circle cx="12" cy="12" r="9" />
                          <path d="M12 7v5l3 2" />
                        </svg>
                      ) : (
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          className="h-6 w-6"
                        >
                          <path d="m5 12 4 4L19 6" />
                        </svg>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold uppercase tracking-wider opacity-70">
                        Status Reputasi
                      </p>

                      <h3
                        className={`mt-1 text-xl font-extrabold sm:text-2xl ${reputationStyle.title}`}
                      >
                        {reputationLabel}
                      </h3>

                      <p
                        className={`mt-2 text-sm leading-6 ${reputationStyle.description}`}
                      >
                        {summary.terindikasi_penipuan
                          ? "Akun ini memiliki sedikitnya 3 pelapor berbeda dengan laporan terverifikasi. Tingkatkan kewaspadaan sebelum bertransaksi."
                          : summary.pelapor_valid > 0
                            ? "Terdapat laporan yang telah terverifikasi. Periksa detail dan pertimbangkan risikonya sebelum melakukan transaksi."
                            : "Belum terdapat laporan yang memenuhi kriteria laporan terverifikasi. Tetap lakukan pemeriksaan sebelum transaksi."}
                      </p>
                    </div>
                  </div>

                  {/* STATISTIK VALID */}
                  <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-black/5 bg-white/70 p-4">
                      <p className="text-xs font-semibold text-[#647089]">
                        Laporan Valid
                      </p>
                      <p className="mt-1 text-3xl font-extrabold text-[#162350]">
                        {summary.laporan_valid}
                      </p>
                    </div>

                    <div className="rounded-xl border border-black/5 bg-white/70 p-4">
                      <p className="text-xs font-semibold text-[#647089]">
                        Pelapor Unik Valid
                      </p>
                      <p className="mt-1 text-3xl font-extrabold text-[#162350]">
                        {summary.pelapor_valid}
                      </p>
                    </div>

                    <div className="col-span-2 rounded-xl border border-black/5 bg-white/70 p-4 sm:col-span-1">
                      <p className="text-xs font-semibold text-[#647089]">
                        Laporan Dalam Proses
                      </p>
                      <p className="mt-1 text-3xl font-extrabold text-[#162350]">
                        {summary.laporan_dalam_proses}
                      </p>
                    </div>
                  </div>

                  {/* KETERANGAN AMBANG */}
                  <div className="mt-4 rounded-xl border border-black/5 bg-white/60 p-4">
                    <p className="text-xs leading-5 text-[#586780]">
                      <strong>Penentuan reputasi:</strong> reputasi dihitung
                      berdasarkan jumlah pelapor unik dengan laporan valid.
                      Indikasi kuat ditampilkan apabila terdapat minimal 3
                      pelapor unik dengan laporan terverifikasi.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <h3 className="font-extrabold text-[#162350]">
                    Ringkasan Reputasi Belum Tersedia
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-[#647089]">
                    Daftar laporan berhasil dimuat, tetapi ringkasan reputasi
                    belum dapat ditampilkan.
                  </p>
                </>
              )}
            </div>

            {/* ERROR RINGKASAN */}
            {summaryError && (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-sm leading-6 text-amber-800">
                  {summaryError}
                </p>
              </div>
            )}

            {/* ==========================================
                TOTAL LAPORAN KOMUNITAS
            ========================================== */}
            <div className="mt-4 rounded-2xl border border-[#e3e8f2] bg-white p-5 shadow-sm sm:p-6">
              <p className="text-sm font-semibold text-[#647089]">
                Total laporan komunitas
              </p>

              <div className="mt-2 flex items-end gap-2">
                <p className="text-5xl font-extrabold tracking-tight text-[#162350]">
                  {reports.length}
                </p>
                <p className="pb-1 text-sm text-[#8490a5]">laporan</p>
              </div>

              <p className="mt-1 text-xs text-[#8490a5]">
                Total laporan yang tercatat terkait akun ini.
              </p>

              {/* STATUS SUMMARY */}
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  {
                    label: "Menunggu",
                    value: statusCount.menunggu,
                    color: "bg-amber-50 text-amber-700",
                  },
                  {
                    label: "Ditinjau",
                    value: statusCount.ditinjau,
                    color: "bg-blue-50 text-blue-700",
                  },
                  {
                    label: "Selesai",
                    value: statusCount.selesai,
                    color: "bg-emerald-50 text-emerald-700",
                  },
                  {
                    label: "Ditolak",
                    value: statusCount.ditolak,
                    color: "bg-red-50 text-red-700",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className={`rounded-xl p-4 ${item.color}`}
                  >
                    <p className="text-xs font-semibold">{item.label}</p>
                    <p className="mt-1 text-2xl font-extrabold">
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* ==========================================
                DAFTAR LAPORAN
            ========================================== */}
            <section className="mt-6">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-lg font-extrabold text-[#162350]">
                  Daftar Laporan
                </h3>
                <span className="rounded-full bg-[#eef2ff] px-3 py-1.5 text-xs font-bold text-[#4f6bd8]">
                  {reports.length} laporan
                </span>
              </div>

              {reports.length === 0 ? (
                <div className="rounded-2xl border border-[#dcefe4] bg-white p-8 text-center shadow-sm sm:p-10">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      className="h-7 w-7"
                    >
                      <path d="m5 12 4 4L19 6" />
                    </svg>
                  </div>

                  <h4 className="mt-4 font-extrabold text-[#162350]">
                    Belum ada laporan komunitas
                  </h4>

                  <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#8490a5]">
                    Saat ini belum ditemukan laporan yang tercatat untuk akun
                    tersebut di TrustX. Tetap berhati-hati dan lakukan verifikasi
                    sebelum transaksi.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {reports.map((report) => (
                    <article
                      key={report.id}
                      className="rounded-2xl border border-[#e3e8f2] bg-white p-5 shadow-sm transition hover:shadow-md sm:p-6"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <h4 className="min-w-0 flex-1 font-extrabold text-[#162350]">
                          {report.judul_laporan}
                        </h4>

                        <span
                          className={`shrink-0 rounded-full border px-3 py-1 text-xs font-bold ${statusStyle(
                            report.status_laporan
                          )}`}
                        >
                          {statusLabel(report.status_laporan)}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center gap-2 text-xs text-[#8490a5]">
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          className="h-4 w-4"
                        >
                          <circle cx="12" cy="12" r="9" />
                          <path d="M12 7v5l3 2" />
                        </svg>

                        {new Date(
                          report.tanggal_dibuat
                        ).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* DISCLAIMER */}
            <div className="mt-6 flex gap-3 rounded-2xl border border-amber-100 bg-amber-50 p-4 sm:p-5">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-5 w-5 shrink-0 text-amber-600"
              >
                <path d="M12 3 2.8 20h18.4L12 3Z" />
                <path d="M12 9v4M12 16h.01" />
              </svg>

              <p className="text-xs leading-6 text-amber-800">
                <strong>Perhatian:</strong> Laporan merupakan informasi dari
                komunitas yang dapat menjadi bahan pertimbangan. Laporan bukan
                bukti mutlak bahwa suatu akun melakukan penipuan. Label
                reputasi TrustX merupakan ringkasan hasil verifikasi laporan
                dalam sistem, bukan keputusan hukum. Selalu lakukan verifikasi
                dan pertimbangan sebelum bertransaksi.
              </p>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#162350] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#2a3c75]"
            >
              Cek Akun Lain
            </button>
          </section>
        )}

        {/* FOOTER */}
        <footer className="mt-10 border-t border-[#e3e7f0] pt-6">
          <p className="text-center text-xs text-[#98a1b4]">
            © 2026 TrustX. Cek Dulu Sebelum Transaksi.
          </p>
        </footer>
      </div>
    </main>
  );
}
