
using Microsoft.AspNetCore.Mvc;
using TalentBridge.Api.Services;

namespace TalentBridge.Api.Controllers;

[ApiController]
[Route("api/ai")]
public class AIController : ControllerBase
{
    private readonly GeminiService _geminiService;

    public AIController(GeminiService geminiService)
    {
        _geminiService = geminiService;
    }

    public class AnalyzeRequest
    {
        public string StudentDescription { get; set; } = string.Empty;
    }

    [HttpPost("analyze")]
    public async Task<IActionResult> Analyze(
        [FromBody] AnalyzeRequest request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.StudentDescription))
        {
            return BadRequest(new
            {
                error = "Student description is required."
            });
        }

        try
        {
            var result = await _geminiService.AnalyzeStudentAsync(
                request.StudentDescription,
                cancellationToken);

            return Content(result, "application/json");
        }
        catch (HttpRequestException ex)
        {
            return StatusCode(502, new
            {
                error = "AI provider request failed.",
                details = ex.Message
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
}
