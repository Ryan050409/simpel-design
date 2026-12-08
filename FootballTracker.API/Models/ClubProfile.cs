using System.ComponentModel.DataAnnotations;
using TodoApi.Models;

namespace TodoAPI.Models; 

public class ClubProfile
{
    [Key]
    public int TeamId { get; set; }
    public Team Team { get; set; } = null!;
    public DateOnly? FoundedDate { get; set; }
    public string? City { get; set; }
    public string? Stadium { get; set; }
    public int? StadiumCapacity { get; set; }
    public int? StadiumOpenedYear { get; set; }
    public string? StadiumImagePath { get; set; }
    public string? Nickname { get; set; }
    public string? ClubColors{ get; set; }
    public string? WebsiteUrl{ get; set; }

}