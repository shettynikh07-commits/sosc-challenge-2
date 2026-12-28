import Link from "next/link";
import { Icon } from "./Icon";

export function Logo({ compact = false }) {
  return (
    <Link href="/" className="logo" aria-label="OpenStart home">
      <span className="logo-mark" aria-hidden="true">
        <Icon name="sparkle" size={19} />
      </span>
      {!compact && (
        <span className="logo-word">
          open<span className="logo-word-accent">start</span>
        </span>
      )}
    </Link>
  );
}
