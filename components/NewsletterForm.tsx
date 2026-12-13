"use client";

import { newsletter } from "@/lib/newsletter";
import Link from "next/link";
import { useState } from "react";

type State = "idle" | "sending" | "sent" | "preview" | "error";

const errors: Record<string, string> = {
  invalid_email: "That email address doesn't look right.",
  not_open: "Signups open soon.",
};

export function NewsletterForm({
  source = "site",
  large = false,
  dark = false,
}: {
  source?: string;
  large?: boolean;
  dark?: boolean;
}) {
  const rule = dark ? "border-white" : "border-black";
  const muted = dark ? "text-white/60" : "text-muted";
  const [state, setState] = useState<State>("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setState("sending");
    setMessage("");
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.get("email"),
          company: form.get("company"),
          source,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; preview?: boolean; error?: string };
      if (data.ok) {
        setState(data.preview ? "preview" : "sent");
        return;
      }
      setState("error");
      setMessage(errors[data.error ?? ""] ?? "Something went wrong. Please try again.");
    } catch {
      setState("error");
      setMessage("Something went wrong. Please try again.");
    }
  }

  if (state === "sent" || state === "preview") {
    return (
      <div className={`border-t ${rule} pt-4`} role="status">
        <p className={`${large ? "text-2xl md:text-3xl" : "text-xl md:text-2xl"} font-medium tracking-[-0.01em]`}>
          Almost there. Check your inbox.
        </p>
        <p className={`mt-2 text-[0.9375rem] ${muted}`}>
          Click the link in the email to confirm. Until you do, nothing is sent to you.
          {state === "preview" ? " (Preview: nothing was saved.)" : ""}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className={`border-t ${rule} pt-4`}>
      <label htmlFor={`nl-email-${source}`} className={`label mb-3 block ${muted}`}>
        Email
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          id={`nl-email-${source}`}
          name="email"
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          className={`min-w-0 flex-1 border-b ${rule} bg-transparent py-2 ${large ? "text-2xl md:text-3xl" : "text-xl"} font-medium tracking-[-0.01em] outline-none ${dark ? "placeholder:text-white/30" : "placeholder:text-black/25"} focus-visible:outline-none`}
        />
        <button
          type="submit"
          disabled={state === "sending"}
          className={`${dark ? "bg-white text-black" : "bg-black text-white"} px-7 py-3.5 text-base font-medium transition-opacity hover:opacity-80 disabled:opacity-50`}
        >
          {state === "sending" ? "Sending…" : "Subscribe"}
        </button>
      </div>
      {/* Honeypot for bots, hidden from people and screen readers. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Company
          <input name="company" type="text" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {state === "error" ? (
        <p className="mt-3 text-[0.9375rem]" role="alert">
          {message}
        </p>
      ) : null}
      <p className={`mt-4 max-w-[36rem] text-[0.8125rem] leading-snug ${muted}`}>
        You&apos;ll get one email to confirm, from {newsletter.email}. Every letter has a one-click unsubscribe link. Your address is used
        only for this newsletter and never sold. See the{" "}
        <Link href="/privacy" className="text-link">
          privacy notice
        </Link>
        .
      </p>
    </form>
  );
}
