
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);

  const code = searchParams.get("code");
  const intent = searchParams.get("intent");
  const requestedRole = searchParams.get("role");

  if (!code) {
    return NextResponse.redirect(
      new URL("/login?error=auth", origin)
    );
  }

  try {
    const supabase = await createClient();

    // 1. Tukar authorization code menjadi session.
    const { error: exchangeError } =
      await supabase.auth.exchangeCodeForSession(code);

    if (exchangeError) {
      console.error("OAuth exchange:", exchangeError.message);

      return NextResponse.redirect(
        new URL("/login?error=auth", origin)
      );
    }

    // 2. Ambil pengguna yang berhasil login.
    const { data: userData, error: userError } =
      await supabase.auth.getUser();

    if (userError || !userData.user) {
      return NextResponse.redirect(
        new URL("/login?error=auth", origin)
      );
    }

    const user = userData.user;

    // 3. Ambil profil yang sudah tersimpan.
    const { data: profile, error: profileError } =
      await supabase
        .from("profil_pengguna")
        .select("jenis_akun")
        .eq("id", user.id)
        .maybeSingle();

    if (profileError) {
      console.error("Profile database error:", profileError.message);

      return NextResponse.redirect(
        new URL("/login?error=database", origin)
      );
    }

    // 4. Jika proses adalah PENDAFTARAN,
    // arahkan ke halaman melengkapi profil.
    if (intent === "signup") {
      if (
        requestedRole !== "buyer" &&
        requestedRole !== "seller"
      ) {
        return NextResponse.redirect(
          new URL("/daftar?error=invalid_role", origin)
        );
      }

      const completeProfileUrl = new URL(
        "/lengkapi-profil",
        origin
      );

      completeProfileUrl.searchParams.set(
        "role",
        requestedRole
      );

      return NextResponse.redirect(completeProfileUrl);
    }

    // 5. Jika proses adalah LOGIN,
    // profil wajib sudah tersedia.
    if (!profile) {
      return NextResponse.redirect(
        new URL("/login?error=profile_not_found", origin)
      );
    }

    // 6. Login diarahkan berdasarkan role tersimpan.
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
