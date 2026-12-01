using Microsoft.EntityFrameworkCore;
using SpeakerSite.Data;
using SpeakerSite.Domain;

namespace SpeakerSite.Features.Invoices;

public record PaymentDto(
    Guid Id,
    decimal Amount,
    string Currency,
    DateTimeOffset? PaidAt,
    PaymentMethod Method,
    PaymentStatus Status,
    string? ExternalReference,
    string? Notes,
    DateTimeOffset CreatedAt);

public record InvoiceDto(
    Guid Id,
    Guid EventId,
    string InvoiceNumber,
    decimal AmountDue,
    string Currency,
    InvoiceStatus Status,
    DateOnly? DueDate,
    DateTimeOffset? IssuedAt,
    string? Notes,
    NatureOfPayment? NatureOfPayment,
    decimal AmountPaid,
    IReadOnlyList<PaymentDto> Payments,
    DateTimeOffset CreatedAt);

public record SaveInvoiceRequest(
    string InvoiceNumber,
    decimal AmountDue,
    string Currency,
    InvoiceStatus Status,
    DateOnly? DueDate,
    string? Notes,
    NatureOfPayment? NatureOfPayment = null);

public record RecordPaymentRequest(decimal Amount, DateTimeOffset? PaidAt, string? Notes);

public static class InvoicesEndpoints
{
    public static RouteGroupBuilder MapInvoices(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/invoices").RequireAuthorization("AdminOnly");

        group.MapGet("/", async (Guid? eventId, AppDbContext db) =>
        {
            var query = db.Invoices.Include(i => i.Payments).AsQueryable();
            if (eventId is { } id) query = query.Where(i => i.EventId == id);
            return await query.OrderByDescending(i => i.CreatedAt).Select(i => ToDto(i)).ToListAsync();
        });

        group.MapGet("/{id:guid}", async (Guid id, AppDbContext db) =>
            await db.Invoices.Include(i => i.Payments).FirstOrDefaultAsync(i => i.Id == id) is { } invoice
                ? Results.Ok(ToDto(invoice))
                : Results.NotFound())
            .Produces<InvoiceDto>()
            .Produces(StatusCodes.Status404NotFound);

        group.MapPost("/", async (Guid eventId, SaveInvoiceRequest request, AppDbContext db) =>
        {
            if (Validate(request) is { } invalid) return invalid;
            if (!await db.Events.AnyAsync(e => e.Id == eventId))
            {
                return Results.BadRequest("Event not found.");
            }
            if (await db.Invoices.AnyAsync(i => i.InvoiceNumber == request.InvoiceNumber.Trim()))
            {
                return DuplicateNumber(request.InvoiceNumber);
            }

            var now = DateTimeOffset.UtcNow;
            var invoice = new Invoice
            {
                Id = Guid.NewGuid(),
                EventId = eventId,
                InvoiceNumber = request.InvoiceNumber.Trim(),
                AmountDue = request.AmountDue,
                Currency = request.Currency,
                Status = request.Status,
                DueDate = request.DueDate,
                IssuedAt = request.Status != InvoiceStatus.Draft ? now : null,
                Notes = request.Notes,
                NatureOfPayment = request.NatureOfPayment,
                CreatedAt = now,
                UpdatedAt = now,
            };
            db.Invoices.Add(invoice);
            await db.SaveChangesAsync();
            return Results.Created($"/api/invoices/{invoice.Id}", ToDto(invoice));
        })
        .Produces<InvoiceDto>(StatusCodes.Status201Created)
        .ProducesValidationProblem()
        .ProducesProblem(StatusCodes.Status409Conflict);

        group.MapPut("/{id:guid}", async (Guid id, SaveInvoiceRequest request, AppDbContext db) =>
        {
            if (Validate(request) is { } invalid) return invalid;
            var invoice = await db.Invoices.Include(i => i.Payments).FirstOrDefaultAsync(i => i.Id == id);
            if (invoice is null) return Results.NotFound();
            var number = request.InvoiceNumber.Trim();
            if (await db.Invoices.AnyAsync(i => i.Id != id && i.InvoiceNumber == number))
            {
                return DuplicateNumber(number);
            }

            var now = DateTimeOffset.UtcNow;
            if (request.Status != InvoiceStatus.Draft && invoice.IssuedAt is null) invoice.IssuedAt = now;

            invoice.InvoiceNumber = number;
            invoice.AmountDue = request.AmountDue;
            invoice.Currency = request.Currency;
            invoice.Status = request.Status;
            invoice.DueDate = request.DueDate;
            invoice.Notes = request.Notes;
            invoice.NatureOfPayment = request.NatureOfPayment;
            invoice.UpdatedAt = now;

            InvoiceStatusCalculator.Recompute(invoice);
            await db.SaveChangesAsync();
            return Results.Ok(ToDto(invoice));
        })
        .Produces<InvoiceDto>()
        .Produces(StatusCodes.Status404NotFound)
        .ProducesValidationProblem()
        .ProducesProblem(StatusCodes.Status409Conflict);

        group.MapDelete("/{id:guid}", async (Guid id, AppDbContext db) =>
        {
            var invoice = await db.Invoices.FindAsync(id);
            if (invoice is null) return Results.NotFound();

            db.Invoices.Remove(invoice);
            await db.SaveChangesAsync();
            return Results.NoContent();
        })
        .Produces(StatusCodes.Status204NoContent)
        .Produces(StatusCodes.Status404NotFound);

        group.MapPost("/{id:guid}/payments", async (Guid id, RecordPaymentRequest request, AppDbContext db) =>
        {
            if (request.Amount <= 0)
            {
                return Results.ValidationProblem(new Dictionary<string, string[]>
                {
                    ["amount"] = ["Payment amount must be greater than zero."],
                });
            }
            var invoice = await db.Invoices.Include(i => i.Payments).FirstOrDefaultAsync(i => i.Id == id);
            if (invoice is null) return Results.NotFound();
            if (invoice.Status == InvoiceStatus.Void)
            {
                return Results.Problem("Can't record a payment on a voided invoice.",
                    statusCode: StatusCodes.Status409Conflict);
            }

            var payment = new Payment
            {
                Id = Guid.NewGuid(),
                InvoiceId = invoice.Id,
                Amount = request.Amount,
                Currency = invoice.Currency,
                PaidAt = request.PaidAt ?? DateTimeOffset.UtcNow,
                Method = PaymentMethod.Manual,
                Status = PaymentStatus.Succeeded,
                Notes = request.Notes,
                CreatedAt = DateTimeOffset.UtcNow,
            };
            db.Payments.Add(payment);
            invoice.UpdatedAt = DateTimeOffset.UtcNow;

            // A real payment implies the invoice was effectively issued, even if the
            // admin never explicitly clicked "Sent" — so recording one takes it out of
            // Draft (Void is left alone; you shouldn't be paying a voided invoice).
            if (invoice.Status == InvoiceStatus.Draft)
            {
                invoice.Status = InvoiceStatus.Sent;
                invoice.IssuedAt ??= DateTimeOffset.UtcNow;
            }

            InvoiceStatusCalculator.Recompute(invoice);
            await db.SaveChangesAsync();
            return Results.Ok(ToDto(invoice));
        })
        .Produces<InvoiceDto>()
        .Produces(StatusCodes.Status404NotFound)
        .ProducesValidationProblem()
        .ProducesProblem(StatusCodes.Status409Conflict);

        group.MapDelete("/{id:guid}/payments/{paymentId:guid}", async (Guid id, Guid paymentId, AppDbContext db) =>
        {
            var invoice = await db.Invoices.Include(i => i.Payments).FirstOrDefaultAsync(i => i.Id == id);
            if (invoice is null) return Results.NotFound();

            var payment = invoice.Payments.FirstOrDefault(p => p.Id == paymentId);
            if (payment is null) return Results.NotFound();

            invoice.Payments.Remove(payment);
            db.Payments.Remove(payment);
            invoice.UpdatedAt = DateTimeOffset.UtcNow;

            InvoiceStatusCalculator.Recompute(invoice);
            await db.SaveChangesAsync();
            return Results.Ok(ToDto(invoice));
        })
        .Produces<InvoiceDto>()
        .Produces(StatusCodes.Status404NotFound);

        return group;
    }

    private static IResult? Validate(SaveInvoiceRequest r)
    {
        var errors = new Dictionary<string, string[]>();
        if (string.IsNullOrWhiteSpace(r.InvoiceNumber)) errors["invoiceNumber"] = ["Invoice number is required."];
        if (r.AmountDue < 0) errors["amountDue"] = ["Amount due can't be negative."];
        return errors.Count > 0 ? Results.ValidationProblem(errors) : null;
    }

    private static IResult DuplicateNumber(string number) =>
        Results.Problem($"Invoice number '{number.Trim()}' is already in use.",
            statusCode: StatusCodes.Status409Conflict);

    public static InvoiceDto ToDto(Invoice i) => new(
        i.Id, i.EventId, i.InvoiceNumber, i.AmountDue, i.Currency, i.Status, i.DueDate, i.IssuedAt, i.Notes, i.NatureOfPayment,
        i.Payments.Where(p => p.Status == PaymentStatus.Succeeded).Sum(p => p.Amount),
        i.Payments.OrderByDescending(p => p.CreatedAt)
            .Select(p => new PaymentDto(p.Id, p.Amount, p.Currency, p.PaidAt, p.Method, p.Status, p.ExternalReference, p.Notes, p.CreatedAt))
            .ToList(),
        i.CreatedAt);
}
