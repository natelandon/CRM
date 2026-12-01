namespace SpeakerSite.Features.FollowUps;

// "Today" for the speaker, not for the server. A cloud host runs on UTC, which would flip
// due dates in the evening, so the CRM's day is taken from Crm:TimeZone
// (an IANA zone such as "America/Denver"). It falls back to the server's local zone.
public class CrmClock(TimeProvider time, IConfiguration config)
{
    private readonly TimeZoneInfo _zone =
        config["Crm:TimeZone"] is { Length: > 0 } id ? TimeZoneInfo.FindSystemTimeZoneById(id) : TimeZoneInfo.Local;

    public DateTimeOffset Now => time.GetUtcNow();
    public DateOnly Today => DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(Now, _zone).DateTime);
}
