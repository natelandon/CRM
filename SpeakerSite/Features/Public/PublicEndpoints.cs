using Microsoft.EntityFrameworkCore;
using SpeakerSite.Data;
using SpeakerSite.Domain;
using SpeakerSite.Features.FollowUps;

namespace SpeakerSite.Features.Public;

public record SubmitInquiryRequest(
    string FirstName,
    string LastName,
    string Email,
    string? Phone,
    string? OrganizationName,
    DateOnly? EventDateRequested,
    string? EventLocation,
    decimal? Budget,
    string? Message,
    // Honeypot: real users never see or fill this field. Bots that fill every
    // input trip it, and we quietly no-op instead of telling them they failed.
    string? Website);

public static class PublicEndpoints
{
    public static RouteGroupBuilder MapPublic(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/public").RequireRateLimiting("inquiry-form");

        group.MapPost("/inquiries", async (SubmitInquiryRequest request, AppDbContext db, CrmClock clock) =>
        {
            if (!string.IsNullOrEmpty(request.Website))
            {
                return Results.Ok();
            }

            var contact = await db.Contacts.FirstOrDefaultAsync(c => c.Email == request.Email);
            var now = DateTimeOffset.UtcNow;

            if (contact is null)
            {
                contact = new Contact
                {
                    Id = Guid.NewGuid(),
                    FirstName = request.FirstName,
                    LastName = request.LastName,
                    Email = request.Email,
                    Phone = request.Phone,
                    CreatedAt = now,
                    UpdatedAt = now,
                };

                if (!string.IsNullOrWhiteSpace(request.OrganizationName))
                {
                    var org = await db.Organizations
                        .FirstOrDefaultAsync(o => o.Name == request.OrganizationName);
                    if (org is null)
                    {
                        org = new Organization
                        {
                            Id = Guid.NewGuid(),
                            Name = request.OrganizationName,
                            CreatedAt = now,
                        };
                        db.Organizations.Add(org);
                    }
                    contact.OrganizationId = org.Id;
                }

                db.Contacts.Add(contact);
            }

            var lead = new Lead
            {
                Id = Guid.NewGuid(),
                ContactId = contact.Id,
                EventDateRequested = request.EventDateRequested,
                EventLocation = request.EventLocation,
                Budget = request.Budget,
                Message = request.Message,
                Source = LeadSource.PublicForm,
                Stage = LeadStage.New,
                CreatedAt = now,
                UpdatedAt = now,
            };
            db.Leads.Add(lead);
            db.FollowUps.Add(FollowUpRules.ForNewInquiry(
                lead, $"{contact.FirstName} {contact.LastName}", clock.Today, now));

            await db.SaveChangesAsync();
            return Results.Ok();
        });

        return group;
    }
}
