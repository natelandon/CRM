namespace SpeakerSite.Features.Contracts.Drafting;

public interface IContractClauseWriter
{
    Task<ClauseDraft> WriteAsync(BookingBrief brief, CancellationToken ct);
}

// Used when no Anthropic API key is configured: the speaker's standard clauses, unchanged.
public class StandardClauseWriter : IContractClauseWriter
{
    public Task<ClauseDraft> WriteAsync(BookingBrief brief, CancellationToken ct)
    {
        var notes = new List<string>();
        if (!string.IsNullOrWhiteSpace(brief.ContractNotes))
        {
            notes.Add("This booking has contract notes, but AI tailoring isn't set up, so apply them to sections 3–6 by hand.");
        }
        return Task.FromResult(new ClauseDraft(DefaultClauses.Standard, notes, AiTailored: false));
    }
}
