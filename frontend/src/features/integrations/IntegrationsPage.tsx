import React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, ExternalLink, Plug, ShieldCheck, Unplug } from "lucide-react";
import { toast } from "sonner";
import { apiFetch, IntegrationInfo } from "@/lib/api";

export const IntegrationsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["connections"],
    queryFn: () => apiFetch<{ integrations: IntegrationInfo[] }>("/connections"),
  });

  const { data: browserAuth } = useQuery({
    queryKey: ["linkedin-browser-status"],
    queryFn: () =>
      apiFetch<{
        authenticated: boolean;
        auth_status: string;
        discovery_authorized: boolean;
        discovery_status: string;
        in_progress: boolean;
        remaining_seconds: number;
        message: string;
      }>("/connections/linkedin/browser/status"),
    refetchInterval: (query) => (query.state.data?.in_progress ? 2000 : false),
  });

  const connectLinkedInBrowser = useMutation({
    mutationFn: () =>
      apiFetch("/connections/linkedin/browser/connect", { method: "POST" }),
    onSuccess: () => {
      toast.info("Visible Chromium launched. Complete LinkedIn login within 5 minutes.");
      queryClient.invalidateQueries({ queryKey: ["linkedin-browser-status"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const cancelLinkedInBrowser = useMutation({
    mutationFn: () =>
      apiFetch("/connections/linkedin/browser/cancel", { method: "POST" }),
    onSuccess: () => {
      toast.info("LinkedIn browser authentication cancelled.");
      queryClient.invalidateQueries({ queryKey: ["linkedin-browser-status"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const disconnectLinkedInBrowser = useMutation({
    mutationFn: () =>
      apiFetch("/connections/linkedin/browser/disconnect", { method: "POST" }),
    onSuccess: () => {
      toast.success("LinkedIn browser session disconnected.");
      queryClient.invalidateQueries({ queryKey: ["linkedin-browser-status"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const connectLinkedIn = useMutation({
    mutationFn: () => apiFetch<{ authorization_url: string }>("/connections/linkedin/authorize"),
    onSuccess: (res) => {
      window.open(res.authorization_url, "_blank", "noopener,noreferrer");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const disconnectLinkedIn = useMutation({
    mutationFn: () =>
      apiFetch<{ disconnected: boolean }>("/connections/linkedin/disconnect", {
        method: "POST",
      }),
    onSuccess: () => {
      toast.success("LinkedIn session disconnected.");
      queryClient.invalidateQueries({ queryKey: ["connections"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const verifyGemini = useMutation({
    mutationFn: () =>
      apiFetch<{ status: string; message: string }>("/connections/gemini/verify", {
        method: "POST",
      }),
    onSuccess: (res) => {
      if (res.status === "CONNECTED") toast.success(res.message);
      else toast.info(`${res.status}: ${res.message}`);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const verifyGmail = useMutation({
    mutationFn: () =>
      apiFetch<{ status: string; message: string }>("/connections/gmail/verify", {
        method: "POST",
      }),
    onSuccess: (res) => {
      if (res.status === "CONNECTED") toast.success(res.message);
      else toast.info(`${res.status}: ${res.message}`);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const verifyImap = useMutation({
    mutationFn: () =>
      apiFetch<{ status: string; message: string }>("/connections/imap/verify", {
        method: "POST",
      }),
    onSuccess: (res) => {
      if (res.status === "CONNECTED") toast.success(res.message);
      else toast.info(`${res.status}: ${res.message}`);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <div className="space-y-7 w-full">
      <div className="pb-5 border-b border-[var(--border-subtle)]">
        <h1 className="text-[36px] font-bold">Integrations & Providers</h1>
        <p className="text-[18px] text-[var(--text-secondary)] mt-1.5">
          Live connection statuses for LinkedIn, Gmail, Gemini, and local data providers.
        </p>
      </div>

      <div className="p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[22px] font-semibold">LinkedIn Browser Session</span>
            <span className="text-[13px] font-mono-tech font-semibold px-2.5 py-1 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
              Auth: {browserAuth?.auth_status ?? "CHECKING"}
            </span>
            <span className="text-[13px] font-mono-tech font-semibold px-2.5 py-1 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
              Discovery: {browserAuth?.discovery_status ?? "CHECKING"}
            </span>
          </div>
          <p className="text-[16px] text-[var(--text-secondary)]">
            {browserAuth?.message ?? "Checking LinkedIn browser session..."}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {browserAuth?.in_progress ? (
            <button
              onClick={() => cancelLinkedInBrowser.mutate()}
              disabled={cancelLinkedInBrowser.isPending}
              className="px-4 py-2.5 rounded-lg border border-red-500/40 text-red-400 hover:bg-red-500/10 text-[15px] font-semibold cursor-pointer"
            >
              Cancel ({browserAuth.remaining_seconds}s)
            </button>
          ) : browserAuth?.authenticated ? (
            <button
              onClick={() => disconnectLinkedInBrowser.mutate()}
              disabled={disconnectLinkedInBrowser.isPending}
              className="px-4 py-2.5 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] text-[15px] font-semibold cursor-pointer"
            >
              Disconnect Browser
            </button>
          ) : (
            <button
              onClick={() => connectLinkedInBrowser.mutate()}
              disabled={connectLinkedInBrowser.isPending}
              className="px-5 py-2.5 rounded-lg bg-[var(--accent-teal)] text-black font-semibold text-[15px] hover:opacity-90 cursor-pointer"
            >
              Connect LinkedIn Browser
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="text-[17px] text-[var(--text-secondary)]">
          Checking integration statuses...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {data?.integrations.map((item) => (
            <div
              key={item.provider}
              className="p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Plug size={22} className="text-[var(--accent-teal)]" />
                    <span className="text-[22px] font-semibold capitalize">{item.provider}</span>
                  </div>
                  <span className="text-[14px] font-mono-tech font-semibold px-2.5 py-1 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                    {item.status.toUpperCase()}
                  </span>
                </div>
                <p className="text-[17px] text-[var(--text-secondary)] mt-4">{item.message}</p>
              </div>

              {item.restrictions.length > 0 && (
                <div className="mt-5 pt-4 border-t border-[var(--border-subtle)] flex items-start gap-2 text-[15px] text-[var(--status-warning)]">
                  <AlertCircle size={18} className="shrink-0 mt-0.5" />
                  <span>{item.restrictions[0]}</span>
                </div>
              )}
              {item.restrictions.length === 0 && item.capabilities.length > 0 && (
                <div className="mt-5 pt-4 border-t border-[var(--border-subtle)] flex items-center gap-2 text-[15px] text-[var(--status-success)]">
                  <ShieldCheck size={18} />
                  <span>Capabilities: {item.capabilities.join(", ")}</span>
                </div>
              )}

              {item.provider === "linkedin" && (
                <div className="mt-4 pt-4 border-t border-[var(--border-subtle)] flex items-center gap-3">
                  <button
                    onClick={() => connectLinkedIn.mutate()}
                    disabled={connectLinkedIn.isPending}
                    className="inline-flex items-center gap-2 px-4 h-[44px] rounded-lg text-[15px] font-semibold bg-[var(--accent-teal)] text-[#090B10] hover:opacity-90 disabled:opacity-50"
                  >
                    <ExternalLink size={16} />
                    Connect LinkedIn
                  </button>
                  <button
                    onClick={() => disconnectLinkedIn.mutate()}
                    disabled={disconnectLinkedIn.isPending}
                    className="inline-flex items-center gap-2 px-4 h-[44px] rounded-lg text-[15px] font-medium border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--status-error)]"
                  >
                    <Unplug size={16} />
                    Disconnect
                  </button>
                </div>
              )}

              {item.provider === "gmail" && (
                <div className="mt-4 pt-4 border-t border-[var(--border-subtle)] flex flex-wrap gap-2">
                  <button
                    onClick={() => verifyGmail.mutate()}
                    disabled={verifyGmail.isPending}
                    className="inline-flex items-center gap-2 px-4 h-[44px] rounded-lg text-[15px] font-semibold bg-[var(--accent-teal)] text-[#090B10] hover:opacity-90 disabled:opacity-50"
                  >
                    <ShieldCheck size={16} />
                    {verifyGmail.isPending ? "Verifying..." : "Verify SMTP"}
                  </button>
                  <button
                    onClick={() => verifyImap.mutate()}
                    disabled={verifyImap.isPending}
                    className="inline-flex items-center gap-2 px-4 h-[44px] rounded-lg text-[15px] font-semibold border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent-teal)] disabled:opacity-50"
                  >
                    <ShieldCheck size={16} />
                    {verifyImap.isPending ? "Verifying..." : "Verify IMAP"}
                  </button>
                </div>
              )}

              {item.provider === "gemini" && (
                <div className="mt-4 pt-4 border-t border-[var(--border-subtle)]">
                  <button
                    onClick={() => verifyGemini.mutate()}
                    disabled={verifyGemini.isPending}
                    className="inline-flex items-center gap-2 px-4 h-[44px] rounded-lg text-[15px] font-semibold bg-[var(--accent-violet)] text-[#090B10] hover:opacity-90 disabled:opacity-50"
                  >
                    <ShieldCheck size={16} />
                    {verifyGemini.isPending ? "Verifying..." : "Verify Gemini"}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
