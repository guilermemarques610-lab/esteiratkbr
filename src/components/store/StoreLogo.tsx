import logo from "@/assets/lar-achadinhos-logo.png.asset.json";

export function StoreLogo({ className = "h-14 w-14" }: { className?: string }) {
  return (
    <img src={logo.url} alt="Logo Lar Achadinhos" width={768} height={768}
      className={`shrink-0 rounded-full object-contain ${className}`} />
  );
}