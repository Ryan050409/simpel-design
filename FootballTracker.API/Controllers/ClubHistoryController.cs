using FootballTracker.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using System.Text.Json;
using TodoApi.Models;
using TodoAPI.Models;

namespace TodoApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ClubHistoryController : ControllerBase
{
    private readonly FootballTrackerContext _context;
    private readonly AuditLogService _auditLogService;
    private static readonly string[] SupportedLanguages =
    ["nl", "en", "de", "fr", "sp", "pt"];
    public ClubHistoryController(
        FootballTrackerContext context,
        AuditLogService auditLogService)
    {
        _context = context;
        _auditLogService = auditLogService;
    }

    // Alle clubhistorie ophalen
    [HttpGet("{teamId:int}")]
    public async Task<IActionResult> GetHistory(int teamId)
    {
        if (!await TeamExists(teamId))
            return NotFound();

        var profile = await _context.ClubProfiles
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.TeamId == teamId);

        var translations = await _context.ClubProfileTranslations
            .AsNoTracking()
            .Where(t => t.TeamId == teamId)
            .ToListAsync();

        var trophies = await _context.ClubTrophies
            .AsNoTracking()
            .Where(t => t.TeamId == teamId)
            .OrderByDescending(t => t.Year)
            .ThenBy(t => t.TrophyType)
            .ToListAsync();

        var milestones = await _context.ClubMilestones
            .AsNoTracking()
            .Where(m => m.TeamId == teamId)
            .OrderBy(m => m.Year)
            .ThenBy(m => m.Id)
            .ToListAsync();

        var milestoneTranslations = await _context.ClubMilestoneTranslations
            .AsNoTracking()
            .Where(t => t.Milestone.TeamId == teamId)
            .ToListAsync();

        var translationsByMilestone = milestoneTranslations
            .ToLookup(t => t.MilestoneId);
        var legends = await _context.ClubLegends
    .AsNoTracking()
    .Where(l => l.TeamId == teamId)
    .OrderBy(l => l.Name)
    .ThenBy(l => l.Id)
    .ToListAsync();

        var legendTranslations = await _context.ClubLegendTranslations
            .AsNoTracking()
            .Where(t => t.Legend.TeamId == teamId)
            .ToListAsync();

        var translationsByLegend = legendTranslations
            .ToLookup(t => t.LegendId);
        return Ok(new
        {
            TeamId = teamId,

            Profile = profile == null
                ? null
                : ProfileData(profile, translations),

            Trophies = trophies.Select(TrophyData).ToList(),

            Milestones = milestones
    .Select(m => MilestoneData(
        m,
        translationsByMilestone[m.Id]))
    .ToList(),

            Legends = legends
    .Select(l => LegendData(
        l,
        translationsByLegend[l.Id]))
    .ToList()
        });
    }
    // Clubprofiel aanmaken of aanpassen
    [Authorize(Roles = "Admin")]
    [HttpPut("{teamId:int}/profile")]
    public async Task<IActionResult> SaveProfile(
     int teamId,
     ProfileInput input)
    {
        if (!await TeamExists(teamId))
            return NotFound();

        string[] supportedLanguages =
            ["nl", "en", "de", "fr", "sp", "pt"];

        if (input.Translations != null)
        {
            if (input.Translations.Any(t =>
                    t == null ||
                   !SupportedLanguages.Contains(t.Language)) ||
                input.Translations
                    .Select(t => t.Language)
                    .Distinct()
                    .Count() != input.Translations.Count)
            {
                return BadRequest(new
                {
                    code = "clubHistoryInvalidInput"
                });
            }
        }

        var profile = await _context.ClubProfiles
            .FindAsync(teamId);

        var translations = await _context.ClubProfileTranslations
            .Where(t => t.TeamId == teamId)
            .ToListAsync();

        var isNew = profile == null;

        var oldValues = isNew
            ? null
            : JsonSerializer.Serialize(
                ProfileData(profile!, translations));

        if (profile == null)
        {
            profile = new ClubProfile
            {
                TeamId = teamId
            };

            _context.ClubProfiles.Add(profile);
        }

        profile.FoundedDate = input.FoundedDate;
        profile.City = input.City;
        profile.Stadium = input.Stadium;
        profile.StadiumImagePath = input.StadiumImagePath;
        profile.StadiumCapacity = input.StadiumCapacity;
        profile.StadiumOpenedYear = input.StadiumOpenedYear;
        profile.Nickname = input.Nickname;
        profile.ClubColors = input.ClubColors;
        profile.WebsiteUrl = input.WebsiteUrl;

        if (input.Translations != null)
        {
            foreach (var item in input.Translations)
            {
                var translation = translations
                    .FirstOrDefault(t => t.Language == item.Language);

                if (translation == null)
                {
                    translation = new ClubProfileTranslation
                    {
                        TeamId = teamId,
                        Language = item.Language
                    };

                    _context.ClubProfileTranslations.Add(translation);
                    translations.Add(translation);
                }

                translation.History = item.History;
                translation.Culture = item.Culture;
                translation.HistorySourceUrl = item.HistorySourceUrl;
                translation.CultureSourceUrl = item.CultureSourceUrl;
            }
        }

        var data = ProfileData(profile, translations);
        var newValues = JsonSerializer.Serialize(data);

        if (!isNew && oldValues == newValues)
            return Ok(data);

        LogChange(
            isNew ? "Create" : "Update",
            "ClubProfile",
            teamId,
            oldValues,
            newValues
        );

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException ex) when (IsDuplicate(ex))
        {
            return Conflict(new
            {
                code = "clubProfileAlreadyExists"
            });
        }

        return Ok(data);
    }

    // Trofee toevoegen
    [Authorize(Roles = "Admin")]
    [HttpPost("{teamId:int}/trophies")]
    public async Task<IActionResult> CreateTrophy(
        int teamId,
        TrophyInput input)
    {
        if (!await TeamExists(teamId))
            return NotFound();

        var trophy = new ClubTrophy
        {
            TeamId = teamId,
            TrophyType = input.TrophyType.Trim(),
            Year = input.Year,
            SourceUrl = input.SourceUrl
        };

        await using var transaction =
            await _context.Database.BeginTransactionAsync();

        try
        {
            _context.ClubTrophies.Add(trophy);

            await _context.SaveChangesAsync();

            var data = TrophyData(trophy);

            LogChange(
                "Create",
                "ClubTrophy",
                trophy.Id,
                null,
                JsonSerializer.Serialize(data)
            );

            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            return Ok(data);
        }
        catch (DbUpdateException ex) when (IsDuplicate(ex))
        {
            await transaction.RollbackAsync();

            return Conflict(new
            {
                code = "clubTrophyAlreadyExists"
            });
        }
    }
    // Meerdere trofeeën tegelijk toevoegen
    [Authorize(Roles = "Admin")]
    [HttpPost("{teamId:int}/trophies/bulk")]
    public async Task<IActionResult> CreateTrophiesBulk(
        int teamId,
        BulkTrophyInput input)
    {
        if (!await TeamExists(teamId))
            return NotFound();

        if (input.Trophies == null || input.Trophies.Count == 0)
            return BadRequest("Geen trofeeën ontvangen.");

        foreach (var group in input.Trophies)
        {
            if (string.IsNullOrWhiteSpace(group.Key) ||
                group.Key.Trim().Length > 100 ||
                group.Value == null ||
                group.Value.Length == 0 ||
                group.Value.Any(year => year < 1 || year > 9999))
            {
                return BadRequest(new
                {
                    code = "clubHistoryInvalidInput"
                });
            }
        }

        var existing = await _context.ClubTrophies
            .Where(t => t.TeamId == teamId)
            .Select(t => new { t.TrophyType, t.Year })
            .ToListAsync();

        var existingKeys = existing
            .Select(t => (t.TrophyType.ToUpperInvariant(), t.Year))
            .ToHashSet();

        var newTrophies = new List<ClubTrophy>();
        var skipped = 0;

        foreach (var group in input.Trophies)
        {
            var type = group.Key.Trim();

            foreach (var year in group.Value!)
            {
                if (!existingKeys.Add((type.ToUpperInvariant(), year)))
                {
                    skipped++;
                    continue;
                }

                newTrophies.Add(new ClubTrophy
                {
                    TeamId = teamId,
                    TrophyType = type,
                    Year = year,
                    SourceUrl = input.SourceUrl
                });
            }
        }

        if (newTrophies.Count == 0)
        {
            return Ok(new
            {
                added = 0,
                skipped,
                total = existing.Count
            });
        }

        await using var transaction =
            await _context.Database.BeginTransactionAsync();

        try
        {
            _context.ClubTrophies.AddRange(newTrophies);

            await _context.SaveChangesAsync();

            foreach (var trophy in newTrophies)
            {
                LogChange(
                    "Create",
                    "ClubTrophy",
                    trophy.Id,
                    null,
                    JsonSerializer.Serialize(TrophyData(trophy))
                );
            }

            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            return Ok(new
            {
                added = newTrophies.Count,
                skipped,
                total = existing.Count + newTrophies.Count
            });
        }
        catch (DbUpdateException ex) when (IsDuplicate(ex))
        {
            await transaction.RollbackAsync();

            return Conflict(new
            {
                code = "clubTrophyAlreadyExists"
            });
        }
    }
    // Trofee aanpassen
    [Authorize(Roles = "Admin")]
    [HttpPut("{teamId:int}/trophies/{id:int}")]
    public async Task<IActionResult> UpdateTrophy(
        int teamId,
        int id,
        TrophyInput input)
    {
        var trophy = await _context.ClubTrophies
            .FirstOrDefaultAsync(t =>
                t.Id == id && t.TeamId == teamId);

        if (trophy == null)
            return NotFound();

        var oldValues =
            JsonSerializer.Serialize(TrophyData(trophy));

        trophy.TrophyType = input.TrophyType.Trim();
        trophy.Year = input.Year;
        trophy.SourceUrl = input.SourceUrl;

        var data = TrophyData(trophy);
        var newValues = JsonSerializer.Serialize(data);

        if (oldValues == newValues)
            return Ok(data);

        LogChange(
            "Update",
            "ClubTrophy",
            trophy.Id,
            oldValues,
            newValues
        );

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException ex) when (IsDuplicate(ex))
        {
            return Conflict(new
            {
                code = "clubTrophyAlreadyExists"
            });
        }

        return Ok(data);
    }

    // Trofee verwijderen
    [Authorize(Roles = "Admin")]
    [HttpDelete("{teamId:int}/trophies/{id:int}")]
    public async Task<IActionResult> DeleteTrophy(
        int teamId,
        int id)
    {
        var trophy = await _context.ClubTrophies
            .FirstOrDefaultAsync(t =>
                t.Id == id && t.TeamId == teamId);

        if (trophy == null)
            return NotFound();

        LogChange(
            "Delete",
            "ClubTrophy",
            trophy.Id,
            JsonSerializer.Serialize(TrophyData(trophy)),
            null
        );

        _context.ClubTrophies.Remove(trophy);

        await _context.SaveChangesAsync();

        return NoContent();
    }
    // Historische gebeurtenis toevoegen
    [Authorize(Roles = "Admin")]
    [HttpPost("{teamId:int}/milestones")]
    public Task<IActionResult> CreateMilestone(
        int teamId,
        MilestoneInput input)
    {
        return SaveMilestone(teamId, null, input);
    }

    // Historische gebeurtenis aanpassen
    [Authorize(Roles = "Admin")]
    [HttpPut("{teamId:int}/milestones/{id:int}")]
    public Task<IActionResult> UpdateMilestone(
        int teamId,
        int id,
        MilestoneInput input)
    {
        return SaveMilestone(teamId, id, input);
    }

    // Historische gebeurtenis verwijderen
    [Authorize(Roles = "Admin")]
    [HttpDelete("{teamId:int}/milestones/{id:int}")]
    public async Task<IActionResult> DeleteMilestone(
        int teamId,
        int id)
    {
        var milestone = await _context.ClubMilestones
            .FirstOrDefaultAsync(m =>
                m.Id == id && m.TeamId == teamId);

        if (milestone == null)
            return NotFound();

        var translations = await _context.ClubMilestoneTranslations
            .Where(t => t.MilestoneId == id)
            .ToListAsync();

        LogChange(
            "Delete",
            "ClubMilestone",
            milestone.Id,
            JsonSerializer.Serialize(
                MilestoneData(milestone, translations)),
            null
        );

        _context.ClubMilestones.Remove(milestone);

        await _context.SaveChangesAsync();

        return NoContent();
    }
    // Clublegende toevoegen
    [Authorize(Roles = "Admin")]
    [HttpPost("{teamId:int}/legends")]
    public Task<IActionResult> CreateLegend(
        int teamId,
        LegendInput input)
    {
        return SaveLegend(teamId, null, input);
    }

    // Clublegende aanpassen
    [Authorize(Roles = "Admin")]
    [HttpPut("{teamId:int}/legends/{id:int}")]
    public Task<IActionResult> UpdateLegend(
        int teamId,
        int id,
        LegendInput input)
    {
        return SaveLegend(teamId, id, input);
    }

    // Clublegende verwijderen
    [Authorize(Roles = "Admin")]
    [HttpDelete("{teamId:int}/legends/{id:int}")]
    public async Task<IActionResult> DeleteLegend(
        int teamId,
        int id)
    {
        var legend = await _context.ClubLegends
            .FirstOrDefaultAsync(l =>
                l.Id == id && l.TeamId == teamId);

        if (legend == null)
            return NotFound();

        var translations = await _context.ClubLegendTranslations
            .Where(t => t.LegendId == id)
            .ToListAsync();

        LogChange(
            "Delete",
            "ClubLegend",
            legend.Id,
            JsonSerializer.Serialize(
                LegendData(legend, translations)),
            null
        );

        _context.ClubLegends.Remove(legend);

        await _context.SaveChangesAsync();

        return NoContent();
    }
    // Hulpmethodes
    private async Task<IActionResult> SaveLegend(
    int teamId,
    int? id,
    LegendInput input)
    {
        string[] supportedLanguages =
            ["nl", "en", "de", "fr", "sp", "pt"];

        if (string.IsNullOrWhiteSpace(input.Name) ||
            (input.FirstYear.HasValue &&
             input.LastYear.HasValue &&
             input.FirstYear.Value > input.LastYear.Value) ||
            input.Translations == null ||
            input.Translations.Count == 0 ||
            input.Translations.Any(t =>
                t == null ||
                !SupportedLanguages.Contains(t.Language) ||
                string.IsNullOrWhiteSpace(t.Description)) ||
            input.Translations.Select(t => t.Language)
                .Distinct().Count() != input.Translations.Count)
        {
            return BadRequest(new
            {
                code = "clubHistoryInvalidInput"
            });
        }

        var isNew = id == null;

        if (isNew && !await _context.ClubProfiles
            .AnyAsync(p => p.TeamId == teamId))
        {
            return NotFound();
        }

        var legend = isNew
            ? new ClubLegend { TeamId = teamId }
            : await _context.ClubLegends
                .FirstOrDefaultAsync(l =>
                    l.Id == id && l.TeamId == teamId);

        if (legend == null)
            return NotFound();

        var translations = isNew
            ? new List<ClubLegendTranslation>()
            : await _context.ClubLegendTranslations
                .Where(t => t.LegendId == legend.Id)
                .ToListAsync();

        var oldValues = isNew
            ? null
            : JsonSerializer.Serialize(
                LegendData(legend, translations));

        legend.Name = input.Name.Trim();
        legend.FirstYear = input.FirstYear;
        legend.LastYear = input.LastYear;

        legend.ImagePath =
            string.IsNullOrWhiteSpace(input.ImagePath)
                ? null
                : input.ImagePath.Trim();

        legend.SourceUrl =
            string.IsNullOrWhiteSpace(input.SourceUrl)
                ? null
                : input.SourceUrl.Trim();

        if (isNew)
            _context.ClubLegends.Add(legend);

        var removedTranslations = translations
            .Where(t => !input.Translations.Any(
                item => item.Language == t.Language))
            .ToList();

        foreach (var translation in removedTranslations)
        {
            _context.ClubLegendTranslations.Remove(translation);
            translations.Remove(translation);
        }

        foreach (var item in input.Translations)
        {
            var translation = translations
                .FirstOrDefault(t => t.Language == item.Language);

            if (translation == null)
            {
                translation = new ClubLegendTranslation
                {
                    Legend = legend,
                    Language = item.Language
                };

                _context.ClubLegendTranslations.Add(translation);
                translations.Add(translation);
            }

            translation.Role =
                string.IsNullOrWhiteSpace(item.Role)
                    ? null
                    : item.Role.Trim();

            translation.Description = item.Description.Trim();
        }

        await using var transaction =
            await _context.Database.BeginTransactionAsync();

        if (isNew)
            await _context.SaveChangesAsync();

        var data = LegendData(legend, translations);
        var newValues = JsonSerializer.Serialize(data);

        if (!isNew && oldValues == newValues)
            return Ok(data);

        LogChange(
            isNew ? "Create" : "Update",
            "ClubLegend",
            legend.Id,
            oldValues,
            newValues
        );

        await _context.SaveChangesAsync();
        await transaction.CommitAsync();

        return Ok(data);
    }
    private Task<bool> TeamExists(int teamId)
    {
        return _context.Teams.AnyAsync(t => t.Id == teamId);
    }

    private static bool IsDuplicate(DbUpdateException exception)
    {
        return exception.InnerException is SqlException
        {
            Number: 2601 or 2627
        };
    }

    private void LogChange(
        string action,
        string entityType,
        int entityId,
        string? oldValues,
        string? newValues)
    {
        _auditLogService.AddLog(
            userId: User.FindFirstValue(ClaimTypes.NameIdentifier)
                ?? string.Empty,
            userEmail: User.FindFirstValue(ClaimTypes.Email)
                ?? User.Identity?.Name
                ?? string.Empty,
            action: action,
            entityType: entityType,
            entityId: entityId,
            oldValues: oldValues,
            newValues: newValues
        );
    }
    private async Task<IActionResult> SaveMilestone(
    int teamId,
    int? id,
    MilestoneInput input)
    {
        string[] supportedLanguages =
            ["nl", "en", "de", "fr", "sp", "pt"];

        if (input.Translations == null ||
            input.Translations.Count == 0 ||
            input.Translations.Any(t =>
                t == null ||
              !SupportedLanguages.Contains(t.Language) ||
                string.IsNullOrWhiteSpace(t.Title)) ||
            input.Translations.Select(t => t.Language)
                .Distinct().Count() != input.Translations.Count)
        {
            return BadRequest(new
            {
                code = "clubHistoryInvalidInput"
            });
        }

        var isNew = id == null;

        if (isNew && !await _context.ClubProfiles
            .AnyAsync(p => p.TeamId == teamId))
        {
            return NotFound();
        }

        var milestone = isNew
            ? new ClubMilestone { TeamId = teamId }
            : await _context.ClubMilestones
                .FirstOrDefaultAsync(m =>
                    m.Id == id && m.TeamId == teamId);

        if (milestone == null)
            return NotFound();

        var translations = isNew
            ? new List<ClubMilestoneTranslation>()
            : await _context.ClubMilestoneTranslations
                .Where(t => t.MilestoneId == milestone.Id)
                .ToListAsync();

        var oldValues = isNew
            ? null
            : JsonSerializer.Serialize(
                MilestoneData(milestone, translations));

        milestone.Year = input.Year;
        milestone.SourceUrl = input.SourceUrl?.Trim();

        if (isNew)
            _context.ClubMilestones.Add(milestone);

        var removedTranslations = translations
            .Where(t => !input.Translations.Any(
                item => item.Language == t.Language))
            .ToList();

        foreach (var translation in removedTranslations)
        {
            _context.ClubMilestoneTranslations.Remove(translation);
            translations.Remove(translation);
        }

        foreach (var item in input.Translations)
        {
            var translation = translations
                .FirstOrDefault(t => t.Language == item.Language);

            if (translation == null)
            {
                translation = new ClubMilestoneTranslation
                {
                    Milestone = milestone,
                    Language = item.Language
                };

                _context.ClubMilestoneTranslations.Add(translation);
                translations.Add(translation);
            }

            translation.Title = item.Title.Trim();
            translation.Description = item.Description?.Trim();
        }

        await using var transaction =
            await _context.Database.BeginTransactionAsync();

        if (isNew)
            await _context.SaveChangesAsync();

        var data = MilestoneData(milestone, translations);
        var newValues = JsonSerializer.Serialize(data);

        if (!isNew && oldValues == newValues)
            return Ok(data);

        LogChange(
            isNew ? "Create" : "Update",
            "ClubMilestone",
            milestone.Id,
            oldValues,
            newValues
        );

        await _context.SaveChangesAsync();
        await transaction.CommitAsync();

        return Ok(data);
    }
    private static object ProfileData(
    ClubProfile profile,
    IEnumerable<ClubProfileTranslation> translations)
    {
        return new
        {
            profile.TeamId,
            profile.FoundedDate,
            profile.City,
            profile.Stadium,
            profile.StadiumImagePath,
            profile.StadiumCapacity,
            profile.StadiumOpenedYear,
            profile.Nickname,
            profile.ClubColors,
            profile.WebsiteUrl,

            Translations = translations
                .OrderBy(t => t.Language)
                .Select(t => new
                {
                    t.Language,
                    t.History,
                    t.Culture,
                    t.HistorySourceUrl,
                    t.CultureSourceUrl
                })
                .ToList()
        };
    }
    private static object LegendData(
    ClubLegend legend,
    IEnumerable<ClubLegendTranslation> translations)
    {
        return new
        {
            legend.Id,
            legend.TeamId,
            legend.Name,
            legend.FirstYear,
            legend.LastYear,
            legend.ImagePath,
            legend.SourceUrl,

            Translations = translations
                .OrderBy(t => t.Language)
                .Select(t => new
                {
                    t.Language,
                    t.Role,
                    t.Description
                })
                .ToList()
        };
    }
    private static object MilestoneData(
        ClubMilestone milestone,
        IEnumerable<ClubMilestoneTranslation> translations)
    {
        return new
        {
            milestone.Id,
            milestone.TeamId,
            milestone.Year,
            milestone.SourceUrl,

            Translations = translations
                .OrderBy(t => t.Language)
                .Select(t => new
                {
                    t.Language,
                    t.Title,
                    t.Description
                })
                .ToList()
        };
    }
    private static object TrophyData(ClubTrophy trophy)
    {
        return new
        {
            trophy.Id,
            trophy.TeamId,
            trophy.TrophyType,
            trophy.Year,
            trophy.SourceUrl
        };
    }

    // Invoermodellen
    public class LegendInput
    {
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

        public List<LegendTranslationInput> Translations
        { get; set; } = new();
    }

    public class LegendTranslationInput
    {
        [Required]
        [StringLength(2)]
        public string Language { get; set; } = string.Empty;

        [StringLength(100)]
        public string? Role { get; set; }

        [Required]
        [StringLength(2000)]
        public string Description { get; set; } = string.Empty;
    }
    public class MilestoneInput
    {
        [Range(1, 9999)]
        public int Year { get; set; }

        [StringLength(2048)]
        public string? SourceUrl { get; set; }

        public List<MilestoneTranslationInput> Translations
        { get; set; } = new();
    }

    public class MilestoneTranslationInput
    {
        [Required]
        [StringLength(2)]
        public string Language { get; set; } = string.Empty;

        [Required]
        [StringLength(150)]
        public string Title { get; set; } = string.Empty;

        [StringLength(1000)]
        public string? Description { get; set; }
    }
    public class ProfileInput
    {
        public DateOnly? FoundedDate { get; set; }
        public string? City { get; set; }
        public string? Stadium { get; set; }
        public string? StadiumImagePath { get; set; }

        [Range(0, int.MaxValue)]
        public int? StadiumCapacity { get; set; }

        [Range(1, 9999)]
        public int? StadiumOpenedYear { get; set; }

        public string? Nickname { get; set; }
        public string? ClubColors { get; set; }
        public string? WebsiteUrl { get; set; }
        public List<ProfileTranslationInput>? Translations { get; set; }
    }
    public class ProfileTranslationInput
    {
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
    public class BulkTrophyInput
    {
        public Dictionary<string, int[]?>? Trophies { get; set; }

        public string? SourceUrl { get; set; }
    }
    public class TrophyInput
    {
        [Required]
        [StringLength(100)]
        public string TrophyType { get; set; } = string.Empty;

        [Range(1, 9999)]
        public int Year { get; set; }

        public string? SourceUrl { get; set; }

    }
}