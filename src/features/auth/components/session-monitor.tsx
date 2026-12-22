"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Clock3 } from "lucide-react";

const signal = "warisan-session";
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
  return (
    <dialog
      ref={dialog}
      className="visible fixed inset-0 m-auto w-[min(26rem,92vw)] rounded-3xl bg-white p-5 text-stone-900 shadow-xl backdrop:bg-black/60 sm:p-7 motion-safe:transition-opacity"
      aria-labelledby="session-title"
      aria-describedby="session-info"
      onCancel={(e) => e.preventDefault()}
    >
      <Clock3 aria-hidden className="mb-3 text-emerald-800" />
      <h2 id="session-title" className="text-xl font-bold">
        {failed
          ? "Sesi belum dapat diverifikasi"
          : "Sesi Anda akan segera berakhir"}
      </h2>
      <p id="session-info" className="mt-2 text-sm">
        {failed
          ? "Periksa koneksi Anda dan coba lagi."
          : "Anda sudah cukup lama tidak beraktivitas. Untuk menjaga keamanan akun, sesi Anda akan berakhir dalam beberapa menit."}
      </p>
      {!failed && (
        <p
          role="timer"
          className="my-4 text-center text-4xl font-semibold tabular-nums text-emerald-900"
        >
          {time}
        </p>
      )}
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <button
          className="rounded-xl bg-emerald-900 px-4 py-3 font-semibold text-white"
          onClick={() => command.current(failed ? "check" : "touch")}
        >
          {failed ? "Coba Lagi" : "Lanjutkan Sesi"}
        </button>
        <button
          className="rounded-xl border px-4 py-3 font-semibold"
          onClick={() => command.current("logout")}
        >
          Keluar Sekarang
        </button>
      </div>
    </dialog>
  );
}
