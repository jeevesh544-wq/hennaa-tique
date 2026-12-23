import { requireAdminPage } from "@/lib/auth";
import { salesReport } from "@/lib/reports";
import { formatMoney } from "@/lib/format";
import { AdminTitle, Panel, Stat, Table } from "@/components/admin/ui";
import { DailyChart, SplitChart } from "@/components/admin/Charts";

export const metadata = { title: "Sales reports" };

function range(sp: { from?: string; to?: string }) {
  const to = sp.to ? new Date(`${sp.to}T23:59:59`) : new Date();
  const from = sp.from ? new Date(`${sp.from}T00:00:00`) : new Date(to.getTime() - 29 * 86400000);
  from.setHours(0, 0, 0, 0);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) return range({});
  return { from, to };
}
const ymd = (d: Date) => d.toISOString().slice(0, 10);

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  await requireAdminPage("MANAGER");
  const { from, to } = range(await searchParams);
  const r = await salesReport(from, to);
  const qs = `from=${ymd(from)}&to=${ymd(to)}`;

  return (
    <div className="space-y-6">
      <AdminTitle
        title="Sales reports"
        subtitle={`${from.toLocaleDateString("en-IN")} – ${to.toLocaleDateString("en-IN")}`}
        action={
          <form className="flex flex-wrap items-end gap-2">
            <div><label className="label">From</label><input type="date" name="from" defaultValue={ymd(from)} className="input py-2" /></div>
            <div><label className="label">To</label><input type="date" name="to" defaultValue={ymd(to)} className="input py-2" /></div>
            <button className="btn-outline px-4 py-2">Apply</button>
            <a href={`/api/admin/reports/export?${qs}`} className="btn-primary px-4 py-2">Export CSV</a>
          </form>
        }
      />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Revenue" value={formatMoney(r.revenue)} tone="green" />
        <Stat label="Orders" value={r.count} />
        <Stat label="Average order" value={formatMoney(r.aov)} />
        <Stat label="Coupon discounts" value={formatMoney(r.discounts)} tone="gold" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Panel title="Daily sales"><DailyChart data={r.daily} /></Panel>
        <Panel title="Revenue by payment method">{r.methods.length ? <SplitChart data={r.methods} /> : <p className="text-sm text-charcoal-400">No sales in this period.</p>}</Panel>
      </div>
      <Panel title="Top products">
        <Table head={["Product", "Units sold", "Revenue"]}>
          {r.topProducts.map((p) => (
            <tr key={p.name}>
              <td className="px-4 py-2">{p.name}</td>
              <td className="px-4 py-2">{p.quantity}</td>
              <td className="px-4 py-2 font-medium">{formatMoney(p.revenue)}</td>
            </tr>
          ))}
          {r.topProducts.length === 0 && <tr><td colSpan={3} className="px-4 py-8 text-center text-charcoal-400">No sales in this period.</td></tr>}
        </Table>
      </Panel>
    </div>
  );
}
