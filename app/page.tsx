import Dashboard from "./Dashboard";
import { readFile } from "node:fs/promises";
import path from "node:path";
export const dynamic = "force-dynamic";
export default async function Page() {
  const snapshot = JSON.parse(
    await readFile(path.join(process.cwd(), "data", "snapshot.json"), "utf8"),
  );
  return <Dashboard db={snapshot} />;
}
