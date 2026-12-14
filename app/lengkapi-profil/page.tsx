
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type AccountRole = "buyer" | "seller";

export default function LengkapiProfilPage() {
  const router = useRouter();
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [role, setRole] = useState<AccountRole>("buyer");

  const [form, setForm] = useState({
    nama_lengkap: "",
    nomor_telepon: "",
    username_x: "",
    nama_toko: "",
    deskripsi_toko: "",
  });

  useEffect(() => {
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

        const params = new URLSearchParams(window.location.search);
        const requestedRole = params.get("role");

        const { data: profile, error: profileError } = await supabase
          .from("profil_pengguna")
          .select("*")
          .eq("id", user.id)
          .maybeSingle();

        if (profileError) throw profileError;

        const metadataRole = user.user_metadata?.role;

        const selectedRole =
          requestedRole === "seller" || requestedRole === "buyer"
            ? requestedRole
            : metadataRole === "seller" || metadataRole === "buyer"
              ? metadataRole
              : profile?.jenis_akun === "seller"
                ? "seller"
                : "buyer";

        setRole(selectedRole);

        const { data: store, error: storeError } = await supabase
          .from("profil_toko")
          .select("*")
          .eq("id", user.id)
          .maybeSingle();

        if (storeError) throw storeError;

        setForm({
          nama_lengkap:
            profile?.nama_lengkap ||
            user.user_metadata?.full_name ||
            user.user_metadata?.name ||
            "",
          nomor_telepon:
            profile?.nomor_telepon ||
            user.user_metadata?.phone ||
            "",
          username_x: profile?.username_x || "",
          nama_toko: store?.nama_toko || "",
          deskripsi_toko: store?.deskripsi_toko || "",
        });
      } catch (err) {
        console.error("Gagal memuat profil:", err);
        setError("Gagal memuat data profil. Silakan muat ulang halaman.");
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, [router, supabase]);

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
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

    if (role === "seller") {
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

      const profileData = {
        id: user.id,
        nama_lengkap: form.nama_lengkap.trim(),
        jenis_akun: role,
        nomor_telepon: form.nomor_telepon.trim() || null,
        email: user.email || null,
        username_x: form.username_x.trim() || null,
      };

      const { error: saveProfileError } = await supabase
        .from("profil_pengguna")
        .upsert(profileData, { onConflict: "id" });

      if (saveProfileError) throw saveProfileError;

      if (role === "seller") {
        const storeData = {
          id: user.id,
          nama_lengkap: form.nama_lengkap.trim(),
          nama_toko: form.nama_toko.trim(),
          deskripsi_toko: form.deskripsi_toko.trim(),
          nomor_telepon: form.nomor_telepon.trim() || null,
          email: user.email || null,
          username_x: form.username_x.trim() || null,
        };

        const { error: saveStoreError } = await supabase
          .from("profil_toko")
          .upsert(storeData, { onConflict: "id" });

        if (saveStoreError) throw saveStoreError;
      }

      await supabase.auth.updateUser({
        data: {
          full_name: form.nama_lengkap.trim(),
          role,
          phone: form.nomor_telepon.trim(),
          username_x: form.username_x.trim(),
          ...(role === "seller"
            ? { store_name: form.nama_toko.trim() }
            : {}),
        },
      });

      router.replace(role === "seller" ? "/seller" : "/buyer");
      router.refresh();
    } catch (err: unknown) {
      console.error("Gagal menyimpan profil:", err);

      const message =
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menyimpan profil.";

      if (message.toLowerCase().includes("username_x")) {
        setError("Username X tersebut sudah digunakan akun lain.");
      } else if (message.toLowerCase().includes("nama_toko")) {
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
            Jenis akun: {role === "seller" ? "Penjual" : "Pembeli"}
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
