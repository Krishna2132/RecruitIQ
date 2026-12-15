import React, { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { CheckCircle2, Cpu, FileText, Play, ShieldCheck, Sparkles, XCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { apiFetch, JobListItem } from "@/lib/api";

interface CandidateOption {
  id: number;
  full_name: string;
  professional_title: string;
}

interface AlignmentResult {
  candidate_id: number;
  candidate_name: string;
  job_post_id: number;
  job_title: string;
  matched_skills: string[];
  missing_skills: string[];
  coverage_pct: number;
}

export const ResumeLabPage: React.FC = () => {
  const [candidateId, setCandidateId] = useState("");
  const [resumeId, setResumeId] = useState("");
  const [jobId, setJobId] = useState("");
  const [alignment, setAlignment] = useState<AlignmentResult | null>(null);
  const [customized, setCustomized] = useState<{
    original_summary: string;
    customized_summary: string;
    tailored_bullets: string[];
    highlighted_changes: string[];
    model: string;
  } | null>(null);
  const [approved, setApproved] = useState(false);
  const [generatedDocs, setGeneratedDocs] = useState<{
    pdf_download_url: string;
    docx_download_url: string;
  } | null>(null);

  const { data: aiStatus } = useQuery({
    queryKey: ["ai-customization-status"],
    queryFn: () =>
      apiFetch<{ status: string; message: string }>("/resumes/customizations/status"),
  });

  const { data: candidates } = useQuery({
    queryKey: ["candidates"],
    queryFn: () => apiFetch<CandidateOption[]>("/candidates"),
  });

  const { data: jobsData } = useQuery({
    queryKey: ["qualified-jobs"],
    queryFn: () =>
      apiFetch<{ items: JobListItem[] }>("/jobs?qualification_status=QUALIFIED"),
  });

  const { data: resumes } = useQuery({
    queryKey: ["candidate-resumes", candidateId],
    enabled: Boolean(candidateId),
    queryFn: () =>
      apiFetch<Array<{ id: number; original_filename: string }>>(
        `/candidates/${candidateId}/resumes`
      ),
  });

  const analyzeAlignment = useMutation({
    mutationFn: () =>
      apiFetch<AlignmentResult>("/resumes/customizations/alignment", {
        method: "POST",
        body: JSON.stringify({
          candidate_id: Number(candidateId),
          job_post_id: Number(jobId),
        }),
      }),
    onSuccess: (res) => {
      setAlignment(res);
      toast.success(`Keyword alignment calculated: ${res.coverage_pct}%`);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const customizeWithGemini = useMutation({
    mutationFn: () =>
      apiFetch<{
        original_summary: string;
        customized_summary: string;
        tailored_bullets: string[];
        highlighted_changes: string[];
        model: string;
      }>("/resumes/customizations/customize", {
        method: "POST",
        body: JSON.stringify({
          candidate_id: Number(candidateId),
          job_post_id: Number(jobId),
          resume_id: resumeId ? Number(resumeId) : null,
        }),
      }),
    onSuccess: (res) => {
      setCustomized(res);
      setApproved(false);
      setGeneratedDocs(null);
      toast.success(`Resume customized using ${res.model}`);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const generateDocs = useMutation({
    mutationFn: () =>
      apiFetch<{ pdf_download_url: string; docx_download_url: string }>(
        "/resumes/customizations/generate-documents",
        {
          method: "POST",
          body: JSON.stringify({
            candidate_id: Number(candidateId),
            job_post_id: Number(jobId),
            customized_summary: customized?.customized_summary ?? "",
            tailored_bullets: customized?.tailored_bullets ?? [],
          }),
        }
      ),
    onSuccess: (res) => {
      setGeneratedDocs(res);
      toast.success("DOCX and PDF generated and saved!");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <div className="space-y-7 w-full">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[var(--border-subtle)]">
        <div>
          <h1 className="text-[36px] font-bold flex items-center gap-3">
            <Sparkles size={28} className="text-[var(--accent-violet)]" />
            AI Resume Lab
          </h1>
          <p className="text-[18px] text-[var(--text-secondary)] mt-1.5">
            Evidence-based resume customization with deterministic integrity validation.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[14px] font-mono-tech font-semibold px-3.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--accent-violet)]">
            GEMINI: {aiStatus?.status ?? "CHECKING"}
          </span>
          {aiStatus?.status === "NOT_CONFIGURED" && (
            <Link
              to="/integrations"
              className="px-4 h-[44px] inline-flex items-center rounded-lg text-[15px] font-semibold border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent-violet)]"
            >
              Configure Gemini
            </Link>
          )}
        </div>
      </div>

      {/* Configuration Panel */}
      <div className="p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        <div>
          <label className="block text-[16px] font-medium mb-1.5">Candidate</label>
          <select
            value={candidateId}
            onChange={(e) => setCandidateId(e.target.value)}
            className="w-full h-[50px] px-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[17px]"
          >
            <option value="">-- Select candidate --</option>
            {(candidates ?? []).map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.full_name} ({c.professional_title})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[16px] font-medium mb-1.5">Target Opportunity</label>
          <select
            value={jobId}
            onChange={(e) => setJobId(e.target.value)}
            className="w-full h-[50px] px-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[17px]"
          >
            <option value="">-- Select qualified job --</option>
            {(jobsData?.items ?? []).map((j) => (
              <option key={j.id} value={String(j.id)}>
                {j.title}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap gap-3">
          <select
            value={resumeId}
            onChange={(e) => setResumeId(e.target.value)}
            className="h-[50px] px-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[16px]"
          >
            <option value="">-- Original Resume (optional) --</option>
            {(resumes ?? []).map((r) => (
              <option key={r.id} value={String(r.id)}>
                {r.original_filename}
              </option>
            ))}
          </select>
          <button
            onClick={() => analyzeAlignment.mutate()}
            disabled={!candidateId || !jobId || analyzeAlignment.isPending}
            className="inline-flex items-center justify-center gap-2 px-5 h-[50px] rounded-lg text-[16px] font-semibold bg-[var(--bg-elevated)] border border-[var(--border-subtle)] disabled:opacity-50"
          >
            <Play size={18} />
            {analyzeAlignment.isPending ? "Analyzing..." : "Analyze Alignment"}
          </button>
          <button
            onClick={() => customizeWithGemini.mutate()}
            disabled={!candidateId || !jobId || customizeWithGemini.isPending}
            className="inline-flex items-center justify-center gap-2 px-6 h-[50px] rounded-lg text-[16px] font-semibold bg-[var(--accent-violet)] text-[#090B10] disabled:opacity-50"
          >
            <Sparkles size={18} />
            {customizeWithGemini.isPending ? "Customizing..." : "Customize Resume with Gemini"}
          </button>
        </div>
      </div>

      {/* Side-by-side Document Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] min-h-[320px]">
          <div className="flex items-center justify-between pb-4 border-b border-[var(--border-subtle)]">
            <span className="text-[22px] font-semibold flex items-center gap-2">
              <FileText size={20} className="text-[var(--text-secondary)]" />
              Original Resume & Alignment
            </span>
            <span className="text-[14px] font-mono-tech text-[var(--text-muted)]">
              READ-ONLY SOURCE
            </span>
          </div>

          {alignment ? (
            <div className="mt-5 space-y-4">
              <div className="text-[44px] font-bold text-[var(--accent-teal)] leading-none">
                {alignment.coverage_pct}%
              </div>
              <div className="text-[15px] text-[var(--text-secondary)]">
                Required keyword coverage for {alignment.job_title}
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                {alignment.matched_skills.map((s) => (
                  <span
                    key={s}
                    className="inline-flex items-center gap-1 text-[14px] px-2.5 py-1 rounded bg-[var(--status-success)]/10 text-[var(--status-success)]"
                  >
                    <CheckCircle2 size={14} />
                    {s}
                  </span>
                ))}
                {alignment.missing_skills.map((s) => (
                  <span
                    key={s}
                    className="inline-flex items-center gap-1 text-[14px] px-2.5 py-1 rounded bg-[var(--status-error)]/10 text-[var(--status-error)]"
                  >
                    <XCircle size={14} />
                    Missing: {s}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-[18px] text-[var(--text-secondary)] mt-5">
              Select a candidate and target qualified job above, then click Analyze Alignment.
            </p>
          )}
        </div>

        <div className="p-6 rounded-xl border border-[var(--accent-violet)]/40 bg-[var(--bg-surface)] min-h-[320px]">
          <div className="flex items-center justify-between pb-4 border-b border-[var(--border-subtle)]">
            <span className="text-[22px] font-semibold flex items-center gap-2 text-[var(--accent-violet)]">
              <Cpu size={20} />
              Tailored Proposal
            </span>
            <span className="text-[14px] font-mono-tech font-semibold text-[var(--status-success)] flex items-center gap-1.5">
              <ShieldCheck size={16} />
              INTEGRITY GUARD ACTIVE
            </span>
          </div>
          {customized ? (
            <div className="mt-5 space-y-4">
              <div>
                <div className="text-[13px] font-mono-tech text-[var(--text-muted)] uppercase">
                  Original Summary
                </div>
                <p className="text-[15px] text-[var(--text-secondary)] mt-1">
                  {customized.original_summary}
                </p>
              </div>
              <div className="p-3.5 rounded-lg bg-[var(--accent-violet)]/10 border border-[var(--accent-violet)]/30">
                <div className="text-[13px] font-mono-tech text-[var(--accent-violet)] uppercase">
                  Gemini Tailored Summary ({customized.model})
                </div>
                <p className="text-[16px] mt-1">{customized.customized_summary}</p>
              </div>
              {customized.tailored_bullets.length > 0 && (
                <div>
                  <div className="text-[13px] font-mono-tech text-[var(--text-muted)] uppercase">
                    Tailored Experience Bullets
                  </div>
                  <ul className="list-disc pl-5 mt-1 space-y-1 text-[15px]">
                    {customized.tailored_bullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
              )}
              {customized.highlighted_changes.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {customized.highlighted_changes.map((chg, i) => (
                    <span
                      key={i}
                      className="text-[13px] px-2.5 py-1 rounded bg-[var(--status-success)]/15 text-[var(--status-success)]"
                    >
                      {chg}
                    </span>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap gap-3 pt-2">
                {!approved ? (
                  <button
                    onClick={() => {
                      setApproved(true);
                      toast.success("Customized resume approved.");
                    }}
                    className="px-4 py-2 rounded-lg bg-[var(--status-success)] text-black font-semibold text-[15px]"
                  >
                    Approve Customized Resume
                  </button>
                ) : (
                  <button
                    onClick={() => generateDocs.mutate()}
                    disabled={generateDocs.isPending}
                    className="px-4 py-2 rounded-lg bg-[var(--accent-teal)] text-black font-semibold text-[15px] disabled:opacity-50"
                  >
                    {generateDocs.isPending ? "Generating..." : "Generate DOCX & PDF"}
                  </button>
                )}
                {generatedDocs && (
                  <>
                    <a
                      href={`http://127.0.0.1:8000${generatedDocs.docx_download_url}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] font-semibold text-[15px]"
                    >
                      Download DOCX
                    </a>
                    <a
                      href={`http://127.0.0.1:8000${generatedDocs.pdf_download_url}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] font-semibold text-[15px]"
                    >
                      Download PDF
                    </a>
                  </>
                )}
              </div>
            </div>
          ) : (
            <p className="text-[18px] text-[var(--text-secondary)] mt-5">
              {aiStatus?.message ||
                "Configure GEMINI_API_KEY in backend/.env to enable AI-assisted rephrasing."}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
