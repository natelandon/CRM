using Microsoft.EntityFrameworkCore;
using SpeakerSite.Data;
using SpeakerSite.Domain;

namespace SpeakerSite.Features.Contacts;

public record ContactDto(
    Guid Id,
    string FirstName,
    string LastName,
    string? Email,
    string? Phone,
    string? Title,
    string? Notes,
    Guid? OrganizationId,
    string? OrganizationName,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt);

public record SaveContactRequest(
    string FirstName,
    string LastName,
    string? Email,
    string? Phone,
    string? Title,
    string? Notes,
    Guid? OrganizationId);

public static class ContactsEndpoints
{
    public static RouteGroupBuilder MapContacts(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/contacts").RequireAuthorization("AdminOnly");

        group.MapGet("/", async (AppDbContext db) =>
            await db.Contacts
                .Include(c => c.Organization)
                .OrderBy(c => c.LastName)
                .ThenBy(c => c.FirstName)
                .Select(c => ToDto(c))
                .ToListAsync());

        group.MapGet("/{id:guid}", async (Guid id, AppDbContext db) =>
            await db.Contacts.Include(c => c.Organization).FirstOrDefaultAsync(c => c.Id == id) is { } contact
                ? Results.Ok(ToDto(contact))
                : Results.NotFound())
            .Produces<ContactDto>()
            .Produces(StatusCodes.Status404NotFound);

        group.MapPost("/", async (SaveContactRequest request, AppDbContext db) =>
        {
            var now = DateTimeOffset.UtcNow;
            var contact = new Contact
            {
                Id = Guid.NewGuid(),
                FirstName = request.FirstName,
                LastName = request.LastName,
                Email = request.Email,
                Phone = request.Phone,
                Title = request.Title,
                Notes = request.Notes,
                OrganizationId = request.OrganizationId,
                CreatedAt = now,
                UpdatedAt = now,
            };
            db.Contacts.Add(contact);
            await db.SaveChangesAsync();
            await db.Entry(contact).Reference(c => c.Organization).LoadAsync();
            return Results.Created($"/api/contacts/{contact.Id}", ToDto(contact));
        })
        .Produces<ContactDto>(StatusCodes.Status201Created);

        group.MapPut("/{id:guid}", async (Guid id, SaveContactRequest request, AppDbContext db) =>
        {
            var contact = await db.Contacts.Include(c => c.Organization).FirstOrDefaultAsync(c => c.Id == id);
            if (contact is null) return Results.NotFound();

            contact.FirstName = request.FirstName;
            contact.LastName = request.LastName;
            contact.Email = request.Email;
            contact.Phone = request.Phone;
            contact.Title = request.Title;
            contact.Notes = request.Notes;
            contact.OrganizationId = request.OrganizationId;
            contact.UpdatedAt = DateTimeOffset.UtcNow;
            await db.SaveChangesAsync();
            await db.Entry(contact).Reference(c => c.Organization).LoadAsync();
            return Results.Ok(ToDto(contact));
        })
        .Produces<ContactDto>()
        .Produces(StatusCodes.Status404NotFound);

        group.MapDelete("/{id:guid}", async (Guid id, AppDbContext db) =>
        {
            var contact = await db.Contacts.FindAsync(id);
            if (contact is null) return Results.NotFound();

            db.Contacts.Remove(contact);
            await db.SaveChangesAsync();
            return Results.NoContent();
        })
        .Produces(StatusCodes.Status204NoContent)
        .Produces(StatusCodes.Status404NotFound);

        return group;
    }

    private static ContactDto ToDto(Contact c) => new(
        c.Id, c.FirstName, c.LastName, c.Email, c.Phone, c.Title, c.Notes,
        c.OrganizationId, c.Organization?.Name, c.CreatedAt, c.UpdatedAt);
}
