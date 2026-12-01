namespace SpeakerSite.Domain;

// Which automatic rule created a follow-up. Null means you added it by hand.
public enum FollowUpRule
{
    InquiryReply,
    StalledLead,
    EventPrep,
    EventWrapUp,
    OverdueInvoice,
    ContractReview,
}

// A to-do with a due date. It can hang off a lead, event, contact or invoice, or stand alone.
// ("Task" would clash with System.Threading.Tasks.Task, hence the name.)
public class FollowUp
{
    public Guid Id { get; set; }
    public required string Title { get; set; }
    public string? Details { get; set; }
    public DateOnly DueDate { get; set; }
    public DateTimeOffset? CompletedAt { get; set; }
    // Deleting an automatic task dismisses it instead of removing the row, because the row's
    // RuleKey is what stops the rule from creating the task again. Dismissed tasks are hidden.
    public DateTimeOffset? DismissedAt { get; set; }

    public Guid? LeadId { get; set; }
    public Lead? Lead { get; set; }
    public Guid? EventId { get; set; }
    public Event? Event { get; set; }
    public Guid? ContactId { get; set; }
    public Contact? Contact { get; set; }
    public Guid? InvoiceId { get; set; }
    public Invoice? Invoice { get; set; }

    public FollowUpRule? Rule { get; set; }
    // Unique per automatic trigger (e.g. "EventPrep:{eventId}") so a rule never creates the
    // same task twice, even if it runs repeatedly or the task was completed or dismissed.
    public string? RuleKey { get; set; }

    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
}
