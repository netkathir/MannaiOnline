// The admin app owns prisma/schema.prisma. The storefront generates its own client
// from a copy whose output path is local, so neither app bundles the other's files.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = path.join(root, "..", "prisma", "schema.prisma");
const target = path.join(root, "prisma", "schema.generated.prisma");

const schema = readFileSync(source, "utf8").replace(
  /output\s*=\s*"[^"]*"/,
  'output = "../generated/prisma"',
);
mkdirSync(path.dirname(target), { recursive: true });
writeFileSync(target, schema);

const result = spawnSync("npx", ["prisma", "generate", "--schema", target], {
  cwd: root,
  stdio: "inherit",
  shell: true,
});
process.exit(result.status ?? 1);
