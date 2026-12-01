using Microsoft.EntityFrameworkCore;
using SpeakerSite.Data;
using SpeakerSite.Domain;

namespace SpeakerSite.Features.FollowUps;

// The automatic follow-ups. RunAsync is safe to call as often as you like: each trigger has a
// stable RuleKey with a unique index, so a rule never creates the same task twice. That
// includes tasks you've already completed or dismissed (deleting an automatic task dismisses it).
// It runs whenever the Today view loads, so no background scheduler is needed (that also
// keeps it serverless-friendly).
public static class FollowUpRules
{
    public const int StalledLeadDays = 7;
    public const int EventPrepDays = 14;
    public const int WrapUpLookbackDays = 30;

    private static readonly SemaphoreSlim Gate = new(1, 1);

    public static FollowUp ForNewInquiry(Lead lead, string contactName, DateOnly today, DateTimeOffset now) => new()
    {
        Id = Guid.NewGuid(),
        Title = $"Reply to {contactName}'s inquiry",
        Details = "New booking inquiry from the website form.",
        DueDate = today.AddDays(1),
        LeadId = lead.Id,
        Rule = FollowUpRule.InquiryReply,
        RuleKey = $"InquiryReply:{lead.Id}",
        CreatedAt = now,
        UpdatedAt = now,
    };

    public static async Task<int> RunAsync(AppDbContext db, DateOnly today, DateTimeOffset now, CancellationToken ct = default)
    {
        await Gate.WaitAsync(ct);
        try
        {
            var candidates = new List<FollowUp>();
            candidates.AddRange(await StalledLeadsAsync(db, today, now, ct));
            candidates.AddRange(await EventPrepAsync(db, today, now, ct));
            candidates.AddRange(await EventWrapUpAsync(db, today, now, ct));
            candidates.AddRange(await OverdueInvoicesAsync(db, today, now, ct));
            if (candidates.Count == 0) return 0;

            var keys = candidates.Select(c => c.RuleKey!).ToList();
            var existing = (await db.FollowUps
                .Where(f => f.RuleKey != null && keys.Contains(f.RuleKey))
                .Select(f => f.RuleKey!)
                .ToListAsync(ct)).ToHashSet();

            var fresh = candidates.Where(c => !existing.Contains(c.RuleKey!)).ToList();
            if (fresh.Count == 0) return 0;

            db.FollowUps.AddRange(fresh);
            await db.SaveChangesAsync(ct);
            return fresh.Count;
        }
        finally
        {
            Gate.Release();
        }
    }

    // A lead that has sat in Contacted or Proposal sent for a week. The key includes the stage and
    // the last update date, so touching the lead resets the clock and lets a later nudge happen.
    private static async Task<IEnumerable<FollowUp>> StalledLeadsAsync(AppDbContext db, DateOnly today, DateTimeOffset now, CancellationToken ct)
    {
        var cutoff = now.AddDays(-StalledLeadDays);
        var leads = await db.Leads.Include(l => l.Contact)
            .Where(l => (l.Stage == LeadStage.Contacted || l.Stage == LeadStage.ProposalSent) && l.UpdatedAt <= cutoff)
            .ToListAsync(ct);

        return leads.Select(l => new FollowUp
        {
            Id = Guid.NewGuid(),
            Title = $"Follow up with {l.Contact!.FirstName} {l.Contact.LastName}",
            Details = l.Stage == LeadStage.ProposalSent
                ? $"Proposal sent with no movement for {StalledLeadDays}+ days."
                : $"Contacted with no movement for {StalledLeadDays}+ days.",
            DueDate = today,
            LeadId = l.Id,
            Rule = FollowUpRule.StalledLead,
            RuleKey = $"StalledLead:{l.Id}:{l.Stage}:{l.UpdatedAt.UtcDateTime:yyyyMMdd}",
            CreatedAt = now,
            UpdatedAt = now,
        });
    }

    private static async Task<IEnumerable<FollowUp>> EventPrepAsync(AppDbContext db, DateOnly today, DateTimeOffset now, CancellationToken ct)
    {
        var horizon = today.AddDays(EventPrepDays);
        var events = await db.Events
            .Where(e => (e.Status == EventStatus.Tentative || e.Status == EventStatus.Confirmed)
                        && e.EventDate != null && e.EventDate >= today && e.EventDate <= horizon)
            .ToListAsync(ct);

        return events.Select(e => new FollowUp
        {
            Id = Guid.NewGuid(),
            Title = $"Confirm logistics: {e.Title}",
            Details = "Confirm AV, travel, arrival time, schedule, and the host's introduction.",
            DueDate = today,
            EventId = e.Id,
            ContactId = e.ContactId,
            Rule = FollowUpRule.EventPrep,
            RuleKey = $"EventPrep:{e.Id}",
            CreatedAt = now,
            UpdatedAt = now,
        });
    }

    private static async Task<IEnumerable<FollowUp>> EventWrapUpAsync(AppDbContext db, DateOnly today, DateTimeOffset now, CancellationToken ct)
    {
        var from = today.AddDays(-WrapUpLookbackDays);
        var events = await db.Events
            .Where(e => e.Status != EventStatus.Cancelled
                        && e.EventDate != null && e.EventDate < today && e.EventDate >= from)
            .ToListAsync(ct);

        return events.Select(e => new FollowUp
        {
            Id = Guid.NewGuid(),
            Title = $"Send thank-you and ask for a testimonial: {e.Title}",
            Details = "Thank the host, ask for a short testimonial, and note any referrals.",
            DueDate = e.EventDate!.Value.AddDays(1),
            EventId = e.Id,
            ContactId = e.ContactId,
            Rule = FollowUpRule.EventWrapUp,
            RuleKey = $"EventWrapUp:{e.Id}",
            CreatedAt = now,
            UpdatedAt = now,
        });
    }

    // Keyed on the due date too: if you extend an invoice's due date and it lapses again,
    // you get a fresh reminder.
    private static async Task<IEnumerable<FollowUp>> OverdueInvoicesAsync(AppDbContext db, DateOnly today, DateTimeOffset now, CancellationToken ct)
    {
        var invoices = await db.Invoices
            .Where(i => (i.Status == InvoiceStatus.Sent || i.Status == InvoiceStatus.PartiallyPaid)
                        && i.DueDate != null && i.DueDate < today)
            .ToListAsync(ct);

        return invoices.Select(i => new FollowUp
        {
            Id = Guid.NewGuid(),
            Title = $"Chase payment: invoice {i.InvoiceNumber}",
            Details = $"Invoice was due {i.DueDate:MMM d, yyyy} and isn't fully paid.",
            DueDate = today,
            InvoiceId = i.Id,
            EventId = i.EventId,
            Rule = FollowUpRule.OverdueInvoice,
            RuleKey = $"OverdueInvoice:{i.Id}:{i.DueDate:yyyyMMdd}",
            CreatedAt = now,
            UpdatedAt = now,
        });
    }
}
