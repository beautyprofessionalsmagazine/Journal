const icons = {
  search: (
    <svg
      className="control-icon"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M17 17L21 21"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      ></path>
      <path
        d="M3 11C3 15.4183 6.58172 19 11 19C13.213 19 15.2161 18.1015 16.6644 16.6493C18.1077 15.2022 19 13.2053 19 11C19 6.58172 15.4183 3 11 3C6.58172 3 3 6.58172 3 11Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      ></path>
    </svg>
  ),
  menu: (
    <svg
      className="control-icon"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3 5H21"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      ></path>
      <path
        d="M3 12H21"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      ></path>
      <path
        d="M3 19H21"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      ></path>
    </svg>
  ),
  section: (
    <svg
      className="hover-arrow editorial-symbol"
      viewBox="0 0 32 32"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 25C12 19 12 12 21 5C24 15 19 20 12 20M12 21C4 21 2 15 3 10C10 10 14 15 12 21M12 25L12 28" />
      <path d="M13 18L19 9M11 19L6 13" strokeWidth=".85" />
      <circle cx="25" cy="4" r="1.2" fill="var(--velvet)" stroke="none" />
    </svg>
  ),
  stories: (
    <svg
      className="hover-arrow editorial-symbol"
      viewBox="0 0 32 32"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 7C11 3 6 4 3 5V23C8 21 12 22 15 26C19 22 23 21 27 23V5C23 4 19 3 15 7V26" />
      <path
        d="M6 9Q10 8 12 11M6 13Q10 12 12 15M18 10Q22 7 24 9M18 14Q22 11 24 13"
        strokeWidth=".9"
      />
      <path d="M18 18Q21 16 24 17" stroke="var(--velvet)" />
    </svg>
  ),
  archive: (
    <svg
      className="hover-arrow editorial-symbol"
      viewBox="0 0 32 32"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 10L8 5H24L27 10V25H4ZM4 10H27M4 15H27M11 19H20M12 8H20" />
      <path d="M8 5V2H23V5" strokeWidth=".9" />
      <circle cx="15.5" cy="22" r="1" fill="var(--velvet)" stroke="none" />
    </svg>
  ),
  about: (
    <svg
      className="hover-arrow editorial-symbol"
      viewBox="0 0 32 32"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 3C21 3 25 7 25 14C25 20 21 25 15 27C9 25 5 20 5 14C5 7 9 3 15 3Z" />
      <path d="M17 7C12 6 10 10 11 13L8 16L12 17L12 20C14 22 18 21 19 18M17 7C21 9 21 13 20 15" />
      <path d="M4 25L8 21M22 5L26 1" stroke="var(--velvet)" strokeWidth=".9" />
    </svg>
  ),
  advertise: (
    <svg
      className="hover-arrow editorial-symbol"
      viewBox="0 0 32 32"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 12H11L23 6V24L11 18H4Z M11 18L13 26H8L6 18M11 12V18M26 10L29 7M26 15H30M26 20L29 23" />
      <path d="M23 6V24" stroke="var(--velvet)" />
    </svg>
  ),
};

export function MastheadIcon({ name }: { name: keyof typeof icons }) {
  return icons[name];
}
