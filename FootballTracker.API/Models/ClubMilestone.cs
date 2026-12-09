using System.ComponentModel.DataAnnotations;

namespace TodoAPI.Models;

public class ClubMilestone
{
    public int Id { get; set; }

    public int TeamId { get; set; }

    public ClubProfile ClubProfile { get; set; } = null!;

    [Range(1, 9999)]
    public int Year { get; set; }

    [StringLength(2048)]
    public string? SourceUrl { get; set; }
}

public class ClubMilestoneTranslation
{
    public int MilestoneId { get; set; }

    public ClubMilestone Milestone { get; set; } = null!;

    [Required]
    [StringLength(2)]
    public string Language { get; set; } = string.Empty;

    [Required]
    [StringLength(150)]
    public string Title { get; set; } = string.Empty;

    [StringLength(1000)]
    public string? Description { get; set; }
}