using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TalentBridge.Api.Data;
using TalentBridge.Api.Models;
using TalentBridge.Api.Services;

namespace TalentBridge.Api.Controllers;


public sealed record QualityRevisionInput(string ReviewerName, string Notes);
public sealed record QualityRejectInput(string ReviewerName, string Reason);
public sealed record QualityReviewInput(
    string ReviewerName,
    string EngineerName,
    string Notes);

public sealed record EngineerDraftInput(
    string EngineerName,
    string? EngineerNotes);

public sealed record PlanTaskInput(
    string EngineerName,
    string Title,
    string Description,
    string Priority,
    DateTime? DueDateUtc);

public sealed record PublishPlanInput(string EngineerName);
public sealed record StudentTaskInput(int StudentId);

public sealed record SubmitTaskEvidenceInput(
    int StudentId,
    string EvidenceType,
    string Title,
    string Description,
    string? Url);

public sealed record ReviewTaskEvidenceInput(
    string EngineerName,
    bool Approved,
    string? Notes);
[ApiController]
[Route("api/development-requests")]
public class DevelopmentRequestsController(
    AppDbContext db,
    GeminiService geminiService) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetRequests(CancellationToken cancellationToken)
    {
        var requests = await db.DevelopmentRequests
            .Include(r => r.Student)
            .Include(r => r.AiRecommendation)
            .Include(r => r.Plans)
                .ThenInclude(p => p.Tasks)
                    .ThenInclude(t => t.EvidenceItems)
            .OrderByDescending(r => r.RequestedAtUtc)
            .ToListAsync(cancellationToken);

        return Ok(requests.Select(r => new
        {
            id = r.Id,
            studentId = r.StudentId,
            studentName = r.Student.FullName,
            major = r.Student.Major,
            status = r.Status.ToString(),
            requestedAtUtc = r.RequestedAtUtc,
            qualityReviewer = r.QualityReviewer,
            assignedEngineer = r.AssignedEngineer,
            reviewNotes = r.ReviewNotes,
            aiRecommendation = r.AiRecommendation == null ? null : new
            {
                summary = r.AiRecommendation.Summary,
                generatedAtUtc = r.AiRecommendation.GeneratedAtUtc
            },
            draftPlan = r.Plans
                .Where(p => p.Status == PlanStatus.Draft)
                .OrderByDescending(p => p.Version)
                .Select(p => new
                {
                    p.Id,
                    version = p.Version,
                    status = p.Status.ToString(),
                    engineerName = p.EngineerName,
                    tasks = p.Tasks.Select(t => new
                    {
                        t.Id,
                        t.Title,
                        t.Description,
                        t.Priority,
                        status = t.Status.ToString()
                    })
                }).FirstOrDefault(),
            publishedPlan = r.Plans
                .Where(p => p.Status == PlanStatus.Published)
                .OrderByDescending(p => p.Version)
                .Select(p => new
                {
                    p.Id,
                    version = p.Version,
                    status = p.Status.ToString(),
                    engineerName = p.EngineerName,
                    tasks = p.Tasks.Select(t => new
                    {
                        t.Id,
                        t.Title,
                        t.Description,
                        t.Priority,
                        status = t.Status.ToString()
                    })
                }).FirstOrDefault()
        }).ToList());
    }
    [HttpPost("{studentId:int}/request-plan")]
    public async Task<IActionResult> RequestPlan(
        int studentId,
        CancellationToken cancellationToken)
    {
        var student = await db.Students
            .Include(s => s.Projects)
            .Include(s => s.EvidenceItems)
            .FirstOrDefaultAsync(s => s.Id == studentId, cancellationToken);

        if (student is null)
            return NotFound(new { error = "Student not found." });

        var hasActiveRequest = await db.DevelopmentRequests
            .Include(r => r.Plans)
                .ThenInclude(p => p.Tasks)
                    .ThenInclude(t => t.EvidenceItems)
            .Where(r => r.StudentId == studentId)
            .AnyAsync(r =>
                r.Status == RequestStatus.Requested ||
                r.Status == RequestStatus.AiDrafted ||
                r.Status == RequestStatus.QualityReview ||
                r.Status == RequestStatus.EngineerReview ||
                r.Plans.Any(p =>
                    p.Status == PlanStatus.Published &&
                    (p.Tasks.Count == 0 ||
                     p.Tasks.Any(t => t.Status != TalentBridge.Api.Models.TaskStatus.Verified))),
                cancellationToken);

        if (hasActiveRequest)
            return Conflict(new
            {
                error = "You already have an active development plan. Complete and verify all tasks before requesting another plan."
            });

        var snapshotData = new
        {
            student.Id,
            student.FullName,
            student.Major,
            student.Interests,
            student.CareerGoals,
            student.IsDemoData,
            Projects = student.Projects.Select(p => new
            {
                p.Id,
                p.Title,
                p.Description,
                p.Technologies,
                p.StartedAt,
                p.CompletedAt
            }),
            Evidence = student.EvidenceItems.Select(e => new
            {
                e.Id,
                e.EvidenceType,
                e.Title,
                e.Description,
                e.Url,
                Status = e.Status.ToString(),
                e.CreatedAtUtc
            })
        };

        var snapshotJson = JsonSerializer.Serialize(snapshotData);

        await using var transaction =
            await db.Database.BeginTransactionAsync(cancellationToken);

        var request = new DevelopmentRequest
        {
            StudentId = student.Id,
            Status = RequestStatus.Requested,
            RequestedAtUtc = DateTime.UtcNow
        };

        var snapshot = new ProfileSnapshot
        {
            SnapshotJson = snapshotJson,
            CreatedAtUtc = DateTime.UtcNow,
            DevelopmentRequest = request
        };

        db.DevelopmentRequests.Add(request);
        db.ProfileSnapshots.Add(snapshot);

        db.AuditLogs.Add(new AuditLog
        {
            EntityType = "DevelopmentRequest",
            Actor = student.FullName,
            ActorRole = "Student",
            Action = "PlanRequested",
            DetailsJson = JsonSerializer.Serialize(new
            {
                StudentId = student.Id,
                IsDemoData = student.IsDemoData
            })
        });

        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return CreatedAtAction(
            nameof(GetRequest),
            new { requestId = request.Id },
            new
            {
                requestId = request.Id,
                studentId = student.Id,
                studentName = student.FullName,
                status = request.Status.ToString(),
                snapshotId = snapshot.Id,
                message = "Development plan request created successfully."
            });
    }

    [HttpPost("{requestId:int}/analyze")]
    public async Task<IActionResult> AnalyzeRequest(
        int requestId,
        CancellationToken cancellationToken)
    {
        var request = await db.DevelopmentRequests
            .Include(r => r.ProfileSnapshot)
            .Include(r => r.AiRecommendation)
            .Include(r => r.Student)
            .FirstOrDefaultAsync(r => r.Id == requestId, cancellationToken);

        if (request is null)
            return NotFound(new { error = "Development request not found." });

        var isRevision = request.Status == RequestStatus.RevisionRequested;

        if (request.Status != RequestStatus.Requested && !isRevision)
            return Conflict(new
            {
                error = "Only new requests or requests awaiting AI revision can be analyzed.",
                currentStatus = request.Status.ToString()
            });

        if (request.ProfileSnapshot is null)
            return BadRequest(new { error = "Profile snapshot is missing." });

        if (!isRevision && request.AiRecommendation is not null)
            return Conflict(new { error = "An AI recommendation already exists." });

        if (isRevision && request.AiRecommendation is null)
            return BadRequest(new { error = "There is no previous AI recommendation to revise." });

        try
        {
            var originalJson = await geminiService.AnalyzeProfileSnapshotAsync(
                request.ProfileSnapshot.SnapshotJson,
                isRevision ? request.ReviewNotes : null,
                cancellationToken);

            using var resultDocument = JsonDocument.Parse(originalJson);
            var root = resultDocument.RootElement.Clone();

            if (root.ValueKind != JsonValueKind.Object ||
                !root.TryGetProperty("summary", out var summaryElement) ||
                summaryElement.ValueKind != JsonValueKind.String)
            {
                return StatusCode(502, new
                {
                    error = "AI response does not contain a valid summary."
                });
            }

            using var snapshotDocument =
                JsonDocument.Parse(request.ProfileSnapshot.SnapshotJson);

            var validEvidenceIds = snapshotDocument.RootElement
                .GetProperty("Evidence")
                .EnumerateArray()
                .Select(e => e.GetProperty("Id").GetInt32())
                .ToHashSet();

            var invalidEvidenceIds = new HashSet<int>();

            ValidateEvidenceReferences(
                root,
                validEvidenceIds,
                invalidEvidenceIds);

            if (invalidEvidenceIds.Count > 0)
            {
                return StatusCode(502, new
                {
                    error = "AI returned evidence IDs that do not exist in the profile snapshot.",
                    invalidEvidenceIds = invalidEvidenceIds.ToArray()
                });
            }

            var summary = summaryElement.GetString() ?? string.Empty;

            var modelName = "configured-gemini-model";

            var now = DateTime.UtcNow;
            var previousRecommendation = request.AiRecommendation;

            if (isRevision && previousRecommendation is not null)
            {
                db.AuditLogs.Add(new AuditLog
                {
                    EntityType = "DevelopmentRequest",
                    EntityId = request.Id.ToString(),
                    Actor = "TalentBridge AI",
                    ActorRole = "AI",
                    Action = "RecommendationRevised",
                    DetailsJson = JsonSerializer.Serialize(new
                    {
                        RequestId = request.Id,
                        RevisionFeedback = request.ReviewNotes,
                        PreviousRecommendation = new
                        {
                            previousRecommendation.OriginalResponseJson,
                            previousRecommendation.Summary,
                            previousRecommendation.GeneratedAtUtc,
                            previousRecommendation.ModelName
                        },
                        EvidenceReferencesValidated = true
                    })
                });

                previousRecommendation.OriginalResponseJson = originalJson;
                previousRecommendation.Summary = summary;
                previousRecommendation.GeneratedAtUtc = now;
                previousRecommendation.ModelName = modelName;
            }
            else
            {
                var recommendation = new AiRecommendation
                {
                    DevelopmentRequestId = request.Id,
                    OriginalResponseJson = originalJson,
                    Summary = summary,
                    GeneratedAtUtc = now,
                    ModelName = modelName
                };

                db.AiRecommendations.Add(recommendation);

                db.AuditLogs.Add(new AuditLog
                {
                    EntityType = "DevelopmentRequest",
                    EntityId = request.Id.ToString(),
                    Actor = "TalentBridge AI",
                    ActorRole = "AI",
                    Action = "RecommendationGenerated",
                    DetailsJson = JsonSerializer.Serialize(new
                    {
                        RequestId = request.Id,
                        EvidenceReferencesValidated = true
                    })
                });
            }

            request.Status = RequestStatus.AiDrafted;
            request.UpdatedAtUtc = now;

            await db.SaveChangesAsync(cancellationToken);

            return Ok(new
            {
                requestId = request.Id,
                status = request.Status.ToString(),
                summary,
                recommendation = root,
                evidenceReferencesValidated = true,
                message = "AI recommendation generated and saved. No plan was published."
            });
        }
        catch (HttpRequestException)
        {
            return StatusCode(502, new
            {
                error = "AI provider request failed."
            });
        }
        catch (JsonException)
        {
            return StatusCode(502, new
            {
                error = "AI returned invalid JSON."
            });
        }
        catch (InvalidOperationException ex)
        {
            return StatusCode(500, new
            {
                error = ex.Message
            });
        }
    }

    private static void ValidateEvidenceReferences(
        JsonElement element,
        HashSet<int> validIds,
        HashSet<int> invalidIds)
    {
        if (element.ValueKind == JsonValueKind.Object)
        {
            foreach (var property in element.EnumerateObject())
            {
                if (property.NameEquals("evidenceIds"))
                {
                    if (property.Value.ValueKind != JsonValueKind.Array)
                        throw new JsonException("evidenceIds must be an array.");

                    foreach (var idElement in property.Value.EnumerateArray())
                    {
                        if (!idElement.TryGetInt32(out var id))
                            throw new JsonException("Evidence IDs must be integers.");

                        if (!validIds.Contains(id))
                            invalidIds.Add(id);
                    }
                }
                else
                {
                    ValidateEvidenceReferences(property.Value, validIds, invalidIds);
                }
            }
        }
        else if (element.ValueKind == JsonValueKind.Array)
        {
            foreach (var item in element.EnumerateArray())
                ValidateEvidenceReferences(item, validIds, invalidIds);
        }
    }



    [HttpPost("{requestId:int}/request-revision")]
    public async Task<IActionResult> RequestAiRevision(
        int requestId,
        [FromBody] QualityRevisionInput input,
        CancellationToken cancellationToken)
    {
        if (input is null ||
            string.IsNullOrWhiteSpace(input.ReviewerName) ||
            string.IsNullOrWhiteSpace(input.Notes))
            return BadRequest(new { error = "Reviewer name and revision notes are required." });

        var request = await db.DevelopmentRequests
            .Include(r => r.AiRecommendation)
            .FirstOrDefaultAsync(r => r.Id == requestId, cancellationToken);

        if (request is null)
            return NotFound(new { error = "Development request not found." });

        if (request.Status != RequestStatus.AiDrafted || request.AiRecommendation is null)
            return Conflict(new { error = "Only AI-drafted requests can be sent for revision." });

        var reviewer = input.ReviewerName.Trim();
        var notes = input.Notes.Trim();

        request.QualityReviewer = reviewer;
        request.ReviewNotes = notes;
        request.Status = RequestStatus.RevisionRequested;
        request.UpdatedAtUtc = DateTime.UtcNow;

        db.AuditLogs.Add(new AuditLog
        {
            EntityType = "DevelopmentRequest",
            EntityId = request.Id.ToString(),
            Actor = reviewer,
            ActorRole = "QualityTeam",
            Action = "AiRevisionRequested",
            DetailsJson = JsonSerializer.Serialize(new
            {
                RequestId = request.Id,
                Notes = notes,
                PreviousSummary = request.AiRecommendation.Summary
            })
        });

        await db.SaveChangesAsync(cancellationToken);

        return Ok(new
        {
            requestId = request.Id,
            status = request.Status.ToString(),
            message = "AI revision requested. The previous recommendation remains preserved."
        });
    }

    [HttpPost("{requestId:int}/reject")]
    public async Task<IActionResult> RejectRequest(
        int requestId,
        [FromBody] QualityRejectInput input,
        CancellationToken cancellationToken)
    {
        if (input is null ||
            string.IsNullOrWhiteSpace(input.ReviewerName) ||
            string.IsNullOrWhiteSpace(input.Reason))
            return BadRequest(new { error = "Reviewer name and rejection reason are required." });

        var request = await db.DevelopmentRequests
            .FirstOrDefaultAsync(r => r.Id == requestId, cancellationToken);

        if (request is null)
            return NotFound(new { error = "Development request not found." });

        if (request.Status != RequestStatus.AiDrafted)
            return Conflict(new { error = "Only AI-drafted requests can be rejected by Quality Team." });

        var reviewer = input.ReviewerName.Trim();
        var reason = input.Reason.Trim();

        request.QualityReviewer = reviewer;
        request.ReviewNotes = reason;
        request.Status = RequestStatus.Rejected;
        request.UpdatedAtUtc = DateTime.UtcNow;

        db.AuditLogs.Add(new AuditLog
        {
            EntityType = "DevelopmentRequest",
            EntityId = request.Id.ToString(),
            Actor = reviewer,
            ActorRole = "QualityTeam",
            Action = "QualityRejected",
            DetailsJson = JsonSerializer.Serialize(new
            {
                RequestId = request.Id,
                Reason = reason
            })
        });

        await db.SaveChangesAsync(cancellationToken);

        return Ok(new
        {
            requestId = request.Id,
            status = request.Status.ToString(),
            reviewNotes = request.ReviewNotes,
            message = "Request rejected by Quality Team."
        });
    }
    [HttpPost("{requestId:int}/quality-review")]
    public async Task<IActionResult> SubmitQualityReview(
        int requestId,
        [FromBody] QualityReviewInput input,
        CancellationToken cancellationToken)
    {
        if (input is null ||
            string.IsNullOrWhiteSpace(input.ReviewerName) ||
            string.IsNullOrWhiteSpace(input.EngineerName) ||
            string.IsNullOrWhiteSpace(input.Notes))
        {
            return BadRequest(new
            {
                error = "Reviewer name, engineer name, and review notes are required."
            });
        }

        var request = await db.DevelopmentRequests
            .Include(r => r.Student)
            .Include(r => r.AiRecommendation)
            .FirstOrDefaultAsync(
                r => r.Id == requestId,
                cancellationToken);

        if (request is null)
            return NotFound(new { error = "Development request not found." });

        if (request.Status != RequestStatus.AiDrafted)
        {
            return Conflict(new
            {
                error = "Only AI-drafted requests can be forwarded by Quality Team.",
                currentStatus = request.Status.ToString()
            });
        }

        if (request.AiRecommendation is null)
        {
            return BadRequest(new
            {
                error = "AI recommendation must exist before quality review."
            });
        }

        await using var transaction =
            await db.Database.BeginTransactionAsync(cancellationToken);

        request.QualityReviewer = input.ReviewerName.Trim();
        request.AssignedEngineer = input.EngineerName.Trim();
        request.ReviewNotes = input.Notes.Trim();
        request.Status = RequestStatus.EngineerReview;
        request.UpdatedAtUtc = DateTime.UtcNow;

        db.AuditLogs.Add(new AuditLog
        {
            EntityType = "DevelopmentRequest",
            EntityId = request.Id.ToString(),
            Actor = input.ReviewerName.Trim(),
            ActorRole = "QualityTeam",
            Action = "ForwardedToEngineer",
            DetailsJson = JsonSerializer.Serialize(new
            {
                RequestId = request.Id,
                StudentId = request.StudentId,
                EngineerName = input.EngineerName.Trim(),
                Notes = input.Notes.Trim()
            })
        });

        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return Ok(new
        {
            requestId = request.Id,
            studentName = request.Student.FullName,
            status = request.Status.ToString(),
            qualityReviewer = request.QualityReviewer,
            assignedEngineer = request.AssignedEngineer,
            reviewNotes = request.ReviewNotes,
            message = "Quality review completed. Request forwarded to engineer."
        });
    }

    [HttpPost("{requestId:int}/reopen-for-revision")]
    public async Task<IActionResult> ReopenForRevision(
        int requestId,
        [FromBody] QualityReviewInput input,
        CancellationToken cancellationToken)
    {
        if (input is null ||
            string.IsNullOrWhiteSpace(input.ReviewerName) ||
            string.IsNullOrWhiteSpace(input.EngineerName) ||
            string.IsNullOrWhiteSpace(input.Notes))
            return BadRequest(new { error = "Reviewer, engineer, and notes are required." });

        var request = await db.DevelopmentRequests
            .Include(r => r.Plans)
            .FirstOrDefaultAsync(r => r.Id == requestId, cancellationToken);

        if (request is null)
            return NotFound(new { error = "Development request not found." });

        if (request.Status != RequestStatus.Published ||
            !request.Plans.Any(p => p.Status == PlanStatus.Published))
            return Conflict(new { error = "Only requests with a published plan can be reopened." });

        if (request.Plans.Any(p => p.Status == PlanStatus.Draft))
            return Conflict(new { error = "A draft plan already exists." });

        await using var transaction =
            await db.Database.BeginTransactionAsync(cancellationToken);

        request.QualityReviewer = input.ReviewerName.Trim();
        request.AssignedEngineer = input.EngineerName.Trim();
        request.ReviewNotes = input.Notes.Trim();
        request.Status = RequestStatus.EngineerReview;
        request.UpdatedAtUtc = DateTime.UtcNow;

        db.AuditLogs.Add(new AuditLog
        {
            EntityType = "DevelopmentRequest",
            EntityId = request.Id.ToString(),
            Actor = input.ReviewerName.Trim(),
            ActorRole = "QualityTeam",
            Action = "PublishedRequestReopenedForRevision",
            DetailsJson = JsonSerializer.Serialize(new
            {
                RequestId = request.Id,
                EngineerName = input.EngineerName.Trim(),
                Notes = input.Notes.Trim()
            })
        });

        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return Ok(new
        {
            requestId = request.Id,
            status = request.Status.ToString(),
            assignedEngineer = request.AssignedEngineer,
            message = "Request reopened successfully."
        });
    }
    [HttpPost("{requestId:int}/engineer-draft")]
    public async Task<IActionResult> CreateEngineerDraft(
        int requestId,
        [FromBody] EngineerDraftInput input,
        CancellationToken cancellationToken)
    {
        if (input is null || string.IsNullOrWhiteSpace(input.EngineerName))
        {
            return BadRequest(new
            {
                error = "Engineer name is required."
            });
        }

        var request = await db.DevelopmentRequests
            .Include(r => r.AiRecommendation)
            .Include(r => r.Plans)
            .FirstOrDefaultAsync(
                r => r.Id == requestId,
                cancellationToken);

        if (request is null)
            return NotFound(new { error = "Development request not found." });

        if (request.Status != RequestStatus.EngineerReview)
        {
            return Conflict(new
            {
                error = "Only requests assigned for engineer review can receive a draft.",
                currentStatus = request.Status.ToString()
            });
        }

        if (!string.Equals(
            request.AssignedEngineer,
            input.EngineerName.Trim(),
            StringComparison.OrdinalIgnoreCase))
        {
            return Forbid();
        }

        if (request.AiRecommendation is null)
        {
            return BadRequest(new
            {
                error = "AI recommendation is required."
            });
        }

        if (request.Plans.Any(p => p.Status == PlanStatus.Draft))
        {
            return Conflict(new
            {
                error = "A draft plan already exists for this request."
            });
        }

        List<(string Title, string Description)> developmentAreas;

        try
        {
            using var document = JsonDocument.Parse(
                request.AiRecommendation.OriginalResponseJson);

            if (!document.RootElement.TryGetProperty(
                "developmentAreas", out var areasElement) ||
                areasElement.ValueKind != JsonValueKind.Array)
            {
                return BadRequest(new
                {
                    error = "AI recommendation does not contain valid development areas."
                });
            }

            developmentAreas = areasElement
                .EnumerateArray()
                .Select(x =>
                {
                    if (x.ValueKind == JsonValueKind.String)
                    {
                        var title = x.GetString()?.Trim() ?? string.Empty;
                        return (Title: title, Description: "AI suggested development area.");
                    }

                    if (x.ValueKind == JsonValueKind.Object)
                    {
                        var title = x.TryGetProperty("title", out var titleElement) &&
                                    titleElement.ValueKind == JsonValueKind.String
                            ? titleElement.GetString()?.Trim() ?? string.Empty
                            : string.Empty;

                        var reasoning = x.TryGetProperty("reasoning", out var reasoningElement) &&
                                        reasoningElement.ValueKind == JsonValueKind.String
                            ? reasoningElement.GetString()?.Trim() ?? string.Empty
                            : string.Empty;

                        var evidenceIds = x.TryGetProperty("evidenceIds", out var evidenceElement) &&
                                          evidenceElement.ValueKind == JsonValueKind.Array
                            ? string.Join(", ", evidenceElement.EnumerateArray()
                                .Where(e => e.ValueKind == JsonValueKind.Number && e.TryGetInt32(out _))
                                .Select(e => e.GetInt32()))
                            : string.Empty;

                        var description = reasoning;

                        if (!string.IsNullOrWhiteSpace(evidenceIds))
                            description += " Evidence IDs: " + evidenceIds + ".";

                        return (Title: title, Description: description);
                    }

                    return (Title: string.Empty, Description: string.Empty);
                })
                .Where(x => !string.IsNullOrWhiteSpace(x.Title))
                .GroupBy(x => x.Title, StringComparer.OrdinalIgnoreCase)
                .Select(g => g.First())
                .ToList();
        }
        catch (JsonException)
        {
            return BadRequest(new
            {
                error = "Stored AI recommendation is not valid JSON."
            });
        }

        if (developmentAreas.Count == 0)
        {
            return BadRequest(new
            {
                error = "No development areas were found to create draft tasks."
            });
        }

        await using var transaction =
            await db.Database.BeginTransactionAsync(cancellationToken);

        var nextVersion = request.Plans
            .Select(p => p.Version)
            .DefaultIfEmpty(0)
            .Max() + 1;

        var plan = new DevelopmentPlan
        {
            DevelopmentRequestId = request.Id,
            Version = nextVersion,
            Status = PlanStatus.Draft,
            EngineerName = input.EngineerName.Trim(),
            EngineerNotes = input.EngineerNotes?.Trim(),
            CreatedAtUtc = DateTime.UtcNow,
            Tasks = developmentAreas.Select(area => new PlanTask
            {
                Title = area.Title.Length > 200 ? area.Title[..200] : area.Title,
                Description = string.IsNullOrWhiteSpace(area.Description)
                    ? "Engineer review required: define practical activities and measurable completion criteria."
                    : area.Description,
                Priority = "Medium",
                Status = TalentBridge.Api.Models.TaskStatus.NotStarted
            }).ToList()
        };

        db.DevelopmentPlans.Add(plan);

        db.AuditLogs.Add(new AuditLog
        {
            EntityType = "DevelopmentPlan",
            EntityId = request.Id.ToString(),
            Actor = input.EngineerName.Trim(),
            ActorRole = "Engineer",
            Action = "DraftCreated",
            DetailsJson = JsonSerializer.Serialize(new
            {
                RequestId = request.Id,
                Version = nextVersion,
                TaskCount = developmentAreas.Count,
                Source = "AI development areas"
            })
        });

        request.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return Ok(new
        {
            requestId = request.Id,
            planId = plan.Id,
            version = plan.Version,
            status = plan.Status.ToString(),
            engineerName = plan.EngineerName,
            engineerNotes = plan.EngineerNotes,
            tasks = plan.Tasks.Select(t => new
            {
                t.Id,
                t.Title,
                t.Description,
                t.Priority,
                status = t.Status.ToString()
            }),
            message = "Engineer draft created successfully."
        });
    }
    [HttpGet("{requestId:int}/plans/{planId:int}")]
    public async Task<IActionResult> GetPlan(
        int requestId,
        int planId,
        CancellationToken cancellationToken)
    {
        var plan = await db.DevelopmentPlans
            .Include(p => p.Tasks)
            .Include(p => p.DevelopmentRequest)
            .ThenInclude(r => r.Student)
            .FirstOrDefaultAsync(
                p => p.Id == planId &&
                     p.DevelopmentRequestId == requestId,
                cancellationToken);

        if (plan is null)
            return NotFound(new { error = "Plan not found." });

        return Ok(new
        {
            plan.Id,
            plan.DevelopmentRequestId,
            studentName = plan.DevelopmentRequest.Student.FullName,
            version = plan.Version,
            status = plan.Status.ToString(),
            plan.EngineerName,
            plan.EngineerNotes,
            plan.CreatedAtUtc,
            plan.PublishedAtUtc,
            tasks = plan.Tasks.OrderBy(t => t.Id).Select(t => new
            {
                t.Id,
                t.Title,
                t.Description,
                t.Priority,
                t.DueDateUtc,
                status = t.Status.ToString()
            })
        });
    }

    [HttpPost("{requestId:int}/plans/{planId:int}/tasks")]
    public async Task<IActionResult> AddPlanTask(
        int requestId,
        int planId,
        [FromBody] PlanTaskInput input,
        CancellationToken cancellationToken)
    {
        if (input is null ||
            string.IsNullOrWhiteSpace(input.EngineerName) ||
            string.IsNullOrWhiteSpace(input.Title) ||
            string.IsNullOrWhiteSpace(input.Description) ||
            string.IsNullOrWhiteSpace(input.Priority))
        {
            return BadRequest(new
            {
                error = "Engineer name, title, description, and priority are required."
            });
        }

        if (input.Title.Trim().Length > 200)
            return BadRequest(new { error = "Task title cannot exceed 200 characters." });

        var priority = input.Priority.Trim();
        if (!new[] { "Low", "Medium", "High", "Critical" }
            .Contains(priority, StringComparer.OrdinalIgnoreCase))
        {
            return BadRequest(new
            {
                error = "Priority must be Low, Medium, High, or Critical."
            });
        }

        var plan = await db.DevelopmentPlans
            .Include(p => p.Tasks)
            .Include(p => p.DevelopmentRequest)
            .FirstOrDefaultAsync(
                p => p.Id == planId &&
                     p.DevelopmentRequestId == requestId,
                cancellationToken);

        if (plan is null)
            return NotFound(new { error = "Plan not found." });

        if (plan.Status != PlanStatus.Draft ||
            plan.DevelopmentRequest.Status != RequestStatus.EngineerReview)
        {
            return Conflict(new { error = "Only an unpublished draft can be edited." });
        }

        if (!string.Equals(
            plan.EngineerName,
            input.EngineerName.Trim(),
            StringComparison.OrdinalIgnoreCase) ||
            !string.Equals(
                plan.DevelopmentRequest.AssignedEngineer,
                input.EngineerName.Trim(),
                StringComparison.OrdinalIgnoreCase))
        {
            return Forbid();
        }

        var task = new PlanTask
        {
            DevelopmentPlanId = plan.Id,
            Title = input.Title.Trim(),
            Description = input.Description.Trim(),
            Priority = priority,
            DueDateUtc = input.DueDateUtc,
            Status = TalentBridge.Api.Models.TaskStatus.NotStarted
        };

        await using var transaction =
            await db.Database.BeginTransactionAsync(cancellationToken);

        try
        {
            db.PlanTasks.Add(task);
            plan.DevelopmentRequest.UpdatedAtUtc = DateTime.UtcNow;

            // Save first so SQL Server generates the real task ID.
            await db.SaveChangesAsync(cancellationToken);

            db.AuditLogs.Add(new AuditLog
            {
                EntityType = "PlanTask",
                EntityId = task.Id.ToString(),
                Actor = input.EngineerName.Trim(),
                ActorRole = "Engineer",
                Action = "TaskAdded",
                DetailsJson = JsonSerializer.Serialize(new
                {
                    PlanId = plan.Id,
                    RequestId = requestId,
                    task.Title,
                    task.Description,
                    task.Priority,
                    task.DueDateUtc
                })
            });

            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        }
        catch
        {
            await transaction.RollbackAsync(cancellationToken);
            throw;
        }

        return Ok(new
        {
            task.Id,
            task.Title,
            task.Description,
            task.Priority,
            task.DueDateUtc,
            status = task.Status.ToString(),
            message = "Task added successfully."
        });
    }

    [HttpPut("{requestId:int}/plans/{planId:int}/tasks/{taskId:int}")]
    public async Task<IActionResult> UpdatePlanTask(
        int requestId,
        int planId,
        int taskId,
        [FromBody] PlanTaskInput input,
        CancellationToken cancellationToken)
    {
        if (input is null ||
            string.IsNullOrWhiteSpace(input.EngineerName) ||
            string.IsNullOrWhiteSpace(input.Title) ||
            string.IsNullOrWhiteSpace(input.Description) ||
            string.IsNullOrWhiteSpace(input.Priority))
        {
            return BadRequest(new { error = "All task fields and engineer name are required." });
        }

        if (input.Title.Trim().Length > 200)
            return BadRequest(new { error = "Task title cannot exceed 200 characters." });

        var priority = input.Priority.Trim();
        if (!new[] { "Low", "Medium", "High", "Critical" }
            .Contains(priority, StringComparer.OrdinalIgnoreCase))
        {
            return BadRequest(new
            {
                error = "Priority must be Low, Medium, High, or Critical."
            });
        }

        var plan = await db.DevelopmentPlans
            .Include(p => p.DevelopmentRequest)
            .Include(p => p.Tasks)
            .FirstOrDefaultAsync(
                p => p.Id == planId &&
                     p.DevelopmentRequestId == requestId,
                cancellationToken);

        if (plan is null)
            return NotFound(new { error = "Plan not found." });

        if (plan.Status != PlanStatus.Draft ||
            plan.DevelopmentRequest.Status != RequestStatus.EngineerReview)
        {
            return Conflict(new { error = "Only an unpublished draft can be edited." });
        }

        if (!string.Equals(
            plan.EngineerName,
            input.EngineerName.Trim(),
            StringComparison.OrdinalIgnoreCase) ||
            !string.Equals(
                plan.DevelopmentRequest.AssignedEngineer,
                input.EngineerName.Trim(),
                StringComparison.OrdinalIgnoreCase))
        {
            return Forbid();
        }

        var task = plan.Tasks.FirstOrDefault(t => t.Id == taskId);
        if (task is null)
            return NotFound(new { error = "Task not found in this plan." });

        var before = new
        {
            task.Title,
            task.Description,
            task.Priority,
            task.DueDateUtc
        };

        task.Title = input.Title.Trim();
        task.Description = input.Description.Trim();
        task.Priority = priority;
        task.DueDateUtc = input.DueDateUtc;

        db.AuditLogs.Add(new AuditLog
        {
            EntityType = "PlanTask",
            EntityId = task.Id.ToString(),
            Actor = input.EngineerName.Trim(),
            ActorRole = "Engineer",
            Action = "TaskUpdated",
            DetailsJson = JsonSerializer.Serialize(new
            {
                PlanId = plan.Id,
                Before = before,
                After = new
                {
                    task.Title,
                    task.Description,
                    task.Priority,
                    task.DueDateUtc
                }
            })
        });

        plan.DevelopmentRequest.UpdatedAtUtc = DateTime.UtcNow;

        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            return Conflict(new
            {
                error = "The plan changed during this update. Reload it and try again."
            });
        }

        return Ok(new
        {
            task.Id,
            task.Title,
            task.Description,
            task.Priority,
            task.DueDateUtc,
            status = task.Status.ToString(),
            message = "Task updated successfully."
        });
    }

    [HttpDelete("{requestId:int}/plans/{planId:int}/tasks/{taskId:int}")]
    public async Task<IActionResult> DeletePlanTask(
        int requestId,
        int planId,
        int taskId,
        [FromQuery] string engineerName,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(engineerName))
            return BadRequest(new { error = "Engineer name is required." });

        var plan = await db.DevelopmentPlans
            .Include(p => p.DevelopmentRequest)
            .Include(p => p.Tasks)
            .FirstOrDefaultAsync(
                p => p.Id == planId &&
                     p.DevelopmentRequestId == requestId,
                cancellationToken);

        if (plan is null)
            return NotFound(new { error = "Plan not found." });

        if (plan.Status != PlanStatus.Draft ||
            plan.DevelopmentRequest.Status != RequestStatus.EngineerReview)
        {
            return Conflict(new { error = "Only an unpublished draft can be edited." });
        }

        if (!string.Equals(
            plan.EngineerName,
            engineerName.Trim(),
            StringComparison.OrdinalIgnoreCase) ||
            !string.Equals(
                plan.DevelopmentRequest.AssignedEngineer,
                engineerName.Trim(),
                StringComparison.OrdinalIgnoreCase))
        {
            return Forbid();
        }

        var task = plan.Tasks.FirstOrDefault(t => t.Id == taskId);
        if (task is null)
            return NotFound(new { error = "Task not found in this plan." });

        var deletedTask = new
        {
            task.Id,
            task.Title,
            task.Description,
            task.Priority,
            task.DueDateUtc
        };

        db.AuditLogs.Add(new AuditLog
        {
            EntityType = "PlanTask",
            EntityId = task.Id.ToString(),
            Actor = engineerName.Trim(),
            ActorRole = "Engineer",
            Action = "TaskDeleted",
            DetailsJson = JsonSerializer.Serialize(new
            {
                PlanId = plan.Id,
                DeletedTask = deletedTask
            })
        });

        db.PlanTasks.Remove(task);
        plan.DevelopmentRequest.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(cancellationToken);

        return Ok(new { message = "Task deleted successfully.", deletedTask });
    }

    [HttpPost("{requestId:int}/plans/{planId:int}/publish")]
    public async Task<IActionResult> PublishPlan(
        int requestId,
        int planId,
        [FromBody] PublishPlanInput input,
        CancellationToken cancellationToken)
    {
        if (input is null || string.IsNullOrWhiteSpace(input.EngineerName))
            return BadRequest(new { error = "Engineer name is required." });

        var plan = await db.DevelopmentPlans
            .Include(p => p.Tasks)
            .Include(p => p.DevelopmentRequest)
            .ThenInclude(r => r.Student)
            .FirstOrDefaultAsync(
                p => p.Id == planId &&
                     p.DevelopmentRequestId == requestId,
                cancellationToken);

        if (plan is null)
            return NotFound(new { error = "Plan not found." });

        if (plan.Status != PlanStatus.Draft ||
            plan.DevelopmentRequest.Status != RequestStatus.EngineerReview)
        {
            return Conflict(new { error = "Only a draft under engineer review can be published." });
        }

        if (!string.Equals(
            plan.EngineerName,
            input.EngineerName.Trim(),
            StringComparison.OrdinalIgnoreCase) ||
            !string.Equals(
                plan.DevelopmentRequest.AssignedEngineer,
                input.EngineerName.Trim(),
                StringComparison.OrdinalIgnoreCase))
        {
            return Forbid();
        }

        if (plan.Tasks.Count == 0)
            return BadRequest(new { error = "A plan must contain at least one task before publishing." });

        await using var transaction =
            await db.Database.BeginTransactionAsync(cancellationToken);

        var previousPublishedPlans = await db.DevelopmentPlans
            .Where(p =>
                p.DevelopmentRequestId == requestId &&
                p.Id != plan.Id &&
                p.Status == PlanStatus.Published)
            .ToListAsync(cancellationToken);

        foreach (var previousPlan in previousPublishedPlans)
        {
            previousPlan.Status = PlanStatus.Superseded;
        }

        plan.Status = PlanStatus.Published;
        plan.PublishedAtUtc = DateTime.UtcNow;
        plan.DevelopmentRequest.Status = RequestStatus.Published;
        plan.DevelopmentRequest.UpdatedAtUtc = DateTime.UtcNow;

        db.AuditLogs.Add(new AuditLog
        {
            EntityType = "DevelopmentPlan",
            EntityId = plan.Id.ToString(),
            Actor = input.EngineerName.Trim(),
            ActorRole = "Engineer",
            Action = "PlanPublished",
            DetailsJson = JsonSerializer.Serialize(new
            {
                RequestId = requestId,
                PlanId = plan.Id,
                plan.Version,
                StudentId = plan.DevelopmentRequest.StudentId,
                StudentName = plan.DevelopmentRequest.Student.FullName,
                TaskCount = plan.Tasks.Count,
                PublishedAtUtc = plan.PublishedAtUtc
            })
        });

        try
        {
            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            await transaction.RollbackAsync(cancellationToken);
            return Conflict(new
            {
                error = "The plan changed during publishing. Reload it and try again."
            });
        }

        return Ok(new
        {
            requestId,
            planId = plan.Id,
            studentId = plan.DevelopmentRequest.StudentId,
            studentName = plan.DevelopmentRequest.Student.FullName,
            version = plan.Version,
            status = plan.Status.ToString(),
            publishedAtUtc = plan.PublishedAtUtc,
            tasks = plan.Tasks.Select(t => new
            {
                t.Id,
                t.Title,
                t.Description,
                t.Priority,
                t.DueDateUtc,
                status = t.Status.ToString()
            }),
            message = "Development plan published successfully."
        });
    }
    [HttpGet("{requestId:int}")]
    public async Task<IActionResult> GetRequest(
        int requestId,
        CancellationToken cancellationToken)
    {
        var request = await db.DevelopmentRequests
            .Include(r => r.Student)
            .Include(r => r.ProfileSnapshot)
            .Include(r => r.AiRecommendation)
            .Include(r => r.Plans)
                .ThenInclude(p => p.Tasks)
                    .ThenInclude(t => t.EvidenceItems)
            .FirstOrDefaultAsync(
                r => r.Id == requestId,
                cancellationToken);

        if (request is null)
            return NotFound(new { error = "Development request not found." });

        var publishedPlan = request.Plans
            .Where(p => p.Status == PlanStatus.Published)
            .OrderByDescending(p => p.Version)
            .FirstOrDefault();

        var draftPlan = request.Plans
            .Where(p => p.Status == PlanStatus.Draft)
            .OrderByDescending(p => p.Version)
            .FirstOrDefault();

        return Ok(new
        {
            request.Id,
            StudentId = request.StudentId,
            StudentName = request.Student.FullName,
            Status = request.Status.ToString(),
            request.RequestedAtUtc,

            Snapshot = request.ProfileSnapshot is null
                ? (JsonElement?)null
                : JsonSerializer.Deserialize<JsonElement>(
                    request.ProfileSnapshot.SnapshotJson),

            AiRecommendation = request.AiRecommendation is null
                ? null
                : new
                {
                    request.AiRecommendation.Summary,
                    request.AiRecommendation.OriginalResponseJson,
                    request.AiRecommendation.GeneratedAtUtc,
                    request.AiRecommendation.ModelName
                },

            DraftPlan = draftPlan is null
                ? null
                : new
                {
                    draftPlan.Id,
                    Version = draftPlan.Version,
                    Status = draftPlan.Status.ToString(),
                    draftPlan.EngineerName,
                    draftPlan.EngineerNotes,
                    Tasks = draftPlan.Tasks.OrderBy(t => t.Id).Select(t => new
                    {
                        t.Id,
                        t.Title,
                        t.Description,
                        t.Priority,
                        t.DueDateUtc,
                        Status = t.Status.ToString()
                    })
                },

            PublishedPlan = publishedPlan is null
                ? null
                : new
                {
                    publishedPlan.Id,
                    Version = publishedPlan.Version,
                    Status = publishedPlan.Status.ToString(),
                    publishedPlan.EngineerName,
                    publishedPlan.EngineerNotes,
                    publishedPlan.CreatedAtUtc,
                    publishedPlan.PublishedAtUtc,
                    Tasks = publishedPlan.Tasks
                        .OrderBy(t => t.Id)
                        .Select(t => new
                        {
                            t.Id,
                            t.Title,
                            t.Description,
                            t.Priority,
                            t.DueDateUtc,
                            Status = t.Status.ToString(),
                            EvidenceItems = t.EvidenceItems
                                .OrderByDescending(e => e.CreatedAtUtc)
                                .Select(e => new
                                {
                                    e.Id,
                                    e.EvidenceType,
                                    e.Title,
                                    e.Description,
                                    e.Url,
                                    Status = e.Status.ToString(),
                                    e.ReviewNotes,
                                    e.ReviewedBy,
                                    e.CreatedAtUtc,
                                    e.ReviewedAtUtc
                                })
                        })
                }
        });
    }

    // Student starts a task on a published plan.
    [HttpPost("{requestId:int}/plans/{planId:int}/tasks/{taskId:int}/start")]
    public async Task<IActionResult> StartTask(
        int requestId,
        int planId,
        int taskId,
        [FromBody] StudentTaskInput input,
        CancellationToken cancellationToken)
    {
        var task = await db.PlanTasks
            .Include(t => t.DevelopmentPlan)
                .ThenInclude(p => p.DevelopmentRequest)
                    .ThenInclude(r => r.Student)
            .FirstOrDefaultAsync(
                t => t.Id == taskId &&
                     t.DevelopmentPlanId == planId &&
                     t.DevelopmentPlan.DevelopmentRequestId == requestId,
                cancellationToken);

        if (task is null)
            return NotFound(new { error = "Task not found." });

        var plan = task.DevelopmentPlan;
        var request = plan.DevelopmentRequest;

        if (plan.Status != PlanStatus.Published ||
            request.Status != RequestStatus.Published)
            return Conflict(new { error = "Only tasks in a published plan can be started." });

        if (request.StudentId != input.StudentId)
            return Forbid();

        if (task.Status != TalentBridge.Api.Models.TaskStatus.NotStarted &&
            task.Status != TalentBridge.Api.Models.TaskStatus.NeedsRevision)
            return Conflict(new { error = "This task cannot be started in its current status." });

        var previousStatus = task.Status.ToString();
        task.Status = TalentBridge.Api.Models.TaskStatus.InProgress;

        db.AuditLogs.Add(new AuditLog
        {
            EntityType = "PlanTask",
            EntityId = task.Id.ToString(),
            Actor = request.Student.FullName,
            ActorRole = "Student",
            Action = "TaskStarted",
            DetailsJson = JsonSerializer.Serialize(new
            {
                RequestId = requestId,
                PlanId = planId,
                TaskId = taskId,
                PreviousStatus = previousStatus,
                NewStatus = task.Status.ToString()
            })
        });

        await db.SaveChangesAsync(cancellationToken);

        return Ok(new
        {
            taskId = task.Id,
            status = task.Status.ToString(),
            message = "Task started."
        });
    }

    // Student submits evidence linked to a published plan task.
    [HttpPost("{requestId:int}/plans/{planId:int}/tasks/{taskId:int}/evidence")]
    public async Task<IActionResult> SubmitTaskEvidence(
        int requestId,
        int planId,
        int taskId,
        [FromBody] SubmitTaskEvidenceInput input,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(input.EvidenceType) ||
            input.EvidenceType.Trim().Length > 100)
            return BadRequest(new { error = "Evidence type is required and must be at most 100 characters." });

        if (string.IsNullOrWhiteSpace(input.Title) ||
            input.Title.Trim().Length > 200)
            return BadRequest(new { error = "Evidence title is required and must be at most 200 characters." });

        if (string.IsNullOrWhiteSpace(input.Description))
            return BadRequest(new { error = "Evidence description is required." });

        if (input.Url?.Length > 1000)
            return BadRequest(new { error = "Evidence URL must be at most 1000 characters." });

        var task = await db.PlanTasks
            .Include(t => t.DevelopmentPlan)
                .ThenInclude(p => p.DevelopmentRequest)
                    .ThenInclude(r => r.Student)
            .FirstOrDefaultAsync(
                t => t.Id == taskId &&
                     t.DevelopmentPlanId == planId &&
                     t.DevelopmentPlan.DevelopmentRequestId == requestId,
                cancellationToken);

        if (task is null)
            return NotFound(new { error = "Task not found." });

        var plan = task.DevelopmentPlan;
        var request = plan.DevelopmentRequest;

        if (plan.Status != PlanStatus.Published ||
            request.Status != RequestStatus.Published)
            return Conflict(new { error = "Evidence can only be submitted for a published plan." });

        if (request.StudentId != input.StudentId)
            return Forbid();

        if (task.Status != TalentBridge.Api.Models.TaskStatus.InProgress &&
            task.Status != TalentBridge.Api.Models.TaskStatus.NeedsRevision)
            return Conflict(new { error = "Start the task or address its requested revision before submitting evidence." });

        var evidence = new StudentEvidence
        {
            StudentId = request.StudentId,
            PlanTaskId = task.Id,
            EvidenceType = input.EvidenceType.Trim(),
            Title = input.Title.Trim(),
            Description = input.Description.Trim(),
            Url = string.IsNullOrWhiteSpace(input.Url) ? null : input.Url.Trim(),
            Status = EvidenceStatus.UnderVerification,
            CreatedAtUtc = DateTime.UtcNow
        };

        task.Status = TalentBridge.Api.Models.TaskStatus.Submitted;
        db.StudentEvidence.Add(evidence);

        await db.SaveChangesAsync(cancellationToken);

        db.AuditLogs.Add(new AuditLog
        {
            EntityType = "StudentEvidence",
            EntityId = evidence.Id.ToString(),
            Actor = request.Student.FullName,
            ActorRole = "Student",
            Action = "TaskEvidenceSubmitted",
            DetailsJson = JsonSerializer.Serialize(new
            {
                RequestId = requestId,
                PlanId = planId,
                TaskId = taskId,
                EvidenceId = evidence.Id,
                EvidenceTitle = evidence.Title,
                TaskStatus = task.Status.ToString()
            })
        });

        await db.SaveChangesAsync(cancellationToken);

        return Ok(new
        {
            evidenceId = evidence.Id,
            taskId = task.Id,
            evidenceStatus = evidence.Status.ToString(),
            taskStatus = task.Status.ToString(),
            message = "Evidence submitted for engineer verification."
        });
    }

    // Assigned engineer approves evidence or requests a revision.
    [HttpPost("{requestId:int}/plans/{planId:int}/tasks/{taskId:int}/evidence/{evidenceId:int}/review")]
    public async Task<IActionResult> ReviewTaskEvidence(
        int requestId,
        int planId,
        int taskId,
        int evidenceId,
        [FromBody] ReviewTaskEvidenceInput input,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(input.EngineerName))
            return BadRequest(new { error = "Engineer name is required." });

        if (!input.Approved && string.IsNullOrWhiteSpace(input.Notes))
            return BadRequest(new { error = "Review notes are required when requesting a revision." });

        var task = await db.PlanTasks
            .Include(t => t.EvidenceItems)
            .Include(t => t.DevelopmentPlan)
                .ThenInclude(p => p.DevelopmentRequest)
            .FirstOrDefaultAsync(
                t => t.Id == taskId &&
                     t.DevelopmentPlanId == planId &&
                     t.DevelopmentPlan.DevelopmentRequestId == requestId,
                cancellationToken);

        if (task is null)
            return NotFound(new { error = "Task not found." });

        var plan = task.DevelopmentPlan;
        var request = plan.DevelopmentRequest;

        if (plan.Status != PlanStatus.Published ||
            request.Status != RequestStatus.Published)
            return Conflict(new { error = "Only evidence on a published plan can be reviewed." });

        var assignedEngineer = request.AssignedEngineer;
        var planEngineer = plan.EngineerName;
        var suppliedEngineer = input.EngineerName.Trim();

        if (string.IsNullOrWhiteSpace(assignedEngineer) ||
            string.IsNullOrWhiteSpace(planEngineer) ||
            !string.Equals(suppliedEngineer, assignedEngineer, StringComparison.OrdinalIgnoreCase) ||
            !string.Equals(suppliedEngineer, planEngineer, StringComparison.OrdinalIgnoreCase))
            return Forbid();

        var evidence = task.EvidenceItems
            .FirstOrDefault(e => e.Id == evidenceId);

        if (evidence is null)
            return NotFound(new { error = "Evidence not found for this task." });

        if (evidence.Status != EvidenceStatus.UnderVerification &&
            evidence.Status != EvidenceStatus.EvidenceSubmitted)
            return Conflict(new { error = "This evidence has already been reviewed or is not pending review." });

        var previousEvidenceStatus = evidence.Status.ToString();

        evidence.Status = input.Approved
            ? EvidenceStatus.EngineerVerified
            : EvidenceStatus.Rejected;

        evidence.ReviewedBy = suppliedEngineer;
        evidence.ReviewNotes = string.IsNullOrWhiteSpace(input.Notes)
            ? null
            : input.Notes.Trim();
        evidence.ReviewedAtUtc = DateTime.UtcNow;

        task.Status = input.Approved
            ? TalentBridge.Api.Models.TaskStatus.Verified
            : TalentBridge.Api.Models.TaskStatus.NeedsRevision;

        db.AuditLogs.Add(new AuditLog
        {
            EntityType = "StudentEvidence",
            EntityId = evidence.Id.ToString(),
            Actor = suppliedEngineer,
            ActorRole = "Engineer",
            Action = input.Approved ? "TaskEvidenceApproved" : "TaskEvidenceRevisionRequested",
            DetailsJson = JsonSerializer.Serialize(new
            {
                RequestId = requestId,
                PlanId = planId,
                TaskId = taskId,
                EvidenceId = evidenceId,
                PreviousEvidenceStatus = previousEvidenceStatus,
                EvidenceStatus = evidence.Status.ToString(),
                TaskStatus = task.Status.ToString(),
                Notes = evidence.ReviewNotes
            })
        });

        await db.SaveChangesAsync(cancellationToken);

        return Ok(new
        {
            evidenceId = evidence.Id,
            evidenceStatus = evidence.Status.ToString(),
            taskId = task.Id,
            taskStatus = task.Status.ToString(),
            reviewedBy = evidence.ReviewedBy,
            reviewedAtUtc = evidence.ReviewedAtUtc,
            message = input.Approved
                ? "Evidence approved. Task verified."
                : "Revision requested. Student can submit new evidence."
        });
    }
}

















