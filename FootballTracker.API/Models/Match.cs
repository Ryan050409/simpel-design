using System.ComponentModel.DataAnnotations;

namespace TodoApi.Models;

public class Match : IValidatableObject
{
    public int Id { get; set; }

    public string? ExternalGameId { get; set; }

    [Required]
    public string Home { get; set; } = string.Empty;

    [Required]
    public string Away { get; set; } = string.Empty;

    public int? HomeGoals { get; set; }

    public int? AwayGoals { get; set; }

    public DateTime Date { get; set; }

    public int Matchday { get; set; }
    public string? Venue { get; set; }

    public string? City { get; set; }
    [Range(0, int.MaxValue)] 
    public int? Attendance { get; set; }
    public string? HomeLineup { get; set; }
    public string? AwayLineup { get; set; }
    public IEnumerable<ValidationResult> Validate(
    ValidationContext validationContext)
    {
        if (string.Equals(Home?.Trim(), Away?.Trim(),
            StringComparison.OrdinalIgnoreCase))
        {
            yield return new ValidationResult(
                "Een club kan niet tegen zichzelf spelen.");
        }

        if (HomeGoals < 0 || AwayGoals < 0)
        {
            yield return new ValidationResult(
                "Doelpunten mogen niet negatief zijn.");
        }

        if (HomeGoals.HasValue != AwayGoals.HasValue)
        {
            yield return new ValidationResult(
                "De uitslag moet volledig ingevuld zijn.");
        }

        if (Matchday < 1 || Matchday > 34)
        {
            yield return new ValidationResult(
                "De speelronde moet tussen 1 en 34 liggen.");
        }

        if (Date == default)
        {
            yield return new ValidationResult(
                "Een wedstrijddatum is verplicht.");
        }
    }
}