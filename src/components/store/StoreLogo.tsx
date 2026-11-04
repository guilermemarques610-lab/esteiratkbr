import logoAsset from "@/assets/lar-achadinhos-logo-v2.png.asset.json";

export function StoreLogo({ className = "h-14 w-14" }: { className?: string }) {
  return (
    <img src={logoAsset.url} alt="Logo Lar Achadinhos" width={256} height={256} decoding="async"
      className={`shrink-0 rounded-full object-contain ${className}`} />
  );
}
