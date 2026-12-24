"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";

type BackButtonProps = {
  label: string;
  onClick?: () => void;
  href?: string;
  disabled?: boolean;
  className?: string;
};

/** Shared circular back control for secondary screens. */
export function BackButton({ label, onClick, href, disabled = false, className: extraClass = "" }: BackButtonProps) {
  const className = `ui-icon-button rounded-full bg-white border ui-surface grid place-items-center shrink-0 ${extraClass}`;
  const icon = <ArrowLeft size={20} aria-hidden="true" />;
  return href ? (
    <Link href={href} aria-label={label} className={className}>{icon}</Link>
  ) : (
    <button type="button" aria-label={label} disabled={disabled} onClick={onClick} className={className}>{icon}</button>
  );
}
