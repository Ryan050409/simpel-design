using Microsoft.AspNetCore.Identity;
using System.ComponentModel.DataAnnotations; 

namespace TodoAPI.Models;

public class UserProfile
{
    [Key]
    public string UserId { get; set; } = string.Empty;
    public IdentityUser User { get; set; } = null!;

    [MaxLength(18)]
    public string? DisplayName { get; set; } 
    public DateTimeOffset? RegisteredAt { get; set; }
}