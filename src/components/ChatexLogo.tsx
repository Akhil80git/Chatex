export function ChatexLogo() {
  return (
    <div className="flex items-center gap-2 select-none" aria-label="Chatex">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 40 40"
        className="h-8 w-8 shrink-0 drop-shadow-xs"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="chatexNavGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#14B8A6" />
            <stop offset="100%" stopColor="#0F766E" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="11" fill="url(#chatexNavGrad)" />
        <path
          d="M20 8.8C12.9 8.8 7.4 13.7 7.4 19.7c0 2.6 1.1 5.1 2.8 7L8.6 31.4l5.3-1.9c1.9.7 3.9 1.1 6.1 1.1 7.1 0 12.6-4.9 12.6-10.9S27.1 8.8 20 8.8z"
          fill="#FFFFFF"
        />
        <path
          d="M16 15.8l8 8M24 15.8l-8 8"
          stroke="#0F766E"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      </svg>
      <span className="font-display text-[19px] font-bold tracking-tight text-slate-900 dark:text-white">
        Chat<span className="text-teal-600 dark:text-teal-400">ex</span>
      </span>
    </div>
  );
}
