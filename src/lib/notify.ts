import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";
import type { Order, OrderItem } from "@prisma/client";
import { formatMoney, ORDER_STATUS_LABEL } from "./format";
import { absoluteUrl, getSettings } from "./settings";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

let transporter: Transporter | null = null;
function getTransport() {
  if (!process.env.SMTP_HOST) return null;
  transporter ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  return transporter;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function layout(title: string, body: string, logoUrl: string | null) {
  return `<!doctype html><html><body style="margin:0;background:#F9E9F0;font-family:Helvetica,Arial,sans-serif;color:#2C2C2C">
  <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 12px">
  <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#FFFCFD;border-radius:16px;overflow:hidden">
    <tr><td align="center" style="padding:28px 24px 8px">${logoUrl ? `<img src="${esc(absoluteUrl(logoUrl))}" width="120" alt="Hennaa Tique" style="display:block"/>` : `<p style="font-family:Georgia,serif;color:#7A1452;font-size:26px;margin:0">Hennaa Tique</p>`}</td></tr>
    <tr><td style="padding:8px 32px 0"><h1 style="font-family:Georgia,serif;color:#7A1452;font-size:24px;margin:0 0 12px">${esc(title)}</h1></td></tr>
    <tr><td style="padding:0 32px 28px;font-size:15px;line-height:1.6">${body}</td></tr>
    <tr><td style="background:#4A1236;color:#F9E9F0;padding:16px 32px;font-size:12px" align="center">Hennaa Tique · <a href="${SITE}" style="color:#E26C9C">HennaaTique.com</a></td></tr>
  </table></td></tr></table></body></html>`;
}

export async function sendEmail(to: string, subject: string, title: string, bodyHtml: string) {
  const t = getTransport();
  if (!t) {
    console.info(`[email:not-configured] to=${to} subject="${subject}"`);
    return;
  }
  try {
    await t.sendMail({ from: process.env.MAIL_FROM ?? "Hennaa Tique <no-reply@hennaatique.com>", to, subject, html: layout(title, bodyHtml, (await getSettings()).branding.logoUrl) });
  } catch (e) {
    console.error("[email] failed:", (e as Error).message);
  }
}

export async function sendSms(to: string, message: string) {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;
  if (!sid || !token || !from) {
    console.info(`[sms:not-configured] to=${to.slice(0, 4)}… message="${message.slice(0, 40)}…"`);
    return;
  }
  const phone = to.replace(/[\s-]/g, "");
  const e164 = phone.startsWith("+") ? phone : `+91${phone.replace(/^0/, "")}`;
  try {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: "POST",
      headers: { Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ To: e164, From: from, Body: message }),
    });
    if (!res.ok) console.error("[sms] failed:", res.status, await res.text());
  } catch (e) {
    console.error("[sms] failed:", (e as Error).message);
  }
}

function itemsTable(items: OrderItem[]) {
  return `<table width="100%" cellpadding="6" style="border-collapse:collapse;font-size:14px;margin:12px 0">${items
    .map(
      (i) =>
        `<tr style="border-bottom:1px solid #F2D6E3"><td>${esc(i.name)}${i.variantName ? ` <span style="color:#6B6B6B">(${esc(i.variantName)})</span>` : ""} × ${i.quantity}</td><td align="right">${formatMoney(i.lineTotal)}</td></tr>`,
    )
    .join("")}</table>`;
}

export async function notifyOrderPlaced(order: Order & { items: OrderItem[] }) {
  const link = `${SITE}/track?order=${order.orderNumber}`;
  const payLine =
    order.paymentMethod === "COD"
      ? `Please keep <b>${formatMoney(order.total)}</b> ready to pay on delivery.`
      : `We have received your payment of <b>${formatMoney(order.total)}</b>.`;
  await sendEmail(
    order.email,
    `Order ${order.orderNumber} confirmed – Hennaa Tique`,
    "Thank you for your order!",
    `<p>Hi ${esc(order.customerName)},</p><p>Your order <b>${order.orderNumber}</b> has been confirmed. ${payLine}</p>
     ${itemsTable(order.items)}
     <p style="text-align:right">Discount: −${formatMoney(order.discount)}<br/>Delivery: ${formatMoney(order.shippingFee + order.codFee)}<br/><b>Total: ${formatMoney(order.total)}</b></p>
     <p><a href="${link}" style="background:#7A1452;color:#FFFCFD;padding:12px 22px;border-radius:999px;text-decoration:none">Track your order</a></p>`,
  );
  await sendSms(order.phone, `Hennaa Tique: your order ${order.orderNumber} (${formatMoney(order.total)}) is confirmed. Track: ${link}`);
  if (process.env.ADMIN_NOTIFY_EMAIL) {
    await sendEmail(
      process.env.ADMIN_NOTIFY_EMAIL,
      `New order ${order.orderNumber} – ${formatMoney(order.total)}`,
      "New order received",
      `<p>${esc(order.customerName)} (${esc(order.email)}) placed order <b>${order.orderNumber}</b> via ${order.paymentMethod}.</p>${itemsTable(order.items)}<p><a href="${SITE}/admin/orders/${order.id}">Open in admin</a></p>`,
    );
  }
}

export async function notifyStatusChange(order: Order, note?: string | null) {
  const label = ORDER_STATUS_LABEL[order.status] ?? order.status;
  const tracking =
    order.trackingNumber && (order.status === "SHIPPED" || order.status === "OUT_FOR_DELIVERY")
      ? `<p>Courier: <b>${esc(order.courier ?? "")}</b><br/>Tracking number: <b>${esc(order.trackingNumber)}</b>${order.trackingUrl ? `<br/><a href="${esc(order.trackingUrl)}">Track with courier</a>` : ""}</p>`
      : "";
  await sendEmail(
    order.email,
    `Order ${order.orderNumber}: ${label}`,
    `Your order is ${label.toLowerCase()}`,
    `<p>Hi ${esc(order.customerName)},</p><p>Your order <b>${order.orderNumber}</b> is now <b>${label}</b>.</p>${note ? `<p>${esc(note)}</p>` : ""}${tracking}<p><a href="${SITE}/track?order=${order.orderNumber}">View order status</a></p>`,
  );
  await sendSms(order.phone, `Hennaa Tique: order ${order.orderNumber} is now ${label}.${order.trackingNumber ? ` Tracking: ${order.trackingNumber}` : ""}`);
}

export async function notifyPasswordReset(email: string, link: string, isAdmin = false) {
  await sendEmail(
    email,
    isAdmin ? "Reset your Hennaa Tique admin password" : "Reset your Hennaa Tique password",
    "Reset your password",
    `<p>We received a request to reset your password. This link is valid for 1 hour and can be used once.</p>
     <p><a href="${link}" style="background:#7A1452;color:#FFFCFD;padding:12px 22px;border-radius:999px;text-decoration:none">Choose a new password</a></p>
     <p style="color:#6B6B6B;font-size:13px">If you did not ask for this, you can ignore this email — your password will not change.</p>`,
  );
}
