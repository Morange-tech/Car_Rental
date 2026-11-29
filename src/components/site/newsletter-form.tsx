"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, Check } from "lucide-react";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setState("loading");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not subscribe");
      setState("done");
      setMessage("Welcome to the Journal. Watch your inbox.");
      setEmail("");
    } catch (err) {
      setState("error");
      setMessage(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  if (state === "done") {
    return (
      <p className="mt-4 flex items-center gap-2 text-sm text-champagne-2">
        <Check size={16} aria-hidden="true" /> {message}
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="mt-4">
      <label htmlFor="newsletter-email" className="sr-only">Email address</label>
      <div className="flex max-w-sm overflow-hidden rounded-md border border-steel focus-within:border-champagne">
        <input
          id="newsletter-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="w-full bg-transparent px-3 py-2.5 text-sm text-alabaster placeholder:text-alabaster/35 focus:outline-none"
        />
        <button
          type="submit"
          disabled={state === "loading"}
          aria-label="Subscribe to the Journal"
          className="shrink-0 bg-champagne px-4 text-obsidian transition-colors hover:bg-champagne-2 disabled:opacity-60"
        >
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
      {state === "error" && <p className="mt-2 text-xs text-red-300">{message}</p>}
    </form>
  );
}
