namespace TalentBridge.Api.DTOs;

public sealed record ApiHealthDto(
    string Status,
    string Environment,
    DateTimeOffset TimestampUtc);

public sealed record DatabaseHealthDto(
    string Status,
    bool CanConnect,
    long? ResponseTimeMs,
    string? Error);

public sealed record HealthResponseDto(
    ApiHealthDto Api,
    DatabaseHealthDto Database);
