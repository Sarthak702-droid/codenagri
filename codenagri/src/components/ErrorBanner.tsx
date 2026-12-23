import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Clock,
  FolderOpen,
  Lock,
  MapPinOff,
  RefreshCw,
  WifiOff,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { GitHubApiError } from '../lib/github';
import type { GitHubErrorKind } from '../types/repo';

interface ErrorBannerProps {
  error: GitHubApiError;
  onDismiss: () => void;
  onRetry?: () => void;
}

interface ErrorPresentation {
  title: string;
  icon: LucideIcon;
  accentBorder: string;
  accentBg: string;
  iconColor: string;
  hint: string;
}

const ERROR_CONFIG: Record<GitHubErrorKind, ErrorPresentation> = {
  not_found: {
    title: '404 — Plot Not Found',
    icon: MapPinOff,
    accentBorder: 'border-red-500/30',
    accentBg: 'bg-red-500/[0.07]',
    iconColor: 'text-red-400',
    hint: 'Double-check the spelling or make sure the repository is public on GitHub.',
  },
  private_or_forbidden: {
    title: 'Gated Tech Park (Private / Restricted)',
    icon: Lock,
    accentBorder: 'border-amber-500/30',
    accentBg: 'bg-amber-500/[0.07]',
    iconColor: 'text-amber-400',
    hint: 'CodeNagri uses the unauthenticated public GitHub API, so private or restricted repos cannot be surveyed.',
  },
  rate_limit: {
    title: 'Silk Board API Jam (60 req/hr Limit)',
    icon: Clock,
    accentBorder: 'border-amber-500/35',
    accentBg: 'bg-amber-500/[0.08]',
    iconColor: 'text-amber-400',
    hint: 'GitHub caps unauthenticated requests to 60 per hour per IP. Cached repos still open instantly.',
  },
  invalid_input: {
    title: 'Check Your Repo Address',
    icon: AlertTriangle,
    accentBorder: 'border-red-500/30',
    accentBg: 'bg-red-500/[0.06]',
    iconColor: 'text-red-400',
    hint: 'Enter a valid format like facebook/react or https://github.com/vercel/next.js.',
  },
  empty_repo: {
    title: 'Empty Plot — No Source Files',
    icon: FolderOpen,
    accentBorder: 'border-zinc-500/40',
    accentBg: 'bg-white/[0.04]',
    iconColor: 'text-zinc-300',
    hint: 'This repository has no eligible text/source blobs left to map after filtering binaries.',
  },
  network: {
    title: 'Network Disconnected',
    icon: WifiOff,
    accentBorder: 'border-red-500/30',
    accentBg: 'bg-red-500/[0.07]',
    iconColor: 'text-red-400',
    hint: 'Could not reach api.github.com. Verify your internet connection and try again.',
  },
};

function formatResetTime(resetAt?: number): string | null {
  if (!resetAt || !Number.isFinite(resetAt)) return null;
  const date = new Date(resetAt);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ErrorBanner({ error, onDismiss, onRetry }: ErrorBannerProps) {
  const config = ERROR_CONFIG[error.kind] ?? ERROR_CONFIG.network;
  const Icon = config.icon;
  const resetTime = error.kind === 'rate_limit' ? formatResetTime(error.resetAt) : null;

  return (
    <motion.div
      role="alert"
      initial={{ opacity: 0, y: -8, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.99 }}
      transition={{ duration: 0.2 }}
      className={`w-full rounded-2xl backdrop-blur-md border ${config.accentBorder} ${config.accentBg} p-4 shadow-[0_8px_32px_rgba(0,0,0,0.35)]`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start gap-3">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div className="p-2 rounded-xl bg-black/30 border border-white/10 shrink-0">
            <Icon className={`w-5 h-5 ${config.iconColor}`} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold text-zinc-100">{config.title}</h3>
              {error.status ? (
                <span className="font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-zinc-300">
                  HTTP {error.status}
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-xs sm:text-sm text-zinc-300 leading-relaxed break-words">
              {error.message}
            </p>
            {resetTime ? (
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-mono text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-lg px-2.5 py-1">
                <Clock className="w-3.5 h-3.5" />
                <span>Window resets around {resetTime} (local time)</span>
              </p>
            ) : null}
            <p className="mt-1.5 text-xs text-zinc-400">{config.hint}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 sm:pl-2">
          {onRetry ? (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 px-3 py-1.5 text-xs font-medium text-zinc-100 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss error"
            className="inline-flex items-center gap-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Dismiss</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
}
