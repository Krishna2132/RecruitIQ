import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Download, ExternalLink, Play, RotateCcw, Search, Sparkles, X, XCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { apiFetch, DiscoveryStatistics, JobListItem } from "@/lib/api";

export const DiscoveryStudioPage: React.FC = () => {
  const [provider, setProvider] = useState("browser");
  const [targetRole, setTargetRole] = useState("Java Developer");
  const [rawImport, setRawImport] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [selectedJobId, setSelectedJobId] = useState<number | null>(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { data: stats } = useQuery({
    queryKey: ["discovery-statistics"],
    queryFn: () => apiFetch<DiscoveryStatistics>("/discovery/statistics"),
  });

  const { data: jobsData, isLoading } = useQuery({
    queryKey: ["jobs", statusFilter],
    queryFn: () =>
      apiFetch<{ items: JobListItem[] }>(
        `/jobs${statusFilter ? `?qualification_status=${statusFilter}` : ""}`,
      ),
  });

  const { data: jobDetail } = useQuery({
    queryKey: ["job-detail", selectedJobId],
    queryFn: () => apiFetch<any>(`/jobs/${selectedJobId}`),
    enabled: selectedJobId !== null,
  });

  const runSearch = useMutation({
    mutationFn: () =>
      apiFetch<any>("/discovery/search", {
        method: "POST",
        body: JSON.stringify({
          provider,
          target_role: targetRole,
          keywords: [targetRole, "C2C"].filter(Boolean),
          raw_content: provider === "csv" || provider === "json" ? rawImport : undefined,
        }),
      }),
    onSuccess: (res) => {
      if (res.status === "FAILED") {
        toast.error(res.error_message || "Discovery failed.");
      } else {
        toast.success(
          `Discovery ${res.status}: ${res.total_qualified} qualified, ${res.total_rejected} rejected.`,
        );
      }
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
      queryClient.invalidateQueries({ queryKey: ["discovery-statistics"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <div className="space-y-7 w-full">
      {/* Hero Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[var(--border-subtle)]">
        <div>
          <h1 className="text-[32px] md:text-[36px] font-bold tracking-tight leading-tight">
            Discovery Studio
          </h1>
          <p className="text-[17px] text-[var(--text-secondary)] mt-1.5">
            Configure target roles, execute authorized discovery, and inspect explainable C2C
            qualification rules.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => {
              setTargetRole("Java Developer");
              setProvider("demo");
              setStatusFilter("");
              setSearchQuery("");
            }}
            className="inline-flex items-center gap-2 px-4 h-[50px] rounded-lg text-[16px] font-medium border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-teal)]"
          >
            <RotateCcw size={16} />
            Reset
          </button>
          <a
            href={`${import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api/v1"}/analytics/export`}
            className="inline-flex items-center gap-2 px-4 h-[50px] rounded-lg text-[16px] font-medium border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-teal)]"
          >
            <Download size={16} />
            Export CSV
          </a>
          <button
            onClick={() => runSearch.mutate()}
            disabled={runSearch.isPending}
            className="inline-flex items-center gap-2 px-6 h-[50px] rounded-lg text-[16px] font-semibold bg-[var(--accent-teal)] text-[#090B10] hover:opacity-90 disabled:opacity-50"
          >
            <Play size={18} />
            {runSearch.isPending ? "Executing Discovery..." : "Execute Discovery"}
          </button>
        </div>
      </div>

      {/* Search Configuration Panel */}
      <div className="p-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="block text-[13px] font-medium text-[var(--text-secondary)] mb-1.5">
            Target Role
          </label>
          <input
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg text-[15px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] outline-none focus:border-[var(--accent-teal)]"
          />
        </div>
        <div>
          <label className="block text-[13px] font-medium text-[var(--text-secondary)] mb-1.5">
            Discovery Provider
          </label>
          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg text-[15px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] outline-none focus:border-[var(--accent-teal)]"
          >
            <option value="browser">Browser Discovery (Visible Playwright)</option>
            <option value="csv">CSV Import (User-Supplied)</option>
            <option value="json">JSON Import (User-Supplied)</option>
            <option value="linkedin">LinkedIn (Manual Browser / Restricted API)</option>
          </select>
        </div>
        <div>
          <label className="block text-[13px] font-medium text-[var(--text-secondary)] mb-1.5">
            Location & Engagement
          </label>
          <div className="px-3.5 py-2.5 rounded-lg text-[15px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
            United States · C2C
          </div>
        </div>
        <div>
          <label className="block text-[13px] font-medium text-[var(--text-secondary)] mb-1.5">
            Publication Window
          </label>
          <div className="px-3.5 py-2.5 rounded-lg text-[15px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
            Last 24 Hours (UTC)
          </div>
        </div>
      </div>

      {/* User-Assisted LinkedIn & Import Panel */}
      {(provider === "linkedin" || provider === "csv" || provider === "json") && (
        <div className="p-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-[18px] font-semibold">
                {provider === "linkedin"
                  ? "User-Assisted LinkedIn Browser Workflow"
                  : `Paste Permitted ${provider.toUpperCase()} Job Data`}
              </h2>
              <p className="text-[15px] text-[var(--text-secondary)]">
                {provider === "linkedin"
                  ? "Open LinkedIn in a visible browser tab, log in manually, and import permitted posts via CSV/JSON."
                  : "Records are normalized, deduplicated, and evaluated by the C2C qualification engine."}
              </p>
            </div>
            <a
              href={`https://www.linkedin.com/search/results/content/?keywords=${encodeURIComponent(`${targetRole} C2C`.trim())}&datePosted=%22past-24h%22&sortBy=%22date_posted%22`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 h-[44px] rounded-lg text-[15px] font-semibold border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent-teal)] shrink-0"
            >
              <ExternalLink size={16} />
              Open LinkedIn Search
            </a>
          </div>
          {(provider === "csv" || provider === "json") && (
            <textarea
              rows={4}
              value={rawImport}
              onChange={(e) => setRawImport(e.target.value)}
              placeholder={
                provider === "csv"
                  ? "title,description,location,country,recruiter_business_email\nJava Developer,C2C role in Dallas TX,Dallas TX,US,recruiter@example.com"
                  : '[{"title": "Java Developer", "description": "C2C role in Dallas TX", "country": "US"}]'
              }
              className="w-full p-3.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[15px] font-mono-tech"
            />
          )}
        </div>
      )}

      {/* Discovery KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="text-[13px] text-[var(--text-secondary)]">Discovered</div>
          <div className="text-[28px] font-mono-tech font-semibold mt-1">
            {stats?.total_discovered ?? 0}
          </div>
        </div>
        <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="text-[13px] text-[var(--text-secondary)]">Qualified C2C</div>
          <div className="text-[28px] font-mono-tech font-semibold text-[var(--status-success)] mt-1">
            {stats?.total_qualified ?? 0}
          </div>
        </div>
        <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="text-[13px] text-[var(--text-secondary)]">Needs Review</div>
          <div className="text-[28px] font-mono-tech font-semibold text-[var(--status-warning)] mt-1">
            {stats?.total_review_required ?? 0}
          </div>
        </div>
        <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="text-[13px] text-[var(--text-secondary)]">Rejected</div>
          <div className="text-[28px] font-mono-tech font-semibold text-[var(--status-error)] mt-1">
            {stats?.total_rejected ?? 0}
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-3">
        {[
          { label: "All Opportunities", value: "" },
          { label: "Qualified", value: "QUALIFIED" },
          { label: "Needs Review", value: "REVIEW_REQUIRED" },
          { label: "Rejected", value: "REJECTED" },
        ].map((tab) => (
          <button
            key={tab.label}
            onClick={() => setStatusFilter(tab.value)}
            className={`px-4 py-2 rounded-lg text-[14px] font-medium transition-colors ${
              statusFilter === tab.value
                ? "bg-[var(--bg-elevated)] text-[var(--accent-teal)] border border-[var(--border-subtle)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Results Table or Purposeful Empty State */}
      {isLoading ? (
        <div className="p-12 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-center text-[15px] text-[var(--text-secondary)]">
          Loading opportunities...
        </div>
      ) : !jobsData?.items?.length ? (
        <div className="p-14 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-center flex flex-col items-center">
          <div className="w-12 h-12 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center mb-4">
            <Search size={22} className="text-[var(--accent-teal)]" />
          </div>
          <h3 className="text-[20px] font-semibold">Discover your next C2C opportunity</h3>
          <p className="text-[15px] text-[var(--text-secondary)] max-w-lg mt-2">
            Configure your target role above and execute a discovery search to retrieve, normalize,
            and qualify US-based C2C opportunities.
          </p>
          <button
            onClick={() => runSearch.mutate()}
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-[15px] font-medium bg-[var(--accent-teal)] text-[#090B10] hover:opacity-90"
          >
            <Play size={16} />
            Execute Discovery
          </button>
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-b border-[var(--border-subtle)] text-[15px]">
              <tr>
                <th className="px-5 py-4 font-semibold">Job Title</th>
                <th className="px-5 py-4 font-semibold">Location</th>
                <th className="px-5 py-4 font-semibold">Engagement</th>
                <th className="px-5 py-4 font-semibold">Status</th>
                <th className="px-5 py-4 font-semibold">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-[16px]">
              {jobsData.items
                .filter(
                  (j) =>
                    !searchQuery ||
                    j.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    (j.location || "").toLowerCase().includes(searchQuery.toLowerCase()),
                )
                .map((job, idx) => (
                <tr
                  key={`${job.id}-${idx}`}
                  onClick={() => setSelectedJobId(job.id)}
                  className="hover:bg-[var(--bg-elevated)]/60 cursor-pointer transition-colors"
                >
                  <td className="px-5 py-4 font-medium">
                    <div className="flex items-center gap-2.5">
                      <span>{job.title}</span>
                      {job.is_demo && (
                        <span className="text-[12px] font-mono-tech px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--accent-violet)] border border-[var(--border-subtle)]">
                          DEMO
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-4 text-[var(--text-secondary)]">
                    {job.location || job.country || "—"}
                  </td>
                  <td className="px-5 py-4 font-mono-tech">{job.engagement_type || "—"}</td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-md text-[13px] font-medium ${
                        job.qualification_status === "QUALIFIED"
                          ? "text-[var(--status-success)] bg-[var(--status-success)]/10"
                          : job.qualification_status === "REJECTED"
                            ? "text-[var(--status-error)] bg-[var(--status-error)]/10"
                            : "text-[var(--status-warning)] bg-[var(--status-warning)]/10"
                      }`}
                    >
                      {job.qualification_status}
                    </span>
                  </td>
                  <td className="px-5 py-4 font-mono-tech font-semibold">
                    {job.relevance_score}/100
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Explainable Qualification Inspector Drawer */}
      {selectedJobId !== null && jobDetail && (
        <div className="fixed inset-y-0 right-0 w-full max-w-lg bg-[var(--bg-surface)] border-l border-[var(--border-subtle)] shadow-2xl p-6 overflow-y-auto z-40">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
            <div>
              <h2 className="text-[20px] font-semibold">{jobDetail.title}</h2>
              <p className="text-[14px] text-[var(--text-secondary)] mt-1">
                {jobDetail.company_name} · {jobDetail.location}
              </p>
            </div>
            <button
              onClick={() => setSelectedJobId(null)}
              className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)]"
            >
              <X size={20} />
            </button>
          </div>

          {jobDetail.qualification && (
            <div className="mt-5 space-y-5">
              <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-between">
                <div>
                  <div className="text-[13px] text-[var(--text-secondary)]">Qualification</div>
                  <div className="text-[18px] font-semibold mt-0.5">
                    {jobDetail.qualification.status}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[13px] text-[var(--text-secondary)]">Relevance Score</div>
                  <div className="text-[24px] font-mono-tech font-bold text-[var(--accent-teal)]">
                    {jobDetail.qualification.relevance_score}/100
                  </div>
                </div>
              </div>

              <button
                onClick={() => navigate("/matching")}
                className="w-full inline-flex items-center justify-center gap-2 h-[48px] rounded-lg text-[16px] font-semibold bg-[var(--accent-teal)] text-[#090B10] hover:opacity-90"
              >
                <Sparkles size={18} />
                Find Matching Candidates
              </button>

              <div>
                <h3 className="text-[13px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-3">
                  Rule Breakdown
                </h3>
                <div className="space-y-2.5">
                  {jobDetail.qualification.rule_results?.map((rule: any) => (
                    <div
                      key={rule.rule_id}
                      className="p-3.5 rounded-lg border border-[var(--border-subtle)] text-[14px] flex items-start gap-3"
                    >
                      {rule.passed === true ? (
                        <CheckCircle2
                          size={18}
                          className="text-[var(--status-success)] shrink-0 mt-0.5"
                        />
                      ) : rule.passed === false ? (
                        <XCircle
                          size={18}
                          className="text-[var(--status-error)] shrink-0 mt-0.5"
                        />
                      ) : (
                        <AlertTriangle
                          size={18}
                          className="text-[var(--status-warning)] shrink-0 mt-0.5"
                        />
                      )}
                      <div>
                        <div className="font-mono-tech font-medium">{rule.rule_id}</div>
                        <div className="text-[var(--text-secondary)] mt-1">{rule.explanation}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
