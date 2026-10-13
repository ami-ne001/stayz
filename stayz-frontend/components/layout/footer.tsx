import Link from 'next/link';

// ── Stayz wordmark (small) ────────────────────────────────────────────────────
function FooterLogo() {
  return (
    <div className="flex items-center gap-2 mb-2">
      <svg width="26" height="26" viewBox="0 0 30 30" fill="none">
        <rect x="1" y="1" width="28" height="28" rx="5" stroke="#1E1E1E" strokeWidth="1.5" />
        <path
          d="M10 29V16C10 12.134 12.239 9 15 9C15 9 20 12.134 20 16V29"
          stroke="#E8A838"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      <span
        className="text-[1.05rem] font-black tracking-[-0.04em] text-[#1E1E1E]"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        stayz
      </span>
    </div>
  );
}

const FOOTER_LINKS = [
  {
    title: 'Explore',
    links: [
      { label: 'Apartments', href: '/search?type=APARTMENT' },
      { label: 'Houses', href: '/search?type=HOUSE' },
      { label: 'Villas', href: '/search?type=VILLA' },
      { label: 'Studios', href: '/search?type=STUDIO' },
    ],
  },
  {
    title: 'Hosting',
    links: [
      { label: 'List your space', href: '/host/new' },
      { label: 'Host dashboard', href: '/host/dashboard' },
    ],
  },
  {
    title: 'Support',
    links: [
      { label: 'Help center', href: '#' },
      { label: 'Cancellations', href: '#' },
      { label: 'Contact us', href: '#' },
    ],
  },
];

export function Footer() {
  return (
    <footer className="bg-[#FAFAF9] border-t border-[#E8E4DE] mt-auto">
      <div className="max-w-[1360px] mx-auto px-6 pt-12 pb-7">
        {/* Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 pb-9 border-b border-[#E8E4DE]">
          {/* Brand */}
          <div>
            <FooterLogo />
            <p className="text-[12px] text-[#8a8a8a] leading-relaxed mt-1">
              Curated stays for travelers<br />who care about the details.
            </p>
          </div>

          {/* Link columns */}
          {FOOTER_LINKS.map((col) => (
            <div key={col.title}>
              <p
                className="text-[10px] font-bold tracking-[0.16em] uppercase text-[#6E1E2A] mb-3.5"
                style={{ fontFamily: 'var(--font-body)' }}
              >
                {col.title}
              </p>
              <div className="flex flex-col gap-2">
                {col.links.map((link) => (
                  <Link
                    key={link.label}
                    href={link.href}
                    className="text-[12px] text-[#7a7a7a] hover:text-[#6E1E2A] transition-colors"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="pt-5 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] text-[#9a9a9a]">© 2026 Stayz, Inc.</p>
          <div className="flex gap-5">
            {['Privacy', 'Terms', 'Cookies'].map((item) => (
              <Link
                key={item}
                href="#"
                className="text-[11px] text-[#9a9a9a] hover:text-[#6E1E2A] transition-colors"
              >
                {item}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
