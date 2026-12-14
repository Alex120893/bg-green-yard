import "server-only";
import { systemClient } from "./server";
export async function recordAdminEvent(
  userId: string,
  event:
    | "sign_in"
    | "sign_out"
    | "password_changed"
    | "backup_export"
    | "inquiry_csv_export"
    | "category_deleted",
  entityId = userId,
) {
  try {
    const result = await systemClient()
      .from("cms_audit_log")
      .insert({
        actor_id: userId,
        entity_table:
          event === "category_deleted" ? "cms_categories" : "administrator",
        entity_id: entityId,
        operation: "UPDATE",
        changed_fields: [event],
      });
    if (result.error) console.error("CMS audit event unavailable");
  } catch {
    console.error("CMS audit event unavailable");
  }
}
