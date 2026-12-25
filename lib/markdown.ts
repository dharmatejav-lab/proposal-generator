// Just enough Markdown for the proposals this app writes.
export type Block =
  | { type: "heading"; level: number; text: string }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "para"; text: string };

// The review footer belongs to the working draft, not to what the customer receives.
const forCustomer = (md: string) =>
  md.replace(/\r/g, "").replace(/\n*(?:---\s*\n)?\s*Draft for review\. Not sent\.\s*$/i, "");

export const stripInline = (s: string) =>
  s.replace(/\*\*(.+?)\*\*/g, "$1").replace(/(?<![\w*])\*(?!\s)(.+?)\*/g, "$1").replace(/`(.+?)`/g, "$1");

export function parseBlocks(md: string): Block[] {
  const blocks: Block[] = [];
  let joinable = false;
  for (const raw of forCustomer(md).split("\n")) {
    const line = raw.trim();
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    const item = line.match(/^(?:([-*•])|\d+[.)])\s+(.*)$/);
    const last = blocks.at(-1);
    if (!line || /^(-{3,}|\*{3,})$/.test(line)) {
      joinable = false;
      continue;
    }
    if (heading) blocks.push({ type: "heading", level: heading[1].length, text: heading[2] });
    else if (item) {
      const ordered = !item[1];
      if (joinable && last?.type === "list" && last.ordered === ordered) last.items.push(item[2]);
      else blocks.push({ type: "list", ordered, items: [item[2]] });
    } else blocks.push({ type: "para", text: line });
    joinable = true;
  }
  return blocks;
}

/** Clean text for email or WhatsApp: no #, ** or other symbols. */
export function toPlainText(md: string): string {
  return parseBlocks(md)
    .map((b) => {
      if (b.type === "list")
        return b.items.map((t, i) => `${b.ordered ? `${i + 1}.` : "•"} ${stripInline(t)}`).join("\n");
      return stripInline(b.text);
    })
    .join("\n\n");
}
