
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

type NotificationItem = {
  id: string;
  user_id: string;
  judul: string;
  pesan: string;
  tipe: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
};

export default function NotificationBell() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();

  const [userId, setUserId] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [updating, setUpdating] = useState(false);

  const unreadCount = notifications.filter(
    (item) => !item.is_read
  ).length;

  // Mengambil notifikasi
  const loadNotifications = useCallback(
    async (uid: string) => {
      const { data, error } = await supabase
        .from("notifikasi")
        .select("*")
        .eq("user_id", uid)
        .order("created_at", { ascending: false })
        .limit(30);

      if (!error && data) {
        setNotifications(data as NotificationItem[]);
      }
    },
    [supabase]
  );

  // Inisialisasi pengguna
  useEffect(() => {
    let active = true;

    async function init() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active) return;

      if (!user) {
        setLoading(false);
        return;
      }

      setUserId(user.id);

      await loadNotifications(user.id);

      if (active) {
        setLoading(false);
      }
    }

    init();

    return () => {
      active = false;
    };
  }, [supabase, loadNotifications]);

  // Supabase Realtime
  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel(`notifications-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifikasi",
          filter: `user_id=eq.${userId}`,
        },
        () => {
          loadNotifications(userId);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, userId, loadNotifications]);

  // Tandai satu notifikasi sebagai dibaca
  const markAsRead = async (item: NotificationItem) => {
    if (!userId) return;

    if (!item.is_read) {
      setNotifications((prev) =>
        prev.map((notif) =>
          notif.id === item.id
            ? { ...notif, is_read: true }
            : notif
        )
      );

      const { error } = await supabase
        .from("notifikasi")
        .update({ is_read: true })
        .eq("id", item.id)
        .eq("user_id", userId);

      if (error) {
        await loadNotifications(userId);
      }
    }

    setOpen(false);

    if (item.link) {
      router.push(item.link);
    }
  };

  // Tandai semua notifikasi sebagai dibaca
  const markAllAsRead = async () => {
    if (!userId || unreadCount === 0 || updating) return;

    setUpdating(true);

    setNotifications((prev) =>
      prev.map((item) => ({
        ...item,
        is_read: true,
      }))
    );

    const { error } = await supabase
      .from("notifikasi")
      .update({ is_read: true })
      .eq("user_id", userId)
      .eq("is_read", false);

    if (error) {
      await loadNotifications(userId);
    }

    setUpdating(false);
  };

  // Format waktu notifikasi
  const formatTime = (date: string) => {
    const created = new Date(date);
    const now = new Date();

    const diff = Math.max(
      0,
      now.getTime() - created.getTime()
    );

    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (minutes < 1) return "Baru saja";
    if (minutes < 60) return `${minutes} menit lalu`;
    if (hours < 24) return `${hours} jam lalu`;
    if (days < 7) return `${days} hari lalu`;

    return created.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // Icon berdasarkan tipe notifikasi
  const getIcon = (tipe: string) => {
    if (tipe === "laporan") return "📋";
    if (tipe === "status_laporan") return "🔔";
    if (tipe === "sanggahan") return "🛡️";

    return "ℹ️";
  };

  return (
    <div className="relative">
      {/* Tombol lonceng */}
      <button
        type="button"
        aria-label="Notifikasi"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#e3e7f0] bg-white text-[#647089] transition hover:bg-[#f4f6fa]"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
          <path d="M10 21h4" />
        </svg>

        {/* Badge jumlah belum dibaca */}
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex min-h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#4f6bd8] px-1 text-[10px] font-bold text-white ring-2 ring-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown notifikasi */}
      {open && (
        <>
          {/* Overlay untuk menutup dropdown */}
          <button
            type="button"
            aria-label="Tutup notifikasi"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 cursor-default"
          />

          {/* Container utama */}
          <div className="absolute right-0 top-12 z-50 flex max-h-[min(520px,80vh)] w-[min(360px,calc(100vw-24px))] flex-col overflow-hidden rounded-2xl border border-[#e3e7f0] bg-white shadow-[0_16px_50px_rgba(22,35,80,0.15)]">

            {/* Header tetap */}
            <div className="flex shrink-0 items-center justify-between border-b border-[#edf0f6] bg-white px-4 py-4">
              <div>
                <h3 className="text-sm font-extrabold text-[#162350]">
                  Notifikasi
                </h3>

                <p className="mt-1 text-xs text-[#647089]">
                  {unreadCount > 0
                    ? `${unreadCount} belum dibaca`
                    : "Semua sudah dibaca"}
                </p>
              </div>

              <button
                type="button"
                onClick={markAllAsRead}
                disabled={unreadCount === 0 || updating}
                className="text-xs font-semibold text-[#4f6bd8] transition hover:text-[#162350] disabled:cursor-not-allowed disabled:text-[#aab2c2]"
              >
                {updating
                  ? "Memproses..."
                  : "Tandai semua dibaca"}
              </button>
            </div>

            {/* Daftar notifikasi: hanya bagian ini yang scroll */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">

              {loading ? (
                <div className="px-4 py-10 text-center text-sm text-[#647089]">
                  Memuat notifikasi...
                </div>
              ) : notifications.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#f1f4fb] text-xl">
                    🔔
                  </div>

                  <p className="text-sm font-bold text-[#162350]">
                    Belum ada notifikasi
                  </p>

                  <p className="mt-1 text-xs text-[#647089]">
                    Aktivitas terbaru akan muncul di sini.
                  </p>
                </div>
              ) : (
                notifications.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => markAsRead(item)}
                    className={`flex w-full gap-3 border-b border-[#f0f2f7] px-4 py-4 text-left transition hover:bg-[#f7f9fd] ${
                      !item.is_read
                        ? "bg-[#f4f7ff]"
                        : "bg-white"
                    }`}
                  >
                    {/* Icon */}
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#edf2ff] text-lg">
                      {getIcon(item.tipe)}
                    </div>

                    {/* Konten */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={`text-sm text-[#162350] ${
                            item.is_read
                              ? "font-semibold"
                              : "font-extrabold"
                          }`}
                        >
                          {item.judul}
                        </p>

                        {!item.is_read && (
                          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#4f6bd8]" />
                        )}
                      </div>

                      <p className="mt-1 text-xs leading-5 text-[#647089]">
                        {item.pesan}
                      </p>

                      <p className="mt-2 text-[11px] text-[#98a1b4]">
                        {formatTime(item.created_at)}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>

            {/* Footer tetap di bawah, tidak ikut scroll */}
            <div className="shrink-0 border-t border-[#edf0f6] bg-white p-3">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-full rounded-xl bg-[#f1f4fb] px-4 py-3 text-center text-xs font-bold text-[#4f6bd8] transition hover:bg-[#e7edfc] hover:text-[#162350]"
              >
                Tutup Notifikasi
              </button>
            </div>

          </div>
        </>
      )}
    </div>
  );
}
