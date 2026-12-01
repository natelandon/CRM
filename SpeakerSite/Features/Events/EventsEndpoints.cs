using Microsoft.EntityFrameworkCore;
using SpeakerSite.Data;
using SpeakerSite.Domain;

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
    string? ReportingPayerName = null);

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

        group.MapPost("/", async (SaveEventRequest request, AppDbContext db) =>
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
                CreatedAt = now,
                UpdatedAt = now,
            };
            db.Events.Add(ev);
            await db.SaveChangesAsync();
            await db.Entry(ev).Reference(e => e.Contact).LoadAsync();
            await db.Entry(ev).Reference(e => e.Organization).LoadAsync();
            return Results.Created($"/api/events/{ev.Id}", ToDto(ev));
        })
        .Produces<EventDto>(StatusCodes.Status201Created)
        .ProducesValidationProblem();

        group.MapPut("/{id:guid}", async (Guid id, SaveEventRequest request, AppDbContext db) =>
        {
            if (Validate(request) is { } invalid) return invalid;

            var ev = await db.Events.Include(e => e.Contact).Include(e => e.Organization)
                .FirstOrDefaultAsync(e => e.Id == id);
            if (ev is null) return Results.NotFound();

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
            ev.UpdatedAt = DateTimeOffset.UtcNow;
            await db.SaveChangesAsync();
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

    private static IResult? Validate(SaveEventRequest r)
    {
        var errors = new Dictionary<string, string[]>();
        if (string.IsNullOrWhiteSpace(r.Title)) errors["title"] = ["Title is required."];
        if (r.Fee is < 0) errors["fee"] = ["Fee can't be negative."];
        if (r.OpenPaymentsReportable && string.IsNullOrWhiteSpace(r.ReportingPayerName))
            errors["reportingPayerName"] = ["Name the reporting company for Open Payments events."];
        return errors.Count > 0 ? Results.ValidationProblem(errors) : null;
    }

    public static EventDto ToDto(Event e) => new(
        e.Id, e.LeadId, e.ContactId, $"{e.Contact!.FirstName} {e.Contact.LastName}",
        e.OrganizationId, e.Organization?.Name, e.Title, e.EventDate, e.Venue, e.Location,
        e.Fee, e.Status, e.Notes, e.FairMarketValueNotes, e.OpenPaymentsReportable, e.ReportingPayerName,
        e.CreatedAt, e.UpdatedAt);
}
