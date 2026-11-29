"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCheck, Loader2 } from "lucide-react";

export function MarkAllRead() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  return (
    <button
      onClick={async () => {
        setLoading(true);
        await fetch("/api/notifications/read-all", { method: "POST" });
        setLoading(false);
        router.refresh();
      }}
      disabled={loading}
      className="btn btn-outline !px-4 !py-2 text-[0.68rem] uppercase tracking-[0.18em] disabled:opacity-60"
    >
      {loading ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : <CheckCheck size={14} aria-hidden="true" />}
      Mark all read
    </button>
  );
}
