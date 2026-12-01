namespace SpeakerSite.Features.Contracts.Drafting;

// The four sections that can be tailored per booking. Everything else in the template is fixed.
public record ContractClauses(string Travel, string Av, string Recording, string Cancellation);

// The clause writer's output: the clauses plus anything a human should double-check.
public record ClauseDraft(ContractClauses Clauses, IReadOnlyList<string> ReviewNotes, bool AiTailored);

// The only booking facts that leave the server when drafting with AI. Deliberately has no
// client, contact or organization names, emails, phone numbers or event title (titles created
// from a lead include the contact's name).
public record BookingBrief(
    DateOnly? EventDate,
    string? Venue,
    string? Location,
    decimal? Fee,
    int DepositPercent,
    string? ContractNotes);

// The standard terms the speaker chose: 50% deposit, the client pays actual travel costs,
// recording rights for an added fee, and tiered cancellation. These are used as-is when no
// AI key is configured, and the AI starts from them when tailoring.
public static class DefaultClauses
{
    public static readonly ContractClauses Standard = new(
        Travel:
            "The Client will pay the Speaker's actual, reasonable travel costs: round-trip airfare, " +
            "lodging for the night before the Event (and the night of the Event if needed for travel), " +
            "and ground transportation between the airport, hotel and venue. The Client may book travel " +
            "directly in consultation with the Speaker, including any accessibility needs the Speaker " +
            "requests, or reimburse the Speaker within 30 days of receiving receipts.",
        Av:
            "The Client will provide a wireless microphone (lavalier or headset), a projector and screen " +
            "with an HDMI connection, a wireless slide advancer, and, where available, a confidence monitor. " +
            "The Client will make a technician available for a sound and slide check at least 30 minutes " +
            "before the session, and will provide safe stage access (a ramp or stairs with a handrail).",
        Recording:
            "The Client may not record, livestream or distribute the presentation, in audio, video or " +
            "any other form, without the Speaker's prior written consent. Recording and distribution " +
            "rights are available for an additional fee agreed in writing. Any permitted recording may be " +
            "used only as agreed, and the Speaker may receive a copy on request.",
        Cancellation:
            "If the Client cancels: with 90 or more days' notice, the Speaker keeps the deposit; with 31 to " +
            "89 days' notice, 50% of the fee is due; with 30 days' notice or less, 100% of the fee is due. " +
            "In every case the Client also reimburses any non-refundable travel already booked. If the " +
            "Speaker must cancel, the Speaker will refund all payments received and make reasonable efforts " +
            "to help the Client find a suitable replacement. Either party may propose rescheduling within " +
            "12 months instead, with payments already made applied to the new date.");
}
