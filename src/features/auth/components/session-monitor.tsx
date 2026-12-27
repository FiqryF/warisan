"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Clock3, ShieldAlert } from "lucide-react";

const signal = "warisan-session";
export function clearClientAuthState() {
  try {
    sessionStorage.clear();
  } catch {
    // Ignore storage access errors in restricted browsing contexts.
  }
  try {
    for (let i = localStorage.length - 1; i >= 0; i -= 1) {
      const key = localStorage.key(i);
      if (key?.startsWith("sb-")) localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors in restricted browsing contexts.
  }
}

export function notifySession() {
  try {
    localStorage.setItem(signal, crypto.randomUUID());
  } catch {
    if (typeof BroadcastChannel !== "undefined") {
      const channel = new BroadcastChannel(signal);
      channel.postMessage("check");
      channel.close();
    }
  }
}

export function countdown(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return [Math.floor(seconds / 60), seconds % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
export function SessionMonitor({ hasCookie }: { readonly hasCookie: boolean }) {
  const path = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const command = useRef<(action: "check" | "touch" | "logout") => void>(
    () => {},
  );
  const [time, setTime] = useState("");
  const [remainingMs, setRemainingMs] = useState(300000);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!dialog.current) return;
    const modal = dialog.current;

    let wasGuest = !hasCookie,
      deadline = 0,
      last = -Infinity,
      generation = "",
      disposed = false,
      busy = false,
      pending = false,
      recheck = false,
      warning = false;
    let timer = 0,
      trailing = 0;
    const channel =
      typeof BroadcastChannel === "undefined"
        ? null
        : new BroadcastChannel(signal);
    const controller = new AbortController();
    const options = { signal: controller.signal };
    const privatePage =
      !/^\/(?:$|budaya(?:\/|$)|portofolio\/|masuk|daftar|lupa-password|reset-password|verifikasi-email|akses-ditolak|syarat-dan-ketentuan|kebijakan-privasi)/.test(
        path,
      );
    const mask = () => {
      if (privatePage) document.body.style.visibility = "hidden";
    };
    const reveal = () => {
      document.body.style.visibility = "";
    };
    const close = () => {
      warning = false;
      modal.close();
    };
    function tick() {
      window.clearTimeout(timer);
      const left = deadline - performance.now();
      if (left <= 0) {
        mask();
        timer = window.setTimeout(() => sync("check"), 250);
        return;
      }
      if (left <= 300000) {
        warning = true;
        setRemainingMs(Math.max(0, left));
        setTime(countdown(left));
        if (!modal.open) modal.showModal();
      } else close();
      timer = window.setTimeout(
        tick,
        warning ? Math.min(left, 1000) : left - 300000,
      );
    }
    async function sync(action: "check" | "touch" | "logout") {
      if (disposed) return;
      if (busy) {
        if (action === "touch") pending = true;
        else if (action === "check") recheck = true;
        else if (action === "logout")
          window.setTimeout(() => sync(action), 250);
        return;
      }
      busy = true;
      const start = performance.now();
      if (action === "touch") last = start;
      try {
        const response = await fetch(
          action === "logout" ? "/api/v1/auth/logout" : "/api/v1/auth/session",
          {
            method: action === "check" ? "GET" : "POST",
            cache: "no-store",
            signal: AbortSignal.any([
              controller.signal,
              AbortSignal.timeout(12000),
            ]),
          },
        );
        if (disposed) return;
        if (response.status === 401 || response.status === 204) {
          wasGuest = true;
          close();
          setFailed(false);
          if (action === "logout" || privatePage || generation) {
            mask();
            clearClientAuthState();
            if (action === "logout" || generation) notifySession();
            window.location.replace(
              action === "logout" ? "/masuk" : "/masuk?status=expired",
            );
          } else reveal();
          return;
        }
        if (!response.ok) throw new Error();
        const { data } = await response.json();
        if (disposed) return;
        if (
          (wasGuest && (path === "/masuk" || path === "/daftar")) ||
          (generation && generation !== data.generation)
        ) {
          mask();
          window.location.reload();
          return;
        }
        const firstPrivateCheck = privatePage && !generation;
        generation = data.generation;
        deadline = start + data.remaining_ms;
        setFailed(false);
        reveal();
        if (action === "touch" || firstPrivateCheck) notifySession();
        tick();
      } catch {
        if (!disposed && (privatePage || generation)) {
          mask();
          warning = true;
          setFailed(true);
          if (!modal.open) modal.showModal();
        }
      } finally {
        busy = false;
        if (recheck && !disposed) {
          recheck = false;
          void sync("check");
        } else if (pending && !disposed) {
          pending = false;
          schedule();
        }
      }
    }
    function schedule() {
      if (trailing || !generation || warning) return;
      const delay = Math.max(
        0,
        Math.min(
          10000 - (performance.now() - last),
          deadline - performance.now() - 2000,
        ),
      );
      if (delay === 0) void sync("touch");
      else
        trailing = window.setTimeout(() => {
          trailing = 0;
          void sync("touch");
        }, delay);
    }
    function activity(event: Event) {
      if (
        event.isTrusted &&
        !document.hidden &&
        !warning &&
        performance.now() < deadline
      )
        schedule();
    }
    function resume() {
      if (!document.hidden && (hasCookie || generation || privatePage)) {
        mask();
        void sync("check");
      }
    }
    command.current = sync;
    for (const name of [
      "pointerdown",
      "keydown",
      "wheel",
      "input",
      "touchstart",
      "click",
      "submit",
    ])
      window.addEventListener(name, activity, {
        ...options,
        capture: true,
        passive: true,
      });
    window.addEventListener(
      "storage",
      (event) => {
        if (event.key === signal) void sync("check");
      },
      options,
    );
    channel?.addEventListener("message", () => void sync("check"), options);
    window.addEventListener("online", resume, options);
    window.addEventListener("focus", resume, options);
    window.addEventListener(
      "pageshow",
      (event) => {
        if (event.persisted) resume();
      },
      options,
    );
    window.addEventListener("pagehide", mask, options);
    document.addEventListener(
      "visibilitychange",
      () => (document.hidden ? mask() : resume()),
      options,
    );
    if (hasCookie || privatePage) void sync("check");
    return () => {
      disposed = true;
      controller.abort();
      channel?.close();
      window.clearTimeout(timer);
      window.clearTimeout(trailing);
      close();
      reveal();
    };
  }, [path, hasCookie]);
  const isUrgent = failed || remainingMs <= 60000;
  const progressPercent = Math.min(
    100,
    Math.max(0, (remainingMs / 300000) * 100),
  );

  return (
    <dialog
      ref={dialog}
      className="visible fixed inset-0 m-auto w-[min(27rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-[#e4dfd4] bg-[#ffffff] p-0 text-[#1c1b18] shadow-[0_24px_64px_-16px_rgba(17,42,33,0.34),0_4px_16px_rgba(17,42,33,0.1)] backdrop:bg-[#0f291f]/60 backdrop:backdrop-blur-[3px] motion-safe:transition-opacity"
      aria-labelledby="session-title"
      aria-describedby="session-info"
      onCancel={(e) => e.preventDefault()}
    >
      <div
        aria-hidden="true"
        className={`h-1 w-full transition-colors ${
          isUrgent ? "bg-[#b85032]" : "bg-[#1a3a2e]"
        }`}
      />
      <div className="p-6 pb-5 sm:p-7 sm:pb-6">
        <div className="flex items-center gap-3.5">
          <span
            aria-hidden="true"
            className={`grid size-11 shrink-0 place-items-center rounded-xl border ${
              isUrgent
                ? "border-[#ecc3b3] bg-[#fdf1ec] text-[#a84627]"
                : "border-[#bfd7c7] bg-[#edf4ef] text-[#1a3a2e]"
            }`}
          >
            {failed ? (
              <ShieldAlert className="size-5" />
            ) : (
              <Clock3 className="size-5" />
            )}
          </span>
          <div className="grid gap-0.5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645e55]">
              {failed ? "Verifikasi Sesi" : "Keamanan Sesi"}
            </p>
            <h2
              id="session-title"
              className="text-lg font-bold tracking-[-0.02em] text-[#1c1b18] sm:text-xl"
            >
              {failed
                ? "Sesi belum dapat diverifikasi"
                : "Sesi Anda akan segera berakhir"}
            </h2>
          </div>
        </div>

        <p
          id="session-info"
          className="mt-3 text-sm leading-relaxed text-[#57524a]"
        >
          {failed
            ? "Periksa koneksi Anda dan coba lagi."
            : "Anda sudah cukup lama tidak beraktivitas. Untuk menjaga keamanan akun, sesi Anda akan berakhir dalam beberapa menit."}
        </p>

        {!failed && (
          <div className="mt-5 rounded-xl border border-[#e4dfd4] bg-[#faf8f3] px-5 py-4 text-center">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#645e55]">
              Otomatis keluar dalam
            </p>
            <p
              role="timer"
              className={`mt-1 font-mono text-4xl font-bold tracking-tight tabular-nums ${
                remainingMs <= 60000 ? "text-[#a84627]" : "text-[#1a3a2e]"
              }`}
            >
              {time}
            </p>
            <div
              aria-hidden="true"
              className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#e4dfd4]"
            >
              <div
                className={`h-full rounded-full transition-[width,background-color] duration-500 ease-linear ${
                  remainingMs <= 60000 ? "bg-[#b85032]" : "bg-[#1a3a2e]"
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      <div className="grid gap-2.5 border-t border-[#e4dfd4] bg-[#faf8f3]/80 px-6 py-4 sm:grid-cols-2 sm:px-7">
        <button
          type="button"
          className="ui-focus inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-full bg-[#1a3a2e] px-5 text-sm font-semibold text-[#ffffff] outline-none transition-colors hover:bg-[#122b22]"
          onClick={() => command.current(failed ? "check" : "touch")}
        >
          {failed ? "Coba Lagi" : "Lanjutkan Sesi"}
        </button>
        <button
          type="button"
          className="ui-focus inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-full border border-[#cfc8ba] bg-[#ffffff] px-5 text-sm font-semibold text-[#1c1b18] outline-none transition-colors hover:border-[#a84627] hover:bg-[#fdf1ec] hover:text-[#8f2214]"
          onClick={() => command.current("logout")}
        >
          Keluar Sekarang
        </button>
      </div>
    </dialog>
  );
}
