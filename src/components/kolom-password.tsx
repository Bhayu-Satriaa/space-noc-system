"use client";

import { Eye, EyeOff } from "lucide-react";
import { useId, useState } from "react";

type Props = { label: string; name: string; autoComplete: "current-password" | "new-password"; minLength?: number; bantuan?: string };

/** Isian password dengan tombol untuk melihat tulisannya. */
export function KolomPassword({ label, name, autoComplete, minLength, bantuan }: Props) {
  const id = useId();
  const [terlihat, setTerlihat] = useState(false);
  const Ikon = terlihat ? EyeOff : Eye;
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <div className="relative mt-1">
        <input
          id={id}
          name={name}
          type={terlihat ? "text" : "password"}
          className="kolom !mt-0 !pr-12"
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          required
          minLength={minLength}
          maxLength={128}
          aria-describedby={bantuan && `${id}-bantuan`}
        />
        <button
          type="button"
          className="absolute inset-y-0 right-0 inline-flex w-11 cursor-pointer items-center justify-center rounded-lg text-redup transition-colors hover:text-tinta"
          aria-label={`${terlihat ? "Sembunyikan" : "Lihat"} ${label.toLowerCase()}`}
          onClick={() => setTerlihat(!terlihat)}
        >
          <Ikon size={18} strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>
      {bantuan && <p id={`${id}-bantuan`} className="mt-1 text-sm text-redup">{bantuan}</p>}
    </div>
  );
}
