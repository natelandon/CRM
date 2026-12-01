using System.Globalization;
using System.Reflection;
using SpeakerSite.Domain;

namespace SpeakerSite.Features.Contracts.Drafting;

// Fills the embedded speaking-agreement template. Names and other personal details are
// filled in here, on the server, and never sent to the AI.
public static class ContractTemplateRenderer
{
    private static readonly Lazy<string> Template = new(() =>
    {
        using var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("SpeakerSite.ContractTemplate.md")
            ?? throw new InvalidOperationException("Contract template resource is missing.");
        using var reader = new StreamReader(stream);
        return reader.ReadToEnd();
    });

    private static readonly CultureInfo Us = CultureInfo.GetCultureInfo("en-US");

    public static (string Markdown, List<string> ReviewNotes) Render(
        Event ev, ClauseDraft draft, ContractDraftingOptions options, DateOnly today)
    {
        var notes = new List<string>(draft.ReviewNotes);
        string Missing(string what)
        {
            notes.Add($"Fill in the {what}.");
            return $"[{what.ToUpperInvariant()} TO BE CONFIRMED]";
        }

        var clientName = ev.Organization?.Name ?? (ev.Contact is { } c ? $"{c.FirstName} {c.LastName}" : null);
        var contactName = ev.Contact is { } contact ? $"{contact.FirstName} {contact.LastName}" : null;

        string fee, deposit, balance;
        if (ev.Fee is { } amount)
        {
            var depositAmount = Math.Round(amount * options.DepositPercent / 100m, 2);
            fee = amount.ToString("C", Us);
            deposit = depositAmount.ToString("C", Us);
            balance = (amount - depositAmount).ToString("C", Us);
        }
        else
        {
            fee = Missing("fee");
            deposit = balance = "[CALCULATED FROM FEE]";
        }

        var values = new Dictionary<string, string>
        {
            ["DraftSource"] = draft.AiTailored
                ? "Sections 3–6 were tailored by AI from this booking's contract notes."
                : "Sections 3–6 use your standard clauses.",
            ["AgreementDate"] = today.ToString("MMMM d, yyyy", Us),
            ["SpeakerName"] = options.SpeakerName,
            ["ClientName"] = clientName ?? Missing("client name"),
            ["ClientContactName"] = contactName ?? Missing("client contact"),
            ["EventTitle"] = ev.Title,
            ["EventDate"] = ev.EventDate?.ToString("dddd, MMMM d, yyyy", Us) ?? Missing("event date"),
            ["Venue"] = ev.Venue ?? Missing("venue"),
            ["Location"] = ev.Location ?? Missing("location"),
            ["Fee"] = fee,
            ["DepositPercent"] = options.DepositPercent.ToString(Us),
            ["Deposit"] = deposit,
            ["Balance"] = balance,
            ["GoverningState"] = options.GoverningState,
            ["Clause.Travel"] = draft.Clauses.Travel,
            ["Clause.Av"] = draft.Clauses.Av,
            ["Clause.Recording"] = draft.Clauses.Recording,
            ["Clause.Cancellation"] = draft.Clauses.Cancellation,
        };

        var markdown = Template.Value;
        foreach (var (key, value) in values)
        {
            markdown = markdown.Replace("{{" + key + "}}", value);
        }
        return (markdown, notes);
    }
}
