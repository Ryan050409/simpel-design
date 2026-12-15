using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace FootballTracker.API.TodoApi.Migrations
{
    /// <inheritdoc />
    public partial class AddClubLegends : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ClubLegends",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TeamId = table.Column<int>(type: "int", nullable: false),
                    Name = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    FirstYear = table.Column<int>(type: "int", nullable: true),
                    LastYear = table.Column<int>(type: "int", nullable: true),
                    ImagePath = table.Column<string>(type: "nvarchar(2048)", maxLength: 2048, nullable: true),
                    SourceUrl = table.Column<string>(type: "nvarchar(2048)", maxLength: 2048, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ClubLegends", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ClubLegends_ClubProfiles_TeamId",
                        column: x => x.TeamId,
                        principalTable: "ClubProfiles",
                        principalColumn: "TeamId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ClubLegendTranslations",
                columns: table => new
                {
                    LegendId = table.Column<int>(type: "int", nullable: false),
                    Language = table.Column<string>(type: "nvarchar(2)", maxLength: 2, nullable: false),
                    Role = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    Description = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ClubLegendTranslations", x => new { x.LegendId, x.Language });
                    table.ForeignKey(
                        name: "FK_ClubLegendTranslations_ClubLegends_LegendId",
                        column: x => x.LegendId,
                        principalTable: "ClubLegends",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ClubLegends_TeamId",
                table: "ClubLegends",
                column: "TeamId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ClubLegendTranslations");

            migrationBuilder.DropTable(
                name: "ClubLegends");
        }
    }
}
