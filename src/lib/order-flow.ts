import type { OrderStatus } from "@prisma/client";

export function fulfillmentSteps(
  status: OrderStatus,
  pickup: boolean,
): OrderStatus[] {
  switch (status) {
    case "PENDING_PAYMENT":
      return ["CANCELLED"];
    case "PAID":
      return ["PREPARING"];
    case "PREPARING":
      return [pickup ? "DELIVERED" : "SHIPPED"];
    case "SHIPPED":
      return ["DELIVERED"];
    default:
      return [];
  }
}
