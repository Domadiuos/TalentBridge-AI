using System.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TalentBridge.Api.Data;
using TalentBridge.Api.DTOs;

namespace TalentBridge.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class HealthController(AppDbContext db, IWebHostEnvironment env) : ControllerBase
{
    private static readonly TimeSpan DatabaseTimeout = TimeSpan.FromSeconds(5);

    [HttpGet]
    [ProducesResponseType<HealthResponseDto>(StatusCodes.Status200OK)]
    public async Task<ActionResult<HealthResponseDto>> Get(CancellationToken cancellationToken)
    {
        var api = new ApiHealthDto(
            "Healthy",
            env.EnvironmentName,
            DateTimeOffset.UtcNow);

        var database = await CheckDatabaseAsync(cancellationToken);

        return Ok(new HealthResponseDto(api, database));
    }

    private async Task<DatabaseHealthDto> CheckDatabaseAsync(
        CancellationToken cancellationToken)
    {
        var stopwatch = Stopwatch.StartNew();

        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(
            cancellationToken);

        timeout.CancelAfter(DatabaseTimeout);

        try
        {
            var canConnect = await db.Database.CanConnectAsync(timeout.Token);

            return canConnect
                ? new DatabaseHealthDto(
                    "Healthy", true, stopwatch.ElapsedMilliseconds, null)
                : new DatabaseHealthDto(
                    "Unhealthy", false, stopwatch.ElapsedMilliseconds,
                    "Database is unreachable or does not exist.");
        }
        catch (OperationCanceledException)
            when (!cancellationToken.IsCancellationRequested)
        {
            return new DatabaseHealthDto(
                "Unhealthy", false, stopwatch.ElapsedMilliseconds,
                "Database check timed out.");
        }
        catch (Exception ex)
        {
            var message = env.IsDevelopment()
                ? ex.Message
                : "Database check failed.";

            return new DatabaseHealthDto(
                "Unhealthy", false, stopwatch.ElapsedMilliseconds, message);
        }
    }
}
