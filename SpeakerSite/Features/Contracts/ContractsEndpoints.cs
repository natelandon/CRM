using Microsoft.EntityFrameworkCore;
using SpeakerSite.Data;
using SpeakerSite.Domain;
using SpeakerSite.Features.Contracts.Drafting;
using SpeakerSite.Features.FollowUps;

namespace SpeakerSite.Features.Contracts;

public record ContractDto(
    Guid Id,
    Guid EventId,
    ContractStatus Status,
    string? FileUrl,
    string? Terms,
    DateTimeOffset? SentAt,
    DateTimeOffset? SignedAt,
    bool IsGeneratedDraft,
    bool AiTailored,
    bool DraftPending,
    string? ReviewNotes,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt);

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
            if (contract.DraftPending)
            {
                return Results.Problem("This contract is still being drafted. Try again in a moment.",
                    statusCode: StatusCodes.Status409Conflict);
            }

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

        // Draft a contract for an event on demand (e.g. the auto-draft was skipped or deleted).
        group.MapPost("/draft", async (Guid eventId, AppDbContext db, ContractDraftQueue drafts, CrmClock clock) =>
        {
            var ev = await db.Events.FindAsync(eventId);
            if (ev is null) return Results.BadRequest("Event not found.");
            if (ev.IsSponsored)
            {
                return Results.Problem("Sponsored events use the sponsor's paperwork, so no draft is generated.",
                    statusCode: StatusCodes.Status409Conflict);
            }

            var draft = ContractDraftService.NewPendingDraft(ev.Id, clock.Now);
            db.Contracts.Add(draft);
            await db.SaveChangesAsync();
            drafts.Enqueue(draft.Id);
            return Results.Accepted($"/api/contracts/{draft.Id}", ToDto(draft));
        })
        .Produces<ContractDto>(StatusCodes.Status202Accepted)
        .ProducesProblem(StatusCodes.Status409Conflict);

        // Re-draft a generated contract, e.g. after editing the event's contract notes.
        // Only while it's still an unsent draft, so nothing that went to a client is overwritten.
        group.MapPost("/{id:guid}/regenerate", async (Guid id, AppDbContext db, ContractDraftQueue drafts, CrmClock clock) =>
        {
            var contract = await db.Contracts.FindAsync(id);
            if (contract is null) return Results.NotFound();
            if (!contract.IsGeneratedDraft || contract.Status != ContractStatus.Draft)
            {
                return Results.Problem("Only unsent generated drafts can be regenerated.",
                    statusCode: StatusCodes.Status409Conflict);
            }
            if (contract.DraftPending) return Results.Accepted($"/api/contracts/{id}", ToDto(contract));

            contract.DraftPending = true;
            contract.UpdatedAt = clock.Now;
            await db.SaveChangesAsync();
            drafts.Enqueue(contract.Id);
            return Results.Accepted($"/api/contracts/{id}", ToDto(contract));
        })
        .Produces<ContractDto>(StatusCodes.Status202Accepted)
        .Produces(StatusCodes.Status404NotFound)
        .ProducesProblem(StatusCodes.Status409Conflict);

        return group;
    }

    private static ContractDto ToDto(Contract c) =>
        new(c.Id, c.EventId, c.Status, c.FileUrl, c.Terms, c.SentAt, c.SignedAt,
            c.IsGeneratedDraft, c.AiTailored, c.DraftPending, c.ReviewNotes, c.CreatedAt, c.UpdatedAt);
}
