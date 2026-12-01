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

    // Set on contracts the CRM drafts from the template (with or without AI tailoring).
    public bool IsGeneratedDraft { get; set; }
    public bool AiTailored { get; set; }
    // True while the background drafter is still working on this contract.
    public bool DraftPending { get; set; }
    // Things the drafter wants a human to double-check, one per line.
    public string? ReviewNotes { get; set; }

    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
}
