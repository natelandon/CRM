using Microsoft.EntityFrameworkCore;
using SpeakerSite.Data;
using SpeakerSite.Domain;
using SpeakerSite.Features.FollowUps;

namespace SpeakerSite.Features.Notes;

public record NoteDto(Guid Id, string Body, Guid? LeadId, Guid? EventId, Guid? ContactId, DateTimeOffset CreatedAt);

public record CreateNoteRequest(string Body, Guid? LeadId, Guid? EventId, Guid? ContactId);

public static class NotesEndpoints
{
    public static RouteGroupBuilder MapNotes(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/notes").RequireAuthorization("AdminOnly");

        group.MapGet("/", async (Guid? leadId, Guid? eventId, Guid? contactId, AppDbContext db) =>
        {
            if (new[] { leadId, eventId, contactId }.Count(x => x is not null) != 1)
            {
                return Results.BadRequest("Pass exactly one of leadId, eventId or contactId.");
            }

            var query = db.Notes.AsQueryable();
            if (leadId is { } l) query = query.Where(n => n.LeadId == l);
            if (eventId is { } e) query = query.Where(n => n.EventId == e);
            if (contactId is { } c) query = query.Where(n => n.ContactId == c);

            var notes = await query.OrderByDescending(n => n.CreatedAt).ToListAsync();
            return Results.Ok(notes.Select(ToDto).ToList());
        })
        .Produces<List<NoteDto>>();

        group.MapPost("/", async (CreateNoteRequest request, AppDbContext db, CrmClock clock) =>
        {
            var errors = new Dictionary<string, string[]>();
            if (string.IsNullOrWhiteSpace(request.Body)) errors["body"] = ["Write something first."];
            if (new[] { request.LeadId, request.EventId, request.ContactId }.Count(x => x is not null) != 1)
                errors["link"] = ["A note belongs to exactly one lead, event or contact."];
            if (errors.Count > 0) return Results.ValidationProblem(errors);

            if (request.LeadId is { } lid && !await db.Leads.AnyAsync(l => l.Id == lid)) return Results.BadRequest("Lead not found.");
            if (request.EventId is { } eid && !await db.Events.AnyAsync(e => e.Id == eid)) return Results.BadRequest("Event not found.");
            if (request.ContactId is { } cid && !await db.Contacts.AnyAsync(c => c.Id == cid)) return Results.BadRequest("Contact not found.");

            var note = new Note
            {
                Id = Guid.NewGuid(),
                Body = request.Body.Trim(),
                LeadId = request.LeadId,
                EventId = request.EventId,
                ContactId = request.ContactId,
                CreatedAt = clock.Now,
            };
            db.Notes.Add(note);
            await db.SaveChangesAsync();
            return Results.Created($"/api/notes/{note.Id}", ToDto(note));
        })
        .Produces<NoteDto>(StatusCodes.Status201Created)
        .ProducesValidationProblem();

        group.MapDelete("/{id:guid}", async (Guid id, AppDbContext db) =>
        {
            var note = await db.Notes.FindAsync(id);
            if (note is null) return Results.NotFound();

            db.Notes.Remove(note);
            await db.SaveChangesAsync();
            return Results.NoContent();
        })
        .Produces(StatusCodes.Status204NoContent)
        .Produces(StatusCodes.Status404NotFound);

        return group;
    }

    private static NoteDto ToDto(Note n) => new(n.Id, n.Body, n.LeadId, n.EventId, n.ContactId, n.CreatedAt);
}
