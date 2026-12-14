import "server-only";
import { cache } from "react";
import { systemClient, configured, requireAdmin } from "./server";
import { type ConfigKey, validateConfiguration } from "./management-model";
export const readConfiguration = cache(
  async (key: ConfigKey, draft = false): Promise<unknown | null> => {
    if (!configured()) return null;
    try {
      if (draft) await requireAdmin();
      const r = await systemClient()
        .from("cms_configurations")
        .select("draft,published")
        .eq("key", key)
        .maybeSingle();
      if (r.error || !r.data) return null;
      const value = draft ? r.data.draft : r.data.published;
      if (!value) return null;
      return validateConfiguration(key, value);
    } catch {
      return null;
    }
  },
);
