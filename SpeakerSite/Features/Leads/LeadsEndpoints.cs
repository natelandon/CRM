using Microsoft.EntityFrameworkCore;
using SpeakerSite.Data;
using SpeakerSite.Domain;

namespace SpeakerSite.Features.Leads;

public record LeadDto(
    Guid Id,
    Guid ContactId,
    string ContactName,
    string? ContactEmail,
    DateOnly? EventDateRequested,
    string? EventLocation,
    decimal? Budget,
    string? Message,
    LeadSource Source,
    LeadStage Stage,
    string? LostReason,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt);

public record UpdateLeadStageRequest(LeadStage Stage, string? LostReason);

public static class LeadsEndpoints
{
    public static RouteGroupBuilder MapLeads(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/leads").RequireAuthorization("AdminOnly");

        group.MapGet("/", async (LeadStage? stage, AppDbContext db) =>
        {
            var query = db.Leads.Include(l => l.Contact).AsQueryable();
            if (stage is { } s) query = query.Where(l => l.Stage == s);

            return await query
                .OrderByDescending(l => l.CreatedAt)
                .Select(l => ToDto(l))
                .ToListAsync();
        });

        group.MapGet("/{id:guid}", async (Guid id, AppDbContext db) =>
            await db.Leads.Include(l => l.Contact).FirstOrDefaultAsync(l => l.Id == id) is { } lead
                ? Results.Ok(ToDto(lead))
                : Results.NotFound())
            .Produces<LeadDto>()
            .Produces(StatusCodes.Status404NotFound);

        group.MapPut("/{id:guid}/stage", async (Guid id, UpdateLeadStageRequest request, AppDbContext db) =>
        {
            var lead = await db.Leads.Include(l => l.Contact).FirstOrDefaultAsync(l => l.Id == id);
            if (lead is null) return Results.NotFound();

            lead.Stage = request.Stage;
            lead.LostReason = request.Stage == LeadStage.Lost ? request.LostReason : null;
            lead.UpdatedAt = DateTimeOffset.UtcNow;
            await db.SaveChangesAsync();
            return Results.Ok(ToDto(lead));
        })
        .Produces<LeadDto>()
        .Produces(StatusCodes.Status404NotFound);

        group.MapDelete("/{id:guid}", async (Guid id, AppDbContext db) =>
        {
            var lead = await db.Leads.FindAsync(id);
            if (lead is null) return Results.NotFound();

            db.Leads.Remove(lead);
            await db.SaveChangesAsync();
            return Results.NoContent();
        })
        .Produces(StatusCodes.Status204NoContent)
        .Produces(StatusCodes.Status404NotFound);

        return group;
    }

    private static LeadDto ToDto(Lead l) => new(
        l.Id, l.ContactId, $"{l.Contact!.FirstName} {l.Contact.LastName}", l.Contact.Email,
        l.EventDateRequested, l.EventLocation, l.Budget, l.Message,
        l.Source, l.Stage, l.LostReason, l.CreatedAt, l.UpdatedAt);
}
