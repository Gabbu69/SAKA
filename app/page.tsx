import Dashboard from "./Dashboard";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { connection } from "next/server";
export default async function Page() {
  if (process.env.SAKA_PORTFOLIO !== "1") await connection();
  const snapshot = JSON.parse(
    await readFile(path.join(process.cwd(), "data", "snapshot.json"), "utf8"),
  );
  return <Dashboard db={snapshot} />;
}
