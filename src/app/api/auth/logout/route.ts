import { endSession } from "@/lib/auth";
import { json, route } from "@/lib/http";

export const POST = route(async () => {
  await endSession("customer");
  return json({ ok: true });
});
