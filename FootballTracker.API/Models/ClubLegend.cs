using System.ComponentModel.DataAnnotations;

namespace TodoAPI.Models;

public class ClubLegend
{
    public int Id { get; set; }

    public int TeamId { get; set; }

    public ClubProfile ClubProfile { get; set; } = null!;

    [Required]
    [StringLength(150)]
    public string Name { get; set; } = string.Empty;

    [Range(1, 9999)]
    public int? FirstYear { get; set; }

    [Range(1, 9999)]
    public int? LastYear { get; set; }

    [StringLength(2048)]
    public string? ImagePath { get; set; }

    [StringLength(2048)]
    public string? SourceUrl { get; set; }
}

public class ClubLegendTranslation
{
    public int LegendId { get; set; }

    public ClubLegend Legend { get; set; } = null!;

    [Required]
    [StringLength(2)]
    public string Language { get; set; } = string.Empty;

    [StringLength(100)]
    public string? Role { get; set; }

    [Required]
    [StringLength(2000)]
    public string Description { get; set; } = string.Empty;
}