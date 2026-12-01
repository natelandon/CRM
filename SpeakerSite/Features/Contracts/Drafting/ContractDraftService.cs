using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using SpeakerSite.Data;
using SpeakerSite.Domain;
using SpeakerSite.Features.FollowUps;

namespace SpeakerSite.Features.Contracts.Drafting;

public class ContractDraftService(
    AppDbContext db,
    IContractClauseWriter writer,
    IOptions<ContractDraftingOptions> options,
    CrmClock clock,
    ILogger<ContractDraftService> logger)
{
    // Auto-draft only on the move into Confirmed, only for bookings the speaker contracts
    // directly, and only if the event has no contract yet (never overwrite real paperwork).
    public static bool ShouldAutoDraft(EventStatus? previousStatus, Event ev, bool hasContracts) =>
        ev.Status == EventStatus.Confirmed
        && previousStatus != EventStatus.Confirmed
        && !ev.IsSponsored
        && !hasContracts;

    public static BookingBrief BuildBrief(Event ev, int depositPercent) =>
        new(ev.EventDate, ev.Venue, ev.Location, ev.Fee, depositPercent, ev.ContractNotes);

    public static Contract NewPendingDraft(Guid eventId, DateTimeOffset now) => new()
    {
        Id = Guid.NewGuid(),
        EventId = eventId,
        Status = ContractStatus.Draft,
        IsGeneratedDraft = true,
        DraftPending = true,
        CreatedAt = now,
        UpdatedAt = now,
    };

    // Called by the background worker: writes the clauses, fills in the template, saves the
    // draft and adds a "Review contract draft" follow-up.
    public async Task CompleteDraftAsync(Guid contractId, CancellationToken ct)
    {
        var contract = await db.Contracts
            .Include(c => c.Event).ThenInclude(e => e!.Contact)
            .Include(c => c.Event).ThenInclude(e => e!.Organization)
            .FirstOrDefaultAsync(c => c.Id == contractId, ct);
        if (contract is not { DraftPending: true, Event: { } ev }) return;

        try
        {
            var settings = options.Value;
            var draft = await writer.WriteAsync(BuildBrief(ev, settings.DepositPercent), ct);
            var (markdown, notes) = ContractTemplateRenderer.Render(ev, draft, settings, clock.Today);

            contract.Terms = markdown;
            contract.AiTailored = draft.AiTailored;
            contract.ReviewNotes = notes.Count > 0 ? string.Join("\n", notes) : null;
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogError(ex, "Drafting contract {ContractId} failed.", contractId);
            contract.ReviewNotes = "Drafting failed. Try \"Regenerate draft\".";
        }

        var now = clock.Now;
        contract.DraftPending = false;
        contract.UpdatedAt = now;

        var hasOpenReview = await db.FollowUps.AnyAsync(f =>
            f.EventId == ev.Id && f.Rule == FollowUpRule.ContractReview
            && f.CompletedAt == null && f.DismissedAt == null, ct);
        if (!hasOpenReview && contract.Terms is not null)
        {
            db.FollowUps.Add(new FollowUp
            {
                Id = Guid.NewGuid(),
                Title = $"Review contract draft: {ev.Title}",
                Details = "Check every section, then send it to the client and set the contract to Sent.",
                DueDate = clock.Today.AddDays(1),
                EventId = ev.Id,
                Rule = FollowUpRule.ContractReview,
                RuleKey = $"ContractReview:{contract.Id}:{now.ToUnixTimeSeconds()}",
                CreatedAt = now,
                UpdatedAt = now,
            });
        }

        await db.SaveChangesAsync(ct);
    }
}
