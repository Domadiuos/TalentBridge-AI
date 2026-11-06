IF OBJECT_ID(N'[__EFMigrationsHistory]') IS NULL
BEGIN
    CREATE TABLE [__EFMigrationsHistory] (
        [MigrationId] nvarchar(150) NOT NULL,
        [ProductVersion] nvarchar(32) NOT NULL,
        CONSTRAINT [PK___EFMigrationsHistory] PRIMARY KEY ([MigrationId])
    );
END;
GO

BEGIN TRANSACTION;
CREATE TABLE [AuditLogs] (
    [Id] bigint NOT NULL IDENTITY,
    [EntityType] nvarchar(100) NOT NULL,
    [EntityId] nvarchar(max) NOT NULL,
    [Actor] nvarchar(150) NOT NULL,
    [ActorRole] nvarchar(50) NOT NULL,
    [Action] nvarchar(100) NOT NULL,
    [DetailsJson] nvarchar(max) NULL,
    [CreatedAtUtc] datetime2 NOT NULL,
    CONSTRAINT [PK_AuditLogs] PRIMARY KEY ([Id])
);

CREATE TABLE [Students] (
    [Id] int NOT NULL IDENTITY,
    [FullName] nvarchar(150) NOT NULL,
    [Email] nvarchar(150) NOT NULL,
    [Major] nvarchar(150) NOT NULL,
    [Interests] nvarchar(max) NOT NULL,
    [CareerGoals] nvarchar(max) NOT NULL,
    [IsDemoData] bit NOT NULL,
    [CreatedAtUtc] datetime2 NOT NULL,
    CONSTRAINT [PK_Students] PRIMARY KEY ([Id])
);

CREATE TABLE [DevelopmentRequests] (
    [Id] int NOT NULL IDENTITY,
    [StudentId] int NOT NULL,
    [Status] int NOT NULL,
    [RequestedAtUtc] datetime2 NOT NULL,
    [UpdatedAtUtc] datetime2 NULL,
    [QualityReviewer] nvarchar(150) NULL,
    [AssignedEngineer] nvarchar(150) NULL,
    [ReviewNotes] nvarchar(max) NULL,
    CONSTRAINT [PK_DevelopmentRequests] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_DevelopmentRequests_Students_StudentId] FOREIGN KEY ([StudentId]) REFERENCES [Students] ([Id]) ON DELETE NO ACTION
);

CREATE TABLE [StudentEvidence] (
    [Id] int NOT NULL IDENTITY,
    [StudentId] int NOT NULL,
    [EvidenceType] nvarchar(100) NOT NULL,
    [Title] nvarchar(200) NOT NULL,
    [Description] nvarchar(max) NOT NULL,
    [Url] nvarchar(1000) NULL,
    [Status] int NOT NULL,
    [ReviewedBy] nvarchar(150) NULL,
    [ReviewNotes] nvarchar(max) NULL,
    [CreatedAtUtc] datetime2 NOT NULL,
    [ReviewedAtUtc] datetime2 NULL,
    CONSTRAINT [PK_StudentEvidence] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_StudentEvidence_Students_StudentId] FOREIGN KEY ([StudentId]) REFERENCES [Students] ([Id]) ON DELETE CASCADE
);

CREATE TABLE [StudentProjects] (
    [Id] int NOT NULL IDENTITY,
    [StudentId] int NOT NULL,
    [Title] nvarchar(200) NOT NULL,
    [Description] nvarchar(max) NOT NULL,
    [Technologies] nvarchar(500) NOT NULL,
    [StartedAt] datetime2 NULL,
    [CompletedAt] datetime2 NULL,
    CONSTRAINT [PK_StudentProjects] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_StudentProjects_Students_StudentId] FOREIGN KEY ([StudentId]) REFERENCES [Students] ([Id]) ON DELETE CASCADE
);

CREATE TABLE [AiRecommendations] (
    [Id] int NOT NULL IDENTITY,
    [DevelopmentRequestId] int NOT NULL,
    [OriginalResponseJson] nvarchar(max) NOT NULL,
    [Summary] nvarchar(max) NOT NULL,
    [GeneratedAtUtc] datetime2 NOT NULL,
    [ModelName] nvarchar(100) NOT NULL,
    CONSTRAINT [PK_AiRecommendations] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_AiRecommendations_DevelopmentRequests_DevelopmentRequestId] FOREIGN KEY ([DevelopmentRequestId]) REFERENCES [DevelopmentRequests] ([Id]) ON DELETE CASCADE
);

CREATE TABLE [DevelopmentPlans] (
    [Id] int NOT NULL IDENTITY,
    [DevelopmentRequestId] int NOT NULL,
    [Version] int NOT NULL,
    [Status] int NOT NULL,
    [EngineerName] nvarchar(150) NULL,
    [EngineerNotes] nvarchar(max) NULL,
    [CreatedAtUtc] datetime2 NOT NULL,
    [PublishedAtUtc] datetime2 NULL,
    [RowVersion] rowversion NOT NULL,
    CONSTRAINT [PK_DevelopmentPlans] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_DevelopmentPlans_DevelopmentRequests_DevelopmentRequestId] FOREIGN KEY ([DevelopmentRequestId]) REFERENCES [DevelopmentRequests] ([Id]) ON DELETE NO ACTION
);

CREATE TABLE [ProfileSnapshots] (
    [Id] int NOT NULL IDENTITY,
    [DevelopmentRequestId] int NOT NULL,
    [SnapshotJson] nvarchar(max) NOT NULL,
    [CreatedAtUtc] datetime2 NOT NULL,
    CONSTRAINT [PK_ProfileSnapshots] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_ProfileSnapshots_DevelopmentRequests_DevelopmentRequestId] FOREIGN KEY ([DevelopmentRequestId]) REFERENCES [DevelopmentRequests] ([Id]) ON DELETE CASCADE
);

CREATE TABLE [PlanTasks] (
    [Id] int NOT NULL IDENTITY,
    [DevelopmentPlanId] int NOT NULL,
    [Title] nvarchar(200) NOT NULL,
    [Description] nvarchar(max) NOT NULL,
    [Priority] nvarchar(30) NOT NULL,
    [DueDateUtc] datetime2 NULL,
    [Status] int NOT NULL,
    CONSTRAINT [PK_PlanTasks] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_PlanTasks_DevelopmentPlans_DevelopmentPlanId] FOREIGN KEY ([DevelopmentPlanId]) REFERENCES [DevelopmentPlans] ([Id]) ON DELETE CASCADE
);

CREATE UNIQUE INDEX [IX_AiRecommendations_DevelopmentRequestId] ON [AiRecommendations] ([DevelopmentRequestId]);

CREATE UNIQUE INDEX [IX_DevelopmentPlans_DevelopmentRequestId_Version] ON [DevelopmentPlans] ([DevelopmentRequestId], [Version]);

CREATE INDEX [IX_DevelopmentRequests_StudentId] ON [DevelopmentRequests] ([StudentId]);

CREATE INDEX [IX_PlanTasks_DevelopmentPlanId] ON [PlanTasks] ([DevelopmentPlanId]);

CREATE UNIQUE INDEX [IX_ProfileSnapshots_DevelopmentRequestId] ON [ProfileSnapshots] ([DevelopmentRequestId]);

CREATE INDEX [IX_StudentEvidence_StudentId] ON [StudentEvidence] ([StudentId]);

CREATE INDEX [IX_StudentProjects_StudentId] ON [StudentProjects] ([StudentId]);

CREATE UNIQUE INDEX [IX_Students_Email] ON [Students] ([Email]);

INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
VALUES (N'20261104103103_InitialWorkflowSchema', N'10.0.14');

COMMIT;
GO

