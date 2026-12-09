using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace FootballTracker.API.TodoApi.Migrations
{
    /// <inheritdoc />
    public partial class AddClubProfileTranslations : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ClubProfileTranslations",
                columns: table => new
                {
                    TeamId = table.Column<int>(type: "int", nullable: false),
                    Language = table.Column<string>(type: "nvarchar(2)", maxLength: 2, nullable: false),
                    History = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: true),
                    Culture = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    HistorySourceUrl = table.Column<string>(type: "nvarchar(2048)", maxLength: 2048, nullable: true),
                    CultureSourceUrl = table.Column<string>(type: "nvarchar(2048)", maxLength: 2048, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ClubProfileTranslations", x => new { x.TeamId, x.Language });
                    table.ForeignKey(
                        name: "FK_ClubProfileTranslations_ClubProfiles_TeamId",
                        column: x => x.TeamId,
                        principalTable: "ClubProfiles",
                        principalColumn: "TeamId",
                        onDelete: ReferentialAction.Cascade);
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ClubProfileTranslations");
        }
    }
}
