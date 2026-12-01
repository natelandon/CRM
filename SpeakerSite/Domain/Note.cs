namespace SpeakerSite.Domain;

// A dated note ("Called Sarah, she wants a March date") on a lead, event or contact.
public class Note
{
    public Guid Id { get; set; }
    public required string Body { get; set; }

    public Guid? LeadId { get; set; }
    public Lead? Lead { get; set; }
    public Guid? EventId { get; set; }
    public Event? Event { get; set; }
    public Guid? ContactId { get; set; }
    public Contact? Contact { get; set; }

    public DateTimeOffset CreatedAt { get; set; }
}
