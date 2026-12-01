using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SpeakerSite.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddComplianceFieldsAndInvoiceNumberIndex : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "NatureOfPayment",
                table: "Invoices",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "FairMarketValueNotes",
                table: "Events",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "OpenPaymentsReportable",
                table: "Events",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "ReportingPayerName",
                table: "Events",
                type: "text",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Invoices_InvoiceNumber",
                table: "Invoices",
                column: "InvoiceNumber",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Invoices_InvoiceNumber",
                table: "Invoices");

            migrationBuilder.DropColumn(
                name: "NatureOfPayment",
                table: "Invoices");

            migrationBuilder.DropColumn(
                name: "FairMarketValueNotes",
                table: "Events");

            migrationBuilder.DropColumn(
                name: "OpenPaymentsReportable",
                table: "Events");

            migrationBuilder.DropColumn(
                name: "ReportingPayerName",
                table: "Events");
        }
    }
}
