using Microsoft.EntityFrameworkCore;
using SpeakerSite.Data;
using SpeakerSite.Domain;

namespace SpeakerSite.Features.Organizations;

public record OrganizationDto(Guid Id, string Name, string? Website, string? Industry, string? Notes, DateTimeOffset CreatedAt);
public record SaveOrganizationRequest(string Name, string? Website, string? Industry, string? Notes);

public static class OrganizationsEndpoints
{
    public static RouteGroupBuilder MapOrganizations(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/organizations").RequireAuthorization("AdminOnly");

        group.MapGet("/", async (AppDbContext db) =>
            await db.Organizations
                .OrderBy(o => o.Name)
                .Select(o => ToDto(o))
                .ToListAsync());

        group.MapGet("/{id:guid}", async (Guid id, AppDbContext db) =>
            await db.Organizations.FindAsync(id) is { } org
                ? Results.Ok(ToDto(org))
                : Results.NotFound())
            .Produces<OrganizationDto>()
            .Produces(StatusCodes.Status404NotFound);

        group.MapPost("/", async (SaveOrganizationRequest request, AppDbContext db) =>
        {
            var org = new Organization
            {
                Id = Guid.NewGuid(),
                Name = request.Name,
                Website = request.Website,
                Industry = request.Industry,
                Notes = request.Notes,
                CreatedAt = DateTimeOffset.UtcNow,
            };
            db.Organizations.Add(org);
            await db.SaveChangesAsync();
            return Results.Created($"/api/organizations/{org.Id}", ToDto(org));
        })
        .Produces<OrganizationDto>(StatusCodes.Status201Created);

        group.MapPut("/{id:guid}", async (Guid id, SaveOrganizationRequest request, AppDbContext db) =>
        {
            var org = await db.Organizations.FindAsync(id);
            if (org is null) return Results.NotFound();

            org.Name = request.Name;
            org.Website = request.Website;
            org.Industry = request.Industry;
            org.Notes = request.Notes;
            await db.SaveChangesAsync();
            return Results.Ok(ToDto(org));
        })
        .Produces<OrganizationDto>()
        .Produces(StatusCodes.Status404NotFound);

        group.MapDelete("/{id:guid}", async (Guid id, AppDbContext db) =>
        {
            var org = await db.Organizations.FindAsync(id);
            if (org is null) return Results.NotFound();

            db.Organizations.Remove(org);
            await db.SaveChangesAsync();
            return Results.NoContent();
        })
        .Produces(StatusCodes.Status204NoContent)
        .Produces(StatusCodes.Status404NotFound);

        return group;
    }

    private static OrganizationDto ToDto(Organization o) =>
        new(o.Id, o.Name, o.Website, o.Industry, o.Notes, o.CreatedAt);
}
