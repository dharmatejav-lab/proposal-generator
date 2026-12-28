import Image from "next/image";
import Link from "next/link";
import { ThemeToggle } from "./ThemeToggle";

export function Nav({ href, label, help }: { href: string; label: string; help?: boolean }) {
  return (
    <nav className="flex items-center justify-between gap-3 border-b border-line pb-4">
      <Link href="/" className="space-y-1">
        <Image src="/brand/logo-light.png" alt="Dharma Labs" width={157} height={32} className="logo-light" priority />
        <Image src="/brand/logo-dark.png" alt="Dharma Labs" width={157} height={32} className="logo-dark" priority />
        <span className="label block text-[0.65rem]">Proposal Generator</span>
      </Link>
      <div className="flex items-center gap-2">
        {help && (
          <Link href="/help" className="btn-quiet flex items-center">
            <span className="sm:hidden">Help</span>
            <span className="hidden sm:inline">How to use</span>
          </Link>
        )}
        <Link href={href} className="btn-quiet flex items-center">{label}</Link>
        <ThemeToggle />
      </div>
    </nav>
  );
}
