import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Mail, Plus, Send, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { apiFetch, JobListItem } from "@/lib/api";

interface DraftItem {
  id: number;
  job_post_id: number;
  recruiter_id: number;
  candidate_id: number;
  recipient_email: string;
  subject: string;
  body: string;
  delivery_mode: string;
  status: string;
}

export const OutreachStudioPage: React.FC = () => {
  const [selectedDraft, setSelectedDraft] = useState<DraftItem | null>(null);
  const [jobId, setJobId] = useState("");
  const [recruiterId, setRecruiterId] = useState("");
  const [candidateId, setCandidateId] = useState("");
  const [resumeId, setResumeId] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [subject, setSubject] = useState("Candidate Submission — Java Developer");
  const [body, setBody] = useState(
    "Hi,\n\nPlease find our candidate profile for your C2C Java Developer requirement.",
  );
  const [deliveryMode, setDeliveryMode] = useState("preview");

  const queryClient = useQueryClient();

  const { data: drafts } = useQuery({
    queryKey: ["outreach-drafts"],
    queryFn: () => apiFetch<DraftItem[]>("/outreach/drafts"),
  });

  const { data: jobsData } = useQuery({
    queryKey: ["qualified-jobs"],
    queryFn: () => apiFetch<{ items: JobListItem[] }>("/jobs?qualification_status=QUALIFIED"),
  });

  const { data: recruiters } = useQuery({
    queryKey: ["recruiters"],
    queryFn: () => apiFetch<any[]>("/recruiters"),
  });

  const { data: candidates } = useQuery({
    queryKey: ["candidates"],
    queryFn: () => apiFetch<any[]>("/candidates"),
  });

  const { data: resumes } = useQuery({
    queryKey: ["candidate-resumes", candidateId],
    enabled: Boolean(candidateId),
    queryFn: () =>
      apiFetch<Array<{ id: number; original_filename: string }>>(
        `/candidates/${candidateId}/resumes`
      ),
  });

  React.useEffect(() => {
    if (!jobId) return;
    const job = (jobsData?.items ?? []).find((j) => String(j.id) === jobId);
    if (!job) return;
    const recEmail = (job as any).recruiter_email as string | undefined;
    const matchedRec = (recruiters ?? []).find(
      (r) =>
        (recEmail && r.business_email && r.business_email === recEmail) ||
        (r.full_name && job.title && job.title.toLowerCase().includes(r.full_name.toLowerCase()))
    );
    if (matchedRec) {
      setRecruiterId(String(matchedRec.id));
      setRecipientEmail(matchedRec.business_email || "");
    } else if (recEmail) {
      setRecipientEmail(recEmail);
    }
    setSubject(`Candidate Submission — ${job.title}`);
  }, [jobId, jobsData, recruiters]);

  React.useEffect(() => {
    if (!resumes || resumes.length === 0) return;
    const tailoredPdf = resumes.find((r) => r.original_filename.toLowerCase().endsWith(".pdf"));
    if (tailoredPdf) setResumeId(String(tailoredPdf.id));
    else setResumeId(String(resumes[0].id));
  }, [resumes]);

  React.useEffect(() => {
    const cand = (candidates ?? []).find((c) => String(c.id) === candidateId);
    const job = (jobsData?.items ?? []).find((j) => String(j.id) === jobId);
    if (!cand || !job) return;
    setBody(
      `Hi,\n\nPlease find attached ${cand.full_name}'s tailored resume for your ${job.title} (${job.engagement_type || "C2C"}) requirement.\n\nRole: ${cand.professional_title} (${cand.years_experience} yrs exp)\n\nBest regards,\nRecruitIQ`
    );
  }, [candidateId, jobId, candidates, jobsData]);

  const createDraft = useMutation({
    mutationFn: () =>
      apiFetch<DraftItem>("/outreach/drafts", {
        method: "POST",
        body: JSON.stringify({
          job_post_id: Number(jobId),
          recruiter_id: Number(recruiterId),
          candidate_id: Number(candidateId),
          resume_id: resumeId ? Number(resumeId) : null,
          recipient_email: recipientEmail,
          subject,
          body,
          delivery_mode: deliveryMode,
        }),
      }),
    onSuccess: (draft) => {
      toast.success("Outreach draft saved.");
      setSelectedDraft(draft);
      queryClient.invalidateQueries({ queryKey: ["outreach-drafts"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const approveDraft = useMutation({
    mutationFn: (id: number) =>
      apiFetch<DraftItem>(`/outreach/drafts/${id}/approve`, { method: "POST" }),
    onSuccess: (updated) => {
      toast.success("Draft approved.");
      setSelectedDraft(updated);
      queryClient.invalidateQueries({ queryKey: ["outreach-drafts"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const sendDraft = useMutation({
    mutationFn: (id: number) =>
      apiFetch<any>(`/outreach/drafts/${id}/send`, { method: "POST" }),
    onSuccess: (res) => {
      toast.success(`Outreach ${res.delivery_status} (${res.delivery_mode} mode).`);
      queryClient.invalidateQueries({ queryKey: ["outreach-drafts"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <div className="space-y-7 w-full">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[var(--border-subtle)]">
        <div>
          <h1 className="text-[36px] font-bold">Outreach Studio</h1>
          <p className="text-[18px] text-[var(--text-secondary)] mt-1.5">
            Three-panel controlled email workspace (Preview · Test · Live).
          </p>
        </div>
        <span className="inline-flex items-center gap-2 text-[14px] font-mono-tech font-semibold px-3.5 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--status-success)]">
          <ShieldCheck size={18} />
          LIVE_EMAIL: DISABLED BY DEFAULT
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Panel: Queue */}
        <div className="p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Outreach Queue ({drafts?.length ?? 0})
            </h2>
            <button
              onClick={() => setSelectedDraft(null)}
              className="inline-flex items-center gap-1 text-[14px] font-semibold text-[var(--accent-teal)]"
            >
              <Plus size={16} />
              New
            </button>
          </div>
          {!drafts?.length ? (
            <p className="text-[17px] text-[var(--text-secondary)] py-8 text-center">
              No outreach drafts created yet.
            </p>
          ) : (
            <div className="space-y-3">
              {drafts.map((d) => (
                <div
                  key={d.id}
                  onClick={() => setSelectedDraft(d)}
                  className={`p-4 rounded-lg border cursor-pointer transition-colors ${
                    selectedDraft?.id === d.id
                      ? "border-[var(--accent-teal)] bg-[var(--bg-elevated)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60"
                  }`}
                >
                  <div className="text-[17px] font-semibold truncate">{d.subject}</div>
                  <div className="text-[15px] text-[var(--text-secondary)] mt-1">
                    {d.recipient_email}
                  </div>
                  <div className="text-[13px] font-mono-tech text-[var(--accent-teal)] mt-1">
                    {d.status} · {d.delivery_mode.toUpperCase()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Center + Right Panel: Composer & Approval */}
        <div className="lg:col-span-2 p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-5">
          {selectedDraft ? (
            <>
              <div className="flex items-center justify-between pb-4 border-b border-[var(--border-subtle)]">
                <div>
                  <h2 className="text-[22px] font-semibold">{selectedDraft.subject}</h2>
                  <p className="text-[15px] text-[var(--text-secondary)]">
                    To: {selectedDraft.recipient_email} · Mode:{" "}
                    {selectedDraft.delivery_mode.toUpperCase()}
                  </p>
                </div>
                <span className="text-[14px] font-mono-tech px-3 py-1 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                  {selectedDraft.status}
                </span>
              </div>
              <div className="p-4 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[17px] whitespace-pre-line">
                {selectedDraft.body}
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => approveDraft.mutate(selectedDraft.id)}
                  disabled={selectedDraft.status === "APPROVED" || approveDraft.isPending}
                  className="inline-flex items-center gap-2 px-5 h-[48px] rounded-lg text-[16px] font-semibold border border-[var(--border-subtle)] bg-[var(--bg-elevated)] disabled:opacity-50"
                >
                  <CheckCircle2 size={18} />
                  Approve Draft
                </button>
                <button
                  onClick={() => sendDraft.mutate(selectedDraft.id)}
                  disabled={sendDraft.isPending}
                  className="inline-flex items-center gap-2 px-6 h-[48px] rounded-lg text-[16px] font-semibold bg-[var(--accent-teal)] text-[#090B10] disabled:opacity-50"
                >
                  <Send size={18} />
                  {selectedDraft.delivery_mode === "preview" ? "Run Preview" : "Send Email"}
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 pb-3 border-b border-[var(--border-subtle)]">
                <Mail size={20} className="text-[var(--accent-teal)]" />
                <h2 className="text-[22px] font-semibold">Create Outreach Draft</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <select
                  value={jobId}
                  onChange={(e) => setJobId(e.target.value)}
                  className="h-[48px] px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[16px]"
                >
                  <option value="">-- Opportunity --</option>
                  {(jobsData?.items ?? []).map((j) => (
                    <option key={j.id} value={String(j.id)}>
                      {j.title}
                    </option>
                  ))}
                </select>
                <select
                  value={recruiterId}
                  onChange={(e) => {
                    setRecruiterId(e.target.value);
                    const rec = (recruiters ?? []).find((r) => String(r.id) === e.target.value);
                    if (rec?.business_email) setRecipientEmail(rec.business_email);
                  }}
                  className="h-[48px] px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[16px]"
                >
                  <option value="">-- Recruiter --</option>
                  {(recruiters ?? []).map((r) => (
                    <option key={r.id} value={String(r.id)}>
                      {r.full_name || r.business_email}
                    </option>
                  ))}
                </select>
                <select
                  value={candidateId}
                  onChange={(e) => setCandidateId(e.target.value)}
                  className="h-[48px] px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[16px]"
                >
                  <option value="">-- Candidate --</option>
                  {(candidates ?? []).map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.full_name}
                    </option>
                  ))}
                </select>
                <select
                  value={resumeId}
                  onChange={(e) => setResumeId(e.target.value)}
                  className="h-[48px] px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[16px]"
                >
                  <option value="">-- Resume Attachment (PDF/DOCX) --</option>
                  {(resumes ?? []).map((r) => (
                    <option key={r.id} value={String(r.id)}>
                      {r.original_filename}
                    </option>
                  ))}
                </select>
              </div>
              {resumeId && (
                <div className="text-[14px]">
                  <a
                    href={`http://127.0.0.1:8000/api/v1/resumes/${resumeId}/download`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[var(--accent-teal)] underline"
                  >
                    Preview / Download Selected Resume
                  </a>
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <input
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  placeholder="recruiter@example.com"
                  className="md:col-span-2 h-[48px] px-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[17px]"
                />
                <select
                  value={deliveryMode}
                  onChange={(e) => setDeliveryMode(e.target.value)}
                  className="h-[48px] px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[16px]"
                >
                  <option value="preview">Preview Mode</option>
                  <option value="test">Test Mode</option>
                  <option value="live">Live Mode</option>
                </select>
                <select
                  value={resumeId}
                  onChange={(e) => setResumeId(e.target.value)}
                  className="h-[48px] px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[16px]"
                >
                  <option value="">-- Resume Attachment (PDF/DOCX) --</option>
                  {(resumes ?? []).map((r) => (
                    <option key={r.id} value={String(r.id)}>
                      {r.original_filename}
                    </option>
                  ))}
                </select>
              </div>
              {resumeId && (
                <div className="text-[14px]">
                  <a
                    href={`http://127.0.0.1:8000/api/v1/resumes/${resumeId}/download`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[var(--accent-teal)] underline"
                  >
                    Preview / Download Selected Resume
                  </a>
                </div>
              )}
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full h-[48px] px-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[17px]"
              />
              <textarea
                rows={5}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="w-full p-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[17px]"
              />
              <button
                onClick={() => createDraft.mutate()}
                disabled={!jobId || !recruiterId || !candidateId || !recipientEmail}
                className="px-6 h-[48px] rounded-lg text-[17px] font-semibold bg-[var(--accent-teal)] text-[#090B10] disabled:opacity-50"
              >
                Save Outreach Draft
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
