import "server-only";
import { pricing, type GardenPricing } from "@/lib/gardenPricing";
import { readConfiguration } from "./configuration";
import { activePromotion, promotionSchema } from "./management-model";
export async function livePricing(): Promise<GardenPricing> {
  const configured = await readConfiguration("calculator");
  const value = structuredClone((configured || pricing) as GardenPricing);
  const promotion = promotionSchema.safeParse(
    await readConfiguration("promotions"),
  );
  if (promotion.success) {
    const p = promotion.data;
    value.discount.percent = activePromotion(
      { ...p, pages: [] },
      "/bg/calculator",
    )
      ? p.percent
      : 0;
  }
  return value;
}
