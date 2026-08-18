namespace SpeakerSite.Domain;

public enum LeadStage
{
    New,
    Contacted,
    ProposalSent,
    Negotiating,
    Booked,
    Lost,
}

public enum LeadSource
{
    PublicForm,
    Manual,
    Referral,
    Email,
    Other,
}

public class Lead
{
    public Guid Id { get; set; }
    public required Guid ContactId { get; set; }
    public Contact? Contact { get; set; }

    public DateOnly? EventDateRequested { get; set; }
    public string? EventLocation { get; set; }
    public decimal? Budget { get; set; }
    public string? Message { get; set; }

    public LeadSource Source { get; set; }
    public LeadStage Stage { get; set; }
    public string? LostReason { get; set; }

    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
}
