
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
  jenis_akun: string;
  nomor_telepon: string | null;
  email: string | null;
  username_x: string | null;
  profil_lengkap: boolean;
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

  // MEMUAT PROFIL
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

        if (!profileData) {
          throw new Error(
            "Profil akun tidak ditemukan. Silakan hubungi administrator."
          );
        }

        const profile = profileData as Profile;

        // ROLE HANYA DARI DATABASE
        if (
          profile.jenis_akun !== "buyer" &&
          profile.jenis_akun !== "seller"
        ) {
          throw new Error("Jenis akun tidak valid.");
        }

        // PROFIL SUDAH LENGKAP
        if (profile.profil_lengkap === true) {
          router.replace(
            profile.jenis_akun === "seller" ? "/seller" : "/buyer"
          );
          return;
        }

        let store: Store | null = null;

        // AMBIL DATA TOKO SELLER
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

        if (!active) return;

        const metadata = user.user_metadata ?? {};

        setRole(profile.jenis_akun as AccountRole);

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
              : "Gagal memuat data profil. Silakan muat ulang halaman."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [router, supabase]);

  // PERUBAHAN INPUT
  function handleChange(
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  // SIMPAN PROFIL
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (saving) return;

    setError("");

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

    if (role === "seller") {
      if (!/^[a-zA-Z0-9_]{3,30}$/.test(namaToko)) {
        setError(
          "Nama toko harus 3–30 karakter dan hanya boleh menggunakan huruf, angka, atau underscore."
        );
        return;
      }
    }

    if (!role) {
      setError("Jenis akun tidak ditemukan. Silakan muat ulang halaman.");
      return;
    }

    setSaving(true);

    try {
      // PERIKSA LOGIN
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      // AMBIL ROLE TERBARU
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

      if (
        currentProfile.jenis_akun !== "buyer" &&
        currentProfile.jenis_akun !== "seller"
      ) {
        throw new Error("Jenis akun tidak valid.");
      }

      // CEK PROFIL SUDAH LENGKAP
      if (currentProfile.profil_lengkap === true) {
        router.replace(
          currentProfile.jenis_akun === "seller"
            ? "/seller"
            : "/buyer"
        );
        return;
      }

      // CEK ROLE TIDAK BERUBAH
      if (currentProfile.jenis_akun !== role) {
        throw new Error(
          "Jenis akun berubah. Silakan muat ulang halaman."
        );
      }

      // SIMPAN TOKO SELLER
      if (role === "seller") {
        const storeData = {
          id: user.id,
          nama_lengkap: namaLengkap,
          nama_toko: namaToko,
          deskripsi_toko: deskripsiToko,
          nomor_telepon: nomorTelepon || null,
          email: user.email || null,
          username_x: usernameX || null,
        };

        const { error: storeError } = await supabase
          .from("profil_toko")
          .upsert(storeData, {
            onConflict: "id",
          });

        if (storeError) throw storeError;
      }

      // UPDATE PROFIL PENGGUNA
      const profileData = {
        nama_lengkap: namaLengkap,
        nomor_telepon: nomorTelepon || null,
        email: user.email || null,
        username_x: usernameX || null,
        profil_lengkap: true,
      };

      const { data: updatedProfile, error: profileError } =
        await supabase
          .from("profil_pengguna")
          .update(profileData)
          .eq("id", user.id)
          .eq("jenis_akun", role)
          .eq("profil_lengkap", false)
          .select("id")
          .maybeSingle();

      if (profileError) throw profileError;

      if (!updatedProfile) {
        throw new Error(
          "Profil tidak berhasil diperbarui. Muat ulang halaman dan coba kembali."
        );
      }

      // UPDATE METADATA SEBAGAI INFORMASI TAMBAHAN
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

      // REDIRECT BERDASARKAN ROLE DATABASE
      router.replace(role === "seller" ? "/seller" : "/buyer");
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
      } else if (errorText.includes("username_x")) {
        setError("Username X tersebut sudah digunakan akun lain.");
      } else if (errorText.includes("nama_toko")) {
        setError("Nama toko tersebut sudah digunakan akun lain.");
      } else {
        setError(message);
      }
    } finally {
      setSaving(false);
    }
  }

  // LOADING
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-gray-600">Memuat profil...</p>
      </main>
    );
  }

  // PROFIL TIDAK VALID
  if (!role) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-lg">
          <h1 className="text-xl font-bold text-gray-900">
            Profil tidak dapat dimuat
          </h1>

          <p className="mt-3 text-sm text-red-600">
            {error || "Data akun tidak tersedia."}
          </p>

          <button
            type="button"
            onClick={() => router.replace("/login")}
            className="mt-6 w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700"
          >
            Kembali ke Login
          </button>
        </div>
      </main>
    );
  }

  // TAMPILAN FORM
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-10">
      <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-lg sm:p-8">

        <div className="mb-7 text-center">
          <h1 className="text-2xl font-bold text-gray-900">
            Lengkapi Profil TrustX
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Lengkapi informasi akun sebelum mulai menggunakan TrustX.
          </p>
        </div>

        <div className="mb-6 rounded-lg bg-blue-50 p-4">
          <p className="text-sm font-medium text-blue-800">
            Jenis akun: {role === "seller" ? "Penjual" : "Pembeli"}
          </p>

          <p className="mt-1 text-xs text-blue-700">
            Pastikan informasi yang kamu masukkan sudah benar sebelum melanjutkan.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          {/* NAMA LENGKAP */}
          <div>
            <label
              htmlFor="nama_lengkap"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Nama lengkap *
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
              Nomor telepon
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
                  Nama toko *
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
                  Deskripsi toko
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

          {/* ERROR */}
          {error && (
            <div
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {/* SUBMIT */}
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Menyimpan..." : "Simpan dan Lanjutkan"}
          </button>
        </form>
      </div>
    </main>
  );
}
