import Link from "next/link";

export function BrandLogo({
  href = "/",
  variant = "full",
  className = "",
}) {
  const src = variant === "mark" ? "/logo.png" : "/logo.png";
  const alt =
    variant === "mark" ? "HealthCare mark" : "HealthCare — Mingora & Swat";
  const dims =
    variant === "mark" ? "h-9 w-9 rounded-[10px]" : "h-10 w-auto";

  const content = (
    <img
      src={src}
      alt={alt}
      className={`${dims} object-contain select-none`}
    />
  );

  if (!href) {
    return <span className={`inline-flex items-center ${className}`}>{content}</span>;
  }

  return (
    <Link
      href={href}
      className={`inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-lg ${className}`}
    >
      {content}
    </Link>
  );
}