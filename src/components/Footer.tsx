import { useState } from 'react';
import { Zap } from 'lucide-react';

const LOGO_URL =
  'https://aitoolse.com/wp-content/uploads/2025/12/Ai-ToolsE-Official-Website-Header-Logo-Light-Theme.png';

export function Footer() {
  const [logoError, setLogoError] = useState(false);

  return (
    <footer className="border-t border-slate-200/90 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-md space-y-2">
            <a
              href="https://aitoolse.com"
              className="inline-flex items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
            >
              {!logoError ? (
                <img
                  src={LOGO_URL}
                  alt="AiToolsE"
                  referrerPolicy="no-referrer"
                  onError={() => setLogoError(true)}
                  className="h-8 w-auto object-contain"
                />
              ) : (
                <span className="inline-flex items-center gap-2 text-lg font-extrabold tracking-tight text-slate-900">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-blue-600 text-white">
                    <Zap className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>AiToolsE</span>
                </span>
              )}
            </a>
            <p className="text-sm text-slate-600">
              Practical, browser-based utility tools built for everyday clarity—fast,
              transparent, and free with no account required.
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium text-slate-600"
          >
            <a
              href="https://aitoolse.com"
              target="_blank"
              rel="noopener noreferrer"
              className="whitespace-nowrap transition-colors hover:text-violet-700"
            >
              Home
            </a>
            <a
              href="https://aitoolse.com"
              target="_blank"
              rel="noopener noreferrer"
              className="whitespace-nowrap transition-colors hover:text-violet-700"
            >
              All Tools
            </a>
            <a
              href="https://aitoolse.com/contact-us/"
              target="_blank"
              rel="noopener noreferrer"
              className="whitespace-nowrap transition-colors hover:text-violet-700"
            >
              Contact
            </a>
            <a
              href="https://aitoolse.com/privacy-policy/"
              target="_blank"
              rel="noopener noreferrer"
              className="whitespace-nowrap transition-colors hover:text-violet-700"
            >
              Privacy
            </a>
          </nav>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 AiToolsE. All rights reserved.</p>
          <p>
            Your numbers never leave your browser. Like most websites, we use
            Google Analytics and Microsoft Clarity (via Google Tag Manager) to
            count visits and improve the tool.
          </p>
        </div>
      </div>
    </footer>
  );
}
