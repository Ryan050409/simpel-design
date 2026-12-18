using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using TodoAPI.Models;

namespace TodoApi.Models;

public class FootballTrackerContext : IdentityDbContext<IdentityUser>
{
    public FootballTrackerContext(
        DbContextOptions<FootballTrackerContext> options)
        : base(options)
    {
    }

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);
        builder.Entity<UserProfile>()
    .HasOne(profile => profile.User)
    .WithOne()
    .HasForeignKey<UserProfile>(profile => profile.UserId)
    .OnDelete(DeleteBehavior.Cascade);
        builder.Entity<UserPreferences>()
    .HasOne(preferences => preferences.User)
    .WithOne()
    .HasForeignKey<UserPreferences>(preferences => preferences.UserId)
    .OnDelete(DeleteBehavior.Cascade);

        builder.Entity<UserPreferences>()
            .HasOne(preferences => preferences.FavoriteTeam)
            .WithMany()
            .HasForeignKey(preferences => preferences.FavoriteTeamId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.Entity<ClubProfile>()
            .HasOne(profile => profile.Team)
            .WithOne()
            .HasForeignKey<ClubProfile>(profile => profile.TeamId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.Entity<ClubTrophy>()
            .HasOne(trophy => trophy.Team)
            .WithMany()
            .HasForeignKey(trophy => trophy.TeamId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.Entity<ClubTrophy>()
            .HasIndex(trophy => new
            {
                trophy.TeamId,
                trophy.TrophyType,
                trophy.Year
            })
            .IsUnique();
        builder.Entity<ClubProfileTranslation>()
    .HasKey(translation => new
    {
        translation.TeamId,
        translation.Language
    });

        builder.Entity<ClubProfileTranslation>()
            .HasOne(translation => translation.ClubProfile)
            .WithMany()
            .HasForeignKey(translation => translation.TeamId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.Entity<ClubMilestone>()
    .HasOne(milestone => milestone.ClubProfile)
    .WithMany()
    .HasForeignKey(milestone => milestone.TeamId)
    .OnDelete(DeleteBehavior.Cascade);

        builder.Entity<ClubMilestoneTranslation>()
            .HasKey(translation => new
            {
                translation.MilestoneId,
                translation.Language
            });

        builder.Entity<ClubMilestoneTranslation>()
            .HasOne(translation => translation.Milestone)
            .WithMany()
            .HasForeignKey(translation => translation.MilestoneId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.Entity<ClubLegend>()
            .HasOne(legend => legend.ClubProfile)
            .WithMany()
            .HasForeignKey(legend => legend.TeamId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.Entity<ClubLegendTranslation>()
            .HasKey(translation => new
            {
                translation.LegendId,
                translation.Language
            });

        builder.Entity<ClubLegendTranslation>()
            .HasOne(translation => translation.Legend)
            .WithMany()
            .HasForeignKey(translation => translation.LegendId)
            .OnDelete(DeleteBehavior.Cascade);
    }
    public DbSet<Team> Teams { get; set; } = null!;
    public DbSet<Player> Players { get; set; } = null!;
    public DbSet<Match> Matches { get; set; } = null!;
    public DbSet<AuditLog> AuditLogs { get; set; } = null!;
    public DbSet<ClubProfile> ClubProfiles { get; set; } = null!;
    public DbSet<ClubTrophy> ClubTrophies { get; set; } = null!;
    public DbSet<ClubProfileTranslation> ClubProfileTranslations
    { get; set; } = null!;
    public DbSet<ClubMilestone> ClubMilestones { get; set; } = null!;
    public DbSet<ClubMilestoneTranslation> ClubMilestoneTranslations { get; set; } = null!;
    public DbSet<ClubLegend> ClubLegends { get; set; } = null!;
    public DbSet<ClubLegendTranslation> ClubLegendTranslations { get; set; } = null!;
    public DbSet<UserPreferences> UserPreferences { get; set; } = null!;
    public DbSet<UserProfile> UserProfiles { get; set; } = null!;

}