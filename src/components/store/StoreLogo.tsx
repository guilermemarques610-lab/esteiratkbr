import logo from "@/assets/lar-achadinhos-logo.webp";

export function StoreLogo({ className = "h-14 w-14" }: { className?: string }) {
  return (
    <img src={logo} alt="Logo Lar Achadinhos" width={256} height={256} decoding="async"
      className={`shrink-0 rounded-full object-contain ${className}`} />
  );
}