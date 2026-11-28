import { Star } from "lucide-react";
import type { Product } from "@/data/products";
import { christmasTreeReviewReference } from "@/lib/christmas-tree-review-reference";

/** The bars describe the imported sample, not an unverified marketplace total. */
export function ProductReviewSummary({ product }: { product: Product }) {
  return (
    <div className="pb-3" data-testid="tree-review-summary">
      <h2 className="text-[22px] font-medium leading-tight">Opiniões do produto</h2>
      <div className="mt-6 flex items-center gap-4">
        <span className="text-[46px] font-semibold leading-none text-info">{christmasTreeReviewReference.rating.toLocaleString("pt-BR")}<span className="text-base font-normal">/5</span></span>
        <div>
          <span className="flex gap-0.5 text-info" aria-label={`${christmasTreeReviewReference.rating} de 5 estrelas`}>
            {Array.from({ length: 5 }, (_, index) => <Star key={index} className="size-5 fill-current" />)}
          </span>
          <p className="mt-1 text-xs text-muted-foreground">{christmasTreeReviewReference.count.toLocaleString("pt-BR")} avaliações</p>
        </div>
      </div>
      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">Avaliações publicadas na loja de referência</p>
      <p className="mt-1 text-xs text-muted-foreground">{product.reviews.length} avaliações com fotos nesta amostra</p>
      <div className="mt-5 space-y-2">
        {[5, 4, 3, 2, 1].map((stars) => {
          const count = product.reviews.filter((review) => review.stars === stars).length;
          return <div key={stars} className="flex items-center gap-4">
            <progress aria-label={`${stars} estrelas: ${count} avaliações`} value={count} max={product.reviews.length || 1} className="h-1 w-full flex-1 overflow-hidden rounded-full border-0 bg-border [&::-webkit-progress-bar]:bg-border [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-muted-foreground [&::-moz-progress-bar]:bg-muted-foreground" />
            <span className="flex w-7 shrink-0 items-center gap-1 text-xs text-muted-foreground">{stars}<Star className="size-2.5 fill-current" /></span>
          </div>;
        })}
      </div>
    </div>
  );
}