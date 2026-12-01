namespace SpeakerSite.Features.Contracts.Drafting;

// Bound from the "Contracts" config section.
public class ContractDraftingOptions
{
    public string SpeakerName { get; set; } = "the Speaker";
    public string GoverningState { get; set; } = "Texas";
    public int DepositPercent { get; set; } = 50;
}
