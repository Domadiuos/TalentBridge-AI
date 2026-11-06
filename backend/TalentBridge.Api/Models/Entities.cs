using System.ComponentModel.DataAnnotations;

namespace TalentBridge.Api.Models;

public enum EvidenceStatus
{
    SelfReported,
    EvidenceSubmitted,
    UnderVerification,
    EngineerVerified,
    Rejected
}

public enum RequestStatus
{
    Requested,
    AiDrafted,
    QualityReview,
    EngineerReview,
    Published,
    Rejected,
    Cancelled,
    RevisionRequested
}

public enum PlanStatus
{
    Draft,
    Published,
    Superseded
}

public enum TaskStatus
{
    NotStarted,
    InProgress,
    Submitted,
    Verified,
    NeedsRevision
}

public class Student
{
    public int Id { get; set; }

    [MaxLength(150)]
    public string FullName { get; set; } = string.Empty;

    [MaxLength(150)]
    public string Email { get; set; } = string.Empty;

    [MaxLength(150)]
    public string Major { get; set; } = string.Empty;

    public string Interests { get; set; } = string.Empty;
    public string CareerGoals { get; set; } = string.Empty;

    public bool IsDemoData { get; set; } = true;
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    public ICollection<StudentProject> Projects { get; set; } = new List<StudentProject>();
    public ICollection<StudentEvidence> EvidenceItems { get; set; } = new List<StudentEvidence>();
    public ICollection<DevelopmentRequest> DevelopmentRequests { get; set; } = new List<DevelopmentRequest>();
}

public class StudentProject
{
    public int Id { get; set; }
    public int StudentId { get; set; }

    [MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    [MaxLength(500)]
    public string Technologies { get; set; } = string.Empty;

    public DateTime? StartedAt { get; set; }
    public DateTime? CompletedAt { get; set; }

    public Student Student { get; set; } = null!;
}

public class StudentEvidence
{
    public int Id { get; set; }
    public int StudentId { get; set; }
    public int? PlanTaskId { get; set; }

    [MaxLength(100)]
    public string EvidenceType { get; set; } = string.Empty;

    [MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    [MaxLength(1000)]
    public string? Url { get; set; }

    public EvidenceStatus Status { get; set; } = EvidenceStatus.SelfReported;

    [MaxLength(150)]
    public string? ReviewedBy { get; set; }

    public string? ReviewNotes { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime? ReviewedAtUtc { get; set; }

    public Student Student { get; set; } = null!;
    public PlanTask? PlanTask { get; set; }
}

public class DevelopmentRequest
{
    public int Id { get; set; }
    public int StudentId { get; set; }

    public RequestStatus Status { get; set; } = RequestStatus.Requested;

    public DateTime RequestedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAtUtc { get; set; }

    [MaxLength(150)]
    public string? QualityReviewer { get; set; }

    [MaxLength(150)]
    public string? AssignedEngineer { get; set; }

    public string? ReviewNotes { get; set; }

    public Student Student { get; set; } = null!;
    public ProfileSnapshot? ProfileSnapshot { get; set; }
    public AiRecommendation? AiRecommendation { get; set; }
    public ICollection<DevelopmentPlan> Plans { get; set; } = new List<DevelopmentPlan>();
}

public class ProfileSnapshot
{
    public int Id { get; set; }
    public int DevelopmentRequestId { get; set; }

    // Immutable JSON copy of the student's profile at request time.
    public string SnapshotJson { get; set; } = string.Empty;

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    public DevelopmentRequest DevelopmentRequest { get; set; } = null!;
}

public class AiRecommendation
{
    public int Id { get; set; }
    public int DevelopmentRequestId { get; set; }

    // Original AI response. Never overwrite this after generation.
    public string OriginalResponseJson { get; set; } = string.Empty;

    public string Summary { get; set; } = string.Empty;
    public DateTime GeneratedAtUtc { get; set; } = DateTime.UtcNow;

    [MaxLength(100)]
    public string ModelName { get; set; } = string.Empty;

    public DevelopmentRequest DevelopmentRequest { get; set; } = null!;
}

public class DevelopmentPlan
{
    public int Id { get; set; }
    public int DevelopmentRequestId { get; set; }

    public int Version { get; set; } = 1;
    public PlanStatus Status { get; set; } = PlanStatus.Draft;

    [MaxLength(150)]
    public string? EngineerName { get; set; }

    public string? EngineerNotes { get; set; }

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime? PublishedAtUtc { get; set; }

    // SQL Server concurrency token.
    public byte[] RowVersion { get; set; } = Array.Empty<byte>();

    public DevelopmentRequest DevelopmentRequest { get; set; } = null!;
    public ICollection<PlanTask> Tasks { get; set; } = new List<PlanTask>();
}

public class PlanTask
{
    public int Id { get; set; }
    public int DevelopmentPlanId { get; set; }

    [MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    [MaxLength(30)]
    public string Priority { get; set; } = "Medium";

    public DateTime? DueDateUtc { get; set; }
    public TaskStatus Status { get; set; } = TaskStatus.NotStarted;

    public DevelopmentPlan DevelopmentPlan { get; set; } = null!;
    public ICollection<StudentEvidence> EvidenceItems { get; set; } = new List<StudentEvidence>();
}

public class AuditLog
{
    public long Id { get; set; }

    [MaxLength(100)]
    public string EntityType { get; set; } = string.Empty;

    public string EntityId { get; set; } = string.Empty;

    [MaxLength(150)]
    public string Actor { get; set; } = string.Empty;

    [MaxLength(50)]
    public string ActorRole { get; set; } = string.Empty;

    [MaxLength(100)]
    public string Action { get; set; } = string.Empty;

    public string? DetailsJson { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}

