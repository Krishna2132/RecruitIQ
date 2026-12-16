import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, Plus, Search, Sparkles, UserCheck, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";

interface CandidateItem {
  id: number;
  full_name: string;
  email: string;
  current_location: string | null;
  professional_title: string;
  years_experience: number;
  skills: string[];
  preferred_engagement: string;
  status: string;
  consent_outreach: boolean;
  is_demo: boolean;
}

export const CandidateWorkspacePage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [selected, setSelected] = useState<CandidateItem | null>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [title, setTitle] = useState("Senior Java Developer");
  const [experience, setExperience] = useState("5");
  const [skillsInput, setSkillsInput] = useState("Java, Spring Boot, Microservices, PostgreSQL");
  const [consentOutreach, setConsentOutreach] = useState(false);

  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { data: candidates, isLoading } = useQuery({
    queryKey: ["candidates"],
    queryFn: () => apiFetch<CandidateItem[]>("/candidates"),
  });

  const createCandidate = useMutation({
    mutationFn: () =>
      apiFetch<CandidateItem>("/candidates", {
        method: "POST",
        body: JSON.stringify({
          full_name: fullName,
          email,
          professional_title: title,
          years_experience: Number(experience) || 0,
          skills: skillsInput
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          preferred_engagement: "C2C",
          consent_outreach: consentOutreach,
          consent_resume_processing: consentOutreach,
          is_demo: true,
        }),
      }),
    onSuccess: () => {
      toast.success("Candidate profile created.");
      setShowAdd(false);
      setFullName("");
      setEmail("");
      setConsentOutreach(false);
      queryClient.invalidateQueries({ queryKey: ["candidates"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const { data: selectedResumes, refetch: refetchResumes } = useQuery({
    queryKey: ["candidate-resumes", selected?.id],
    enabled: Boolean(selected?.id),
    queryFn: () =>
      apiFetch<Array<{ id: number; original_filename: string; file_type: string; file_size: number; uploaded_at: string }>>(
        `/candidates/${selected!.id}/resumes`
      ),
  });

  const archiveCandidate = useMutation({
    mutationFn: (id: number) =>
      apiFetch<CandidateItem>(`/candidates/${id}/archive`, { method: "POST" }),
    onSuccess: (updated) => {
      toast.success("Candidate archived.");
      setSelected(updated);
      queryClient.invalidateQueries({ queryKey: ["candidates"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const filtered = (candidates ?? []).filter(
    (c) =>
      !searchQuery ||
      c.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.professional_title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.skills.some((s) => s.toLowerCase().includes(searchQuery.toLowerCase())),
  );

  return (
    <div className="space-y-7 w-full">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[var(--border-subtle)]">
        <div>
          <h1 className="text-[36px] font-bold flex items-center gap-3">
            <UserCheck size={28} className="text-[var(--accent-teal)]" />
            Candidate Workspace
          </h1>
          <p className="text-[18px] text-[var(--text-secondary)] mt-1.5">
            Manage candidate profiles, normalized technical skills, availability, and outreach
            consent.
          </p>
        </div>
        <button
          onClick={() => setShowAdd((s) => !s)}
          className="inline-flex items-center gap-2 px-5 h-[50px] rounded-lg text-[17px] font-semibold bg-[var(--accent-teal)] text-[#090B10] hover:opacity-90 shrink-0"
        >
          <Plus size={18} />
          Add Candidate
        </button>
      </div>

      {/* Add Candidate Form */}
      {showAdd && (
        <div className="p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-4">
          <h2 className="text-[22px] font-semibold">Register Candidate</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[16px] font-medium mb-1.5">Full Name</label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Jane Doe"
                className="w-full h-[50px] px-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[17px]"
              />
            </div>
            <div>
              <label className="block text-[16px] font-medium mb-1.5">Email Address</label>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jane.doe@example.com"
                className="w-full h-[50px] px-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[17px]"
              />
            </div>
            <div>
              <label className="block text-[16px] font-medium mb-1.5">Target Role</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-[50px] px-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[17px]"
              />
            </div>
            <div>
              <label className="block text-[16px] font-medium mb-1.5">Experience (Years)</label>
              <input
                type="number"
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                className="w-full h-[50px] px-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[17px]"
              />
            </div>
          </div>
          <div>
            <label className="block text-[16px] font-medium mb-1.5">
              Technical Skills (comma-separated)
            </label>
            <input
              value={skillsInput}
              onChange={(e) => setSkillsInput(e.target.value)}
              className="w-full h-[50px] px-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[17px]"
            />
          </div>
          <label className="flex items-center gap-3 text-[16px] cursor-pointer">
            <input
              type="checkbox"
              checked={consentOutreach}
              onChange={(e) => setConsentOutreach(e.target.checked)}
              className="w-5 h-5"
            />
            <span>Candidate grants explicit consent for resume processing and recruiter outreach.</span>
          </label>
          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={() => createCandidate.mutate()}
              disabled={createCandidate.isPending || !fullName || !email}
              className="px-6 h-[48px] rounded-lg text-[17px] font-semibold bg-[var(--accent-teal)] text-[#090B10] disabled:opacity-50"
            >
              {createCandidate.isPending ? "Saving..." : "Save Candidate"}
            </button>
            <button
              onClick={() => setShowAdd(false)}
              className="px-5 h-[48px] rounded-lg text-[17px] font-medium border border-[var(--border-subtle)]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Search */}
      <div className="relative">
        <Search
          size={20}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
        />
        <input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search candidates by name, role, or skill..."
          className="w-full h-[50px] pl-12 pr-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[17px] outline-none focus:border-[var(--accent-teal)]"
        />
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="p-12 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-center text-[17px] text-[var(--text-secondary)]">
          Loading candidates...
        </div>
      ) : !filtered.length ? (
        <div className="p-14 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-center">
          <h3 className="text-[26px] font-semibold">No candidates registered yet</h3>
          <p className="text-[18px] text-[var(--text-secondary)] mt-2">
            Click "Add Candidate" to register a candidate profile for matching and outreach.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-b border-[var(--border-subtle)] text-[16px]">
              <tr>
                <th className="px-5 py-4 font-semibold">Candidate</th>
                <th className="px-5 py-4 font-semibold">Role</th>
                <th className="px-5 py-4 font-semibold">Skills</th>
                <th className="px-5 py-4 font-semibold">Exp</th>
                <th className="px-5 py-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-[17px]">
              {filtered.map((cand) => (
                <tr
                  key={cand.id}
                  onClick={() => setSelected(cand)}
                  className="hover:bg-[var(--bg-elevated)]/60 cursor-pointer transition-colors h-[64px]"
                >
                  <td className="px-5 py-4 font-medium">{cand.full_name}</td>
                  <td className="px-5 py-4 text-[var(--text-secondary)]">
                    {cand.professional_title}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap gap-1.5">
                      {cand.skills.slice(0, 3).map((s) => (
                        <span
                          key={s}
                          className="text-[14px] px-2.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-5 py-4">{cand.years_experience} yrs</td>
                  <td className="px-5 py-4">
                    <span className="text-[14px] font-semibold px-2.5 py-1 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                      {cand.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Inspector */}
      {selected && (
        <div className="fixed inset-y-0 right-0 w-full max-w-md bg-[var(--bg-surface)] border-l border-[var(--border-subtle)] shadow-2xl p-6 overflow-y-auto z-40">
          <div className="flex items-start justify-between pb-4 border-b border-[var(--border-subtle)]">
            <div>
              <h2 className="text-[22px] font-semibold">{selected.full_name}</h2>
              <p className="text-[15px] text-[var(--text-secondary)]">
                {selected.professional_title}
              </p>
            </div>
            <button onClick={() => setSelected(null)} className="p-2 rounded-lg">
              <X size={20} />
            </button>
          </div>
          <div className="mt-5 space-y-5">
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
              <div className="text-[14px] text-[var(--text-secondary)]">Outreach Consent</div>
              <div className="text-[17px] font-semibold mt-1">
                {selected.consent_outreach ? "Granted" : "Not Granted"}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3">
              <div className="text-[15px] font-semibold">Upload Resume (DOCX / PDF / TXT)</div>
              <input
                type="file"
                accept=".pdf,.docx,.txt"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file || !selected) return;
                  const reader = new FileReader();
                  reader.onload = async () => {
                    const base64 = String(reader.result || "").split(",")[1] || "";
                    try {
                      await apiFetch(`/candidates/${selected.id}/resumes`, {
                        method: "POST",
                        body: JSON.stringify({
                          filename: file.name,
                          content_base64: base64,
                        }),
                      });
                      toast.success(`Uploaded ${file.name}`);
                      refetchResumes();
                      queryClient.invalidateQueries({ queryKey: ["candidates"] });
                    } catch (err: any) {
                      const msg = typeof err?.message === "string" ? err.message : JSON.stringify(err);
                      toast.error(msg || "Resume upload failed.");
                    }
                  };
                  reader.readAsDataURL(file);
                }}
                className="block w-full text-[14px] file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-[var(--accent-teal)] file:text-black file:font-semibold cursor-pointer"
              />
              {(selectedResumes ?? []).length > 0 && (
                <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
                  {(selectedResumes ?? []).map((r) => (
                    <div key={r.id} className="flex items-center justify-between gap-2 text-[14px]">
                      <span className="truncate font-medium">{r.original_filename}</span>
                      <a
                        href={`http://127.0.0.1:8000/api/v1/resumes/${r.id}/download`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[var(--accent-teal)] underline shrink-0"
                      >
                        Preview / Download
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => navigate("/matching")}
                className="inline-flex items-center justify-center gap-2 h-[48px] rounded-lg text-[16px] font-semibold bg-[var(--accent-teal)] text-[#090B10]"
              >
                <Sparkles size={18} />
                Match Jobs
              </button>
              <button
                onClick={() => archiveCandidate.mutate(selected.id)}
                disabled={selected.status === "ARCHIVED"}
                className="inline-flex items-center justify-center gap-2 h-[48px] rounded-lg text-[16px] font-semibold border border-[var(--border-subtle)] bg-[var(--bg-elevated)] disabled:opacity-50"
              >
                <Archive size={18} />
                Archive
              </button>
            </div>
            <button
              onClick={async () => {
                if (!selected || !window.confirm(`Delete ${selected.full_name}?`)) return;
                try {
                  await apiFetch(`/candidates/${selected.id}`, { method: "DELETE" });
                  toast.success(`Deleted ${selected.full_name}`);
                  setSelected(null);
                  queryClient.invalidateQueries({ queryKey: ["candidates"] });
                } catch (err: any) {
                  toast.error(err?.message || "Failed to delete candidate.");
                }
              }}
              className="w-full h-[44px] rounded-lg text-[15px] font-semibold border border-red-500/40 text-red-400 hover:bg-red-500/10"
            >
              Delete Candidate
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
