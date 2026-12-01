using Microsoft.EntityFrameworkCore;
using SpeakerSite.Data;
using SpeakerSite.Domain;
using SpeakerSite.Features.FollowUps;

namespace SpeakerSite.Tests;

public class FollowUpRulesTests
{
    private static readonly DateOnly Today = new(2026, 12, 1);
    private static readonly DateTimeOffset Now = new(2026, 12, 1, 15, 0, 0, TimeSpan.Zero);

    private readonly AppDbContext _db = new(new DbContextOptionsBuilder<AppDbContext>()
        .UseInMemoryDatabase(Guid.NewGuid().ToString())
        .Options);

    private Contact AddContact()
    {
        var c = new Contact { Id = Guid.NewGuid(), FirstName = "Sarah", LastName = "Kim", CreatedAt = Now, UpdatedAt = Now };
        _db.Contacts.Add(c);
        return c;
    }

    private Lead AddLead(LeadStage stage, int daysSinceUpdate)
    {
        var lead = new Lead
        {
            Id = Guid.NewGuid(), ContactId = AddContact().Id, Stage = stage,
            CreatedAt = Now.AddDays(-30), UpdatedAt = Now.AddDays(-daysSinceUpdate),
        };
        _db.Leads.Add(lead);
        return lead;
    }

    private Event AddEvent(int daysFromToday, EventStatus status = EventStatus.Confirmed)
    {
        var ev = new Event
        {
            Id = Guid.NewGuid(), ContactId = AddContact().Id, Title = "Hospital keynote",
            EventDate = Today.AddDays(daysFromToday), Status = status, CreatedAt = Now, UpdatedAt = Now,
        };
        _db.Events.Add(ev);
        return ev;
    }

    private Invoice AddInvoice(InvoiceStatus status, int dueDaysFromToday)
    {
        var invoice = new Invoice
        {
            Id = Guid.NewGuid(), EventId = AddEvent(60).Id, InvoiceNumber = $"INV-{Guid.NewGuid():N}"[..10],
            AmountDue = 5000, Status = status, DueDate = Today.AddDays(dueDaysFromToday), CreatedAt = Now, UpdatedAt = Now,
        };
        _db.Invoices.Add(invoice);
        return invoice;
    }

    private async Task<List<FollowUp>> Run()
    {
        await _db.SaveChangesAsync();
        await FollowUpRules.RunAsync(_db, Today, Now);
        return await _db.FollowUps.ToListAsync();
    }

    [Fact]
    public void New_inquiry_task_is_due_tomorrow_and_tied_to_the_lead()
    {
        var lead = new Lead { Id = Guid.NewGuid(), ContactId = Guid.NewGuid() };
        var task = FollowUpRules.ForNewInquiry(lead, "Sarah Kim", Today, Now);

        Assert.Equal(Today.AddDays(1), task.DueDate);
        Assert.Equal(lead.Id, task.LeadId);
        Assert.Equal(FollowUpRule.InquiryReply, task.Rule);
        Assert.Contains("Sarah Kim", task.Title);
    }

    [Theory]
    [InlineData(LeadStage.ProposalSent, 8, true)]
    [InlineData(LeadStage.Contacted, 7, true)]
    [InlineData(LeadStage.ProposalSent, 6, false)]
    [InlineData(LeadStage.New, 30, false)]
    [InlineData(LeadStage.Booked, 30, false)]
    public async Task Stalled_leads_get_a_nudge_after_seven_days(LeadStage stage, int daysIdle, bool expected)
    {
        AddLead(stage, daysIdle);
        var tasks = await Run();
        Assert.Equal(expected, tasks.Any(t => t.Rule == FollowUpRule.StalledLead));
    }

    [Theory]
    [InlineData(10, EventStatus.Confirmed, true)]
    [InlineData(14, EventStatus.Tentative, true)]
    [InlineData(15, EventStatus.Confirmed, false)]
    [InlineData(5, EventStatus.Cancelled, false)]
    public async Task Upcoming_events_get_a_logistics_task(int daysOut, EventStatus status, bool expected)
    {
        AddEvent(daysOut, status);
        var tasks = await Run();
        Assert.Equal(expected, tasks.Any(t => t.Rule == FollowUpRule.EventPrep));
    }

    [Fact]
    public async Task Past_events_get_a_thank_you_due_the_day_after()
    {
        var ev = AddEvent(-3);
        AddEvent(-45); // too old to backfill
        AddEvent(-2, EventStatus.Cancelled);

        var wrapUps = (await Run()).Where(t => t.Rule == FollowUpRule.EventWrapUp).ToList();

        var task = Assert.Single(wrapUps);
        Assert.Equal(ev.Id, task.EventId);
        Assert.Equal(ev.EventDate!.Value.AddDays(1), task.DueDate);
    }

    [Theory]
    [InlineData(InvoiceStatus.Sent, -1, true)]
    [InlineData(InvoiceStatus.PartiallyPaid, -10, true)]
    [InlineData(InvoiceStatus.Sent, 0, false)]
    [InlineData(InvoiceStatus.Paid, -10, false)]
    [InlineData(InvoiceStatus.Draft, -10, false)]
    [InlineData(InvoiceStatus.Void, -10, false)]
    public async Task Overdue_invoices_get_a_chase_task(InvoiceStatus status, int dueDays, bool expected)
    {
        AddInvoice(status, dueDays);
        var tasks = await Run();
        Assert.Equal(expected, tasks.Any(t => t.Rule == FollowUpRule.OverdueInvoice));
    }

    [Fact]
    public async Task Running_again_never_duplicates_even_after_completing_or_dismissing()
    {
        AddLead(LeadStage.ProposalSent, 10);
        AddEvent(5);
        AddEvent(-1);
        AddInvoice(InvoiceStatus.Sent, -3);

        var first = await Run();
        Assert.Equal(4, first.Count);

        first[0].CompletedAt = Now;
        first[1].DismissedAt = Now;
        await _db.SaveChangesAsync();

        Assert.Equal(0, await FollowUpRules.RunAsync(_db, Today, Now));
        Assert.Equal(4, await _db.FollowUps.CountAsync());
    }

    [Fact]
    public async Task Touching_a_stalled_lead_allows_a_fresh_nudge_later()
    {
        var lead = AddLead(LeadStage.ProposalSent, 10);
        await Run();

        lead.UpdatedAt = Now.AddDays(-8); // updated since the first nudge, then went quiet again
        var tasks = await Run();

        Assert.Equal(2, tasks.Count(t => t.Rule == FollowUpRule.StalledLead && t.LeadId == lead.Id));
    }
}
