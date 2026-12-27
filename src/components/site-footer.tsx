import { Link } from "react-router";

export function SiteFooter() {
  // Pages are pre-built, so this is the year of the last build.
  const year = new Date().getUTCFullYear();

  return (
    <footer className="recedes border-border text-subtext mt-8 border-t py-6 text-sm">
      <div className="mx-auto flex w-[min(1120px,calc(100%-2rem))] flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
        <p className="m-0 inline-flex shrink-0 flex-wrap items-center gap-1.5">
          <span>Made with</span>
          <svg
            className="text-red h-4 w-4"
            viewBox="0 0 24 24"
            fill="currentColor"
            role="img"
            aria-label="love"
          >
            <path d="M12 21.35 10.55 20C5.4 15.36 2 12.28 2 8.5A5.45 5.45 0 0 1 7.5 3 6 6 0 0 1 12 5.09 6 6 0 0 1 16.5 3 5.45 5.45 0 0 1 22 8.5c0 3.78-3.4 6.86-8.55 11.51Z" />
          </svg>
          <span>by</span>
          <a
            className="footer-author text-blue inline-flex items-center gap-1 font-bold"
            href="https://ayydany.com"
          >
            ayydany
            <span className="footer-wave inline-block" aria-hidden="true">
              👋
            </span>
          </a>
        </p>
        <p className="m-0 max-w-xl text-xs leading-5 sm:text-right">
          © {year} Umbra. All rights reserved.{" "}
          <Link
            className="text-subtext hover:text-text underline"
            to="/credits"
          >
            Sound credits
          </Link>
          .
        </p>
      </div>
    </footer>
  );
}
