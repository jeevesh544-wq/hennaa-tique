"use client";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";

const inr = (paise: number) => `₹${Math.round(paise / 100).toLocaleString("en-IN")}`;
const compact = (paise: number) => {
  const r = paise / 100;
  return r >= 100000 ? `₹${(r / 100000).toFixed(1)}L` : r >= 1000 ? `₹${(r / 1000).toFixed(0)}k` : `₹${r}`;
};

export function RevenueChart({ data }: { data: { month: string; revenue: number; orders: number }[] }) {
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F2D6E3" vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#6B6B6B" }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={compact} tick={{ fontSize: 11, fill: "#6B6B6B" }} axisLine={false} tickLine={false} width={56} />
          <Tooltip
            cursor={{ fill: "rgba(226,108,156,.08)" }}
            formatter={(v: number, name) => (name === "revenue" ? [inr(v), "Revenue"] : [v, "Orders"])}
            contentStyle={{ borderRadius: 12, border: "1px solid #F2D6E3" }}
          />
          <Bar dataKey="revenue" fill="#7A1452" radius={[6, 6, 0, 0]} maxBarSize={40} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DailyChart({ data }: { data: { day: string; revenue: number; orders: number }[] }) {
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F2D6E3" vertical={false} />
          <XAxis dataKey="day" tick={{ fontSize: 10, fill: "#6B6B6B" }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
          <YAxis yAxisId="r" tickFormatter={compact} tick={{ fontSize: 11, fill: "#6B6B6B" }} axisLine={false} tickLine={false} width={56} />
          <YAxis yAxisId="o" orientation="right" allowDecimals={false} tick={{ fontSize: 11, fill: "#6B6B6B" }} axisLine={false} tickLine={false} width={30} />
          <Tooltip formatter={(v: number, name) => (name === "revenue" ? [inr(v), "Revenue"] : [v, "Orders"])} contentStyle={{ borderRadius: 12, border: "1px solid #F2D6E3" }} />
          <Legend formatter={(v) => (v === "revenue" ? "Revenue" : "Orders")} />
          <Line yAxisId="r" type="monotone" dataKey="revenue" stroke="#7A1452" strokeWidth={2} dot={false} />
          <Line yAxisId="o" type="monotone" dataKey="orders" stroke="#E26C9C" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

const PIE = ["#7A1452", "#E26C9C", "#4A1236", "#B4668F", "#8A5577", "#EE9DBE"];

export function SplitChart({ data }: { data: { name: string; value: number }[] }) {
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2}>
            {data.map((_, i) => (
              <Cell key={i} fill={PIE[i % PIE.length]} />
            ))}
          </Pie>
          <Tooltip formatter={(v: number) => inr(v)} contentStyle={{ borderRadius: 12, border: "1px solid #F2D6E3" }} />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
