using SpeakerSite.Domain;

namespace SpeakerSite.Features.Invoices;

public static class InvoiceStatusCalculator
{
    // Only Sent/PartiallyPaid/Paid auto-transition based on payments — Draft and Void
    // are lifecycle states the admin controls explicitly and are never overwritten here.
    public static void Recompute(Invoice invoice)
    {
        if (invoice.Status is InvoiceStatus.Draft or InvoiceStatus.Void)
        {
            return;
        }

        var totalPaid = invoice.Payments
            .Where(p => p.Status == PaymentStatus.Succeeded)
            .Sum(p => p.Amount);

        invoice.Status = totalPaid > 0 && totalPaid >= invoice.AmountDue
            ? InvoiceStatus.Paid
            : totalPaid > 0
                ? InvoiceStatus.PartiallyPaid
                : InvoiceStatus.Sent;
    }
}
