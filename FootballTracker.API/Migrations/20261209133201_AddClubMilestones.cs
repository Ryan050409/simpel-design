using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace FootballTracker.API.TodoApi.Migrations
{
    /// <inheritdoc />
    public partial class AddClubMilestones : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ClubMilestones",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TeamId = table.Column<int>(type: "int", nullable: false),
                    Year = table.Column<int>(type: "int", nullable: false),
                    SourceUrl = table.Column<string>(type: "nvarchar(2048)", maxLength: 2048, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ClubMilestones", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ClubMilestones_ClubProfiles_TeamId",
                        column: x => x.TeamId,
                        principalTable: "ClubProfiles",
                        principalColumn: "TeamId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ClubMilestoneTranslations",
                columns: table => new
                {
                    MilestoneId = table.Column<int>(type: "int", nullable: false),
                    Language = table.Column<string>(type: "nvarchar(2)", maxLength: 2, nullable: false),
                    Title = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    Description = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ClubMilestoneTranslations", x => new { x.MilestoneId, x.Language });
                    table.ForeignKey(
                        name: "FK_ClubMilestoneTranslations_ClubMilestones_MilestoneId",
                        column: x => x.MilestoneId,
                        principalTable: "ClubMilestones",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ClubMilestones_TeamId",
                table: "ClubMilestones",
                column: "TeamId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ClubMilestoneTranslations");

            migrationBuilder.DropTable(
                name: "ClubMilestones");
        }
    }
}
