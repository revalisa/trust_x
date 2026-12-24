
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);

  const code = searchParams.get("code");
  const intent = searchParams.get("intent");
  const requestedRole = searchParams.get("role");

  const redirectTo = (path: string) =>
    NextResponse.redirect(new URL(path, origin));

  if (!code) {
    return redirectTo("/login?error=auth");
  }

  try {
    const supabase = await createClient();

    const { error: exchangeError } =
      await supabase.auth.exchangeCodeForSession(code);

    if (exchangeError) {
      console.error("OAuth exchange:", exchangeError.message);
      return redirectTo("/login?error=auth");
    }

    const { data: userData, error: userError } =
      await supabase.auth.getUser();

    if (userError || !userData.user) {
      return redirectTo("/login?error=auth");
    }

    const user = userData.user;

    const { data: profile, error: profileError } = await supabase
      .from("profil_pengguna")
      .select("id, jenis_akun, profil_lengkap")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      console.error("Profile error:", profileError.message);
      return redirectTo("/login?error=database");
    }

    // Pendaftaran Google
    if (intent === "signup") {
      if (requestedRole !== "buyer" && requestedRole !== "seller") {
        return redirectTo("/daftar?error=invalid_role");
      }

      // Profil sudah ada: pertahankan role yang tersimpan.
      if (profile) {
        if (
          profile.jenis_akun !== "buyer" &&
          profile.jenis_akun !== "seller"
        ) {
          return redirectTo("/login?error=role");
        }

        if (profile.profil_lengkap !== true) {
          return redirectTo("/lengkapi-profil");
        }

        return redirectTo(
          profile.jenis_akun === "seller" ? "/seller" : "/buyer"
        );
      }

      // Profil belum ada: buat berdasarkan role pendaftaran.
      const metadata = user.user_metadata ?? {};

      const { error: insertError } = await supabase
        .from("profil_pengguna")
        .insert({
          id: user.id,
          nama_lengkap:
            metadata.full_name ?? metadata.name ?? "",
          jenis_akun: requestedRole,
          nomor_telepon: metadata.phone ?? "",
          email: user.email ?? "",
          username_x: metadata.username_x ?? null,
          profil_lengkap: false,
        });

      if (insertError) {
        console.error("Profile insert:", insertError.message);
        return redirectTo("/login?error=database");
      }

      return redirectTo("/lengkapi-profil");
    }

    // Login Google biasa: role wajib berasal dari database.
    if (!profile) {
      return redirectTo("/login?error=profile_not_found");
    }

    if (
      profile.jenis_akun !== "buyer" &&
      profile.jenis_akun !== "seller"
    ) {
      return redirectTo("/login?error=role");
    }

    if (profile.profil_lengkap !== true) {
      return redirectTo("/lengkapi-profil");
    }

    return redirectTo(
      profile.jenis_akun === "seller" ? "/seller" : "/buyer"
    );
  } catch (error) {
    console.error("OAuth callback error:", error);
    return redirectTo("/login?error=auth");
  }
}
