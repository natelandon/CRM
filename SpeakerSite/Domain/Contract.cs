namespace SpeakerSite.Domain;

public enum ContractStatus
{
    Draft,
    Sent,
    Signed,
    Void,
}

public class Contract
{
    public Guid Id { get; set; }
    public required Guid EventId { get; set; }
    public Event? Event { get; set; }

    public ContractStatus Status { get; set; }
    public string? FileUrl { get; set; }
    public string? Terms { get; set; }
    public DateTimeOffset? SentAt { get; set; }
    public DateTimeOffset? SignedAt { get; set; }

    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
}
