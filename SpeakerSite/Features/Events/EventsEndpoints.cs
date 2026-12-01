using Microsoft.EntityFrameworkCore;
using SpeakerSite.Data;
using SpeakerSite.Domain;
using SpeakerSite.Features.Contracts.Drafting;

namespace SpeakerSite.Features.Events;

public record EventDto(
    Guid Id,
    Guid? LeadId,
    Guid ContactId,
    string ContactName,
    Guid? OrganizationId,
    string? OrganizationName,
    string Title,
    DateOnly? EventDate,
    string? Venue,
    string? Location,
    decimal? Fee,
    EventStatus Status,
    string? Notes,
    string? FairMarketValueNotes,
    bool OpenPaymentsReportable,
    string? ReportingPayerName,
    bool IsSponsored,
    string? SponsorName,
    string? ContractNotes,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt);

public record SaveEventRequest(
    Guid ContactId,
    string Title,
    DateOnly? EventDate,
    string? Venue,
    string? Location,
    decimal? Fee,
    EventStatus Status,
    string? Notes,
    string? FairMarketValueNotes = null,
    bool OpenPaymentsReportable = false,
    string? ReportingPayerName = null,
    bool IsSponsored = false,
    string? SponsorName = null,
    string? ContractNotes = null);

public static class EventsEndpoints
{
    public static RouteGroupBuilder MapEvents(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/events").RequireAuthorization("AdminOnly");

        group.MapGet("/", async (AppDbContext db) =>
            await db.Events
                .Include(e => e.Contact)
                .Include(e => e.Organization)
                .OrderByDescending(e => e.EventDate)
                .Select(e => ToDto(e))
                .ToListAsync());

        group.MapGet("/{id:guid}", async (Guid id, AppDbContext db) =>
            await db.Events.Include(e => e.Contact).Include(e => e.Organization)
                .FirstOrDefaultAsync(e => e.Id == id) is { } ev
                ? Results.Ok(ToDto(ev))
                : Results.NotFound())
            .Produces<EventDto>()
            .Produces(StatusCodes.Status404NotFound);

        group.MapPost("/", async (SaveEventRequest request, AppDbContext db, ContractDraftQueue drafts) =>
        {
            if (Validate(request) is { } invalid) return invalid;

            var contact = await db.Contacts.FindAsync(request.ContactId);
            if (contact is null) return Results.BadRequest("Contact not found.");

            var now = DateTimeOffset.UtcNow;
            var ev = new Event
            {
                Id = Guid.NewGuid(),
                ContactId = request.ContactId,
                OrganizationId = contact.OrganizationId,
                Title = request.Title,
                EventDate = request.EventDate,
                Venue = request.Venue,
                Location = request.Location,
                Fee = request.Fee,
                Status = request.Status,
                Notes = request.Notes,
                FairMarketValueNotes = request.FairMarketValueNotes,
                OpenPaymentsReportable = request.OpenPaymentsReportable,
                ReportingPayerName = request.ReportingPayerName,
                IsSponsored = request.IsSponsored,
                SponsorName = request.IsSponsored ? request.SponsorName : null,
                ContractNotes = request.ContractNotes,
                CreatedAt = now,
                UpdatedAt = now,
            };
            db.Events.Add(ev);
            var draft = QueueDraftIfNeeded(db, null, ev, hasContracts: false, now);
            await db.SaveChangesAsync();
            if (draft is not null) drafts.Enqueue(draft.Id);
            await db.Entry(ev).Reference(e => e.Contact).LoadAsync();
            await db.Entry(ev).Reference(e => e.Organization).LoadAsync();
            return Results.Created($"/api/events/{ev.Id}", ToDto(ev));
        })
        .Produces<EventDto>(StatusCodes.Status201Created)
        .ProducesValidationProblem();

        group.MapPut("/{id:guid}", async (Guid id, SaveEventRequest request, AppDbContext db, ContractDraftQueue drafts) =>
        {
            if (Validate(request) is { } invalid) return invalid;

            var ev = await db.Events.Include(e => e.Contact).Include(e => e.Organization)
                .FirstOrDefaultAsync(e => e.Id == id);
            if (ev is null) return Results.NotFound();
            var previousStatus = ev.Status;

            ev.Title = request.Title;
            ev.EventDate = request.EventDate;
            ev.Venue = request.Venue;
            ev.Location = request.Location;
            ev.Fee = request.Fee;
            ev.Status = request.Status;
            ev.Notes = request.Notes;
            ev.FairMarketValueNotes = request.FairMarketValueNotes;
            ev.OpenPaymentsReportable = request.OpenPaymentsReportable;
            ev.ReportingPayerName = request.OpenPaymentsReportable ? request.ReportingPayerName : null;
            ev.IsSponsored = request.IsSponsored;
            ev.SponsorName = request.IsSponsored ? request.SponsorName : null;
            ev.ContractNotes = request.ContractNotes;
            ev.UpdatedAt = DateTimeOffset.UtcNow;

            var hasContracts = await db.Contracts.AnyAsync(c => c.EventId == ev.Id);
            var draft = QueueDraftIfNeeded(db, previousStatus, ev, hasContracts, ev.UpdatedAt);
            await db.SaveChangesAsync();
            if (draft is not null) drafts.Enqueue(draft.Id);
            return Results.Ok(ToDto(ev));
        })
        .Produces<EventDto>()
        .Produces(StatusCodes.Status404NotFound)
        .ProducesValidationProblem();

        group.MapDelete("/{id:guid}", async (Guid id, AppDbContext db) =>
        {
            var ev = await db.Events.FindAsync(id);
            if (ev is null) return Results.NotFound();

            // Deleting cascades to invoices and payments; never silently destroy money records.
            var hasPayments = await db.Payments.AnyAsync(p => p.Invoice!.EventId == id);
            if (hasPayments)
            {
                return Results.Problem(
                    "This event has recorded payments. Remove the payments (or void the invoices and cancel the event) instead of deleting it.",
                    statusCode: StatusCodes.Status409Conflict);
            }

            db.Events.Remove(ev);
            await db.SaveChangesAsync();
            return Results.NoContent();
        })
        .Produces(StatusCodes.Status204NoContent)
        .Produces(StatusCodes.Status404NotFound)
        .ProducesProblem(StatusCodes.Status409Conflict);

        return group;
    }

    // Adds a pending draft contract (saved with the event) when the event has just been
    // confirmed. The caller enqueues it for the background drafter after saving.
    private static Contract? QueueDraftIfNeeded(AppDbContext db, EventStatus? previousStatus, Event ev, bool hasContracts, DateTimeOffset now)
    {
        if (!ContractDraftService.ShouldAutoDraft(previousStatus, ev, hasContracts)) return null;
        var draft = ContractDraftService.NewPendingDraft(ev.Id, now);
        db.Contracts.Add(draft);
        return draft;
    }

    private static IResult? Validate(SaveEventRequest r)
    {
        var errors = new Dictionary<string, string[]>();
        if (string.IsNullOrWhiteSpace(r.Title)) errors["title"] = ["Title is required."];
        if (r.Fee is < 0) errors["fee"] = ["Fee can't be negative."];
        if (r.IsSponsored && string.IsNullOrWhiteSpace(r.SponsorName))
            errors["sponsorName"] = ["Name the sponsor for sponsored events."];
        if (r.OpenPaymentsReportable && string.IsNullOrWhiteSpace(r.ReportingPayerName))
            errors["reportingPayerName"] = ["Name the reporting company for Open Payments events."];
        return errors.Count > 0 ? Results.ValidationProblem(errors) : null;
    }

    public static EventDto ToDto(Event e) => new(
        e.Id, e.LeadId, e.ContactId, $"{e.Contact!.FirstName} {e.Contact.LastName}",
        e.OrganizationId, e.Organization?.Name, e.Title, e.EventDate, e.Venue, e.Location,
        e.Fee, e.Status, e.Notes, e.FairMarketValueNotes, e.OpenPaymentsReportable, e.ReportingPayerName,
        e.IsSponsored, e.SponsorName, e.ContractNotes,
        e.CreatedAt, e.UpdatedAt);
}
