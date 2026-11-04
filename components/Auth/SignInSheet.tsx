"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";

/* Minimal sign-in surface. It exists only because the "Sign in" button in the
   navbar was previously decorative — every colour, radius and spacing here
   reuses the tokens already used by SaveModal so nothing about the existing
   screens changes. */

const PANEL =
  "relative w-full md:max-w-[400px] bg-[#0f0f0f] border border-gray-800 rounded-t-2xl md:rounded-2xl shadow-2xl p-5";

const FIELD =
  "w-full h-10 px-3 rounded-lg bg-white/10 text-white text-sm outline-none placeholder:text-gray-400 focus:ring-1 focus:ring-white/60";

const SignInSheet = ({ open, onClose }) => {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [handle, setHandle] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) {
      setError("");
      setPassword("");
      setBusy(false);
    }
  }, [open]);

  if (!open) return null;

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);

    try {
      if (mode === "signin") {
        await signIn(email.trim(), password);
      } else {
        await signUp({
          email: email.trim(),
          password,
          displayName: displayName.trim(),
          handle: handle.trim(),
        });
      }
      onClose();
    } catch (caught) {
      setError(caught?.message || "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end md:items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label={mode === "signin" ? "Sign in" : "Create account"}
    >
      <div className="absolute inset-0 bg-black/60" onClick={onClose} aria-hidden="true" />

      <form onSubmit={submit} className={PANEL}>
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="m-0 text-white text-base font-semibold">
            {mode === "signin" ? "Sign in to SetTub" : "Create your SetTub account"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 -mr-1 flex items-center justify-center rounded-full text-gray-400 hover:bg-white/10 cursor-pointer"
          >
            <i className="ri-close-line text-xl" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-3">
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Email"
            autoComplete="email"
            required
            maxLength={254}
            aria-label="Email"
            className={FIELD}
          />

          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Password"
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            required
            minLength={8}
            maxLength={200}
            aria-label="Password"
            className={FIELD}
          />

          {mode === "signup" && (
            <>
              <input
                type="text"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                placeholder="Display name"
                required
                maxLength={60}
                aria-label="Display name"
                className={FIELD}
              />
              <input
                type="text"
                value={handle}
                onChange={(event) => setHandle(event.target.value)}
                placeholder="Handle (letters, numbers, underscore)"
                required
                minLength={3}
                maxLength={30}
                aria-label="Handle"
                className={FIELD}
              />
            </>
          )}

          {error && (
            <p className="m-0 text-[13px] text-[#ff6b6b]" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="mt-1 w-full h-10 rounded-lg bg-[#ae7aff] text-black text-sm font-semibold cursor-pointer hover:bg-[#9c62f0] disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
          </button>

          <button
            type="button"
            onClick={() => {
              setMode(mode === "signin" ? "signup" : "signin");
              setError("");
            }}
            className="w-full text-[13px] text-[#3ea6ff] hover:underline cursor-pointer bg-transparent"
          >
            {mode === "signin" ? "New here? Create an account" : "Already have an account? Sign in"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default SignInSheet;
