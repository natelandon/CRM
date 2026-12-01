namespace SpeakerSite.Domain;

public enum InvoiceStatus
{
    Draft,
    Sent,
    PartiallyPaid,
    Paid,
    Void,
}

// Mirrors the CMS Open Payments "nature of payment" categories most relevant to speakers.
public enum NatureOfPayment
{
    SpeakerFeeNonAccredited,
    SpeakerFeeAccreditedCe,
    Honoraria,
    ConsultingFee,
    TravelAndLodging,
    FoodAndBeverage,
    Other,
}

public class Invoice
{
    public Guid Id { get; set; }
    public required Guid EventId { get; set; }
    public Event? Event { get; set; }

    public required string InvoiceNumber { get; set; }
    public decimal AmountDue { get; set; }
    public string Currency { get; set; } = "USD";
    public InvoiceStatus Status { get; set; }
    public DateOnly? DueDate { get; set; }
    public DateTimeOffset? IssuedAt { get; set; }
    public string? Notes { get; set; }
    // Only meaningful when the parent event is Open Payments reportable.
    public NatureOfPayment? NatureOfPayment { get; set; }

    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }

    public ICollection<Payment> Payments { get; set; } = [];
}
