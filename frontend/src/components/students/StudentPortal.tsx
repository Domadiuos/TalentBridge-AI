import { useEffect, useState, type FormEvent } from "react";
import { useParams } from "react-router-dom";
import "./StudentPortal.css";

interface Evidence {
  Id: number;
  EvidenceType: string;
  Title: string;
  Description: string;
  Url: string | null;
  Status: string;
}

interface Project {
  Id: number;
  Title: string;
  Description: string;
  Technologies: string;
}

interface Snapshot {
  FullName: string;
  Major: string;
  Interests: string;
  CareerGoals: string;
  Projects: Project[];
  Evidence: Evidence[];
}

interface PlanEvidence {
  id: number;
  evidenceType: string;
  title: string;
  description: string;
  url: string | null;
  status: string;
  reviewNotes: string | null;
  reviewedBy: string | null;
  createdAtUtc: string;
  reviewedAtUtc: string | null;
}

interface PlanTask {
  id: number;
  title: string;
  description: string;
  priority: string;
  dueDateUtc: string | null;
  status: string;
  evidenceItems: PlanEvidence[];
}

interface PublishedPlan {
  id: number;
  version: number;
  status: string;
  engineerName: string;
  engineerNotes: string;
  publishedAtUtc: string;
  tasks: PlanTask[];
}

interface StudentRequest {
  id: number;
  studentId: number;
  studentName: string;
  status: string;
  snapshot: Snapshot;
  publishedPlan: PublishedPlan | null; draftPlan: PublishedPlan | null;
}

const statusLabels: Record<string, string> = {
  SelfReported: "Self-reported",
  EvidenceSubmitted: "Evidence submitted",
  UnderVerification: "Under verification",
  EngineerVerified: "Engineer verified",
  Rejected: "Rejected",
  NotStarted: "Not started",
  InProgress: "In progress",
  Submitted: "Submitted",
  Verified: "Verified",
  NeedsRevision: "Needs revision",
};

function formatDate(value: string | null | undefined) {
  if (!value) return "Not scheduled";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not scheduled";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function statusClass(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

export default function StudentPortal() {
  const { studentId } = useParams();
  const [requestId, setRequestId] = useState<string | null>(null);
  const [data, setData] = useState<StudentRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requestingPlan, setRequestingPlan] = useState(false);
  const [requestMessage, setRequestMessage] = useState("");
  const [requestError, setRequestError] = useState("");
  const [busyTaskId, setBusyTaskId] = useState<number | null>(null);
  const [taskActionError, setTaskActionError] = useState("");
  const [activeEvidenceTaskId, setActiveEvidenceTaskId] = useState<number | null>(null);
  const [evidenceType, setEvidenceType] = useState("Project");
  const [evidenceTitle, setEvidenceTitle] = useState("");
  const [evidenceDescription, setEvidenceDescription] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");

  useEffect(() => {
    let active = true;

    fetch("/api/development-requests")
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Unable to load student profile (${response.status})`);
        }
        return response.json() as Promise<StudentRequest[]>;
      })
      .then(async (requests) => {
        const studentRequests = requests
          .filter((request) => request.studentId === Number(studentId || 1))
          .sort((a, b) => b.id - a.id);
        if (!studentRequests.length) throw new Error("No student request was found.");
        const latest = studentRequests[0];
        const response = await fetch(`/api/development-requests/${latest.id}`);
        if (!response.ok) throw new Error("Unable to load the latest student request.");
        const result = await response.json() as StudentRequest;
        if (active) {
          setRequestId(String(latest.id));
          setData(result);
        }
      })
      .catch((err: Error) => {
        if (active) setError(err.message || "Something went wrong.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [studentId]);

  if (loading) {
    return (
      <section className="student-portal">
        <div className="sp-state">Loading your student profile...</div>
      </section>
    );
  }

  if (error || !data) {
    return (
      <section className="student-portal">
        <div className="sp-state sp-state--error">
          <h2>We couldn't load your profile</h2>
          <p>{error || "No student request was found."}</p>
          <button onClick={() => window.location.reload()}>Try again</button>
        </div>
      </section>
    );
  }

  const profile = data.snapshot;
  const plan = data.publishedPlan;


  const canRequestNewPlan =
    data.status === "Published" &&
    !!plan &&
    plan.tasks.length > 0 &&
    plan.tasks.every((task) => task.status === "Verified");

  async function handleRequestNewPlan() {
    if (!canRequestNewPlan || requestingPlan) return;

    setRequestingPlan(true);
    setRequestError("");
    setRequestMessage("");

    try {
      const response = await fetch(
        `/api/development-requests/${data.studentId}/request-plan`,
        { method: "POST" }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to create a new development request."
        );
      }

      const newRequestResponse = await fetch(
        `/api/development-requests/${result.requestId}`
      );

      if (!newRequestResponse.ok) {
        throw new Error("Your request was created, but the page could not refresh.");
      }

      const newRequest = await newRequestResponse.json() as StudentRequest;

      setData(newRequest);
      setRequestMessage("Your new development plan request has been submitted successfully.");
    } catch (err) {
      setRequestError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setRequestingPlan(false);
    }
  }

  async function refreshStudentRequest() {
    const response = await fetch(`/api/development-requests/${requestId || data?.id}`);
    if (!response.ok) {
      throw new Error("Action completed, but the page could not refresh.");
    }
    const updated = await response.json() as StudentRequest;
    setData(updated);
  }

  async function handleStartTask(taskId: number) {
    if (busyTaskId !== null) return;
    setBusyTaskId(taskId);
    setTaskActionError("");

    try {
      const response = await fetch(
        `/api/development-requests/${data.id}/plans/${plan!.id}/tasks/${taskId}/start`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ studentId: data.studentId }),
        }
      );
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Unable to start this task.");
      await refreshStudentRequest();
    } catch (err) {
      setTaskActionError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusyTaskId(null);
    }
  }

  async function handleEvidenceSubmit(event: FormEvent<HTMLFormElement>, taskId: number) {
    event.preventDefault();
    if (busyTaskId !== null) return;
    setBusyTaskId(taskId);
    setTaskActionError("");

    try {
      const response = await fetch(
        `/api/development-requests/${data.id}/plans/${plan!.id}/tasks/${taskId}/evidence`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            studentId: data.studentId,
            evidenceType,
            title: evidenceTitle,
            description: evidenceDescription,
            url: evidenceUrl.trim() || null,
          }),
        }
      );
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Unable to submit task evidence.");

      setEvidenceTitle("");
      setEvidenceDescription("");
      setEvidenceUrl("");
      setActiveEvidenceTaskId(null);
      await refreshStudentRequest();
    } catch (err) {
      setTaskActionError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusyTaskId(null);
    }
  }

  return (
    <section className="student-portal">
      <div className="sp-heading">
        <div>
          <p className="sp-eyebrow">STUDENT SPACE</p>
          <h1>Welcome, {profile.FullName || data.studentName}</h1>
          <p className="sp-subtitle">
            Your profile, achievements, and development journey in one place.
          </p>
        </div>
      </div>

      <div className="sp-profile-card">
        <div className="sp-avatar">
          {(profile.FullName || data.studentName)
            .split(" ")
            .map((part) => part[0])
            .slice(0, 2)
            .join("")
            .toUpperCase()}
        </div>
        <div className="sp-profile-main">
          <h2>{profile.FullName || data.studentName}</h2>
          <p>{profile.Major}</p>
          <span className={`sp-status sp-status--${statusClass(data.status)}`}>
            Development request: {data.status}
          </span>
        </div>
        <div className="sp-profile-id">
          <span>STUDENT ID</span>
          <strong>#{data.studentId}</strong>
        </div>
      </div>

      <div className="sp-grid">
        <article className="sp-card sp-about">
          <div className="sp-card-heading">
            <div>
              <h2>Your direction</h2>
              <p>Interests and career goals</p>
            </div>
            <span className="sp-card-symbol">◎</span>
          </div>
          <div className="sp-detail">
            <span>CAREER GOAL</span>
            <strong>{profile.CareerGoals || "Not added yet"}</strong>
          </div>
          <div className="sp-detail">
            <span>INTERESTS</span>
            <div className="sp-tags">
              {(profile.Interests || "")
                .split(",")
                .filter(Boolean)
                .map((interest) => (
                  <span key={interest}>{interest.trim()}</span>
                ))}
            </div>
          </div>
        </article>

        <article className="sp-card">
          <div className="sp-card-heading">
            <div>
              <h2>Your projects</h2>
              <p>Work you've added to your profile</p>
            </div>
            <span className="sp-count">{profile.Projects?.length || 0}</span>
          </div>
          <div className="sp-project-list">
            {(profile.Projects || []).map((project) => (
              <div className="sp-project" key={project.Id}>
                <strong>{project.Title}</strong>
                <p>{project.Description}</p>
                <div className="sp-tags">
                  {project.Technologies.split(",").map((tech) => (
                    <span key={tech}>{tech.trim()}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </article>
      </div>

      <article className="sp-card sp-evidence-card">
        <div className="sp-card-heading">
          <div>
            <h2>Your evidence</h2>
            <p>Each item keeps its own review status</p>
          </div>
          <span className="sp-count">{profile.Evidence?.length || 0}</span>
        </div>
        <div className="sp-evidence-list">
          {(profile.Evidence || []).map((item) => (
            <div className="sp-evidence" key={item.Id}>
              <div className="sp-evidence-icon">✓</div>
              <div className="sp-evidence-info">
                <strong>{item.Title}</strong>
                <span>{item.EvidenceType}</span>
                <p>{item.Description}</p>
              </div>
              <span className={`sp-status sp-status--${statusClass(item.Status)}`}>
                {statusLabels[item.Status] || item.Status}
              </span>
            </div>
          ))}
        </div>
      </article>

      <article className="sp-card sp-plan-card">
        <div className="sp-card-heading">
          <div>
            <p className="sp-eyebrow">YOUR DEVELOPMENT JOURNEY</p>
            <h2>Development plan</h2>
            <p>Your engineer-reviewed learning priorities</p>
          </div>
          {plan && (
            <span className="sp-status sp-status--published">
              {plan.status}
            </span>
          )}
        </div>

        {plan ? (
          <>
            <div className="sp-plan-meta">
              <div>
                <span>REVIEWED BY</span>
                <strong>{plan.engineerName}</strong>
              </div>
              <div>
                <span>PLAN VERSION</span>
                <strong>v{plan.version}</strong>
              </div>
              <div>
                <span>PUBLISHED</span>
                <strong>{formatDate(plan.publishedAtUtc)}</strong>
              </div>
            </div>

            {plan.engineerNotes && (
              <div className="sp-engineer-note">
                <strong>Engineer's note</strong>
                <p>{plan.engineerNotes}</p>
              </div>
            )}

            <div className="sp-task-heading">
              <h3>Development tasks</h3>
              <span>{plan.tasks.length} tasks</span>
            </div>

            {taskActionError && (
              <p className="sp-request-error">{taskActionError}</p>
            )}

            {plan.tasks.map((task) => (
              <div className="sp-task" key={task.id}>
                <div className="sp-task-main">
                  <div className="sp-task-title">
                    <strong>{task.title}</strong>
                    <span className={`sp-priority sp-priority--${statusClass(task.priority)}`}>
                      {task.priority} priority
                    </span>
                  </div>
                  <p>{task.description}</p>
                  <div className="sp-task-meta">
                    <span>Due: {formatDate(task.dueDateUtc)}</span>
                    <span className={`sp-status sp-status--${statusClass(task.status)}`}>
                      {statusLabels[task.status] || task.status}
                    </span>
                  </div>

                  {!!task.evidenceItems?.length && (
                    <div className="sp-task-evidence">
                      <strong>Submitted evidence</strong>
                      {task.evidenceItems.map((item) => (
                        <div className="sp-task-evidence-item" key={item.id}>
                          <strong>{item.title}</strong>
                          <span>{item.evidenceType}</span>
                          <p>{item.description}</p>
                          {item.url && (
                            <a href={item.url} target="_blank" rel="noreferrer">
                              View evidence
                            </a>
                          )}
                          <span className={`sp-status sp-status--${statusClass(item.status)}`}>
                            {statusLabels[item.status] || item.status}
                          </span>
                          {item.reviewNotes && (
                            <p>Engineer's feedback: {item.reviewNotes}</p>
                          )}
                          {item.reviewedBy && <small>Reviewed by {item.reviewedBy}</small>}
                        </div>
                      ))}
                    </div>
                  )}

                  {task.status === "NotStarted" && (
                    <button
                      type="button"
                      className="sp-request-button"
                      disabled={busyTaskId !== null}
                      onClick={() => handleStartTask(task.id)}
                    >
                      {busyTaskId === task.id ? "Starting..." : "Start Task"}
                    </button>
                  )}

                  {(task.status === "InProgress" || task.status === "NeedsRevision") && (
                    <div className="sp-task-submit">
                      {activeEvidenceTaskId !== task.id ? (
                        <button
                          type="button"
                          className="sp-request-button"
                          onClick={() => setActiveEvidenceTaskId(task.id)}
                          disabled={busyTaskId !== null}
                        >
                          {task.status === "NeedsRevision" ? "Resubmit Evidence" : "Submit Evidence"}
                        </button>
                      ) : (
                        <form onSubmit={(event) => handleEvidenceSubmit(event, task.id)}>
                          <h4>Submit task evidence</h4>
                          <label>
                            Evidence type
                            <select value={evidenceType} onChange={(event) => setEvidenceType(event.target.value)}>
                              <option value="Project">Project</option>
                              <option value="Certificate">Certificate</option>
                              <option value="Document">Document</option>
                              <option value="Video">Video</option>
                              <option value="Other">Other</option>
                            </select>
                          </label>
                          <label>
                            Title
                            <input value={evidenceTitle} onChange={(event) => setEvidenceTitle(event.target.value)} maxLength={200} required />
                          </label>
                          <label>
                            Description
                            <textarea value={evidenceDescription} onChange={(event) => setEvidenceDescription(event.target.value)} rows={3} required />
                          </label>
                          <label>
                            Evidence URL (optional)
                            <input type="url" value={evidenceUrl} onChange={(event) => setEvidenceUrl(event.target.value)} maxLength={1000} placeholder="https://..." />
                          </label>
                          <button type="submit" disabled={busyTaskId !== null}>
                            {busyTaskId === task.id ? "Submitting..." : "Send for Review"}
                          </button>
                          <button type="button" onClick={() => setActiveEvidenceTaskId(null)} disabled={busyTaskId !== null}>
                            Cancel
                          </button>
                        </form>
                      )}
                    </div>
                  )}

                  {task.status === "Submitted" && (
                    <p>Your evidence is waiting for engineer review.</p>
                  )}
                  {task.status === "Verified" && (
                    <p>This task has been verified by your engineer.</p>
                  )}
                </div>
              </div>
            ))}
          </>
        ) : (
          <div className="sp-empty">
            <h3>Your plan is being prepared</h3>
            <p>
              Your development request is in progress. The published plan will
              appear here once your engineer sends it to you.
            </p>
          </div>
        )}

        <div className="sp-next-plan-action">
          <div>
            <strong>
              {canRequestNewPlan
                ? "Ready for your next step?"
                : "Your development journey"}
            </strong>
            <p>
              {canRequestNewPlan
                ? "Your current plan is fully completed and verified. You can request your next plan."
                : plan
                  ? "Complete your current tasks and get them verified by your engineer to unlock your next development plan."
                  : "Your development request is being processed by the TalentBridge team."}
            </p>
          </div>
          <button
            className="sp-request-button"
            onClick={handleRequestNewPlan}
            disabled={!canRequestNewPlan || requestingPlan}
            title={!canRequestNewPlan ? "Complete and verify all current tasks first" : "Request your next development plan"}
          >
            {requestingPlan
              ? "Submitting..."
              : canRequestNewPlan
                ? "Request New Development Plan"
                : "Next Plan Locked"}
          </button>
        </div>

        {requestMessage && (
          <p className="sp-request-success">{requestMessage}</p>
        )}

        {requestError && (
          <p className="sp-request-error">{requestError}</p>
        )}
      </article>

      <p className="sp-footer">Your growth, supported by people and AI.</p>
    </section>
  );
}












