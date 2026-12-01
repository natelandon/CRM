using Microsoft.EntityFrameworkCore;
using SpeakerSite.Data;
using SpeakerSite.Domain;

namespace SpeakerSite.Features.Contracts;

public record ContractDto(
    Guid Id,
    Guid EventId,
    ContractStatus Status,
    string? FileUrl,
    string? Terms,
    DateTimeOffset? SentAt,
    DateTimeOffset? SignedAt,
    DateTimeOffset CreatedAt);

public record SaveContractRequest(ContractStatus Status, string? FileUrl, string? Terms);

public static class ContractsEndpoints
{
    public static RouteGroupBuilder MapContracts(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/contracts").RequireAuthorization("AdminOnly");

        group.MapGet("/", async (Guid? eventId, AppDbContext db) =>
        {
            var query = db.Contracts.AsQueryable();
            if (eventId is { } id) query = query.Where(c => c.EventId == id);
            return await query.OrderByDescending(c => c.CreatedAt).Select(c => ToDto(c)).ToListAsync();
        });

        group.MapGet("/{id:guid}", async (Guid id, AppDbContext db) =>
            await db.Contracts.FindAsync(id) is { } contract
                ? Results.Ok(ToDto(contract))
                : Results.NotFound())
            .Produces<ContractDto>()
            .Produces(StatusCodes.Status404NotFound);

        group.MapPost("/", async (Guid eventId, SaveContractRequest request, AppDbContext db) =>
        {
            if (!await db.Events.AnyAsync(e => e.Id == eventId))
            {
                return Results.BadRequest("Event not found.");
            }

            var now = DateTimeOffset.UtcNow;
            var contract = new Contract
            {
                Id = Guid.NewGuid(),
                EventId = eventId,
                Status = request.Status,
                FileUrl = request.FileUrl,
                Terms = request.Terms,
                SentAt = request.Status == ContractStatus.Sent ? now : null,
                SignedAt = request.Status == ContractStatus.Signed ? now : null,
                CreatedAt = now,
                UpdatedAt = now,
            };
            db.Contracts.Add(contract);
            await db.SaveChangesAsync();
            return Results.Created($"/api/contracts/{contract.Id}", ToDto(contract));
        })
        .Produces<ContractDto>(StatusCodes.Status201Created);

        group.MapPut("/{id:guid}", async (Guid id, SaveContractRequest request, AppDbContext db) =>
        {
            var contract = await db.Contracts.FindAsync(id);
            if (contract is null) return Results.NotFound();

            var now = DateTimeOffset.UtcNow;
            if (request.Status == ContractStatus.Sent && contract.SentAt is null) contract.SentAt = now;
            if (request.Status == ContractStatus.Signed && contract.SignedAt is null) contract.SignedAt = now;

            contract.Status = request.Status;
            contract.FileUrl = request.FileUrl;
            contract.Terms = request.Terms;
            contract.UpdatedAt = now;
            await db.SaveChangesAsync();
            return Results.Ok(ToDto(contract));
        })
        .Produces<ContractDto>()
        .Produces(StatusCodes.Status404NotFound);

        group.MapDelete("/{id:guid}", async (Guid id, AppDbContext db) =>
        {
            var contract = await db.Contracts.FindAsync(id);
            if (contract is null) return Results.NotFound();

            db.Contracts.Remove(contract);
            await db.SaveChangesAsync();
            return Results.NoContent();
        })
        .Produces(StatusCodes.Status204NoContent)
        .Produces(StatusCodes.Status404NotFound);

        return group;
    }

    private static ContractDto ToDto(Contract c) =>
        new(c.Id, c.EventId, c.Status, c.FileUrl, c.Terms, c.SentAt, c.SignedAt, c.CreatedAt);
}
