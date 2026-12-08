using System.ComponentModel.DataAnnotations;
using TodoApi.Models;

namespace TodoAPI.Models;

public class ClubTrophy
{
    public int Id { get; set; }

    public int TeamId { get; set; }

    public Team Team { get; set; } = null!;

    [Required]
    [StringLength(100)]
    public string TrophyType { get; set; } = string.Empty;

    public int Year { get; set; }

    public string? SourceUrl { get; set; }
}