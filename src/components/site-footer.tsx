import { Link } from "react-router";

export function SiteFooter() {
  return (
    <footer className="border-border text-subtext border-t py-8 text-sm">
      <div className="mx-auto flex w-[min(1120px,calc(100%-2rem))] items-center justify-between gap-6">
        <Link className="text-subtext hover:text-text" to="/credits">
          Credits
        </Link>
        <p
          className="m-0 inline-flex items-center gap-1.5 text-right"
          aria-label="Made with love by ayydany"
        >
          <span>Made with</span>
          <svg
            className="text-red h-4 w-4"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M12 21.35 10.55 20C5.4 15.36 2 12.28 2 8.5A5.45 5.45 0 0 1 7.5 3 6 6 0 0 1 12 5.09 6 6 0 0 1 16.5 3 5.45 5.45 0 0 1 22 8.5c0 3.78-3.4 6.86-8.55 11.51Z" />
          </svg>
          <span>by ayydany</span>
        </p>
      </div>
    </footer>
  );
}
