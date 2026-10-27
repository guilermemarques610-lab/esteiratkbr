import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertCatalogAdmin } from "./catalog-access";

export const authorizeCatalog = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("has_role", {
      _user_id: context.userId, _role: "admin",
    });
    assertCatalogAdmin(data, error);
    return { authorized: true };
  });