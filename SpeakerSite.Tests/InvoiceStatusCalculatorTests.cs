using SpeakerSite.Domain;
using SpeakerSite.Features.Invoices;

namespace SpeakerSite.Tests;

public class InvoiceStatusCalculatorTests
{
    private static Invoice MakeInvoice(InvoiceStatus status, decimal amountDue, params (decimal Amount, PaymentStatus Status)[] payments)
    {
        var invoice = new Invoice
        {
            EventId = Guid.NewGuid(),
            InvoiceNumber = "INV-1",
            AmountDue = amountDue,
            Status = status,
        };
        foreach (var (amount, paymentStatus) in payments)
        {
            invoice.Payments.Add(new Payment { InvoiceId = invoice.Id, Amount = amount, Status = paymentStatus });
        }
        return invoice;
    }

    [Fact]
    public void Sent_invoice_with_no_payments_stays_sent()
    {
        var invoice = MakeInvoice(InvoiceStatus.Sent, 5000m);
        InvoiceStatusCalculator.Recompute(invoice);
        Assert.Equal(InvoiceStatus.Sent, invoice.Status);
    }

    [Fact]
    public void Partial_payment_marks_partially_paid()
    {
        var invoice = MakeInvoice(InvoiceStatus.Sent, 5000m, (2500m, PaymentStatus.Succeeded));
        InvoiceStatusCalculator.Recompute(invoice);
        Assert.Equal(InvoiceStatus.PartiallyPaid, invoice.Status);
    }

    [Fact]
    public void Payments_covering_the_amount_due_mark_paid()
    {
        var invoice = MakeInvoice(InvoiceStatus.PartiallyPaid, 5000m,
            (2500m, PaymentStatus.Succeeded), (2500m, PaymentStatus.Succeeded));
        InvoiceStatusCalculator.Recompute(invoice);
        Assert.Equal(InvoiceStatus.Paid, invoice.Status);
    }

    [Fact]
    public void Failed_and_refunded_payments_do_not_count()
    {
        var invoice = MakeInvoice(InvoiceStatus.Sent, 5000m,
            (5000m, PaymentStatus.Failed), (5000m, PaymentStatus.Refunded));
        InvoiceStatusCalculator.Recompute(invoice);
        Assert.Equal(InvoiceStatus.Sent, invoice.Status);
    }

    [Fact]
    public void Removing_payments_from_a_paid_invoice_falls_back_to_sent()
    {
        var invoice = MakeInvoice(InvoiceStatus.Paid, 5000m);
        InvoiceStatusCalculator.Recompute(invoice);
        Assert.Equal(InvoiceStatus.Sent, invoice.Status);
    }

    [Theory]
    [InlineData(InvoiceStatus.Draft)]
    [InlineData(InvoiceStatus.Void)]
    public void Draft_and_void_are_never_overwritten(InvoiceStatus status)
    {
        var invoice = MakeInvoice(status, 5000m, (5000m, PaymentStatus.Succeeded));
        InvoiceStatusCalculator.Recompute(invoice);
        Assert.Equal(status, invoice.Status);
    }
}
