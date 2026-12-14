using Microsoft.AspNetCore.Identity;
using System.ComponentModel.DataAnnotations;

namespace TodoApi.Models;

public class UserPreferences
{
    [Key]
    public string UserId { get; set; } = string.Empty;

    public IdentityUser User { get; set; } = null!;

    public int? FavoriteTeamId { get; set; }

    public Team? FavoriteTeam { get; set; }

    [MaxLength(2)]
    public string Language { get; set; } = "nl";

    [MaxLength(5)]
    public string Theme { get; set; } = "dark";
}
