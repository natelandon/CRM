namespace SpeakerSite.Domain;

public enum PaymentMethod
{
    Manual,
    Stripe,
}

public enum PaymentStatus
{
    Pending,
    Succeeded,
    Failed,
    Refunded,
}

public class Payment
{
    public Guid Id { get; set; }
    public required Guid InvoiceId { get; set; }
    public Invoice? Invoice { get; set; }

    public decimal Amount { get; set; }
    public string Currency { get; set; } = "USD";
    public DateTimeOffset? PaidAt { get; set; }
    public PaymentMethod Method { get; set; }
    public PaymentStatus Status { get; set; }

    // Stripe PaymentIntent/Checkout Session id when Method == Stripe; null for manual
    // payments. Unique (where not null) so retried webhook deliveries can't double-book.
    public string? ExternalReference { get; set; }
    public string? Notes { get; set; }

    public DateTimeOffset CreatedAt { get; set; }
}
