import Link from "next/link";
import { Icon } from "./Icon";
import { Logo } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Logo />
          <p>
            A student-first way to find open-source projects that actually fit your skills, your
            interests, and your calendar.
          </p>
          <span className="footer-note">
            <Icon name="heart" size={14} /> Built for the curious, not the already-experienced.
          </span>
        </div>

        <div className="footer-col">
          <h3>Explore</h3>
          <Link href="/profile">Find my matches</Link>
          <Link href="/how-it-works">How matching works</Link>
          <Link href="/achievements">Achievements</Link>
          <Link href="/compare">Saved shelf</Link>
        </div>

        <div className="footer-col">
          <h3>Good to know</h3>
          <Link href="/how-it-works#data">Where data comes from</Link>
          <Link href="/how-it-works#privacy">Privacy &amp; saved data</Link>
          <Link href="/how-it-works#github-login">GitHub login setup</Link>
        </div>

        <div className="footer-sticker" aria-hidden="true">
          <span>no gatekeeping</span>
          <span>just good first steps</span>
        </div>
      </div>

      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} OpenStart. Built with free tools and public GitHub data.</span>
        <span>No paid APIs. No mystery algorithm.</span>
      </div>
    </footer>
  );
}
