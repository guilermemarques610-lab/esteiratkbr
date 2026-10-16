<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Scope confirmation-page theme overrides to its wrapper so matching a reference never changes storefront or admin styling.
- Guard server-bundle import.meta.url before minification because Worker execution may omit it and createRequire otherwise prevents startup.
- Keep the active offer in the shared product catalog and version cart storage when switching products so previous offers cannot enter the new checkout.
- Manufacturer videos may use an explicit embedded-video URL; render manufacturer attribution and hide unavailable product reviews instead of reusing unrelated social proof.
- Keep reference-store review totals separate from product review counts so imported marketplace metrics never imply reviews collected by this storefront.
