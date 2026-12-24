
"use client";

import { useEffect, useState, type FormEvent, type ChangeEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import NotificationBell from "@/components/notifikasi/NotificationBell";

type ProfilBuyer = {
  id: string;
  nama_lengkap: string;
  nomor_telepon: string | null;
  email: string | null;
  jenis_akun: string | null;
  tanggal_dibuat: string | null;
};

type FormProfil = {
  nama_lengkap: string;
  nomor_telepon: string;
  email: string;
};

type FormPassword = {
  passwordLama: string;
  passwordBaru: string;
  konfirmasiPassword: string;
};

const FORM_KOSONG: FormProfil = {
  nama_lengkap: "",
  nomor_telepon: "",
  email: "",
};

const PASSWORD_KOSONG: FormPassword = {
  passwordLama: "",
  passwordBaru: "",
  konfirmasiPassword: "",
};

export default function ProfilBuyerPage() {
  const router = useRouter();

  const [profil, setProfil] = useState<ProfilBuyer | null>(null);
  const [jumlahLaporan, setJumlahLaporan] = useState(0);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState<FormProfil>(FORM_KOSONG);

  // PASSWORD STATE
  const [passwordForm, setPasswordForm] =
    useState<FormPassword>(PASSWORD_KOSONG);

  const [canChangePassword, setCanChangePassword] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [showPasswordLama, setShowPasswordLama] = useState(false);
  const [showPasswordBaru, setShowPasswordBaru] = useState(false);
  const [showKonfirmasiPassword, setShowKonfirmasiPassword] =
    useState(false);

  // LOAD PROFILE
  useEffect(() => {
    let aktif = true;

    async function loadProfil() {
      const supabase = createClient();

      try {
        const { data: authData, error: authError } =
          await supabase.auth.getUser();

        if (authError || !authData.user) {
          if (aktif) router.replace("/");
          return;
        }

        const user = authData.user;
        const userId = user.id;

        // Periksa apakah akun memiliki identitas email/password.
        const providers = user.app_metadata?.providers || [];
        const identities = user.identities || [];

        const memilikiLoginEmail =
          providers.includes("email") ||
          identities.some((identity) => identity.provider === "email");

        if (aktif) {
          setCanChangePassword(memilikiLoginEmail);
        }

        const [profilResult, laporanResult] = await Promise.all([
          supabase
            .from("profil_pengguna")
            .select(
              "id, nama_lengkap, nomor_telepon, email, jenis_akun, tanggal_dibuat"
            )
            .eq("id", userId)
            .maybeSingle(),

          supabase
            .from("laporan")
            .select("id", { count: "exact", head: true })
            .eq("pembeli_id", userId),
        ]);

        if (!aktif) return;

        if (profilResult.error) {
          console.error("Error Supabase profil Buyer:", profilResult.error);
          setError(`Gagal mengambil profil: ${profilResult.error.message}`);
          setLoading(false);
          return;
        }

        if (!profilResult.data) {
          setError("Data profil Buyer belum ditemukan untuk akun ini.");
          setLoading(false);
          return;
        }

        const data = profilResult.data as ProfilBuyer;

        if (data.jenis_akun?.toLowerCase() === "seller") {
          router.replace("/seller/profil");
          return;
        }

        setProfil(data);

        setForm({
          nama_lengkap: data.nama_lengkap || "",
          nomor_telepon: data.nomor_telepon || "",
          email: data.email || "",
        });

        if (laporanResult.error) {
          console.error("Gagal mengambil laporan Buyer:", laporanResult.error);
        } else {
          setJumlahLaporan(laporanResult.count ?? 0);
        }

        setLoading(false);
      } catch (err) {
        console.error("Load profil Buyer error:", err);

        if (aktif) {
          setError("Terjadi kesalahan saat memuat profil Buyer.");
          setLoading(false);
        }
      }
    }

    loadProfil();

    return () => {
      aktif = false;
    };
  }, [router]);

  // FORMAT DATE
  function formatTanggal(tanggal: string | null) {
    if (!tanggal) return "-";

    const date = new Date(tanggal);
    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }

  // AVATAR INITIAL
  const initial =
    profil?.nama_lengkap?.trim().charAt(0).toUpperCase() || "B";

  // INPUT HANDLER
  function handleChange(
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  // EDIT PROFILE
  function handleEdit() {
    if (!profil) return;

    setForm({
      nama_lengkap: profil.nama_lengkap || "",
      nomor_telepon: profil.nomor_telepon || "",
      email: profil.email || "",
    });

    setError("");
    setSuccess("");
    setEditing(true);
  }

  // CANCEL EDIT
  function handleCancel() {
    if (!profil) return;

    setForm({
      nama_lengkap: profil.nama_lengkap || "",
      nomor_telepon: profil.nomor_telepon || "",
      email: profil.email || "",
    });

    setEditing(false);
    setError("");
    setSuccess("");
  }

  // SAVE PROFILE
  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (saving || !profil) return;

    if (!form.nama_lengkap.trim()) {
      setError("Nama lengkap wajib diisi.");
      setSuccess("");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    const supabase = createClient();

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        setError("Sesi login berakhir. Silakan masuk kembali.");
        router.replace("/");
        return;
      }

      const userId = authData.user.id;

      if (userId !== profil.id) {
        setError("Kamu tidak memiliki akses mengubah profil ini.");
        return;
      }

      const updateData = {
        nama_lengkap: form.nama_lengkap.trim(),
        nomor_telepon: form.nomor_telepon.trim(),
        email: form.email.trim(),
      };

      const { data, error: updateError } = await supabase
        .from("profil_pengguna")
        .update(updateData)
        .eq("id", userId)
        .select(
          "id, nama_lengkap, nomor_telepon, email, jenis_akun, tanggal_dibuat"
        )
        .single();

      if (updateError) {
        console.error("Update profil Buyer gagal:", updateError);
        setError(`Profil gagal disimpan: ${updateError.message}`);
        return;
      }

      setProfil(data as ProfilBuyer);
      setEditing(false);
      setSuccess("Profil Buyer berhasil diperbarui.");
    } catch (err) {
      console.error("Save profil Buyer error:", err);
      setError("Terjadi kesalahan saat menyimpan profil.");
    } finally {
      setSaving(false);
    }
  }

  // CHANGE PASSWORD
  async function handleChangePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (changingPassword) return;

    const { passwordLama, passwordBaru, konfirmasiPassword } = passwordForm;

    setError("");
    setSuccess("");

    if (!passwordLama || !passwordBaru || !konfirmasiPassword) {
      setError("Semua kolom kata sandi wajib diisi.");
      return;
    }

    if (passwordBaru.length < 8) {
      setError("Kata sandi baru minimal 8 karakter.");
      return;
    }

    if (passwordBaru === passwordLama) {
      setError("Kata sandi baru harus berbeda dari kata sandi lama.");
      return;
    }

    if (passwordBaru !== konfirmasiPassword) {
      setError("Konfirmasi kata sandi baru tidak cocok.");
      return;
    }

    setChangingPassword(true);

    const supabase = createClient();

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user?.email) {
        setError("Sesi login tidak valid. Silakan login kembali.");
        return;
      }

      // Gunakan email autentikasi, bukan email pada profil_pengguna.
      const emailLogin = authData.user.email;

      // Verifikasi kata sandi lama.
      const { error: verifyError } =
        await supabase.auth.signInWithPassword({
          email: emailLogin,
          password: passwordLama,
        });

      if (verifyError) {
        setError("Kata sandi saat ini tidak benar.");
        return;
      }

      // Perbarui kata sandi Supabase Auth.
      const { error: updateError } = await supabase.auth.updateUser({
        password: passwordBaru,
      });

      if (updateError) {
        console.error("Update password gagal:", updateError);
        setError(`Gagal mengganti kata sandi: ${updateError.message}`);
        return;
      }

      setPasswordForm(PASSWORD_KOSONG);
      setShowPasswordLama(false);
      setShowPasswordBaru(false);
      setShowKonfirmasiPassword(false);

      setSuccess("Kata sandi berhasil diperbarui.");
    } catch (err) {
      console.error("Change password error:", err);
      setError("Terjadi kesalahan saat mengganti kata sandi.");
    } finally {
      setChangingPassword(false);
    }
  }

  // SHARE PROFILE
  async function handleShare() {
    if (!profil) return;

    setError("");
    setSuccess("");

    const profileUrl = `${window.location.origin}/buyer/profil?id=${profil.id}`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: `Profil ${profil.nama_lengkap} - TrustX`,
          text: "Lihat profil pengguna TrustX",
          url: profileUrl,
        });
      } else {
        await navigator.clipboard.writeText(profileUrl);
        setSuccess("Link profil berhasil disalin.");
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;

      console.error("Share profil Buyer gagal:", err);
      setError("Link profil gagal dibagikan.");
    }
  }

  // LOGOUT
  async function handleLogout() {
    if (logoutLoading) return;

    setLogoutLoading(true);
    setError("");

    const supabase = createClient();

    try {
      const { error: logoutError } = await supabase.auth.signOut();

      if (logoutError) {
        console.error("Logout Buyer gagal:", logoutError);
        setError("Gagal keluar dari akun. Silakan coba kembali.");
        return;
      }

      router.replace("/");
      router.refresh();
    } catch (err) {
      console.error("Logout Buyer error:", err);
      setError("Terjadi kesalahan saat keluar dari akun.");
    } finally {
      setLogoutLoading(false);
    }
  }

  // LOADING
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f7fc] px-4">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-[#e1e7f5] border-t-[#4f6bd8]" />
          <p className="text-sm font-medium text-[#647089]">
            Memuat profil Buyer...
          </p>
        </div>
      </main>
    );
  }

  // PROFILE NOT FOUND
  if (!profil) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f7fc] px-4">
        <section className="w-full max-w-md rounded-3xl border border-[#e3e7f0] bg-white p-7 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500">
            <svg
              viewBox="0 0 24 24"
              className="h-7 w-7"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v6M12 16.5v.01" />
            </svg>
          </div>

          <h1 className="mt-4 text-lg font-extrabold text-[#162350]">
            Profil Buyer Tidak Ditemukan
          </h1>

          <p className="mt-2 text-sm leading-6 text-[#667089]">
            {error || "Profil Buyer gagal dimuat."}
          </p>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-xl bg-[#4f6bd8] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#405ec7]"
          >
            Coba Lagi
          </button>

          <Link
            href="/buyer"
            className="mt-3 block text-sm font-semibold text-[#4f6bd8] hover:text-[#162350]"
          >
            Kembali ke Beranda
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f5f7fc] text-[#172033]">
      {/* HEADER */}
      <header className="sticky top-0 z-40 border-b border-[#e3e7f0] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/buyer" className="flex shrink-0 items-center gap-3">
            <Image
              src="/assets/images/logo-trustx.svg"
              alt="Logo TrustX"
              width={42}
              height={42}
              className="h-10 w-10"
            />
            <div className="leading-tight">
              <p className="text-lg font-extrabold tracking-tight text-[#162350]">
                TrustX
              </p>
              <p className="text-[10px] font-semibold tracking-[0.15em] text-[#64708a]">
                BUYER WORKSPACE
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-2 md:flex">
            <Link
              href="/buyer"
              className="rounded-xl px-4 py-2.5 text-sm font-semibold text-[#647089] transition hover:bg-[#f1f4fa] hover:text-[#162350]"
            >
              Beranda
            </Link>

            <Link
              href="/buyer/laporan"
              className="rounded-xl px-4 py-2.5 text-sm font-semibold text-[#647089] transition hover:bg-[#f1f4fa] hover:text-[#162350]"
            >
              Laporan
            </Link>

            <Link
              href="/buyer/profil"
              className="rounded-xl bg-[#eef2ff] px-4 py-2.5 text-sm font-bold text-[#4f6bd8]"
            >
              Profil
            </Link>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <NotificationBell />

            <Link
              href="/buyer/profil"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-linear-to-br from-[#4f6bd8] to-[#162350] text-sm font-extrabold uppercase text-white shadow-sm transition hover:scale-105"
              title="Profil"
              aria-label="Profil"
            >
              {initial}
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              disabled={logoutLoading}
              className="hidden rounded-lg px-3 py-2 text-xs font-bold text-[#647089] transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50 sm:block"
            >
              {logoutLoading ? "Keluar..." : "Keluar"}
            </button>
          </div>
        </div>
      </header>

      {/* PAGE CONTENT */}
      <div className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        <section className="mb-6">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#4f6bd8]" />
            <p className="text-xs font-bold tracking-[0.16em] text-[#4f6bd8]">
              PENGATURAN AKUN
            </p>
          </div>

          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#162350] sm:text-3xl">
            Profil Buyer
          </h1>

          <p className="mt-2 max-w-xl text-sm leading-6 text-[#667089]">
            Kelola identitas, informasi kontak, dan aktivitas akun pembelimu
            di TrustX.
          </p>
        </section>

        {/* ALERT */}
        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-5 w-5 shrink-0"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v6M12 16.5v.01" />
            </svg>
            <p>{error}</p>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-5 flex items-start gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 text-sm text-green-700"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-5 w-5 shrink-0"
            >
              <path d="m5 12 4 4L19 6" />
            </svg>
            <p>{success}</p>
          </div>
        )}

        {/* PROFILE CARD */}
        <section className="mb-6 overflow-hidden rounded-[28px] border border-[#e4e9f3] bg-white shadow-lg shadow-[#162350]/5">
          <div className="relative z-0 h-28 overflow-hidden bg-linear-to-br from-[#162350] via-[#22346b] to-[#4f6bd8] sm:h-36">
            <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full border border-white/10" />
            <div className="absolute -right-5 -top-10 h-36 w-36 rounded-full border border-white/10" />
            <div className="absolute bottom-0 left-1/3 h-32 w-32 rounded-full bg-[#8ea6ff]/10 blur-2xl" />

            <div className="absolute left-5 top-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-bold tracking-wide text-white/90 backdrop-blur sm:left-7">
              BUYER WORKSPACE
            </div>
          </div>

          <div className="px-5 pb-7 sm:px-8">
            <div className="-mt-10 flex flex-col gap-4 sm:-mt-11 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex min-w-0 items-end gap-3 sm:gap-4">
                <div className="z-20 flex h-24 w-24 shrink-0 items-center justify-center rounded-[22px] border-4 border-white bg-linear-to-br from-[#4f6bd8] to-[#162350] text-3xl font-extrabold uppercase text-white shadow-lg sm:h-28 sm:w-28 sm:rounded-[28px] sm:text-4xl">
                  {initial}
                </div>

                <div className="z-0 min-w-0 pb-1">
                  <h2 className="wrap-break-word text-xl font-extrabold capitalize tracking-tight text-[#162350] sm:text-2xl">
                    {profil.nama_lengkap || "Buyer TrustX"}
                  </h2>
                  <p className="mt-1 break-all text-xs text-[#667089] sm:text-sm">
                    {profil.email || "Email belum ditambahkan"}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 sm:pb-1">
                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#e3e7f0] bg-white px-4 py-2.5 text-sm font-semibold text-[#53617d] transition hover:border-[#cdd7f5] hover:bg-[#f5f7ff] hover:text-[#4f6bd8]"
                >
                  Bagikan
                </button>

                {!editing && (
                  <button
                    type="button"
                    onClick={handleEdit}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#4f6bd8] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#405ec7]"
                  >
                    Edit Profil
                  </button>
                )}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-[#dcefe4] bg-[#f0faf4] px-3 py-1.5 text-xs font-bold text-[#328454]">
                ✓ Akun Buyer
              </span>
              <span className="rounded-full border border-[#dce4ff] bg-[#f1f4ff] px-3 py-1.5 text-xs font-bold text-[#405ec7]">
                Pembeli TrustX
              </span>
            </div>
          </div>
        </section>

        {/* BUYER SUMMARY */}
        <section className="mb-6 rounded-[28px] border border-[#e4e9f3] bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-base font-extrabold text-[#162350]">
            Ringkasan Aktivitas Buyer
          </h2>
          <p className="mt-0.5 text-xs text-[#8992a7]">
            Informasi singkat akun pembelimu
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <article className="rounded-2xl border border-[#e5eaf3] bg-[#f8faff] p-4">
              <p className="text-xs font-semibold text-[#667089]">
                Laporan Dibuat
              </p>
              <p className="mt-3 text-3xl font-extrabold tracking-tight text-[#162350]">
                {jumlahLaporan}
              </p>
              <p className="mt-1 text-xs text-[#8992a7]">
                Total laporan komunitas yang kamu buat
              </p>
            </article>

            <article className="rounded-2xl border border-[#e5eaf3] bg-[#f8faff] p-4">
              <p className="text-xs font-semibold text-[#667089]">
                Tanggal Bergabung
              </p>
              <p className="mt-3 text-lg font-extrabold tracking-tight text-[#162350]">
                {formatTanggal(profil.tanggal_dibuat)}
              </p>
              <p className="mt-1 text-xs text-[#8992a7]">
                Terdaftar sebagai Buyer TrustX
              </p>
            </article>
          </div>
        </section>

        {/* PROFILE INFORMATION */}
        <section className="mb-6 rounded-2xl border border-[#e3e7f0] bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-[#162350]">
                Informasi Profil
              </h2>
              <p className="text-xs text-[#8992a7]">
                Data identitas dan kontak akun Buyer
              </p>
            </div>

            {!editing && (
              <button
                type="button"
                onClick={handleEdit}
                className="rounded-lg px-3 py-2 text-sm font-bold text-[#4f6bd8] transition hover:bg-[#f1f4ff]"
              >
                Edit Informasi
              </button>
            )}
          </div>

          {editing ? (
            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="nama_lengkap"
                  className="mb-2 block text-sm font-bold text-[#34415f]"
                >
                  Nama Lengkap
                </label>
                <input
                  id="nama_lengkap"
                  name="nama_lengkap"
                  type="text"
                  value={form.nama_lengkap}
                  onChange={handleChange}
                  required
                  maxLength={100}
                  placeholder="Masukkan nama lengkap"
                  className="w-full rounded-xl border border-[#e3e7f0] bg-[#fbfcfe] px-4 py-3 text-sm outline-none transition focus:border-[#4f6bd8] focus:bg-white focus:ring-4 focus:ring-[#4f6bd8]/10"
                />
              </div>

              <div>
                <label
                  htmlFor="nomor_telepon"
                  className="mb-2 block text-sm font-bold text-[#34415f]"
                >
                  Nomor WhatsApp
                </label>
                <input
                  id="nomor_telepon"
                  name="nomor_telepon"
                  type="tel"
                  value={form.nomor_telepon}
                  onChange={handleChange}
                  maxLength={20}
                  placeholder="Contoh: 081234567890"
                  className="w-full rounded-xl border border-[#e3e7f0] bg-[#fbfcfe] px-4 py-3 text-sm outline-none transition focus:border-[#4f6bd8] focus:bg-white focus:ring-4 focus:ring-[#4f6bd8]/10"
                />
              </div>

              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-bold text-[#34415f]"
                >
                  Email Profil
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  maxLength={254}
                  placeholder="email@contoh.com"
                  className="w-full rounded-xl border border-[#e3e7f0] bg-[#fbfcfe] px-4 py-3 text-sm outline-none transition focus:border-[#4f6bd8] focus:bg-white focus:ring-4 focus:ring-[#4f6bd8]/10"
                />
                <p className="mt-1.5 text-xs leading-5 text-[#8992a7]">
                  Perubahan email profil tidak mengubah email login autentikasi.
                </p>
              </div>

              <div className="flex flex-col gap-3 border-t border-[#edf0f6] pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={saving}
                  className="rounded-xl border border-[#e3e7f0] bg-white px-5 py-3 text-sm font-bold text-[#53617d] transition hover:bg-[#f5f7fc] disabled:opacity-50"
                >
                  Batal
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#4f6bd8] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#405ec7] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <InfoCard label="Nama Lengkap" value={profil.nama_lengkap} />
              <InfoCard
                label="Nomor WhatsApp"
                value={profil.nomor_telepon || "Belum ditambahkan"}
              />
              <InfoCard
                label="Email"
                value={profil.email || "Belum ditambahkan"}
              />
            </div>
          )}
        </section>

        {/* ACCOUNT INFORMATION */}
        <section className="mb-6 rounded-2xl border border-[#e3e7f0] bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-base font-extrabold text-[#162350]">
            Informasi Akun
          </h2>
          <p className="text-xs text-[#8992a7]">
            Detail identitas akun Buyer
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <InfoCard label="ID Akun Buyer" value={profil.id} />
            <InfoCard
              label="Tanggal Bergabung"
              value={formatTanggal(profil.tanggal_dibuat)}
            />
            <InfoCard label="Jenis Akun" value="Buyer / Pembeli" />
          </div>
        </section>

        {/* ACCOUNT SETTINGS */}
        <section className="mb-6 rounded-2xl border border-[#e3e7f0] bg-white p-5 shadow-sm sm:p-6">
          <div>
            <h2 className="text-base font-extrabold text-[#162350]">
              Pengaturan Akun
            </h2>
            <p className="text-xs text-[#8992a7]">
              Keamanan dan bantuan akun
            </p>
          </div>

          {/* CHANGE PASSWORD */}
          <div className="mt-5 rounded-2xl border border-[#e4e9f3] bg-[#f8faff] p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eef2ff] text-[#4f6bd8]">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-5 w-5"
                >
                  <rect x="4" y="10" width="16" height="11" rx="2" />
                  <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                  <path d="M12 14v3" />
                </svg>
              </span>

              <div>
                <h3 className="text-sm font-extrabold text-[#162350]">
                  Ganti Kata Sandi
                </h3>
                <p className="mt-0.5 text-xs text-[#8992a7]">
                  Perbarui kata sandi untuk menjaga keamanan akun.
                </p>
              </div>
            </div>

            {canChangePassword ? (
              <form
                onSubmit={handleChangePassword}
                className="mt-5 space-y-4"
              >
                {/* PASSWORD LAMA */}
                <PasswordInput
                  id="passwordLama"
                  label="Kata Sandi Saat Ini"
                  value={passwordForm.passwordLama}
                  show={showPasswordLama}
                  onToggle={() => setShowPasswordLama((prev) => !prev)}
                  onChange={(value) =>
                    setPasswordForm((prev) => ({
                      ...prev,
                      passwordLama: value,
                    }))
                  }
                  placeholder="Masukkan kata sandi saat ini"
                  autoComplete="current-password"
                />

                {/* PASSWORD BARU */}
                <PasswordInput
                  id="passwordBaru"
                  label="Kata Sandi Baru"
                  value={passwordForm.passwordBaru}
                  show={showPasswordBaru}
                  onToggle={() => setShowPasswordBaru((prev) => !prev)}
                  onChange={(value) =>
                    setPasswordForm((prev) => ({
                      ...prev,
                      passwordBaru: value,
                    }))
                  }
                  placeholder="Minimal 8 karakter"
                  autoComplete="new-password"
                />

                {/* KONFIRMASI PASSWORD */}
                <PasswordInput
                  id="konfirmasiPassword"
                  label="Konfirmasi Kata Sandi Baru"
                  value={passwordForm.konfirmasiPassword}
                  show={showKonfirmasiPassword}
                  onToggle={() =>
                    setShowKonfirmasiPassword((prev) => !prev)
                  }
                  onChange={(value) =>
                    setPasswordForm((prev) => ({
                      ...prev,
                      konfirmasiPassword: value,
                    }))
                  }
                  placeholder="Masukkan ulang kata sandi baru"
                  autoComplete="new-password"
                />

                <p className="text-xs leading-5 text-[#8992a7]">
                  Gunakan minimal 8 karakter dan hindari kata sandi yang mudah
                  ditebak.
                </p>

                <button
                  type="submit"
                  disabled={changingPassword}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#4f6bd8] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#405ec7] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                >
                  {changingPassword ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      Memperbarui...
                    </>
                  ) : (
                    "Simpan Kata Sandi"
                  )}
                </button>
              </form>
            ) : (
              <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50 p-4">
                <p className="text-sm font-bold text-blue-800">
                  Akun terhubung dengan Google
                </p>
                <p className="mt-1 text-xs leading-5 text-blue-700">
                  Akun ini tidak memiliki identitas login email/password.
                  Pengelolaan kata sandi dilakukan melalui akun Google.
                </p>
              </div>
            )}
          </div>

          <div className="mt-3 space-y-2.5">
            {/* SECURITY */}
            <Link
              href="/keamanan-akun"
              className="group flex items-center justify-between rounded-xl border border-[#e4e9f3] px-4 py-3.5 transition hover:border-[#cdd7f5] hover:bg-[#f5f7ff]"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#eef2ff] text-[#4f6bd8]">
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
                </span>
                <span className="text-sm font-bold text-[#34415f]">
                  Keamanan Akun
                </span>
              </div>
              <span className="text-[#98a1b4] transition group-hover:translate-x-0.5 group-hover:text-[#4f6bd8]">
                →
              </span>
            </Link>

            {/* HELP */}
            <Link
              href="/bantuan"
              className="group flex items-center justify-between rounded-xl border border-[#e4e9f3] px-4 py-3.5 transition hover:border-[#cdd7f5] hover:bg-[#f5f7ff]"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#eef2ff] text-[#4f6bd8]">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="h-4 w-4"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <path d="M9.5 9a2.5 2.5 0 1 1 4.5 1.5c-1.5 1-2 1.5-2 3M12 17h.01" />
                  </svg>
                </span>
                <span className="text-sm font-bold text-[#34415f]">
                  Pusat Bantuan
                </span>
              </div>
              <span className="text-[#98a1b4] transition group-hover:translate-x-0.5 group-hover:text-[#4f6bd8]">
                →
              </span>
            </Link>

            {/* LOGOUT */}
            <button
              type="button"
              onClick={handleLogout}
              disabled={logoutLoading}
              className="group flex w-full items-center justify-between rounded-xl border border-red-100 px-4 py-3.5 text-left transition hover:border-red-200 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-50 text-red-500 transition group-hover:bg-red-100">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="h-4 w-4"
                  >
                    <path d="M10 17l5-5-5-5M15 12H3M21 3v18" />
                  </svg>
                </span>
                <span className="text-sm font-bold text-red-600">
                  {logoutLoading ? "Sedang keluar..." : "Keluar dari Akun"}
                </span>
              </div>
              <span className="text-red-300 transition group-hover:translate-x-0.5 group-hover:text-red-500">
                →
              </span>
            </button>
          </div>
        </section>

        {/* FOOTER NOTE */}
        <div className="flex items-start justify-center gap-2 rounded-2xl border border-[#e4e9f3] bg-white/70 px-4 py-4 text-center">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            className="mt-0.5 h-4 w-4 shrink-0 text-[#4f6bd8]"
          >
            <path d="M12 3 4.5 6v5c0 4.5 3 7.5 7.5 10 4.5-2.5 7.5-5.5 7.5-10V6L12 3Z" />
            <path d="m9 12 2 2 4-4" />
          </svg>
          <p className="text-xs leading-5 text-[#667089]">
            Pastikan informasi akun selalu benar dan terbaru agar aktivitas
            transaksi di TrustX dapat berjalan dengan lebih aman.
          </p>
        </div>

        {/* MOBILE NAV */}
        <nav className="fixed bottom-0 left-0 right-0 z-50 grid grid-cols-3 border-t border-[#e3e7f0] bg-white/95 px-3 pb-[env(safe-area-inset-bottom)] pt-2 backdrop-blur-lg md:hidden">
          <Link
            href="/buyer"
            className="flex flex-col items-center gap-1 py-2 text-[#8a94a8]"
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
            href="/buyer/laporan"
            className="flex flex-col items-center gap-1 py-2 text-[#8a94a8]"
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
            href="/buyer/profil"
            className="flex flex-col items-center gap-1 py-2 text-[#4f6bd8]"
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
            <span className="text-[10px] font-bold">Profil</span>
          </Link>
        </nav>

        {/* FOOTER */}
        <footer className="mt-8 border-t border-[#e3e7f0] pt-6 text-center">
          <p className="text-xs text-[#98a1b4]">
            © 2026 TrustX. Cek Dulu Sebelum Transaksi.
          </p>
        </footer>
      </div>
    </main>
  );
}

// PASSWORD INPUT COMPONENT
function PasswordInput({
  id,
  label,
  value,
  show,
  onToggle,
  onChange,
  placeholder,
  autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  show: boolean;
  onToggle: () => void;
  onChange: (value: string) => void;
  placeholder: string;
  autoComplete: string;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-bold text-[#34415f]"
      >
        {label}
      </label>

      <div className="relative">
        <input
          id={id}
          type={show ? "text" : "password"}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          required
          minLength={id === "passwordBaru" ? 8 : undefined}
          className="w-full rounded-xl border border-[#e3e7f0] bg-white px-4 py-3 pr-14 text-sm outline-none transition focus:border-[#4f6bd8] focus:ring-4 focus:ring-[#4f6bd8]/10"
        />

        <button
          type="button"
          onClick={onToggle}
          aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
          className="absolute inset-y-0 right-0 flex items-center px-4 text-xs font-semibold text-[#647089] hover:text-[#4f6bd8]"
        >
          {show ? "Sembunyi" : "Lihat"}
        </button>
      </div>
    </div>
  );
}

// INFORMATION CARD
function InfoCard({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <article className="rounded-2xl border border-[#e7ebf3] bg-[#f8faff] p-4 transition hover:border-[#d5def7]">
      <p className="text-xs font-semibold text-[#7b879d]">{label}</p>
      <p className="mt-1.5 break-all text-sm font-bold text-[#172033]">
        {value || "-"}
      </p>
    </article>
  );
}
