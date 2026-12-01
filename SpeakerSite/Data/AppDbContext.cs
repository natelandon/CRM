using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using SpeakerSite.Domain;

namespace SpeakerSite.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options)
    : IdentityDbContext<AppUser>(options), IDataProtectionKeyContext
{
    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();
    public DbSet<Contact> Contacts => Set<Contact>();
    public DbSet<Organization> Organizations => Set<Organization>();
    public DbSet<Lead> Leads => Set<Lead>();
    public DbSet<Event> Events => Set<Event>();
    public DbSet<Contract> Contracts => Set<Contract>();
    public DbSet<Invoice> Invoices => Set<Invoice>();
    public DbSet<Payment> Payments => Set<Payment>();
    public DbSet<FollowUp> FollowUps => Set<FollowUp>();
    public DbSet<Note> Notes => Set<Note>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<Contact>()
            .HasOne(c => c.Organization)
            .WithMany(o => o.Contacts)
            .HasForeignKey(c => c.OrganizationId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.Entity<Lead>(entity =>
        {
            entity.Property(l => l.Stage).HasConversion<string>();
            entity.Property(l => l.Source).HasConversion<string>();

            entity.HasOne(l => l.Contact)
                .WithMany()
                .HasForeignKey(l => l.ContactId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<Event>(entity =>
        {
            entity.Property(e => e.Status).HasConversion<string>();

            entity.HasOne(e => e.Lead)
                .WithMany()
                .HasForeignKey(e => e.LeadId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(e => e.Contact)
                .WithMany()
                .HasForeignKey(e => e.ContactId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(e => e.Organization)
                .WithMany()
                .HasForeignKey(e => e.OrganizationId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        builder.Entity<Contract>(entity =>
        {
            entity.Property(c => c.Status).HasConversion<string>();

            entity.HasOne(c => c.Event)
                .WithMany(e => e.Contracts)
                .HasForeignKey(c => c.EventId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<Invoice>(entity =>
        {
            entity.Property(i => i.Status).HasConversion<string>();
            entity.Property(i => i.NatureOfPayment).HasConversion<string>();
            entity.HasIndex(i => i.InvoiceNumber).IsUnique();

            entity.HasOne(i => i.Event)
                .WithMany(e => e.Invoices)
                .HasForeignKey(i => i.EventId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<Payment>(entity =>
        {
            entity.Property(p => p.Method).HasConversion<string>();
            entity.Property(p => p.Status).HasConversion<string>();

            entity.HasOne(p => p.Invoice)
                .WithMany(i => i.Payments)
                .HasForeignKey(p => p.InvoiceId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(p => p.ExternalReference)
                .IsUnique()
                .HasFilter("\"ExternalReference\" IS NOT NULL");
        });

        builder.Entity<FollowUp>(entity =>
        {
            entity.Property(f => f.Rule).HasConversion<string>();
            entity.HasIndex(f => f.RuleKey).IsUnique().HasFilter("\"RuleKey\" IS NOT NULL");
            entity.HasIndex(f => new { f.CompletedAt, f.DueDate });
            entity.HasOne(f => f.Lead).WithMany().HasForeignKey(f => f.LeadId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(f => f.Event).WithMany().HasForeignKey(f => f.EventId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(f => f.Contact).WithMany().HasForeignKey(f => f.ContactId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(f => f.Invoice).WithMany().HasForeignKey(f => f.InvoiceId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<Note>(entity =>
        {
            entity.HasOne(n => n.Lead).WithMany().HasForeignKey(n => n.LeadId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(n => n.Event).WithMany().HasForeignKey(n => n.EventId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(n => n.Contact).WithMany().HasForeignKey(n => n.ContactId).OnDelete(DeleteBehavior.Cascade);
        });
    }
}
