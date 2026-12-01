using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using SpeakerSite.Data;
using SpeakerSite.Domain;
using SpeakerSite.Features.Contracts.Drafting;
using SpeakerSite.Features.FollowUps;

namespace SpeakerSite.Tests;

public class ContractDraftingTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 1, 15, 0, 0, TimeSpan.Zero);
    private static readonly ContractDraftingOptions Options = new() { SpeakerName = "Test Speaker", GoverningState = "Texas", DepositPercent = 50 };

    private sealed class FixedTime : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => Now;
    }

    private static CrmClock Clock() => new(new FixedTime(),
        new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?> { ["Crm:TimeZone"] = "America/Chicago" }).Build());

    private static Event MakeEvent(EventStatus status = EventStatus.Confirmed, decimal? fee = 5000m)
    {
        var org = new Organization { Id = Guid.NewGuid(), Name = "Mercy Hospital", CreatedAt = Now };
        var contact = new Contact
        {
            Id = Guid.NewGuid(), FirstName = "Sarah", LastName = "Kim", Email = "sarah.kim@mercy.example",
            Phone = "555-0100", OrganizationId = org.Id, Organization = org, CreatedAt = Now, UpdatedAt = Now,
        };
        return new Event
        {
            Id = Guid.NewGuid(), ContactId = contact.Id, Contact = contact, OrganizationId = org.Id, Organization = org,
            Title = "Sarah Kim — Speaking Engagement", EventDate = new DateOnly(2027, 3, 12),
            Venue = "Grand Ballroom", Location = "Dallas, TX", Fee = fee, Status = status,
            ContractNotes = "Client wants to record for internal training. Two sessions back to back.",
            CreatedAt = Now, UpdatedAt = Now,
        };
    }

    [Theory]
    [InlineData(EventStatus.Tentative, false, false, true)]
    [InlineData(null, false, false, true)]                     // created directly as Confirmed
    [InlineData(EventStatus.Confirmed, false, false, false)]  // already confirmed; just an edit
    [InlineData(EventStatus.Tentative, true, false, false)]   // sponsored: the sponsor's paperwork
    [InlineData(EventStatus.Tentative, false, true, false)]   // already has a contract
    public void Auto_draft_only_on_the_move_to_confirmed(EventStatus? previous, bool sponsored, bool hasContracts, bool expected)
    {
        var ev = MakeEvent();
        ev.IsSponsored = sponsored;
        Assert.Equal(expected, ContractDraftService.ShouldAutoDraft(previous, ev, hasContracts));
    }

    [Fact]
    public void Tentative_events_are_never_auto_drafted()
    {
        Assert.False(ContractDraftService.ShouldAutoDraft(null, MakeEvent(EventStatus.Tentative), false));
    }

    [Fact]
    public void Ai_prompt_contains_no_names_or_contact_details()
    {
        var prompt = ClaudeClauseWriter.BuildPrompt(ContractDraftService.BuildBrief(MakeEvent(), 50));

        foreach (var secret in new[] { "Sarah", "Kim", "sarah.kim@", "555-0100", "Mercy" })
        {
            Assert.DoesNotContain(secret, prompt, StringComparison.OrdinalIgnoreCase);
        }
        Assert.Contains("Grand Ballroom", prompt);
        Assert.Contains("record for internal training", prompt);
    }

    [Fact]
    public void Template_is_fully_filled_with_deposit_math_and_names()
    {
        var draft = new ClauseDraft(DefaultClauses.Standard, [], AiTailored: false);
        var (markdown, notes) = ContractTemplateRenderer.Render(MakeEvent(), draft, Options, new DateOnly(2026, 12, 1));

        Assert.DoesNotContain("{{", markdown);
        Assert.Contains("**Mercy Hospital**", markdown);
        Assert.Contains("Sarah Kim", markdown);
        Assert.Contains("$5,000.00", markdown);
        Assert.Contains("(**$2,500.00**)", markdown);
        Assert.Contains("Friday, March 12, 2027", markdown);
        Assert.Contains("State of Texas", markdown);
        Assert.Contains(DefaultClauses.Standard.Cancellation, markdown);
        Assert.Empty(notes);
    }

    [Fact]
    public void Missing_details_become_visible_placeholders_and_review_notes()
    {
        var ev = MakeEvent(fee: null);
        ev.Venue = null;
        var (markdown, notes) = ContractTemplateRenderer.Render(ev, new ClauseDraft(DefaultClauses.Standard, [], false), Options, new DateOnly(2026, 12, 1));

        Assert.Contains("[FEE TO BE CONFIRMED]", markdown);
        Assert.Contains("[VENUE TO BE CONFIRMED]", markdown);
        Assert.Contains(notes, n => n.Contains("fee"));
        Assert.Contains(notes, n => n.Contains("venue"));
    }

    [Fact]
    public async Task Standard_writer_flags_contract_notes_it_cannot_apply()
    {
        var draft = await new StandardClauseWriter().WriteAsync(ContractDraftService.BuildBrief(MakeEvent(), 50), CancellationToken.None);
        Assert.False(draft.AiTailored);
        Assert.Single(draft.ReviewNotes);
    }

    [Fact]
    public async Task Completing_a_draft_fills_terms_and_adds_one_review_task()
    {
        await using var db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString()).Options);
        var ev = MakeEvent();
        db.Organizations.Add(ev.Organization!);
        db.Contacts.Add(ev.Contact!);
        db.Events.Add(ev);
        var contract = ContractDraftService.NewPendingDraft(ev.Id, Now);
        db.Contracts.Add(contract);
        await db.SaveChangesAsync();

        var service = new ContractDraftService(db, new StandardClauseWriter(), Microsoft.Extensions.Options.Options.Create(Options),
            Clock(), NullLogger<ContractDraftService>.Instance);
        await service.CompleteDraftAsync(contract.Id, CancellationToken.None);
        await service.CompleteDraftAsync(contract.Id, CancellationToken.None); // no-op once done

        var saved = await db.Contracts.SingleAsync();
        Assert.False(saved.DraftPending);
        Assert.Contains("Speaking Engagement Agreement", saved.Terms);
        Assert.Equal(ContractStatus.Draft, saved.Status);

        var task = Assert.Single(await db.FollowUps.ToListAsync());
        Assert.Equal(FollowUpRule.ContractReview, task.Rule);
        Assert.Equal(ev.Id, task.EventId);
    }
}
