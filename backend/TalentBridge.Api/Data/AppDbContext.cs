using Microsoft.EntityFrameworkCore;
using TalentBridge.Api.Models;

namespace TalentBridge.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Student> Students => Set<Student>();
    public DbSet<StudentProject> StudentProjects => Set<StudentProject>();
    public DbSet<StudentEvidence> StudentEvidence => Set<StudentEvidence>();
    public DbSet<DevelopmentRequest> DevelopmentRequests => Set<DevelopmentRequest>();
    public DbSet<ProfileSnapshot> ProfileSnapshots => Set<ProfileSnapshot>();
    public DbSet<AiRecommendation> AiRecommendations => Set<AiRecommendation>();
    public DbSet<DevelopmentPlan> DevelopmentPlans => Set<DevelopmentPlan>();
    public DbSet<PlanTask> PlanTasks => Set<PlanTask>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Student>()
            .HasMany(s => s.Projects)
            .WithOne(p => p.Student)
            .HasForeignKey(p => p.StudentId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Student>()
            .HasMany(s => s.EvidenceItems)
            .WithOne(e => e.Student)
            .HasForeignKey(e => e.StudentId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<PlanTask>()
            .HasMany(t => t.EvidenceItems)
            .WithOne(e => e.PlanTask)
            .HasForeignKey(e => e.PlanTaskId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Student>()
            .HasMany(s => s.DevelopmentRequests)
            .WithOne(r => r.Student)
            .HasForeignKey(r => r.StudentId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<DevelopmentRequest>()
            .HasOne(r => r.ProfileSnapshot)
            .WithOne(s => s.DevelopmentRequest)
            .HasForeignKey<ProfileSnapshot>(s => s.DevelopmentRequestId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<DevelopmentRequest>()
            .HasOne(r => r.AiRecommendation)
            .WithOne(a => a.DevelopmentRequest)
            .HasForeignKey<AiRecommendation>(a => a.DevelopmentRequestId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<DevelopmentRequest>()
            .HasMany(r => r.Plans)
            .WithOne(p => p.DevelopmentRequest)
            .HasForeignKey(p => p.DevelopmentRequestId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<DevelopmentPlan>()
            .HasMany(p => p.Tasks)
            .WithOne(t => t.DevelopmentPlan)
            .HasForeignKey(t => t.DevelopmentPlanId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<DevelopmentPlan>()
            .Property(p => p.RowVersion)
            .IsRowVersion();

        modelBuilder.Entity<DevelopmentPlan>()
            .HasIndex(p => new { p.DevelopmentRequestId, p.Version })
            .IsUnique();

        modelBuilder.Entity<ProfileSnapshot>()
            .HasIndex(s => s.DevelopmentRequestId)
            .IsUnique();

        modelBuilder.Entity<AiRecommendation>()
            .HasIndex(a => a.DevelopmentRequestId)
            .IsUnique();

        modelBuilder.Entity<Student>()
            .HasIndex(s => s.Email)
            .IsUnique();
    }
}
