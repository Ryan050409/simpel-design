using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace FootballTracker.API.TodoApi.Migrations
{
    /// <inheritdoc />
    public partial class AddClubHistory : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ClubProfiles",
                columns: table => new
                {
                    TeamId = table.Column<int>(type: "int", nullable: false),
                    FoundedDate = table.Column<DateOnly>(type: "date", nullable: true),
                    City = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Stadium = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    StadiumCapacity = table.Column<int>(type: "int", nullable: true),
                    StadiumOpenedYear = table.Column<int>(type: "int", nullable: true),
                    StadiumImagePath = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Nickname = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    ClubColors = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    WebsiteUrl = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ClubProfiles", x => x.TeamId);
                    table.ForeignKey(
                        name: "FK_ClubProfiles_Teams_TeamId",
                        column: x => x.TeamId,
                        principalTable: "Teams",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ClubTrophies",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TeamId = table.Column<int>(type: "int", nullable: false),
                    TrophyType = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Year = table.Column<int>(type: "int", nullable: false),
                    SourceUrl = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ClubTrophies", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ClubTrophies_Teams_TeamId",
                        column: x => x.TeamId,
                        principalTable: "Teams",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ClubTrophies_TeamId_TrophyType_Year",
                table: "ClubTrophies",
                columns: new[] { "TeamId", "TrophyType", "Year" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ClubProfiles");

            migrationBuilder.DropTable(
                name: "ClubTrophies");
        }
    }
}
