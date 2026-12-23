import { requireAdmin } from "@/lib/auth";
import { route } from "@/lib/http";
import { salesReport } from "@/lib/reports";

export const dynamic = "force-dynamic";

const cell = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+\-@]/.test(s)) s = `'${s}`; // stop spreadsheet formula injection
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const GET = route(async (req) => {
  await requireAdmin("MANAGER");
  const url = new URL(req.url);
  const to = url.searchParams.get("to") ? new Date(`${url.searchParams.get("to")}T23:59:59`) : new Date();
  const from = url.searchParams.get("from") ? new Date(`${url.searchParams.get("from")}T00:00:00`) : new Date(to.getTime() - 29 * 86400000);
  const r = await salesReport(from, to);
  const rows = [
    ["Order", "Date", "Customer", "Email", "Country", "Status", "Payment", "Items", "Discount (INR)", "Shipping (INR)", "Total (INR)"],
    ...r.orders.map((o) => [
      o.orderNumber,
      o.createdAt.toISOString(),
      o.customerName,
      o.email,
      o.shipCountry,
      o.status,
      o.paymentMethod === "COD" ? "COD" : o.preferredMethod ?? "online",
      o.items.map((i) => `${i.name} x${i.quantity}`).join("; "),
      (o.discount / 100).toFixed(2),
      ((o.shippingFee + o.codFee) / 100).toFixed(2),
      (o.total / 100).toFixed(2),
    ]),
  ];
  const csv = rows.map((row) => row.map(cell).join(",")).join("\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="hennaatique-sales-${from.toISOString().slice(0, 10)}-to-${to.toISOString().slice(0, 10)}.csv"`,
    },
  });
});
