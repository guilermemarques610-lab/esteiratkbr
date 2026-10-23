import badges from "@/assets/reference-official-badges.png.asset.json";

export function OfficialTags() {
  return <img src={badges.url} alt="Oficial · Torcer" width={88} height={16} className="mr-1 inline-block h-4 w-[88px] shrink-0 align-middle" />;
}