using Microsoft.EntityFrameworkCore;
using SpeakerSite.Data;
using SpeakerSite.Domain;

namespace SpeakerSite.Features.FollowUps;

public record FollowUpDto(
    Guid Id,
    string Title,
    string? Details,
    DateOnly DueDate,
    DateTimeOffset? CompletedAt,
    Guid? LeadId,
    Guid? EventId,
    Guid? ContactId,
    Guid? InvoiceId,
    // A short "what is this about" label, e.g. the event title or the contact's name.
    string? RelatedLabel,
    FollowUpRule? Rule,
    DateTimeOffset CreatedAt);

// One list of open tasks due on or before Today + 7, ordered by due date. The client splits it
// into overdue / today / upcoming by comparing DueDate to Today. (Separate lists of the same
// item type trip a .NET 9 OpenAPI bug that leaves the 2nd and 3rd lists untyped.)
public record TodayDto(DateOnly Today, IReadOnlyList<FollowUpDto> Items);

public record CreateFollowUpRequest(string Title, string? Details, DateOnly DueDate, Guid? LeadId, Guid? EventId, Guid? ContactId);

public record UpdateFollowUpRequest(string Title, string? Details, DateOnly DueDate);

public static class FollowUpsEndpoints
{
    public const int UpcomingDays = 7;

    public static RouteGroupBuilder MapFollowUps(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/followups").RequireAuthorization("AdminOnly");

        group.MapGet("/", async (Guid? leadId, Guid? eventId, Guid? contactId, bool? includeCompleted, AppDbContext db) =>
        {
            var query = WithRelations(db);
            if (leadId is { } l) query = query.Where(f => f.LeadId == l);
            if (eventId is { } e) query = query.Where(f => f.EventId == e);
            if (contactId is { } c) query = query.Where(f => f.ContactId == c);
            if (includeCompleted != true) query = query.Where(f => f.CompletedAt == null);

            var items = await query.OrderBy(f => f.CompletedAt != null).ThenBy(f => f.DueDate).ToListAsync();
            return items.Select(ToDto).ToList();
        });

        // Runs the automatic rules first, so the list is always current without a background job.
        group.MapGet("/today", async (AppDbContext db, CrmClock clock) =>
        {
            var today = clock.Today;
            await FollowUpRules.RunAsync(db, today, clock.Now);

            var horizon = today.AddDays(UpcomingDays);
            var open = await WithRelations(db)
                .Where(f => f.CompletedAt == null && f.DueDate <= horizon)
                .OrderBy(f => f.DueDate).ThenBy(f => f.CreatedAt)
                .ToListAsync();

            return new TodayDto(today, open.Select(ToDto).ToList());
        });

        group.MapPost("/", async (CreateFollowUpRequest request, AppDbContext db, CrmClock clock) =>
        {
            var errors = Validate(request.Title);
            var links = new[] { request.LeadId, request.EventId, request.ContactId }.Count(x => x is not null);
            if (links > 1) errors["link"] = ["Attach a task to at most one lead, event or contact."];
            if (errors.Count > 0) return Results.ValidationProblem(errors);

            if (request.LeadId is { } lid && !await db.Leads.AnyAsync(l => l.Id == lid)) return Results.BadRequest("Lead not found.");
            if (request.EventId is { } eid && !await db.Events.AnyAsync(e => e.Id == eid)) return Results.BadRequest("Event not found.");
            if (request.ContactId is { } cid && !await db.Contacts.AnyAsync(c => c.Id == cid)) return Results.BadRequest("Contact not found.");

            var now = clock.Now;
            var followUp = new FollowUp
            {
                Id = Guid.NewGuid(),
                Title = request.Title.Trim(),
                Details = request.Details,
                DueDate = request.DueDate,
                LeadId = request.LeadId,
                EventId = request.EventId,
                ContactId = request.ContactId,
                CreatedAt = now,
                UpdatedAt = now,
            };
            db.FollowUps.Add(followUp);
            await db.SaveChangesAsync();

            var saved = await WithRelations(db).FirstAsync(f => f.Id == followUp.Id);
            return Results.Created($"/api/followups/{followUp.Id}", ToDto(saved));
        })
        .Produces<FollowUpDto>(StatusCodes.Status201Created)
        .ProducesValidationProblem();

        group.MapPut("/{id:guid}", async (Guid id, UpdateFollowUpRequest request, AppDbContext db, CrmClock clock) =>
        {
            if (Validate(request.Title) is { Count: > 0 } errors) return Results.ValidationProblem(errors);
            var followUp = await WithRelations(db).FirstOrDefaultAsync(f => f.Id == id);
            if (followUp is null) return Results.NotFound();

            followUp.Title = request.Title.Trim();
            followUp.Details = request.Details;
            followUp.DueDate = request.DueDate;
            followUp.UpdatedAt = clock.Now;
            await db.SaveChangesAsync();
            return Results.Ok(ToDto(followUp));
        })
        .Produces<FollowUpDto>()
        .Produces(StatusCodes.Status404NotFound)
        .ProducesValidationProblem();

        group.MapPost("/{id:guid}/complete", (Guid id, AppDbContext db, CrmClock clock) => SetCompleted(id, true, db, clock))
            .Produces<FollowUpDto>()
            .Produces(StatusCodes.Status404NotFound);

        group.MapPost("/{id:guid}/reopen", (Guid id, AppDbContext db, CrmClock clock) => SetCompleted(id, false, db, clock))
            .Produces<FollowUpDto>()
            .Produces(StatusCodes.Status404NotFound);

        group.MapDelete("/{id:guid}", async (Guid id, AppDbContext db, CrmClock clock) =>
        {
            var followUp = await db.FollowUps.FindAsync(id);
            if (followUp is null || followUp.DismissedAt is not null) return Results.NotFound();

            if (followUp.RuleKey is null) db.FollowUps.Remove(followUp);
            else followUp.DismissedAt = clock.Now;
            await db.SaveChangesAsync();
            return Results.NoContent();
        })
        .Produces(StatusCodes.Status204NoContent)
        .Produces(StatusCodes.Status404NotFound);

        return group;
    }

    private static async Task<IResult> SetCompleted(Guid id, bool completed, AppDbContext db, CrmClock clock)
    {
        var followUp = await WithRelations(db).FirstOrDefaultAsync(f => f.Id == id);
        if (followUp is null) return Results.NotFound();

        followUp.CompletedAt = completed ? followUp.CompletedAt ?? clock.Now : null;
        followUp.UpdatedAt = clock.Now;
        await db.SaveChangesAsync();
        return Results.Ok(ToDto(followUp));
    }

    private static Dictionary<string, string[]> Validate(string? title)
    {
        var errors = new Dictionary<string, string[]>();
        if (string.IsNullOrWhiteSpace(title)) errors["title"] = ["Give the task a title."];
        return errors;
    }

    private static IQueryable<FollowUp> WithRelations(AppDbContext db) => db.FollowUps
        .Where(f => f.DismissedAt == null)
        .Include(f => f.Lead).ThenInclude(l => l!.Contact)
        .Include(f => f.Event)
        .Include(f => f.Contact)
        .Include(f => f.Invoice);

    public static FollowUpDto ToDto(FollowUp f) => new(
        f.Id, f.Title, f.Details, f.DueDate, f.CompletedAt,
        f.LeadId, f.EventId, f.ContactId, f.InvoiceId,
        f.Event?.Title
            ?? (f.Lead?.Contact is { } lc ? $"Lead: {lc.FirstName} {lc.LastName}" : null)
            ?? (f.Contact is { } c ? $"{c.FirstName} {c.LastName}" : null)
            ?? (f.Invoice is { } i ? $"Invoice {i.InvoiceNumber}" : null),
        f.Rule, f.CreatedAt);
}
