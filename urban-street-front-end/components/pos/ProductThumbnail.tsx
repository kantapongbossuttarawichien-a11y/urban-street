import Image from "next/image";

export function ProductThumbnail({ name, className = "", size = 80 }: { name: string; className?: string; size?: number }) {
  const normalized = name.toLowerCase();
  const jasmine = /มะลิ|jasmine/.test(normalized);
  const milk = /นม|milk/.test(normalized);
  const src = jasmine ? (milk ? "/brand/jasmine-milk.webp" : "/brand/jasmine.webp") : "/brand/cup.webp";
  return <Image src={src} alt="" width={size} height={size} unoptimized draggable={false} className={`product-thumb shrink-0 ${className}`} />;
}
