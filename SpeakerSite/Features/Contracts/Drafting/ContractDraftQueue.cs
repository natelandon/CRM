using System.Threading.Channels;
using Microsoft.EntityFrameworkCore;
using SpeakerSite.Data;

namespace SpeakerSite.Features.Contracts.Drafting;

// In-process queue of contract ids waiting for a draft. Saving an event returns at once,
// and the worker drafts in the background while the UI polls the contract's DraftPending flag.
public class ContractDraftQueue
{
    private readonly Channel<Guid> _channel = Channel.CreateUnbounded<Guid>();

    public void Enqueue(Guid contractId) => _channel.Writer.TryWrite(contractId);

    public IAsyncEnumerable<Guid> ReadAllAsync(CancellationToken ct) => _channel.Reader.ReadAllAsync(ct);
}

public class ContractDraftWorker(ContractDraftQueue queue, IServiceScopeFactory scopes, ILogger<ContractDraftWorker> logger)
    : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        // Drafts left pending by a restart or crash are picked up again.
        using (var scope = scopes.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            try
            {
                foreach (var id in await db.Contracts.Where(c => c.DraftPending).Select(c => c.Id).ToListAsync(stoppingToken))
                {
                    queue.Enqueue(id);
                }
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogWarning(ex, "Couldn't re-queue pending contract drafts at startup.");
            }
        }

        try
        {
            await foreach (var contractId in queue.ReadAllAsync(stoppingToken))
            {
                try
                {
                    using var scope = scopes.CreateScope();
                    await scope.ServiceProvider.GetRequiredService<ContractDraftService>().CompleteDraftAsync(contractId, stoppingToken);
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    logger.LogError(ex, "Contract draft worker failed on {ContractId}.", contractId);
                }
            }
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
            // Normal shutdown. Any unfinished drafts stay DraftPending and are re-queued on next start.
        }
    }
}
