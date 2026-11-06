BEGIN TRANSACTION;
ALTER TABLE [StudentEvidence] ADD [PlanTaskId] int NULL;

CREATE INDEX [IX_StudentEvidence_PlanTaskId] ON [StudentEvidence] ([PlanTaskId]);

ALTER TABLE [StudentEvidence] ADD CONSTRAINT [FK_StudentEvidence_PlanTasks_PlanTaskId] FOREIGN KEY ([PlanTaskId]) REFERENCES [PlanTasks] ([Id]) ON DELETE NO ACTION;

INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
VALUES (N'20261104172535_AddTaskEvidenceLink', N'10.0.14');

COMMIT;
GO

