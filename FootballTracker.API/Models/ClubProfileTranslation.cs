using System.ComponentModel.DataAnnotations;

namespace TodoAPI.Models;

public class ClubProfileTranslation
{
    public int TeamId { get; set; }

    public ClubProfile ClubProfile { get; set; } = null!;

    [Required]
    [StringLength(2)]
    public string Language { get; set; } = string.Empty;

    [StringLength(4000)]
    public string? History { get; set; }

    [StringLength(2000)]
    public string? Culture { get; set; }

    [StringLength(2048)]
    public string? HistorySourceUrl { get; set; }

    [StringLength(2048)]
    public string? CultureSourceUrl { get; set; }
}