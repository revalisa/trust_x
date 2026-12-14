
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  // Jika authorization code tidak tersedia
  if (!code) {
    return NextResponse.redirect(
      new URL("/login?error=auth", origin)
    );
  }

  try {
    const supabase = await createClient();

    // 1. Tukar OAuth code menjadi session
    const { error: exchangeError } =
      await supabase.auth.exchangeCodeForSession(code);

    if (exchangeError) {
      console.error("OAuth exchange:", exchangeError.message);

      return NextResponse.redirect(
        new URL("/login?error=auth", origin)
      );
    }

    // 2. Ambil data pengguna
    const { data: userData, error: userError } =
      await supabase.auth.getUser();

    if (userError || !userData.user) {
      return NextResponse.redirect(
        new URL("/login?error=auth", origin)
      );
    }

    const user = userData.user;

    // 3. Periksa profil pengguna
    const { data: profile, error: profileError } =
      await supabase
        .from("profil_pengguna")
        .select("jenis_akun")
        .eq("id", user.id)
        .maybeSingle();

    // 4. Jika terjadi kesalahan database
    if (profileError) {
      console.error("Profile database error:", profileError.message);

      return NextResponse.redirect(
        new URL("/login?error=database", origin)
      );
    }

    // 5. Jika pengguna belum mempunyai profil
    if (!profile) {
      return NextResponse.redirect(
        new URL("/lengkapi-profil", origin)
      );
    }

    // 6. Arahkan berdasarkan jenis akun
    if (profile.jenis_akun === "buyer") {
      return NextResponse.redirect(
        new URL("/buyer", origin)
      );
    }

    if (profile.jenis_akun === "seller") {
      return NextResponse.redirect(
        new URL("/seller", origin)
      );
    }

    // 7. Jika role tidak valid
    return NextResponse.redirect(
      new URL("/login?error=role", origin)
    );

  } catch (error) {
    console.error("OAuth callback error:", error);

    return NextResponse.redirect(
      new URL("/login?error=auth", origin)
    );
  }
}
