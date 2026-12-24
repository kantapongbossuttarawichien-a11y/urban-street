"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";

type BackButtonProps = {
  label: string;
  onClick?: () => void;
  href?: string;
};

/** Shared circular back control for secondary screens. */
export function BackButton({ label, onClick, href }: BackButtonProps) {
  const className = "ui-icon-button rounded-full bg-white border ui-surface grid place-items-center shrink-0";
  const icon = <ArrowLeft size={20} aria-hidden="true" />;
  return href ? (
    <Link href={href} aria-label={label} className={className}>{icon}</Link>
  ) : (
    <button type="button" aria-label={label} onClick={onClick} className={className}>{icon}</button>
  );
}
