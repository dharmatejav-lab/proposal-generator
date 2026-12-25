import Image from "next/image";
import { parseBlocks, type Block } from "@/lib/markdown";

/** **bold** and [CONFIRM] inside a line. */
function inline(text: string) {
  return text.split(/(\*\*.+?\*\*|\[CONFIRM\])/g).map((part, i) => {
    if (part === "[CONFIRM]") return <mark key={i}>[CONFIRM]</mark>;
    if (part.startsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
    return part;
  });
}

function render(b: Block, i: number) {
  if (b.type === "heading")
    return b.level === 1 ? <h1 key={i}>{inline(b.text)}</h1> : <h2 key={i}>{inline(b.text)}</h2>;
  if (b.type === "para") return <p key={i}>{inline(b.text)}</p>;
  const List = b.ordered ? "ol" : "ul";
  return (
    <List key={i}>
      {b.items.map((t, j) => <li key={j}>{inline(t)}</li>)}
    </List>
  );
}

/** Hidden on screen. It is the only thing that prints. */
export function PrintDoc({ draft, business, site }: { draft: string; business: string; site: string }) {
  return (
    <article className="print-doc">
      <header>
        {business === "Dharma Labs" ? (
          <Image src="/brand/logo-light.png" alt={business} width={176} height={36} loading="eager" unoptimized />
        ) : (
          <strong>{business}</strong>
        )}
        <span>{site}</span>
      </header>
      {parseBlocks(draft).map(render)}
    </article>
  );
}
