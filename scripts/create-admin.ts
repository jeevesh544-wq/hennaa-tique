/* Creates (or resets the password of) an admin account.
 *
 *   npm run admin:create -- --email owner@hennaatique.com --name "Store Owner" --role OWNER
 *
 * You will be prompted for the password (it is never passed on the command line or stored in plain text).
 * Roles: OWNER (everything), MANAGER (catalogue, orders, customers, content), STAFF (orders & stock).
 */
// Load .env when present (hosting platforms inject variables directly).
try { (process as unknown as { loadEnvFile?: (p?: string) => void }).loadEnvFile?.(".env"); } catch {}

import { PrismaClient, AdminRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import readline from "node:readline";

const prisma = new PrismaClient();

function arg(name: string) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

function askHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const write = (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput;
    (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput = (s: string) => {
      if (s.includes(question)) write.call(rl, s);
      else write.call(rl, "*");
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

async function main() {
  const email = arg("email")?.toLowerCase();
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("Pass a valid --email");
  const name = arg("name") ?? "Administrator";
  const username = (arg("username") ?? email.split("@")[0]).toLowerCase();
  const role = (arg("role") ?? "OWNER").toUpperCase() as AdminRole;
  if (!Object.values(AdminRole).includes(role)) throw new Error(`--role must be one of ${Object.values(AdminRole).join(", ")}`);

  const password = process.env.ADMIN_PASSWORD ?? (await askHidden("Admin password (min 12 chars): "));
  if (password.length < 12) throw new Error("Password must be at least 12 characters.");
  if (!process.env.ADMIN_PASSWORD) {
    const confirm = await askHidden("Confirm password: ");
    if (confirm !== password) throw new Error("Passwords do not match.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const admin = await prisma.admin.upsert({
    where: { email },
    update: { passwordHash, name, role, isActive: true },
    create: { email, username, name, role, passwordHash },
  });
  console.log(`✔ Admin ${admin.email} (${admin.role}) is ready. Sign in at /admin/login`);
}

main()
  .catch((e) => {
    console.error("✖", e.message);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
