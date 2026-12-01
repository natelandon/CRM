namespace SpeakerSite.Domain;

public enum EventStatus
{
    Tentative,
    Confirmed,
    Completed,
    Cancelled,
}

public class Event
{
    public Guid Id { get; set; }

    public Guid? LeadId { get; set; }
    public Lead? Lead { get; set; }

    public required Guid ContactId { get; set; }
    public Contact? Contact { get; set; }

    public Guid? OrganizationId { get; set; }
    public Organization? Organization { get; set; }

    public required string Title { get; set; }
    public DateOnly? EventDate { get; set; }
    public string? Venue { get; set; }
    public string? Location { get; set; }
    public decimal? Fee { get; set; }
    public EventStatus Status { get; set; }
    public string? Notes { get; set; }

    // Sponsored engagements (e.g. a pharma speaker program) come with the sponsor's own
    // paperwork, so no contract draft is generated for them.
    public bool IsSponsored { get; set; }
    public string? SponsorName { get; set; }
    // The only free-text notes the AI contract drafter sees. Keep names and private details out.
    public string? ContractNotes { get; set; }

    // Compliance tracking for pharma/medical-device sponsored talks.
    // How the fee was justified as fair market value (hourly rate, tier, prep time, etc.).
    public string? FairMarketValueNotes { get; set; }
    // True when the payer is an applicable manufacturer that reports to CMS Open Payments.
    public bool OpenPaymentsReportable { get; set; }
    // The reporting company (often a pharma sponsor, which may differ from the contact's org).
    public string? ReportingPayerName { get; set; }

    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }

    public ICollection<Contract> Contracts { get; set; } = [];
    public ICollection<Invoice> Invoices { get; set; } = [];
}
