
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type AccountRole = "buyer" | "seller";

export default function DaftarPage() {
  const router = useRouter();
  const supabase = createClient();

  const [role, setRole] = useState<AccountRole>("buyer");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [usernameX, setUsernameX] = useState("");
  const [phone, setPhone] = useState("");
  const [storeName, setStoreName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  const validateForm = () => {
    if (!fullName.trim()) {
      return "Nama lengkap wajib diisi.";
    }

    if (!email.trim()) {
      return "Email wajib diisi.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return "Format email tidak valid.";
    }

    const normalizedUsername = usernameX
      .trim()
      .replace(/^@+/, "");

    if (!normalizedUsername) {
      return "Username X wajib diisi.";
    }

    if (!/^[a-zA-Z0-9_]{1,15}$/.test(normalizedUsername)) {
      return "Username X hanya boleh berisi huruf, angka, dan underscore (maksimal 15 karakter).";
    }

    if (!phone.trim()) {
      return "Nomor telepon wajib diisi.";
    }

    if (!/^[0-9+\-\s]{8,20}$/.test(phone.trim())) {
      return "Format nomor telepon tidak valid.";
    }

    if (role === "seller") {
      if (!storeName.trim()) {
        return "Nama toko wajib diisi.";
      }

      if (!/^[a-zA-Z0-9_]{3,30}$/.test(storeName.trim())) {
        return "Nama toko harus 3–30 karakter dan hanya boleh berisi huruf, angka, atau underscore.";
      }
    }

    if (password.length < 8) {
      return "Password minimal 8 karakter.";
    }

    if (password !== confirmPassword) {
      return "Konfirmasi password tidak sama.";
    }

    return null;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setMessage("");
    setSuccess(false);

    const validationError = validateForm();

    if (validationError) {
      setMessage(validationError);
      return;
    }

    setLoading(true);

    try {
      const normalizedEmail = email.trim().toLowerCase();
      const normalizedUsername = usernameX.trim().replace(/^@+/, "");
      const normalizedPhone = phone.trim();
      const normalizedStoreName = storeName.trim();

      const redirectUrl = new URL(
        "/auth/callback",
        window.location.origin
      );

      redirectUrl.searchParams.set("intent", "signup");
      redirectUrl.searchParams.set("role", role);

      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          emailRedirectTo: redirectUrl.toString(),
          data: {
            full_name: fullName.trim(),
            role,
            username_x: normalizedUsername,
            phone: normalizedPhone,
            store_name:
              role === "seller" ? normalizedStoreName : "",
          },
        },
      });

      if (error) {
        setMessage(error.message);
        return;
      }

      if (!data.user) {
        setMessage("Pendaftaran gagal. Silakan coba kembali.");
        return;
      }

      // Jika konfirmasi email dinonaktifkan,
      // Supabase langsung memberikan session.
      // Trigger database sudah membuat profil pengguna.
      if (data.session) {
        router.replace("/lengkapi-profil");
        router.refresh();
        return;
      }

      // Jika konfirmasi email aktif,
      // pengguna harus membuka tautan dari email.
      setSuccess(true);
      setMessage(
        "Pendaftaran berhasil! Silakan periksa email untuk mengonfirmasi akun. Setelah itu, kamu akan diarahkan ke halaman lengkapi profil."
      );
    } catch (error) {
      console.error("Registration error:", error);
      setMessage("Terjadi kesalahan. Silakan coba kembali.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignup = async () => {
    setMessage("");
    setSuccess(false);
    setGoogleLoading(true);

    try {
      const redirectUrl = new URL(
        "/auth/callback",
        window.location.origin
      );

      redirectUrl.searchParams.set("intent", "signup");
      redirectUrl.searchParams.set("role", role);

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUrl.toString(),
        },
      });

      if (error) {
        setMessage(error.message);
        setGoogleLoading(false);
      }
    } catch (error) {
      console.error("Google signup error:", error);
      setMessage("Gagal menghubungkan akun Google.");
      setGoogleLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#F8F9FC] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8">

          {/* HEADER */}
          <div className="text-center mb-7">
            <Link
              href="/"
              className="text-3xl font-extrabold text-[#3157C8]"
            >
              TrustX
            </Link>

            <h1 className="text-2xl font-bold text-gray-900 mt-5">
              Buat Akun
            </h1>

            <p className="text-sm text-gray-500 mt-2">
              Daftar dan mulai bertransaksi dengan lebih aman.
            </p>
          </div>

          {/* ROLE */}
          <div className="mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              Daftar sebagai
            </label>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setRole("buyer");
                  setMessage("");
                }}
                className={`rounded-xl border p-4 text-left transition ${
                  role === "buyer"
                    ? "border-[#3157C8] bg-blue-50 ring-1 ring-[#3157C8]"
                    : "border-gray-200 hover:border-gray-400"
                }`}
              >
                <div className="text-2xl mb-2">🛒</div>
                <p className="font-bold text-gray-800">
                  Pembeli
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Cari dan periksa reputasi penjual.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRole("seller");
                  setMessage("");
                }}
                className={`rounded-xl border p-4 text-left transition ${
                  role === "seller"
                    ? "border-[#3157C8] bg-blue-50 ring-1 ring-[#3157C8]"
                    : "border-gray-200 hover:border-gray-400"
                }`}
              >
                <div className="text-2xl mb-2">🏪</div>
                <p className="font-bold text-gray-800">
                  Penjual
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Bangun reputasi tokomu.
                </p>
              </button>
            </div>
          </div>

          {/* FORM */}
          <form onSubmit={handleSubmit} className="space-y-4">

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nama Lengkap
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Masukkan nama lengkap"
                autoComplete="name"
                required
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                autoComplete="email"
                required
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Username X
              </label>
              <div className="flex items-center rounded-xl border border-gray-300 px-4 focus-within:border-[#3157C8] focus-within:ring-2 focus-within:ring-blue-100">
                <span className="text-gray-400">@</span>
                <input
                  type="text"
                  value={usernameX}
                  onChange={(e) => setUsernameX(e.target.value)}
                  placeholder="username"
                  autoComplete="off"
                  required
                  className="w-full py-3 pl-2 text-sm outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nomor Telepon / WhatsApp
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="08xxxxxxxxxx"
                autoComplete="tel"
                required
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {/* KHUSUS SELLER */}
            {role === "seller" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nama Toko
                </label>
                <input
                  type="text"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  placeholder="Contoh: toko_revalisa"
                  required
                  minLength={3}
                  maxLength={30}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-blue-100"
                />
                <p className="text-xs text-gray-400 mt-1">
                  3–30 karakter. Gunakan huruf, angka, atau underscore.
                </p>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 8 karakter"
                autoComplete="new-password"
                required
                minLength={8}
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Konfirmasi Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Masukkan ulang password"
                autoComplete="new-password"
                required
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {/* MESSAGE */}
            {message && (
              <div
                className={`rounded-xl p-3 text-sm ${
                  success
                    ? "bg-green-50 text-green-700 border border-green-200"
                    : "bg-red-50 text-red-700 border border-red-200"
                }`}
              >
                {message}
              </div>
            )}

            {/* SUBMIT */}
            <button
              type="submit"
              disabled={loading || googleLoading}
              className="w-full rounded-xl bg-[#3157C8] text-white py-3 font-semibold hover:bg-[#2748AB] transition disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? "Memproses..." : "Daftar Sekarang"}
            </button>
          </form>

          {/* DIVIDER */}
          <div className="flex items-center gap-3 my-6">
            <div className="h-px flex-1 bg-gray-200" />
            <span className="text-xs text-gray-400">
              ATAU DAFTAR DENGAN
            </span>
            <div className="h-px flex-1 bg-gray-200" />
          </div>

          {/* GOOGLE */}
          <button
            type="button"
            onClick={handleGoogleSignup}
            disabled={loading || googleLoading}
            className="w-full flex items-center justify-center gap-3 rounded-xl border border-gray-300 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {googleLoading ? (
              "Menghubungkan Google..."
            ) : (
              <>
                <svg
                  viewBox="0 0 48 48"
                  width="20"
                  height="20"
                  aria-hidden="true"
                >
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.02 13.22l7.98 6.19C11.9 13.72 17.52 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.76 7.18l7.73 6C44.42 37.96 46.98 31.84 46.98 24.55z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10 28.59A14.4 14.4 0 0 1 9.23 24c0-1.59.27-3.12.77-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.55 2.02 10.78L10 28.59z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.14 1.45-4.87 2.3-8.18 2.3-6.48 0-12.1-4.22-14-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                </svg>
                Daftar dengan Google
              </>
            )}
          </button>

          {/* LOGIN LINK */}
          <p className="text-center text-sm text-gray-500 mt-7">
            Sudah memiliki akun?{" "}
            <Link
              href="/login"
              className="font-semibold text-[#3157C8] hover:underline"
            >
              Masuk di sini
            </Link>
          </p>
        </div>

        <p className="text-center text-xs text-gray-400 mt-5">
          Dengan mendaftar, kamu menyetujui ketentuan penggunaan TrustX.
        </p>
      </div>
    </main>
  );
}
