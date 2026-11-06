import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

interface RequestItem {
  id: number;
  studentId: number;
  studentName: string;
  major: string;
  status: string;
  requestedAtUtc: string;
  qualityReviewer?: string | null;
  assignedEngineer?: string | null;
  reviewNotes?: string | null;
  aiRecommendation?: {
    summary: string;
    generatedAtUtc: string;
  } | null;
  draftPlan?: {
    id: number;
    version: number;
    status: string;
    engineerName: string;
    tasks: { id: number; title: string; priority: string; status: string }[];
  } | null;
  publishedPlan?: {
    id: number;
    version: number;
    status: string;
    engineerName: string;
    tasks: { id: number; title: string; priority: string; status: string }[];
  } | null;
}

interface EngineerRequestDetail {
  id: number;
  studentId: number;
  studentName: string;
  major: string;
  status: string;
  assignedEngineer?: string | null;
  draftPlan?: {
    id: number;
    version: number;
    status: string;
    engineerName: string;
    engineerNotes?: string | null;
    tasks: {
      id: number;
      title: string;
      description: string;
      priority: string;
      dueDateUtc?: string | null;
      status: string;
    }[];
  } | null;
  publishedPlan?: {
    id: number;
    version: number;
    status: string;
    engineerName: string;
    engineerNotes?: string | null;
    tasks: {
      id: number;
      title: string;
      description: string;
      priority: string;
      status: string;
      evidenceItems: {
        id: number;
        evidenceType: string;
        title: string;
        description: string;
        url: string | null;
        status: string;
        reviewNotes: string | null;
        reviewedBy: string | null;
        createdAtUtc: string;
      }[];
    }[];
  } | null;
}
interface RolePortalProps {
  role: "Quality Team" | "Engineer";
}

const API = "/api/development-requests";

const palette = {
  ink: "#172033",
  muted: "#64748b",
  border: "#e2e8f0",
  blue: "#2563eb",
  pale: "#eff6ff",
  green: "#047857",
  bg: "#f5f7fb",
};

export default function RolePortal({ role }: RolePortalProps) {
  const isQuality = role === "Quality Team";
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reviewer, setReviewer] = useState("Sara Mahmoud");
  const [engineer, setEngineer] = useState("Omar Khaled");
  const [notes, setNotes] = useState(
    "The student profile and AI recommendations have been reviewed. Please refine the development priorities and prepare an actionable plan."
  );
  const [revisionNotes, setRevisionNotes] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [engineerDetail, setEngineerDetail] = useState<EngineerRequestDetail | null>(null);
  const [engineerDetailLoading, setEngineerDetailLoading] = useState(false);
  const [evidenceReviewNotes, setEvidenceReviewNotes] = useState("");
  const [selectedEvidenceId, setSelectedEvidenceId] = useState<number | null>(null);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  const [taskPriority, setTaskPriority] = useState("Medium");
  const [taskDueDate, setTaskDueDate] = useState("");
  const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
  const [engineerNotes, setEngineerNotes] = useState("");

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(API);
      if (!response.ok) throw new Error(`Unable to load requests (${response.status})`);
      const result = await response.json() as RequestItem[];
      setRequests(result);
      setSelectedId(current =>
        current !== null && result.some(r => r.id === current)
          ? current
          : result[0]?.id ?? null
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load requests.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const selected = requests.find(r => r.id === selectedId) ?? null;

  async function postAction(url: string, body?: object) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error || `Request failed (${response.status})`);
      }
      setNotice(result.message || "Action completed successfully.");
      await loadRequests();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  }

  const cardStyle: React.CSSProperties = {
    background: "#fff",
    border: `1px solid ${palette.border}`,
    borderRadius: 14,
    padding: 20,
  };

  const buttonStyle: React.CSSProperties = {
    background: palette.blue,
    color: "#fff",
    border: 0,
    borderRadius: 9,
    padding: "11px 17px",
    fontWeight: 700,
    cursor: "pointer",
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    boxSizing: "border-box",
    padding: 12,
    border: `1px solid ${palette.border}`,
    borderRadius: 9,
    marginTop: 7,
    font: "inherit",
    color: palette.ink,
    background: "#fff",
  };

  const engineerRequests = requests.filter(r =>
    (r.status === "EngineerReview" || r.status === "Published") &&
    r.assignedEngineer === engineer
  );

  const engineerSelected =
    engineerRequests.find(r => r.id === selectedId) ??
    engineerRequests[0] ??
    null;

  useEffect(() => {
    let cancelled = false;

    async function loadEngineerDetail() {
      if (!engineerSelected) {
        setEngineerDetail(null);
        return;
      }

      setEngineerDetailLoading(true);
      try {
        const response = await fetch(`${API}/${engineerSelected.id}`);
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || `Unable to load request (${response.status})`);
        }

        if (!cancelled) {
          setEngineerDetail(result as EngineerRequestDetail);
        }
      } catch (e) {
        if (!cancelled) {
          setEngineerDetail(null);
          setError(e instanceof Error ? e.message : "Unable to load request details.");
        }
      } finally {
        if (!cancelled) setEngineerDetailLoading(false);
      }
    }

    void loadEngineerDetail();
    return () => { cancelled = true; };
  }, [engineerSelected?.id]);

  async function reviewEvidence(
    requestId: number,
    planId: number,
    taskId: number,
    evidenceId: number,
    approved: boolean
  ) {
    setBusy(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `${API}/${requestId}/plans/${planId}/tasks/${taskId}/evidence/${evidenceId}/review`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            engineerName: engineer,
            approved,
            notes: evidenceReviewNotes.trim() || null
          })
        }
      );

      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error || `Review failed (${response.status})`);
      }

      setNotice(result.message || (approved ? "Evidence approved." : "Revision requested."));
      setEvidenceReviewNotes("");

      const detailResponse = await fetch(`${API}/${requestId}`);
      if (detailResponse.ok) {
        const detail = await detailResponse.json();
        setEngineerDetail(detail as EngineerRequestDetail);
      }

      await loadRequests();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Evidence review failed.");
    } finally {
      setBusy(false);
    }
  }
  async function refreshEngineerDetail(requestId: number) {
    const response = await fetch(`${API}/${requestId}`);
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || `Unable to refresh request (${response.status})`);
    }

    setEngineerDetail(result as EngineerRequestDetail);
    await loadRequests();
  }

  async function createEngineerDraft(requestId: number) {
    setBusy(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch(`${API}/${requestId}/engineer-draft`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          engineerName: engineer,
          engineerNotes: engineerNotes.trim() || null
        })
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.error || `Draft creation failed (${response.status})`);
      }

      await refreshEngineerDetail(requestId);
      setNotice("Draft created. You can now edit its tasks.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to create draft.");
    } finally {
      setBusy(false);
    }
  }

  function resetTaskEditor() {
    setTaskTitle("");
    setTaskDescription("");
    setTaskPriority("Medium");
    setTaskDueDate("");
    setEditingTaskId(null);
  }

  async function saveDraftTask(requestId: number, planId: number) {
    if (!taskTitle.trim() || !taskDescription.trim()) {
      setError("Task title and description are required.");
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");

    try {
      const editing = editingTaskId !== null;
      const url = editing
        ? `${API}/${requestId}/plans/${planId}/tasks/${editingTaskId}`
        : `${API}/${requestId}/plans/${planId}/tasks`;

      const response = await fetch(url, {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          engineerName: engineer,
          title: taskTitle.trim(),
          description: taskDescription.trim(),
          priority: taskPriority,
          dueDateUtc: taskDueDate
            ? new Date(`${taskDueDate}T23:59:00`).toISOString()
            : null
        })
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.error || `Task save failed (${response.status})`);
      }

      resetTaskEditor();
      await refreshEngineerDetail(requestId);
      setNotice(editing ? "Task updated successfully." : "Task added successfully.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save task.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteDraftTask(
    requestId: number,
    planId: number,
    taskId: number
  ) {
    if (!window.confirm("Delete this task from the draft?")) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `${API}/${requestId}/plans/${planId}/tasks/${taskId}?engineerName=${encodeURIComponent(engineer)}`,
        { method: "DELETE" }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.error || `Task deletion failed (${response.status})`);
      }

      if (editingTaskId === taskId) resetTaskEditor();

      await refreshEngineerDetail(requestId);
      setNotice("Task deleted successfully.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to delete task.");
    } finally {
      setBusy(false);
    }
  }

  async function publishEngineerPlan(requestId: number, planId: number) {
    if (!window.confirm("Publish this plan to the student? Published tasks become read-only.")) {
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `${API}/${requestId}/plans/${planId}/publish`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ engineerName: engineer })
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.error || `Publishing failed (${response.status})`);
      }

      resetTaskEditor();
      await refreshEngineerDetail(requestId);
      setNotice(result.message || "Plan published successfully.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to publish plan.");
    } finally {
      setBusy(false);
    }
  }

  if (!isQuality) {
    const detail = engineerDetail;
    const plan = detail?.publishedPlan;

    return (
      <main style={{ minHeight: "100vh", background: palette.bg, padding: 32, color: palette.ink }}>
        <div style={{ maxWidth: 1180, margin: "auto" }}>
          <p style={{ color: palette.blue, fontWeight: 800, letterSpacing: 2 }}>TALENTBRIDGE AI</p>
          <h1>Engineer Workspace</h1>
          <p style={{ color: palette.muted }}>
            Review assigned student requests and verify submitted task evidence.
          </p>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", margin: "20px 0" }}>
            <button style={buttonStyle} onClick={() => void loadRequests()} disabled={loading || busy}>
              {loading ? "Loading..." : "Refresh Requests"}
            </button>
            <span style={{ color: palette.muted, alignSelf: "center" }}>
              Signed in as: {engineer}
            </span>
          </div>

          {error && <p style={{ color: "#b91c1c" }}>{error}</p>}
          {notice && <p style={{ color: palette.green, fontWeight: 700 }}>{notice}</p>}

          <div style={{ display: "grid", gridTemplateColumns: "minmax(240px, 0.8fr) minmax(0, 2fr)", gap: 20, alignItems: "start" }}>
            <section style={cardStyle}>
              <h2>Assigned Requests ({engineerRequests.length})</h2>

              {engineerRequests.length === 0 && (
                <p style={{ color: palette.muted }}>
                  No requests assigned to {engineer} in Engineer Review or Published status.
                </p>
              )}

              {engineerRequests.map(request => (
                <button
                  key={request.id}
                  onClick={() => setSelectedId(request.id)}
                  style={{
                    ...inputStyle,
                    textAlign: "left",
                    cursor: "pointer",
                    borderColor: engineerSelected?.id === request.id ? palette.blue : palette.border,
                    background: engineerSelected?.id === request.id ? palette.pale : "#fff",
                    marginBottom: 10
                  }}
                >
                  <strong>{request.studentName}</strong>
                  <div style={{ color: palette.muted, fontSize: 13, marginTop: 5 }}>{request.major}</div>
                  <div style={{ color: palette.blue, fontSize: 12, marginTop: 5 }}>
                    Request #{request.id} · {request.status}
                  </div>
                </button>
              ))}
            </section>

            <section style={cardStyle}>
              {!engineerSelected && (
                <p style={{ color: palette.muted }}>Select an assigned request to review its plan and evidence.</p>
              )}

              {engineerSelected && engineerDetailLoading && (
                <p style={{ color: palette.muted }}>Loading request details...</p>
              )}

              {engineerSelected && !engineerDetailLoading && detail && (
                <>
                  <h2>{detail.studentName}</h2>
                  <p style={{ color: palette.muted }}>
                    {detail.major} · Request #{detail.id}
                  </p>

                  {detail.status === "EngineerReview" && (
                    <section style={{
                      border: `1px solid ${palette.blue}`,
                      borderRadius: 12,
                      padding: 18,
                      margin: "18px 0",
                      background: "#f8fbff"
                    }}>
                      <h3 style={{ marginTop: 0 }}>Engineer Task Editor</h3>
                      <p style={{ color: palette.muted, fontSize: 13 }}>
                        Edit the draft before publishing. Published plans remain read-only.
                      </p>

                      {!detail.draftPlan && (
                        <>
                          <label style={{ display: "block", fontWeight: 600, marginBottom: 6 }}>
                            Engineer notes (optional)
                          </label>
                          <textarea
                            value={engineerNotes}
                            onChange={e => setEngineerNotes(e.target.value)}
                            placeholder="Add notes for this development plan..."
                            style={{ ...inputStyle, minHeight: 70, resize: "vertical", marginBottom: 12 }}
                            disabled={busy}
                          />
                          <button
                            style={buttonStyle}
                            disabled={busy}
                            onClick={() => void createEngineerDraft(detail.id)}
                          >
                            {busy ? "Please wait..." : "Create Draft from AI Recommendation"}
                          </button>
                        </>
                      )}

                      {detail.draftPlan && (
                        <>
                          <div style={{
                            borderBottom: `1px solid ${palette.border}`,
                            paddingBottom: 12,
                            marginBottom: 16
                          }}>
                            <h4>Draft Plan · Version {detail.draftPlan.version}</h4>
                            <p style={{ color: palette.muted, fontSize: 13 }}>
                              Engineer: {detail.draftPlan.engineerName} · {detail.draftPlan.tasks.length} tasks
                            </p>
                            {detail.draftPlan.engineerNotes && (
                              <p>{detail.draftPlan.engineerNotes}</p>
                            )}
                          </div>

                          <h4>{editingTaskId === null ? "Add a Task" : "Edit Task"}</h4>

                          <div style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                            gap: 10
                          }}>
                            <input
                              value={taskTitle}
                              onChange={e => setTaskTitle(e.target.value)}
                              placeholder="Task title"
                              maxLength={200}
                              style={inputStyle}
                              disabled={busy}
                            />

                            <select
                              value={taskPriority}
                              onChange={e => setTaskPriority(e.target.value)}
                              style={inputStyle}
                              disabled={busy}
                            >
                              <option value="Low">Low Priority</option>
                              <option value="Medium">Medium Priority</option>
                              <option value="High">High Priority</option>
                              <option value="Critical">Critical Priority</option>
                            </select>

                            <input
                              type="date"
                              value={taskDueDate}
                              onChange={e => setTaskDueDate(e.target.value)}
                              style={inputStyle}
                              disabled={busy}
                            />
                          </div>

                          <textarea
                            value={taskDescription}
                            onChange={e => setTaskDescription(e.target.value)}
                            placeholder="Describe the activity and measurable completion criteria..."
                            style={{ ...inputStyle, minHeight: 90, resize: "vertical", marginTop: 10 }}
                            disabled={busy}
                          />

                          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                            <button
                              style={buttonStyle}
                              disabled={busy}
                              onClick={() => void saveDraftTask(detail.id, detail.draftPlan!.id)}
                            >
                              {editingTaskId === null ? "Add Task" : "Save Changes"}
                            </button>

                            {editingTaskId !== null && (
                              <button
                                style={{ ...buttonStyle, background: "#64748b" }}
                                disabled={busy}
                                onClick={resetTaskEditor}
                              >
                                Cancel Edit
                              </button>
                            )}
                          </div>

                          <h4 style={{ marginTop: 22 }}>Draft Tasks</h4>

                          {detail.draftPlan.tasks.length === 0 && (
                            <p style={{ color: palette.muted }}>
                              No tasks yet. Add at least one task before publishing.
                            </p>
                          )}

                          {detail.draftPlan.tasks.map(task => (
                            <article key={task.id} style={{
                              border: `1px solid ${palette.border}`,
                              borderRadius: 9,
                              padding: 13,
                              marginBottom: 10,
                              background: "#fff"
                            }}>
                              <strong>{task.title}</strong>
                              <p style={{ margin: "6px 0", color: palette.muted }}>
                                {task.description}
                              </p>
                              <p style={{ fontSize: 13 }}>
                                Priority: {task.priority}
                                {task.dueDateUtc
                                  ? ` · Due: ${new Date(task.dueDateUtc).toLocaleDateString()}`
                                  : ""}
                              </p>

                              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                                <button
                                  style={{ ...buttonStyle, background: "#475569" }}
                                  disabled={busy}
                                  onClick={() => {
                                    setEditingTaskId(task.id);
                                    setTaskTitle(task.title);
                                    setTaskDescription(task.description);
                                    setTaskPriority(task.priority);
                                    setTaskDueDate(task.dueDateUtc ? task.dueDateUtc.slice(0, 10) : "");
                                  }}
                                >
                                  Edit
                                </button>

                                <button
                                  style={{ ...buttonStyle, background: "#b91c1c" }}
                                  disabled={busy}
                                  onClick={() => void deleteDraftTask(detail.id, detail.draftPlan!.id, task.id)}
                                >
                                  Delete
                                </button>
                              </div>
                            </article>
                          ))}

                          <div style={{
                            borderTop: `1px solid ${palette.border}`,
                            marginTop: 18,
                            paddingTop: 16
                          }}>
                            <button
                              style={{ ...buttonStyle, background: palette.green }}
                              disabled={busy || detail.draftPlan.tasks.length === 0}
                              onClick={() => void publishEngineerPlan(detail.id, detail.draftPlan!.id)}
                            >
                              {busy ? "Please wait..." : "Publish Plan to Student"}
                            </button>
                          </div>
                        </>
                      )}
                    </section>
                  )}

                  {!plan && (
                    <p style={{ color: palette.muted }}>No published plan is available for this request yet.</p>
                  )}

                  {plan && (
                    <>
                      <div style={{ borderBottom: `1px solid ${palette.border}`, paddingBottom: 14, marginBottom: 18 }}>
                        <h3>Published Development Plan · Version {plan.version}</h3>
                        <p style={{ color: palette.muted }}>
                          Engineer: {plan.engineerName} · {plan.status}
                        </p>
                        {plan.engineerNotes && <p>{plan.engineerNotes}</p>}
                      </div>

                      <h3>Tasks & Submitted Evidence</h3>

                      {plan.tasks.map(task => (
                        <article key={task.id} style={{
                          border: `1px solid ${palette.border}`,
                          borderRadius: 10,
                          padding: 16,
                          marginBottom: 14
                        }}>
                          <h4 style={{ margin: "0 0 8px" }}>{task.title}</h4>
                          <p style={{ color: palette.muted }}>{task.description}</p>
                          <p style={{ fontSize: 13 }}>
                            Priority: {task.priority} · Task status: {task.status}
                          </p>

                          {task.evidenceItems.length === 0 && (
                            <p style={{ color: palette.muted, fontSize: 13 }}>No evidence submitted for this task yet.</p>
                          )}

                          {task.evidenceItems.map(evidence => {
                            const pending =
                              evidence.status === "UnderVerification" ||
                              evidence.status === "EvidenceSubmitted";

                            return (
                              <div key={evidence.id} style={{
                                background: "#f8fafc",
                                borderRadius: 8,
                                padding: 13,
                                marginTop: 10
                              }}>
                                <strong>{evidence.title}</strong>
                                <p style={{ margin: "6px 0", fontSize: 13 }}>{evidence.description}</p>
                                <p style={{ color: palette.muted, fontSize: 12 }}>
                                  {evidence.evidenceType} · {evidence.status}
                                </p>

                                {evidence.url && (
                                  <p>
                                    <a href={evidence.url} target="_blank" rel="noreferrer">Open evidence link</a>
                                  </p>
                                )}

                                {evidence.reviewNotes && (
                                  <p style={{ fontSize: 13 }}>Previous review: {evidence.reviewNotes}</p>
                                )}

                                {pending && (
                                  <div style={{ marginTop: 12 }}>
                                    <textarea
                                      value={selectedEvidenceId === evidence.id ? evidenceReviewNotes : ""}
                                      onChange={e => {
                                        setSelectedEvidenceId(evidence.id);
                                        setEvidenceReviewNotes(e.target.value);
                                      }}
                                      placeholder="Review notes (optional)"
                                      style={{ ...inputStyle, minHeight: 75, resize: "vertical" }}
                                    />

                                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                                      <button
                                        style={{ ...buttonStyle, background: palette.green }}
                                        disabled={busy}
                                        onClick={() => void reviewEvidence(detail.id, plan.id, task.id, evidence.id, true)}
                                      >
                                        Approve Evidence
                                      </button>
                                      <button
                                        style={{ ...buttonStyle, background: "#b45309" }}
                                        disabled={busy}
                                        onClick={() => void reviewEvidence(detail.id, plan.id, task.id, evidence.id, false)}
                                      >
                                        Request Revision
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </article>
                      ))}
                    </>
                  )}
                </>
              )}
            </section>
          </div>

          <nav style={{ display: "flex", gap: 18, marginTop: 24, flexWrap: "wrap" }}>
            <Link to="/">Factory Dashboard</Link>
            <Link to="/quality">Open Quality Team Workspace</Link>
            <Link to="/student/1">Ahmed's Student Portal</Link>
          </nav>
        </div>
      </main>
    );
  }
  const count = (status: string) => requests.filter(r => r.status === status).length;

  return (
    <main style={{ minHeight: "100vh", background: palette.bg, color: palette.ink, padding: "32px 22px", fontFamily: "inherit" }}>
      <div style={{ maxWidth: 1180, margin: "0 auto" }}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
          <div>
            <p style={{ color: palette.blue, fontSize: 12, fontWeight: 800, letterSpacing: 2 }}>TALENTBRIDGE AI · FACTORY OPERATIONS</p>
            <h1 style={{ fontSize: 34, margin: "8px 0" }}>Quality Team Workspace</h1>
            <p style={{ color: palette.muted, margin: 0 }}>Review student requests, validate AI recommendations, and assign engineers.</p>
          </div>
          <button style={buttonStyle} onClick={() => void loadRequests()} disabled={loading || busy}>
            {loading ? "Loading..." : "↻ Refresh"}
          </button>
        </header>

        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 14, margin: "28px 0" }}>
          {[
            ["All Requests", requests.length],
            ["Awaiting AI", count("Requested")],
            ["AI Reviewed", count("AiDrafted")],
            ["Revision Needed", count("RevisionRequested")],
            ["With Engineer", count("EngineerReview")],
            ["Published", count("Published")],
          ].map(([label, value]) => (
            <div key={String(label)} style={cardStyle}>
              <div style={{ color: palette.muted, fontSize: 13 }}>{label}</div>
              <strong style={{ display: "block", fontSize: 28, marginTop: 8 }}>{value}</strong>
            </div>
          ))}
        </section>

        {error && <div role="alert" style={{ ...cardStyle, borderColor: "#fecaca", color: "#b91c1c", marginBottom: 16 }}>{error}</div>}
        {notice && <div role="status" style={{ ...cardStyle, borderColor: "#a7f3d0", color: palette.green, marginBottom: 16 }}>{notice}</div>}

        <div style={{ display: "grid", gridTemplateColumns: "minmax(260px,0.8fr) minmax(0,1.5fr)", gap: 18, alignItems: "start" }}>
          <section style={cardStyle}>
            <h2 style={{ marginTop: 0 }}>Student Requests</h2>
            {loading ? <p style={{ color: palette.muted }}>Loading requests...</p> :
              requests.length === 0 ? <p style={{ color: palette.muted }}>No development requests found.</p> :
              requests.map(r => (
                <button
                  key={r.id}
                  onClick={() => { setSelectedId(r.id); setNotice(""); setError(""); }}
                  style={{
                    display: "block", width: "100%", textAlign: "left", padding: 14,
                    marginBottom: 9, borderRadius: 10, cursor: "pointer",
                    border: `1px solid ${selectedId === r.id ? palette.blue : palette.border}`,
                    background: selectedId === r.id ? palette.pale : "#fff", color: palette.ink,
                  }}
                >
                  <strong>{r.studentName}</strong>
                  <span style={{ display: "block", color: palette.muted, fontSize: 12, margin: "5px 0" }}>{r.major || "Student"} · Request #{r.id}</span>
                  <span style={{ fontSize: 12, fontWeight: 800, color: palette.blue }}>{r.status}</span>
                </button>
              ))
            }
          </section>

          <section style={cardStyle}>
            {!selected ? (
              <div style={{ color: palette.muted }}>Select a request to review its details.</div>
            ) : (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                  <div>
                    <p style={{ color: palette.blue, fontWeight: 800, fontSize: 12, letterSpacing: 1 }}>REQUEST #{selected.id}</p>
                    <h2 style={{ margin: "5px 0" }}>{selected.studentName}</h2>
                    <p style={{ color: palette.muted, marginTop: 0 }}>{selected.major} · Student ID {selected.studentId}</p>
                  </div>
                  <span style={{ alignSelf: "start", padding: "8px 12px", borderRadius: 20, background: palette.pale, color: palette.blue, fontSize: 12, fontWeight: 800 }}>{selected.status}</span>
                </div>

                <div style={{ borderTop: `1px solid ${palette.border}`, paddingTop: 18, marginTop: 10 }}>
                  <h3>AI Recommendation</h3>
                  {selected.aiRecommendation ? (
                    <div style={{ background: "#f8fafc", padding: 16, borderRadius: 10, lineHeight: 1.7 }}>
                      {selected.aiRecommendation.summary}
                    </div>
                  ) : (
                    <p style={{ color: palette.muted }}>AI analysis has not been generated yet.</p>
                  )}

                  {selected.status === "Requested" && (
                    <button style={buttonStyle} disabled={busy} onClick={() => void postAction(`${API}/${selected.id}/analyze`)}>
                      {busy ? "Analyzing..." : "✦ Analyze with AI"}
                    </button>
                  )}

                  {selected.status === "RevisionRequested" && (
                    <div style={{ marginTop: 16, padding: 16, borderRadius: 10, background: "#fff7ed", border: "1px solid #fed7aa" }}>
                      <strong style={{ color: "#9a3412" }}>AI revision requested by Quality Team</strong>
                      <p style={{ marginBottom: 12, color: palette.muted }}>{selected.reviewNotes}</p>
                      <button
                        style={buttonStyle}
                        disabled={busy}
                        onClick={() => void postAction(`${API}/${selected.id}/analyze`)}
                      >
                        {busy ? "Regenerating..." : "✦ Regenerate AI Recommendation"}
                      </button>
                    </div>
                  )}
                </div>

                {selected.status === "AiDrafted" && isQuality && (
                  <div style={{ borderTop: `1px solid ${palette.border}`, marginTop: 22, paddingTop: 18 }}>
                    <h3>Quality Review & Engineer Assignment</h3>

                    <label style={{ display: "block", marginTop: 12, fontWeight: 700 }}>Quality Reviewer
                      <input style={inputStyle} value={reviewer} onChange={e => setReviewer(e.target.value)} />
                    </label>

                    <label style={{ display: "block", marginTop: 12, fontWeight: 700 }}>Assign Engineer
                      <input style={inputStyle} value={engineer} onChange={e => setEngineer(e.target.value)} />
                    </label>

                    <label style={{ display: "block", marginTop: 12, fontWeight: 700 }}>Review Notes for Engineer
                      <textarea style={{ ...inputStyle, minHeight: 100, resize: "vertical" }} value={notes} onChange={e => setNotes(e.target.value)} />
                    </label>

                    <button
                      style={{ ...buttonStyle, marginTop: 16 }}
                      disabled={busy || !reviewer.trim() || !engineer.trim() || !notes.trim()}
                      onClick={() => void postAction(`${API}/${selected.id}/quality-review`, {
                        reviewerName: reviewer, engineerName: engineer, notes
                      })}
                    >
                      {busy ? "Forwarding..." : "Assign & Forward to Engineer →"}
                    </button>

                    <div style={{ borderTop: `1px solid ${palette.border}`, marginTop: 24, paddingTop: 18 }}>
                      <h3>Request AI Revision</h3>
                      <p style={{ color: palette.muted }}>
                        Send feedback to AI. The saved student profile remains the source of truth.
                      </p>
                      <label style={{ display: "block", marginTop: 12, fontWeight: 700 }}>Revision Feedback
                        <textarea
                          style={{ ...inputStyle, minHeight: 90, resize: "vertical" }}
                          value={revisionNotes}
                          onChange={e => setRevisionNotes(e.target.value)}
                          placeholder="Explain what the AI should review, correct, or improve..."
                        />
                      </label>
                      <button
                        style={{ ...buttonStyle, marginTop: 12, background: "#b45309" }}
                        disabled={busy || !reviewer.trim() || !revisionNotes.trim()}
                        onClick={() => void postAction(`${API}/${selected.id}/request-revision`, {
                          reviewerName: reviewer,
                          notes: revisionNotes
                        })}
                      >
                        {busy ? "Submitting..." : "↻ Request AI Revision"}
                      </button>
                    </div>

                    <div style={{ borderTop: `1px solid ${palette.border}`, marginTop: 24, paddingTop: 18 }}>
                      <h3 style={{ color: "#b91c1c" }}>Reject Development Request</h3>
                      <label style={{ display: "block", marginTop: 12, fontWeight: 700 }}>Rejection Reason
                        <textarea
                          style={{ ...inputStyle, minHeight: 75, resize: "vertical" }}
                          value={rejectionReason}
                          onChange={e => setRejectionReason(e.target.value)}
                          placeholder="Explain why this request is being rejected..."
                        />
                      </label>
                      <button
                        style={{ ...buttonStyle, marginTop: 12, background: "#b91c1c" }}
                        disabled={busy || !reviewer.trim() || !rejectionReason.trim()}
                        onClick={() => {
                          if (window.confirm("Are you sure you want to reject this development request?")) {
                            void postAction(`${API}/${selected.id}/reject`, {
                              reviewerName: reviewer,
                              reason: rejectionReason
                            });
                          }
                        }}
                      >
                        {busy ? "Rejecting..." : "✕ Reject Request"}
                      </button>
                    </div>
                  </div>
                )}

                {selected.status === "Rejected" && (
                  <div style={{ marginTop: 22, padding: 16, borderRadius: 10, background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b" }}>
                    <strong>Request Rejected</strong>
                    <p style={{ marginBottom: 0 }}>{selected.reviewNotes || "No rejection reason was provided."}</p>
                    <small>Reviewed by {selected.qualityReviewer || "Quality Team"}</small>
                  </div>
                )}

                {selected.status === "EngineerReview" && (
                  <div style={{ marginTop: 22, padding: 16, borderRadius: 10, background: "#f0fdf4", color: palette.green }}>
                    <strong>✓ Forwarded to {selected.assignedEngineer || "Engineer"}</strong>
                    <p style={{ marginBottom: 0 }}>{selected.reviewNotes}</p>
                  </div>
                )}
                {selected.status === "Published" && selected.publishedPlan && (
                  <div>
                    <div style={{ marginTop: 22, padding: 18, borderRadius: 10, background: "#ecfdf5", border: "1px solid #a7f3d0" }}>
                      <h3 style={{ color: "#047857", marginTop: 0 }}>✓ Quality Review Summary</h3>
                      <p><strong>Status:</strong> Successfully Published</p>
                      {selected.qualityReviewer && <p><strong>Quality Reviewer:</strong> {selected.qualityReviewer}</p>}
                      {selected.assignedEngineer && <p><strong>Assigned Engineer:</strong> {selected.assignedEngineer}</p>}
                      {selected.reviewNotes && <p><strong>Review Notes:</strong> {selected.reviewNotes}</p>}
                      <p>The development plan has been reviewed and published for the student.</p>
                    </div>
                    <div style={{ marginTop: 22 }}>
                      <h3>Published Plan · Version {selected.publishedPlan.version}</h3>
                      <p style={{ color: palette.muted }}>Published by {selected.publishedPlan.engineerName}</p>
                      {selected.publishedPlan.tasks.map(t => (
                        <div key={t.id} style={{ padding: 12, border: `1px solid ${palette.border}`, borderRadius: 9, marginTop: 8 }}>
                          <strong>{t.title}</strong>
                          <div style={{ color: palette.muted, fontSize: 12 }}>{t.priority} · {t.status}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </div>

        <nav style={{ display: "flex", gap: 20, flexWrap: "wrap", marginTop: 26 }}>
          <Link to="/">Factory Dashboard</Link>
          <Link to="/student/1">Ahmed's Student Portal</Link>
          <Link to="/engineer">Engineer Workspace</Link>
        </nav>
        <footer style={{ textAlign: "center", color: palette.muted, marginTop: 35, fontSize: 13 }}>AI assists. Humans decide.</footer>
      </div>
    </main>
  );
}




