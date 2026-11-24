// Lê TUDO do produto aberto no TikTok Shop: primeiro os dados internos da página (JSON),
// depois completa pelo que está visível na tela.
function clonadorExtract() {
  const urlOf = (img) => {
    if (!img) return null;
    if (typeof img === "string") return img;
    const l = img.url_list || img.urlList || img.thumb_url_list || img.urls;
    return (Array.isArray(l) && l[0]) || img.url || img.uri_url || null;
  };
  const kNum = (t) => {
    if (t == null) return null;
    if (typeof t === "number") return t;
    const m = String(t).replace(/\s/g, "").match(/([\d.,]+)\s*([kKmM]|mil)?/);
    if (!m) return null;
    let n = Number(m[1].replace(/\.(?=\d{3}\b)/g, "").replace(",", "."));
    if (/k|mil/i.test(m[2] || "")) n *= 1000; if (/m/i.test(m[2] || "") && !/mil/i.test(m[2])) n *= 1e6;
    return Number.isFinite(n) ? Math.round(n * 10) / 10 : null;
  };

  // ---------- 1) JSON embutido ----------
  const blobs = [];
  document.querySelectorAll("script").forEach((s) => {
    const t = s.textContent || "";
    if (t.length < 200 || !/sale_prop|product_base|review|sku/i.test(t)) return;
    try { blobs.push(JSON.parse(t)); return; } catch {}
    const m = t.match(/=\s*(\{[\s\S]*\})\s*;?\s*$/);
    if (m) try { blobs.push(JSON.parse(m[1])); } catch {}
  });
  const found = {};
  const walk = (o, depth) => {
    if (!o || typeof o !== "object" || depth > 40) return;
    if (Array.isArray(o)) { o.forEach((x) => walk(x, depth + 1)); return; }
    for (const [k, v] of Object.entries(o)) {
      const key = k.toLowerCase();
      if (!found.base && key === "product_base" && v && typeof v === "object") found.base = v;
      if (!found.props && /^sale_props?$/.test(key) && Array.isArray(v) && v.length) found.props = v;
      if (!found.skus && key === "skus" && Array.isArray(v) && v.length) found.skus = v;
      if (/^(review_items|reviews|review_list|reviewlist|reviewitems|customer_reviews|comments)$/.test(key) && Array.isArray(v) && v.length && typeof v[0] === "object") found.reviewItems = [...(found.reviewItems || []), ...v];
      if (found.rating == null && /^(product_rating|overall_score|rating)$/.test(key) && typeof v === "number" && v > 0 && v <= 5) found.rating = v;
      if (found.reviewCount == null && /^(review_count|total_review_count|rating_count)$/.test(key) && (typeof v === "number" || typeof v === "string")) found.reviewCount = kNum(v);
      if (found.sold == null && /^(sold_count|sold)$/.test(key) && (typeof v === "number" || typeof v === "string")) found.sold = kNum(v);
      if (!found.shop && /^(shop_name|seller_name)$/.test(key) && typeof v === "string") found.shop = v;
      if (/^(desc_detail|product_desc|product_description)$/.test(key) && v) (found.descs = found.descs || []).push(v);
      if (!found.specs && /^(specifications|product_properties|specs)$/.test(key) && Array.isArray(v) && v.length) found.specs = v;
      walk(v, depth + 1);
    }
  };
  blobs.forEach((b) => walk(b, 0));
  const base = found.base || {};

  // título
  const title = (base.title || document.querySelector("h1")?.innerText || document.title || "").trim();

  // fotos
  let images = (base.images || []).map(urlOf).filter(Boolean);
  const domImgs = Array.from(document.querySelectorAll("img")).map((i) => i.currentSrc || i.src)
    .filter((src) => src && /byteimg\.com|tiktokcdn|ibyteimg\.com/.test(src) && !/avatar|icon|cropcenter:100:100|-avt-|crop-webp:300:300/.test(src));
  if (!images.length) images = domImgs;

  // preço (JSON → tela; aceita centavos em "R$20.95" / "R$20,95" / "R$20" + ".95")
  let price = null, original = null;
  const pr = base.price || (found.skus && found.skus[0] && found.skus[0].price) || null;
  if (pr) {
    price = kNum(pr.real_price?.price_val ?? pr.sale_price_decimal ?? pr.min_sku_price ?? pr.sale_price);
    original = kNum(pr.original_price_value ?? pr.original_price ?? pr.origin_price);
  }
  const txt = document.body.innerText;
  const prices = (txt.match(/R\$\s*\d{1,3}(?:\.\d{3})*(?:[.,]\s?\d{2})?/g) || []).slice(0, 8).map((s) => s.replace(/\.(\d{2})$/, ",$1").replace(/\s/g, ""));

  // descrição (JSON em vários formatos → seção "Descrição" na tela)
  const descTexts = (v) => {
    const out = [];
    const rec = (x, d) => {
      if (x == null || d > 12) return;
      if (typeof x === "string") {
        const t = x.trim();
        if (!t) return;
        if (/^[\[{]/.test(t)) { try { rec(JSON.parse(t), d + 1); return; } catch {} }
        if (/^https?:\/\//.test(t)) return;
        out.push(t.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").trim());
        return;
      }
      if (Array.isArray(x)) { x.forEach((y) => rec(y, d + 1)); return; }
      if (typeof x === "object") {
        if (x.type && !/text/i.test(String(x.type)) && !x.text && !x.content) return;
        ["text", "content", "desc", "value", "children", "items", "list"].forEach((k) => { if (k in x) rec(x[k], d + 1); });
      }
    };
    rec(v, 0);
    return out.filter(Boolean).join("\n");
  };
  const junk = (t) => /siga suas contas favoritas|explore novas tend[eê]ncias|crie seus pr[oó]prios v[ií]deos|follow your favorite accounts|tiktok shop|baixe o (app|aplicativo)|fa[çc]a login/i.test(t);
  let description = "";
  for (const cand of [base.desc_detail, base.description, base.product_desc, ...(found.descs || [])]) {
    const t = descTexts(cand);
    if (!junk(t) && t.length > description.length) description = t;
  }
  if (description.length < 20) {
    const heads = Array.from(document.querySelectorAll("h1,h2,h3,h4,div,span,p")).filter((el) => /^(descri[çc][ãa]o( do produto)?|description|product description|sobre (este|o) produto)$/i.test((el.innerText || "").trim()));
    for (const h of heads) {
      let box = h.parentElement, t = "";
      for (let i = 0; i < 4 && box; i++, box = box.parentElement) {
        t = (box.innerText || "").replace(h.innerText, "").replace(/\b(ver mais|ver menos|see more|show more)\b/gi, "").trim();
        if (t.length > 40) break;
      }
      if (!junk(t) && t.length > description.length) description = t.slice(0, 5000);
    }
  }
  if (description.length < 20) {
    const el = document.querySelector("[class*='description' i], [data-testid*='description' i]");
    const t = (el?.innerText || "").trim();
    if (!junk(t) && t.length > description.length) description = t;
  }

  // variações (cor, voltagem…)
  const variations = [];
  (found.props || []).forEach((p) => {
    const pname = p.prop_name || p.name || "";
    (p.sale_prop_values || p.values || []).forEach((v) => {
      const name = v.prop_value || v.value_name || v.name;
      if (name) variations.push({ name: pname ? `${pname}: ${name}` : name, image: urlOf(v.image) || urlOf(v.prop_value_image) || undefined });
    });
  });

  // avaliações
  const reviews = (found.reviewItems || []).map((r) => {
    const rv = r.review || r.review_info || r;
    const user = r.review_user || r.user || rv.user || r.user_info || r.author || {};
    const stars = Number(rv.rating ?? rv.star ?? rv.stars ?? rv.score ?? rv.review_rating);
    const photos = rv.images || rv.review_images || rv.photos || rv.media?.images || [];
    return {
      name: user.nick_name || user.nickname || user.display_name || user.name || rv.user_name || "Comprador",
      stars: stars >= 1 && stars <= 5 ? stars : undefined,
      text: rv.display_text || rv.review_text || rv.text || rv.content || rv.comment || "",
      photos: (Array.isArray(photos) ? photos : []).map(urlOf).filter(Boolean),
      date: rv.create_time || rv.created_at || rv.date || undefined,
      avatar: urlOf(user.avatar) || undefined,
    };
  }).filter((r) => typeof r.text === "string" && r.text.trim() && r.stars);
  // Only actual review cards: generic paragraphs may be descriptions or headings.
  const cards = document.querySelectorAll('[data-e2e*="review-item"], [data-testid*="review-item"], [class*="review-item" i], [class*="reviewItem"], [class*="comment-item" i]');
  cards.forEach((card) => {
    const content = card.querySelector('[data-e2e*="review-content"], [class*="review-text" i], [class*="reviewText"], [class*="comment-content" i], [class*="content" i]');
    const text = (content?.innerText || content?.textContent || "").trim();
    const starNode = card.querySelector('[aria-label*="star" i], [aria-label*="estrela" i], [data-rating]');
    const stars = Number(starNode?.getAttribute('data-rating') || (starNode?.getAttribute('aria-label') || '').match(/[1-5](?:[.,]\d)?/)?.[0]?.replace(',', '.') || card.querySelectorAll('[class*="star-full"], [class*="starFilled"], [data-filled="true"]').length);
    if (!text || !(stars >= 1 && stars <= 5)) return;
    const author = card.querySelector('[class*="user-name" i], [class*="userName"], [class*="nickname" i], [data-e2e*="review-user"]');
    const date = card.querySelector('time, [class*="review-time" i], [class*="reviewTime"], [class*="date" i]');
    reviews.push({ name: (author?.textContent || 'Comprador').trim(), stars, text,
      photos: Array.from(card.querySelectorAll('img')).filter((i) => !/avatar|user/i.test(i.className + ' ' + i.alt)).map((i) => i.currentSrc || i.src).filter(Boolean),
      date: date?.getAttribute('datetime') || date?.textContent?.trim() || undefined });
  });
  const uniqueReviews = reviews.filter((r, i, list) => list.findIndex((x) => x.name === r.name && x.text === r.text) === i).slice(0, 30);

  // nota / vendidos / total pela tela
  const rm = txt.match(/(\d[.,]\d)\s*★?\s*[·|]?\s*([\d.,]+\s*[kK]?)\s*(?:avalia|\|)/);
  const sm = txt.match(/([\d.,]+\s*(?:[kKmM]|mil)?)\s*vendid/i);
  const specs = (found.specs || []).map((s) => ({ label: s.name || s.label || s.prop_name, value: s.value || s.prop_value || (s.values || []).join(", ") })).filter((s) => s.label && s.value);

  return {
    url: location.href, title, images: [...new Set(images)],
    price: price || undefined, originalPrice: original || undefined, prices,
    description, variations, reviews: uniqueReviews,
    reviewCapture: { captured: uniqueReviews.length, warning: uniqueReviews.length ? null : 'Nenhuma avaliação carregada foi encontrada. Abra as avaliações no TikTok e clone novamente.' },
    rating: found.rating ?? (rm ? kNum(rm[1]) : undefined),
    ratingCount: found.reviewCount ?? (rm ? kNum(rm[2]) : undefined),
    soldCount: found.sold ?? (sm ? kNum(sm[1]) : undefined),
    storeName: found.shop || (txt.match(/(?:Sold by|Vendido por)\s+([^\n]+)/i)?.[1] || "").trim() || undefined,
    specs, timestamp: new Date().toISOString(),
  };
}

// Scroll to the real review section so lazy-loaded cards can render before extraction.
async function clonadorExtractComplete() {
  const originalScroll = window.scrollY;
  const target = document.querySelector('[data-e2e*="review"], [id*="review" i], [class*="review-section" i], [class*="reviewSection"], [class*="customer-review" i]');
  try {
    Array.from(document.querySelectorAll("button,span,div,a")).filter((el) => /^(ver mais|see more|show more|mais)$/i.test((el.innerText || "").trim()) && el.children.length < 3).slice(0, 5).forEach((el) => { try { el.click(); } catch {} });
    // abre o acordeão "Descrição do produto" (vem fechado no TikTok)
    Array.from(document.querySelectorAll("button,div,span,h2,h3,h4,p,[role=button]"))
      .filter((el) => /^(descri[çc][ãa]o do produto|descri[çc][ãa]o|product description)$/i.test((el.innerText || "").trim()))
      .slice(-3).forEach((el) => { const c = el.closest("button,[role=button],[aria-expanded]") || el.parentElement || el; if (c.getAttribute && c.getAttribute("aria-expanded") === "true") return; try { c.click(); } catch {} });
    await new Promise((resolve) => setTimeout(resolve, 800));
    Array.from(document.querySelectorAll("button,span,div,a")).filter((el) => /^(ver mais|see more|show more|mais)$/i.test((el.innerText || "").trim()) && el.children.length < 3).slice(0, 5).forEach((el) => { try { el.click(); } catch {} });
    await new Promise((resolve) => setTimeout(resolve, 300));
    if (target) {
      target.scrollIntoView({ block: 'center' });
      for (let i = 0; i < 5; i++) {
        await new Promise((resolve) => setTimeout(resolve, 400));
        const payload = clonadorExtract();
        if (payload.reviews.length) return payload;
      }
    }
    return clonadorExtract();
  } finally { window.scrollTo(0, originalScroll); }
}
