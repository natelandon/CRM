namespace SpeakerSite.Domain;

public class Organization
{
    public Guid Id { get; set; }
    public required string Name { get; set; }
    public string? Website { get; set; }
    public string? Industry { get; set; }
    public string? Notes { get; set; }
    public DateTimeOffset CreatedAt { get; set; }

    public ICollection<Contact> Contacts { get; set; } = [];
}
