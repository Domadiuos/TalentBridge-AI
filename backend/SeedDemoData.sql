SET NOCOUNT ON;
SET XACT_ABORT ON;

BEGIN TRANSACTION;

DECLARE @StudentId INT;

SELECT @StudentId = Id
FROM Students
WHERE Email = 'ahmed.demo@talentbridge.local';

IF @StudentId IS NULL
BEGIN
    INSERT INTO Students
        (FullName, Email, Major, Interests, CareerGoals, IsDemoData, CreatedAtUtc)
    VALUES
        (
            'Ahmed Hassan',
            'ahmed.demo@talentbridge.local',
            'Mechatronics Engineering',
            'Embedded Systems, Arduino, Robotics, Industrial Automation',
            'Become an Embedded Systems Engineer',
            1,
            GETUTCDATE()
        );

    SET @StudentId = SCOPE_IDENTITY();
END;

IF NOT EXISTS (SELECT 1 FROM StudentProjects WHERE StudentId = @StudentId AND Title = 'Smart Irrigation System')
BEGIN
    INSERT INTO StudentProjects
        (StudentId, Title, Description, Technologies, StartedAt, CompletedAt)
    VALUES
        (
            @StudentId,
            'Smart Irrigation System',
            'A prototype that monitors soil moisture and controls a water pump automatically.',
            'Arduino, C++, Soil Moisture Sensor, Relay Module',
            '2026-02-01',
            '2026-03-15'
        );
END;

IF NOT EXISTS (SELECT 1 FROM StudentProjects WHERE StudentId = @StudentId AND Title = 'Obstacle Avoiding Robot')
BEGIN
    INSERT INTO StudentProjects
        (StudentId, Title, Description, Technologies, StartedAt, CompletedAt)
    VALUES
        (
            @StudentId,
            'Obstacle Avoiding Robot',
            'A small mobile robot that detects obstacles using ultrasonic sensors and changes direction.',
            'Arduino, C++, Ultrasonic Sensor, DC Motors',
            '2026-04-01',
            '2026-05-10'
        );
END;

IF NOT EXISTS (SELECT 1 FROM StudentEvidence WHERE StudentId = @StudentId AND Title = 'Arduino Project Demo')
BEGIN
    INSERT INTO StudentEvidence
        (StudentId, EvidenceType, Title, Description, Url, Status, CreatedAtUtc)
    VALUES
        (
            @StudentId,
            'Project',
            'Arduino Project Demo',
            'Demo evidence for the smart irrigation prototype. Simulated hackathon data.',
            NULL,
            1,
            GETUTCDATE()
        );
END;

IF NOT EXISTS (SELECT 1 FROM StudentEvidence WHERE StudentId = @StudentId AND Title = 'Embedded Systems Course')
BEGIN
    INSERT INTO StudentEvidence
        (StudentId, EvidenceType, Title, Description, Url, Status, CreatedAtUtc)
    VALUES
        (
            @StudentId,
            'Course',
            'Embedded Systems Course',
            'Demo course record. Not verified by an external provider.',
            NULL,
            0,
            GETUTCDATE()
        );
END;

IF NOT EXISTS (SELECT 1 FROM StudentEvidence WHERE StudentId = @StudentId AND Title = 'Robot Prototype Photos')
BEGIN
    INSERT INTO StudentEvidence
        (StudentId, EvidenceType, Title, Description, Url, Status, CreatedAtUtc)
    VALUES
        (
            @StudentId,
            'Project',
            'Robot Prototype Photos',
            'Placeholder record for prototype photos. Evidence has not been uploaded or verified.',
            NULL,
            2,
            GETUTCDATE()
        );
END;

COMMIT TRANSACTION;

SELECT
    s.Id,
    s.FullName,
    s.Major,
    s.IsDemoData,
    (SELECT COUNT(*) FROM StudentProjects p WHERE p.StudentId = s.Id) AS ProjectCount,
    (SELECT COUNT(*) FROM StudentEvidence e WHERE e.StudentId = s.Id) AS EvidenceCount
FROM Students s
WHERE s.Id = @StudentId;
