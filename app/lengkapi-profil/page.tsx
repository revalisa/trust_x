
"use client";

import {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type AccountRole = "buyer" | "seller";

type Store = {
  nama_toko: string;
  deskripsi_toko: string | null;
};

type Profile = {
  id: string;
  nama_lengkap: string | null;
  jenis_akun: AccountRole | null;
  nomor_telepon: string | null;
  email: string | null;
  username_x: string | null;
  profil_lengkap: boolean | null;
};

type FormData = {
  nama_lengkap: string;
  nomor_telepon: string;
  username_x: string;
  nama_toko: string;
  deskripsi_toko: string;
};

const initialForm: FormData = {
  nama_lengkap: "",
  nomor_telepon: "",
  username_x: "",
  nama_toko: "",
  deskripsi_toko: "",
};

function normalizeUsername(value: string) {
  return value.trim().replace(/^@+/, "");
}

export default function LengkapiProfilPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [role, setRole] = useState<AccountRole | null>(null);
  const [form, setForm] = useState<FormData>(initialForm);

  // ==========================================
  // MEMUAT PROFIL
  // ==========================================
  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          router.replace("/login");
          return;
        }

        const { data: profileData, error: profileError } =
          await supabase
            .from("profil_pengguna")
            .select(
              "id, nama_lengkap, jenis_akun, nomor_telepon, email, username_x, profil_lengkap"
            )
            .eq("id", user.id)
            .maybeSingle();

        if (profileError) throw profileError;

        // Jika profil sudah lengkap, role tidak boleh dipilih ulang.
        if (profileData?.profil_lengkap === true) {
          if (
            profileData.jenis_akun === "buyer" ||
            profileData.jenis_akun === "seller"
          ) {
            router.replace(
              profileData.jenis_akun === "seller"
                ? "/seller"
                : "/buyer"
            );
            return;
          }

          throw new Error("Role akun tidak valid.");
        }

        const metadata = user.user_metadata ?? {};

        let profile = profileData as Profile | null;

        // Buat profil awal tanpa role jika belum ada.
        if (!profile) {
          const { data: newProfile, error: insertError } =
            await supabase
              .from("profil_pengguna")
              .insert({
                id: user.id,
                nama_lengkap:
                  metadata.full_name || metadata.name || "",
                email: user.email || null,
                nomor_telepon: metadata.phone || null,
                username_x: metadata.username_x || null,
                jenis_akun: null,
                profil_lengkap: false,
              })
              .select(
                "id, nama_lengkap, jenis_akun, nomor_telepon, email, username_x, profil_lengkap"
              )
              .single();

          if (insertError) throw insertError;

          profile = newProfile as Profile;
        }

        if (!active) return;

        // Role lama hanya menjadi pilihan awal.
        // Pengguna masih boleh menggantinya sebelum profil lengkap.
        setRole(
          profile.jenis_akun === "buyer" ||
            profile.jenis_akun === "seller"
            ? profile.jenis_akun
            : null
        );

        let store: Store | null = null;

        if (profile.jenis_akun === "seller") {
          const { data: storeData, error: storeError } =
            await supabase
              .from("profil_toko")
              .select("nama_toko, deskripsi_toko")
              .eq("id", user.id)
              .maybeSingle();

          if (storeError) throw storeError;

          store = storeData as Store | null;
        }

        setForm({
          nama_lengkap:
            profile.nama_lengkap ||
            metadata.full_name ||
            metadata.name ||
            "",
          nomor_telepon:
            profile.nomor_telepon ||
            metadata.phone ||
            "",
          username_x:
            profile.username_x ||
            metadata.username_x ||
            "",
          nama_toko:
            store?.nama_toko ||
            metadata.store_name ||
            "",
          deskripsi_toko:
            store?.deskripsi_toko || "",
        });
      } catch (err) {
        console.error("Gagal memuat profil:", err);

        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Gagal memuat profil. Silakan muat ulang halaman."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [router, supabase]);

  // ==========================================
  // PERUBAHAN INPUT
  // ==========================================
  function handleChange(
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  // ==========================================
  // SIMPAN PROFIL
  // ==========================================
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (saving) return;

    setError("");

    if (!role) {
      setError("Silakan pilih jenis akun terlebih dahulu.");
      return;
    }

    const namaLengkap = form.nama_lengkap.trim();
    const nomorTelepon = form.nomor_telepon.trim();
    const usernameX = normalizeUsername(form.username_x);
    const namaToko = form.nama_toko.trim();
    const deskripsiToko = form.deskripsi_toko.trim();

    if (!namaLengkap) {
      setError("Nama lengkap wajib diisi.");
      return;
    }

    if (
      usernameX &&
      !/^[a-zA-Z0-9_]{1,15}$/.test(usernameX)
    ) {
      setError("Format username X tidak valid.");
      return;
    }

    if (
      nomorTelepon &&
      !/^[0-9+\-\s]{8,20}$/.test(nomorTelepon)
    ) {
      setError("Format nomor telepon tidak valid.");
      return;
    }

    if (
      role === "seller" &&
      !/^[a-zA-Z0-9_]{3,30}$/.test(namaToko)
    ) {
      setError(
        "Nama toko harus 3–30 karakter dan hanya boleh menggunakan huruf, angka, atau underscore."
      );
      return;
    }

    setSaving(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      // Ambil data terbaru dari database.
      const { data: currentProfile, error: currentProfileError } =
        await supabase
          .from("profil_pengguna")
          .select("jenis_akun, profil_lengkap")
          .eq("id", user.id)
          .maybeSingle();

      if (currentProfileError) throw currentProfileError;

      if (!currentProfile) {
        throw new Error("Profil pengguna tidak ditemukan.");
      }

      // Akun yang sudah lengkap tidak boleh mengganti role.
      if (currentProfile.profil_lengkap === true) {
        if (
          currentProfile.jenis_akun !== "buyer" &&
          currentProfile.jenis_akun !== "seller"
        ) {
          throw new Error("Role akun tidak valid.");
        }

        router.replace(
          currentProfile.jenis_akun === "seller"
            ? "/seller"
            : "/buyer"
        );
        return;
      }

      // Simpan data toko jika memilih Seller.
      if (role === "seller") {
        const { error: storeError } = await supabase
          .from("profil_toko")
          .upsert(
            {
              id: user.id,
              nama_lengkap: namaLengkap,
              nama_toko: namaToko,
              deskripsi_toko: deskripsiToko,
              nomor_telepon: nomorTelepon || null,
              email: user.email || null,
              username_x: usernameX || null,
            },
            { onConflict: "id" }
          );

        if (storeError) throw storeError;
      }

      // Simpan role yang dipilih dan tandai profil lengkap.
      const { data: updatedProfile, error: profileError } =
        await supabase
          .from("profil_pengguna")
          .update({
            nama_lengkap: namaLengkap,
            jenis_akun: role,
            nomor_telepon: nomorTelepon || null,
            email: user.email || null,
            username_x: usernameX || null,
            profil_lengkap: true,
          })
          .eq("id", user.id)
          .eq("profil_lengkap", false)
          .select("id, jenis_akun")
          .maybeSingle();

      if (profileError) throw profileError;

      if (!updatedProfile) {
        throw new Error(
          "Profil tidak berhasil diperbarui. Muat ulang halaman dan coba kembali."
        );
      }

      // Sinkronisasi metadata sebagai informasi tambahan.
      const { error: metadataError } = await supabase.auth.updateUser({
        data: {
          full_name: namaLengkap,
          phone: nomorTelepon,
          username_x: usernameX,
          ...(role === "seller"
            ? { store_name: namaToko }
            : {}),
        },
      });

      if (metadataError) {
        console.warn(
          "Metadata tidak berhasil diperbarui:",
          metadataError.message
        );
      }

      // Arahkan sesuai role yang tersimpan.
      router.replace(
        updatedProfile.jenis_akun === "seller"
          ? "/seller"
          : "/buyer"
      );
      router.refresh();
    } catch (err: unknown) {
      console.error("Gagal menyimpan profil:", err);

      const message =
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menyimpan profil.";

      const errorCode =
        typeof err === "object" && err !== null && "code" in err
          ? String(err.code)
          : "";

      const errorText = message.toLowerCase();

      if (
        errorCode === "23505" &&
        errorText.includes("username_x")
      ) {
        setError("Username X tersebut sudah digunakan akun lain.");
      } else if (
        errorCode === "23505" &&
        errorText.includes("nama_toko")
      ) {
        setError("Nama toko tersebut sudah digunakan akun lain.");
      } else if (
        errorText.includes("username_x")
      ) {
        setError("Username X tersebut sudah digunakan akun lain.");
      } else if (
        errorText.includes("nama_toko")
      ) {
        setError("Nama toko tersebut sudah digunakan akun lain.");
      } else {
        setError(message);
      }
    } finally {
      setSaving(false);
    }
  }

  // ==========================================
  // LOADING
  // ==========================================
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-gray-600">Memuat profil...</p>
      </main>
    );
  }

  // ==========================================
  // TAMPILAN LENGKAPI PROFIL
  // ==========================================
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-10">
      <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-lg sm:p-8">

        <div className="mb-7 text-center">
          <h1 className="text-2xl font-bold text-[#162350]">
            Lengkapi Profil TrustX
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Pilih jenis akun dan lengkapi informasi sebelum mulai menggunakan TrustX.
          </p>
        </div>

        {/* PILIH ROLE */}
        <div className="mb-6">
          <h2 className="mb-3 text-sm font-semibold text-gray-800">
            Pilih Jenis Akun *
          </h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

            <button
              type="button"
              disabled={saving}
              onClick={() => {
                setRole("buyer");
                setError("");
              }}
              className={`rounded-xl border-2 p-4 text-left transition ${
                role === "buyer"
                  ? "border-[#162350] bg-blue-50"
                  : "border-gray-200 hover:border-gray-400"
              }`}
            >
              <div className="mb-2 text-2xl">🛍️</div>

              <p className="font-semibold text-gray-900">
                Pembeli
              </p>

              <p className="mt-1 text-xs leading-relaxed text-gray-500">
                Saya ingin memeriksa reputasi penjual sebelum bertransaksi.
              </p>

              {role === "buyer" && (
                <p className="mt-3 text-xs font-semibold text-blue-700">
                  ✓ Dipilih
                </p>
              )}
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => {
                setRole("seller");
                setError("");
              }}
              className={`rounded-xl border-2 p-4 text-left transition ${
                role === "seller"
                  ? "border-[#162350] bg-blue-50"
                  : "border-gray-200 hover:border-gray-400"
              }`}
            >
              <div className="mb-2 text-2xl">🏪</div>

              <p className="font-semibold text-gray-900">
                Penjual
              </p>

              <p className="mt-1 text-xs leading-relaxed text-gray-500">
                Saya menjual produk atau layanan dan ingin membangun reputasi toko.
              </p>

              {role === "seller" && (
                <p className="mt-3 text-xs font-semibold text-blue-700">
                  ✓ Dipilih
                </p>
              )}
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          {/* NAMA LENGKAP */}
          <div>
            <label
              htmlFor="nama_lengkap"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Nama Lengkap *
            </label>

            <input
              id="nama_lengkap"
              name="nama_lengkap"
              value={form.nama_lengkap}
              onChange={handleChange}
              required
              disabled={saving}
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
              placeholder="Masukkan nama lengkap"
            />
          </div>

          {/* NOMOR TELEPON */}
          <div>
            <label
              htmlFor="nomor_telepon"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Nomor Telepon
            </label>

            <input
              id="nomor_telepon"
              name="nomor_telepon"
              type="tel"
              value={form.nomor_telepon}
              onChange={handleChange}
              disabled={saving}
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
              placeholder="Contoh: 081234567890"
            />
          </div>

          {/* USERNAME X */}
          <div>
            <label
              htmlFor="username_x"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Username X
            </label>

            <input
              id="username_x"
              name="username_x"
              value={form.username_x}
              onChange={handleChange}
              disabled={saving}
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
              placeholder="@username"
            />

            <p className="mt-1 text-xs text-gray-500">
              Masukkan username tanpa spasi.
            </p>
          </div>

          {/* KHUSUS SELLER */}
          {role === "seller" && (
            <>
              <div className="border-t border-gray-200 pt-5">
                <h2 className="text-lg font-semibold text-gray-900">
                  Informasi Toko
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Informasi ini akan ditampilkan pada profil penjual.
                </p>
              </div>

              <div>
                <label
                  htmlFor="nama_toko"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  Nama Toko *
                </label>

                <input
                  id="nama_toko"
                  name="nama_toko"
                  value={form.nama_toko}
                  onChange={handleChange}
                  required
                  minLength={3}
                  maxLength={30}
                  pattern="[a-zA-Z0-9_]{3,30}"
                  title="Gunakan 3–30 karakter berupa huruf, angka, atau underscore."
                  disabled={saving}
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
                  placeholder="Contoh: toko_online_123"
                />

                <p className="mt-1 text-xs text-gray-500">
                  Gunakan huruf, angka, dan underscore. Tanpa spasi.
                </p>
              </div>

              <div>
                <label
                  htmlFor="deskripsi_toko"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  Deskripsi Toko
                </label>

                <textarea
                  id="deskripsi_toko"
                  name="deskripsi_toko"
                  value={form.deskripsi_toko}
                  onChange={handleChange}
                  rows={4}
                  disabled={saving}
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
                  placeholder="Ceritakan tentang toko kamu..."
                />
              </div>
            </>
          )}

          {/* PESAN ERROR */}
          {error && (
            <div
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {/* SIMPAN */}
          <button
            type="submit"
            disabled={saving || !role}
            className="w-full rounded-lg bg-[#162350] px-4 py-3 font-semibold text-white transition hover:bg-[#22346b] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving
              ? "Menyimpan..."
              : !role
                ? "Pilih Jenis Akun Terlebih Dahulu"
                : "Simpan dan Lanjutkan"}
          </button>
        </form>
      </div>
    </main>
  );
}
