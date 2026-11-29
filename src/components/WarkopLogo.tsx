import Link from "next/link";

interface WarkopLogoProps {
  href?: string;
  suffix?: string;
}

export function WarkopLogo({ href = "/", suffix }: WarkopLogoProps) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2.5 text-lg md:text-xl font-heading font-bold tracking-tight text-white hover:text-green-400 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-500 rounded-lg"
    >
      <span className="w-8 h-8 rounded-lg bg-green-500 flex items-center justify-center shrink-0">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-4 h-4 text-black"
          aria-hidden="true"
        >
          <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
          <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
          <line x1="6" x2="6" y1="2" y2="4" />
          <line x1="10" x2="10" y1="2" y2="4" />
          <line x1="14" x2="14" y1="2" y2="4" />
        </svg>
      </span>
      <span>
        WARKOP <span className="text-green-500">REBAHAN</span>
        {suffix ? (
          <span className="text-green-400 text-xs font-semibold ml-1.5">
            {suffix}
          </span>
        ) : null}
      </span>
    </Link>
  );
}
