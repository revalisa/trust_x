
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

type jenis_akun = "buyer" | "seller";

type Store = {
  nama_toko: string;
  deskripsi_toko: string | null;
};

export default function LengkapiProfilPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [jenis_akun, setjenis_akun] = useState<jenis_akun | null>(null);

  const [form, setForm] = useState({
    nama_lengkap: "",
    nomor_telepon: "",
    username_x: "",
    nama_toko: "",
    deskripsi_toko: "",
  });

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

        const { data: profile, error: profileError } = await supabase
          .from("profil_pengguna")
          .select(
            "id, nama_lengkap, jenis_akun, nomor_telepon, email, username_x, profil_lengkap"
          )
          .eq("id", user.id)
          .maybeSingle();

        if (profileError) throw profileError;

        if (!profile) {
          setError(
            "Profil akun tidak ditemukan. Silakan hubungi administrator."
          );
          return;
        }

        // jenis_akun selalu dibaca dari database.
        // Jangan mengambil jenis_akun dari URL atau metadata.
        if (
          profile.jenis_akun !== "buyer" &&
          profile.jenis_akun !== "seller"
        ) {
          setError("Jenis akun tidak valid.");
          return;
        }

        if (profile.profil_lengkap) {
          router.replace(
            profile.jenis_akun === "seller" ? "/seller" : "/buyer"
          );
          return;
        }

        let store: Store | null = null;

        if (profile.jenis_akun === "seller") {
          const { data: storeData, error: storeError } = await supabase
            .from("profil_toko")
            .select("nama_toko, deskripsi_toko")
            .eq("id", user.id)
            .maybeSingle();

          if (storeError) throw storeError;
          store = storeData;
        }

        if (!active) return;

        setjenis_akun(profile.jenis_akun);

        setForm({
          nama_lengkap:
            profile.nama_lengkap ||
            user.user_metadata?.full_name ||
            user.user_metadata?.name ||
            "",
          nomor_telepon:
            profile.nomor_telepon ||
            user.user_metadata?.phone ||
            "",
          username_x: profile.username_x || "",
          nama_toko: store?.nama_toko || "",
          deskripsi_toko: store?.deskripsi_toko || "",
        });
      } catch (err) {
        console.error("Gagal memuat profil:", err);

        if (active) {
          setError(
            "Gagal memuat data profil. Silakan muat ulang halaman."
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

  function handleChange(
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!form.nama_lengkap.trim()) {
      setError("Nama lengkap wajib diisi.");
      return;
    }

    if (
      form.username_x.trim() &&
      !/^@?[a-zA-Z0-9_]{1,15}$/.test(form.username_x.trim())
    ) {
      setError("Format username X tidak valid.");
      return;
    }

    if (jenis_akun === "seller") {
      if (!/^[a-zA-Z0-9_]{3,30}$/.test(form.nama_toko.trim())) {
        setError(
          "Nama toko harus 3–30 karakter dan hanya boleh menggunakan huruf, angka, atau underscore."
        );
        return;
      }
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

      // Ambil jenis_akun terbaru dari database sebelum menyimpan.
      // Jangan percaya jenis_akun dari state atau URL sebagai sumber otoritas.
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

      // Jika profil ternyata sudah lengkap, jangan menulis ulang.
      if (currentProfile.profil_lengkap) {
        router.replace(
          currentProfile.jenis_akun === "seller" ? "/seller" : "/buyer"
        );
        return;
      }

      // Jika jenis_akun database berbeda dari jenis_akun yang sedang ditampilkan,
      // hentikan proses agar data tidak tersimpan ke jenis akun yang salah.
      if (currentProfile.jenis_akun !== jenis_akun) {
        throw new Error(
          "Jenis akun berubah. Muat ulang halaman sebelum melanjutkan."
        );
      }

      // Seller: simpan data toko terlebih dahulu.
      if (jenis_akun === "seller") {
        const storeData = {
          id: user.id,
          nama_lengkap: form.nama_lengkap.trim(),
          nama_toko: form.nama_toko.trim(),
          deskripsi_toko: form.deskripsi_toko.trim(),
          nomor_telepon: form.nomor_telepon.trim() || null,
          email: user.email || null,
          username_x: form.username_x.trim().replace(/^@/, "") || null,
        };

        const { error: storeError } = await supabase
          .from("profil_toko")
          .upsert(storeData, { onConflict: "id" });

        if (storeError) throw storeError;
      }

      // Update profil tanpa menyentuh jenis_akun.
      const profileData = {
        nama_lengkap: form.nama_lengkap.trim(),
        nomor_telepon: form.nomor_telepon.trim() || null,
        email: user.email || null,
        username_x: form.username_x.trim().replace(/^@/, "") || null,
        profil_lengkap: true,
      };

      const { data: updatedProfile, error: profileError } = await supabase
        .from("profil_pengguna")
        .update(profileData)
        .eq("id", user.id)
        .eq("jenis_akun", jenis_akun)
        .eq("profil_lengkap", false)
        .select("id")
        .maybeSingle();

      if (profileError) throw profileError;

      if (!updatedProfile) {
        throw new Error(
          "Profil tidak berhasil diperbarui. Muat ulang halaman dan coba kembali."
        );
      }

      // Metadata hanya untuk informasi tambahan, bukan sumber jenis_akun utama.
      const { error: metadataError } = await supabase.auth.updateUser({
        data: {
          full_name: form.nama_lengkap.trim(),
          phone: form.nomor_telepon.trim(),
          username_x: form.username_x.trim().replace(/^@/, ""),
        },
      });

      if (metadataError) {
        console.warn("Metadata tidak berhasil diperbarui:", metadataError);
      }

      router.replace(jenis_akun === "seller" ? "/seller" : "/buyer");
      router.refresh();
    } catch (err: unknown) {
      console.error("Gagal menyimpan profil:", err);

      const message =
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menyimpan profil.";

      if (
        message.toLowerCase().includes("username_x") ||
        message.toLowerCase().includes("profil_pengguna_username_x_key")
      ) {
        setError("Username X tersebut sudah digunakan akun lain.");
      } else if (
        message.toLowerCase().includes("nama_toko") ||
        message.toLowerCase().includes("profil_toko_nama_toko_key")
      ) {
        setError("Nama toko tersebut sudah digunakan akun lain.");
      } else {
        setError(message);
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-gray-600">Memuat profil...</p>
      </main>
    );
  }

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
            Jenis akun: {jenis_akun === "seller" ? "Penjual" : "Pembeli"}
          </p>
          <p className="mt-1 text-xs text-blue-700">
            Informasi akun Google kamu akan digunakan untuk mengisi sebagian
            data secara otomatis.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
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
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              placeholder="Masukkan nama lengkap"
            />
          </div>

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
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              placeholder="Contoh: 081234567890"
            />
          </div>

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
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              placeholder="@username"
            />
          </div>

          {jenis_akun === "seller" && (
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
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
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
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  placeholder="Ceritakan tentang toko kamu..."
                />
              </div>
            </>
          )}

          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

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
