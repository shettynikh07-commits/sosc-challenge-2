"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Icon } from "./Icon";
import { Logo } from "./Logo";
import { useMissions } from "@/lib/useMissions";
import { useSaved } from "@/lib/useRepoLists";
import { scopeForUser, setScope } from "@/lib/storage";

const AUTH_MESSAGES = {
  success: "You're in! Your saved shelf is now tied to your GitHub account on this browser.",
  cancelled: "GitHub sign-in was cancelled. You're still browsing as a guest.",
  invalid: "That sign-in link expired or did not match. Please try again.",
  unconfigured: "GitHub login is not configured for this demo yet.",
  error: "GitHub sign-in did not finish. Please try again.",
};

export function SiteHeader() {
  const pathname = usePathname();
  const { count, ready } = useSaved();
  const missions = useMissions();
  const [auth, setAuth] = useState({ loading: true, configured: false, user: null });
  const [flash, setFlash] = useState("");
  const [showNote, setShowNote] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/status", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("status failed"))))
      .then((data) => {
        if (!active) return;
        const user = data.user || null;
        setAuth({ loading: false, configured: Boolean(data.configured), user });
        setScope(user ? scopeForUser(user.login) : "guest");
      })
      .catch(() => {
        if (!active) return;
        setAuth({ loading: false, configured: false, user: null });
        setScope("guest");
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get("auth");
    if (status && AUTH_MESSAGES[status]) {
      setFlash(AUTH_MESSAGES[status]);
      params.delete("auth");
      const query = params.toString();
      window.history.replaceState({}, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
    }
  }, []);

  useEffect(() => {
    setShowMenu(false);
    setShowNote(false);
  }, [pathname]);

  const handleLogout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Clear the local UI even if the network request fails.
    }
    setAuth((current) => ({ ...current, user: null }));
    setScope("guest");
    setFlash("Signed out. Your guest shelf is back.");
  }, []);

  const isActive = (href) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Logo />

        <nav className={`main-nav ${showMenu ? "is-open" : ""}`} aria-label="Main navigation">
          <Link
            href="/profile"
            className={`nav-link ${isActive("/profile") || isActive("/results") ? "is-active" : ""}`}
            onClick={() => setShowMenu(false)}
          >
            Find matches
          </Link>
          <Link
            href="/how-it-works"
            className={`nav-link ${isActive("/how-it-works") ? "is-active" : ""}`}
            onClick={() => setShowMenu(false)}
          >
            How it works
          </Link>
          <Link
            href="/achievements"
            className={`nav-link ${isActive("/achievements") ? "is-active" : ""}`}
            onClick={() => setShowMenu(false)}
          >
            Achievements
            {missions.ready && missions.stats.earnedAchievements > 0 && (
              <span className="nav-count" title={`${missions.stats.earnedAchievements} badges earned`}>
                {missions.stats.earnedAchievements}
              </span>
            )}
          </Link>
          <Link
            href="/compare"
            className={`nav-link nav-link-saved ${isActive("/compare") ? "is-active" : ""}`}
            onClick={() => setShowMenu(false)}
          >
            Saved shelf
            {ready && count > 0 && <span className="nav-count">{count}</span>}
          </Link>
        </nav>

        <div className="header-actions">
          {auth.loading ? (
            <span className="auth-skeleton" aria-label="Checking sign-in status" />
          ) : auth.user ? (
            <div className="user-chip">
              {auth.user.avatarUrl ? (
                <img
                  src={auth.user.avatarUrl}
                  alt=""
                  width="30"
                  height="30"
                  className="user-avatar"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="user-avatar user-avatar-fallback">{auth.user.login[0]?.toUpperCase()}</span>
              )}
              <span className="user-name">@{auth.user.login}</span>
              <button type="button" className="icon-button" onClick={handleLogout} aria-label="Sign out">
                <Icon name="logout" size={17} />
              </button>
            </div>
          ) : (
            <div className="auth-note-wrap">
              <button
                type="button"
                className="btn btn-small btn-ghost"
                onClick={() => {
                  if (auth.configured) {
                    window.location.href = "/api/auth/login";
                  } else {
                    setShowNote((value) => !value);
                  }
                }}
                aria-expanded={showNote}
                aria-haspopup="dialog"
              >
                <Icon name="github" size={16} />
                <span>GitHub sign in</span>
              </button>

              {showNote && (
                <div className="auth-note" role="dialog" aria-label="GitHub login setup">
                  <div className="auth-note-head">
                    <strong>Login is wired, but needs keys</strong>
                    <button
                      type="button"
                      className="icon-button icon-button-small"
                      aria-label="Close login note"
                      onClick={() => setShowNote(false)}
                    >
                      <Icon name="x" size={15} />
                    </button>
                  </div>
                  <p>
                    This demo works as a guest right now. To switch on real GitHub sign-in, add{" "}
                    <code>GITHUB_CLIENT_ID</code>, <code>GITHUB_CLIENT_SECRET</code>, and{" "}
                    <code>AUTH_SECRET</code> to <code>.env.local</code>.
                  </p>
                  <Link href="/how-it-works#github-login" className="text-link" onClick={() => setShowNote(false)}>
                    See the 4-step setup <Icon name="arrowRight" size={14} />
                  </Link>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            className="menu-toggle"
            aria-label={showMenu ? "Close menu" : "Open menu"}
            aria-expanded={showMenu}
            onClick={() => setShowMenu((value) => !value)}
          >
            <Icon name={showMenu ? "x" : "menu"} size={20} />
          </button>
        </div>
      </div>

      {flash && (
        <div className="container">
          <div className="auth-flash" role="status">
            <Icon name="sparkle" size={15} />
            <span>{flash}</span>
            <button type="button" className="icon-button icon-button-small" aria-label="Dismiss message" onClick={() => setFlash("")}>
              <Icon name="x" size={14} />
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
