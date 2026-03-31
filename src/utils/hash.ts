import crypto from "node:crypto";
import fs from "node:fs/promises";

export function sha256Text(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export async function sha256File(filePath: string): Promise<string> {
  const contents = await fs.readFile(filePath);
  return crypto.createHash("sha256").update(contents).digest("hex");
}
