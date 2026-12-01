"use client";

import type {ReactNode} from "react";
import {CONSENT_OPEN_EVENT} from "@/lib/consent";

type Props = {
  className?: string;
  children: ReactNode;
};

/** Opens the analytics notice again without changing the saved decision. */
export function ConsentSettingsButton({className, children}: Props) {
  return (
    <button
      className={className}
      onClick={() => {
        window.dispatchEvent(new CustomEvent(CONSENT_OPEN_EVENT));
      }}
      type="button"
    >
      {children}
    </button>
  );
}
