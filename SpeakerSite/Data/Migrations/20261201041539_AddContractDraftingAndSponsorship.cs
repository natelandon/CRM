using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SpeakerSite.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddContractDraftingAndSponsorship : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "ContractNotes",
                table: "Events",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsSponsored",
                table: "Events",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "SponsorName",
                table: "Events",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "AiTailored",
                table: "Contracts",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "DraftPending",
                table: "Contracts",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "IsGeneratedDraft",
                table: "Contracts",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "ReviewNotes",
                table: "Contracts",
                type: "text",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ContractNotes",
                table: "Events");

            migrationBuilder.DropColumn(
                name: "IsSponsored",
                table: "Events");

            migrationBuilder.DropColumn(
                name: "SponsorName",
                table: "Events");

            migrationBuilder.DropColumn(
                name: "AiTailored",
                table: "Contracts");

            migrationBuilder.DropColumn(
                name: "DraftPending",
                table: "Contracts");

            migrationBuilder.DropColumn(
                name: "IsGeneratedDraft",
                table: "Contracts");

            migrationBuilder.DropColumn(
                name: "ReviewNotes",
                table: "Contracts");
        }
    }
}
