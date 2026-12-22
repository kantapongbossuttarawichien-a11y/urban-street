import Image from "next/image";

export function ProductThumbnail({ name, image, className = "", size = 80 }: { name: string; image?: string; className?: string; size?: number }) {
  const normalized = name.toLowerCase();
  const jasmine = /มะลิ|jasmine/.test(normalized);
  const milk = /นม|milk/.test(normalized);
  const src = jasmine ? (milk ? "/brand/jasmine-milk.webp" : "/brand/jasmine.webp") : "/brand/cup.webp";
  return <Image src={image && /^data:image\/(webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(image) && image.length <= 40000 ? image : src} alt="" width={size} height={size} unoptimized draggable={false} className={`product-thumb shrink-0 ${className}`} />;
}
