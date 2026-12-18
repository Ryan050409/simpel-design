using FootballTracker.API.Services;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using TodoApi.Models;
using TodoAPI.Models;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddHttpClient<StrikerApiService>();

var connectionString =
    builder.Configuration.GetConnectionString("FootballTracker")
    ?? throw new InvalidOperationException(
        "Connection string 'FootballTracker' not found.");

builder.Services.AddControllers();

builder.Services.AddDataProtection()
    .SetApplicationName("FootballTracker.Auth.v2");

builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendPolicy", policy =>
    {
        policy
            .WithOrigins(
            builder.Configuration["FrontendUrl"]
            ?? "http://localhost:5173")
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

builder.Services.AddOpenApi();

builder.Services.AddDbContext<FootballTrackerContext>(options =>
    options.UseSqlServer(connectionString));

builder.Services
    .AddIdentityApiEndpoints<IdentityUser>(options =>
    {
        options.Password.RequiredLength = 8;
        options.Password.RequireDigit = true;
        options.Password.RequireLowercase = true;
        options.Password.RequireUppercase = true;
        options.Password.RequireNonAlphanumeric = true;
    })
    .AddRoles<IdentityRole>()
    .AddEntityFrameworkStores<FootballTrackerContext>();

builder.Services.AddScoped<AuditLogService>();
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

    options.AddPolicy("RegistrationLimit", context =>
        System.Threading.RateLimiting.RateLimitPartition
            .GetFixedWindowLimiter(
                context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                _ => new System.Threading.RateLimiting.FixedWindowRateLimiterOptions
                {
                    PermitLimit = 5,
                    Window = TimeSpan.FromMinutes(1),
                    QueueLimit = 0
                }));
});
var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();
app.UseCors("FrontendPolicy");
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

app.MapControllers();


app.MapGroup("/api/auth")
    .MapIdentityApi<IdentityUser>()
    .Add(endpoint =>
    {
        if (endpoint is RouteEndpointBuilder route &&
            route.RoutePattern.RawText == "/api/auth/register")
        {
            endpoint.Metadata.Add(
                new Microsoft.AspNetCore.Routing.SuppressMatchingMetadata());
        }
    });

app.MapPost("/api/auth/register", async (
    Microsoft.AspNetCore.Identity.Data.RegisterRequest request,
    UserManager<IdentityUser> userManager,
    FootballTrackerContext dbContext) =>
{
    if (string.IsNullOrWhiteSpace(request.Email) ||
    !new System.ComponentModel.DataAnnotations.EmailAddressAttribute()
        .IsValid(request.Email))
    {
        return Results.BadRequest("Invalid email address.");
    }
    await using var transaction =
        await dbContext.Database.BeginTransactionAsync();

    var user = new IdentityUser
    {
        UserName = request.Email,
        Email = request.Email
    };

    var result = await userManager.CreateAsync(user, request.Password);

    if (!result.Succeeded)
    {
        return Results.BadRequest(result.Errors);
    }

    var roleResult = await userManager.AddToRoleAsync(user, "Player");

    if (!roleResult.Succeeded)
    {
        return Results.Problem("Role assignment failed.");
    }
    dbContext.UserProfiles.Add(new UserProfile
    {
        UserId = user.Id,
        RegisteredAt = DateTimeOffset.UtcNow
    });

    await dbContext.SaveChangesAsync();
    await transaction.CommitAsync();

    return Results.Ok();
}).AllowAnonymous()
  .RequireRateLimiting("RegistrationLimit");
app.MapGet("/api/auth/me", async (
    HttpContext context,
    UserManager<IdentityUser> userManager,
    FootballTrackerContext dbContext) =>
{
    var user = await userManager.GetUserAsync(context.User);

    if (user == null)
    {
        return Results.Unauthorized();
    }

    var roles = await userManager.GetRolesAsync(user);

    var profile = await dbContext.UserProfiles
    .AsNoTracking()
    .SingleOrDefaultAsync(p => p.UserId == user.Id);

    return Results.Ok(new
    {
        user.Id,
        user.Email,
        Roles = roles,
        DisplayName = profile?.DisplayName,
        RegisteredAt = profile?.RegisteredAt
    });
}).RequireAuthorization();

app.MapPut("/api/auth/profile", async (
    UpdateProfileRequest request,
    HttpContext context,
    UserManager<IdentityUser> userManager,
    FootballTrackerContext dbContext) =>
{
    var user = await userManager.GetUserAsync(context.User);

    if (user == null)
    {
        return Results.Unauthorized();
    }

    var displayName = request.DisplayName?.Trim();

    if (string.IsNullOrWhiteSpace(displayName) ||
        displayName.Length > 18 ||
        displayName.Any(char.IsControl))
    {
        return Results.BadRequest(new
        {
            code = "invalidDisplayName"
        });
    }

    var profile = await dbContext.UserProfiles
        .FindAsync(user.Id);

    if (profile == null)
    {
        profile = new UserProfile
        {
            UserId = user.Id
        };

        dbContext.UserProfiles.Add(profile);
    }

    profile.DisplayName = displayName;

    await dbContext.SaveChangesAsync();

    return Results.Ok(new
    {
        profile.DisplayName,
        profile.RegisteredAt
    });
}).RequireAuthorization();

app.MapGet("/api/auth/preferences", async (
    HttpContext context,
    UserManager<IdentityUser> userManager,
    FootballTrackerContext dbContext) =>
{
    var userId = userManager.GetUserId(context.User);

    if (userId == null)
    {
        return Results.Unauthorized();
    }

    var preferences = await dbContext.UserPreferences
        .AsNoTracking()
        .Where(p => p.UserId == userId)
        .Select(p => new
        {
            p.FavoriteTeamId,
            p.Language,
            p.Theme
        })
        .SingleOrDefaultAsync();

    return Results.Ok(preferences);
}).RequireAuthorization();
app.MapPut("/api/auth/preferences", async (
    UserPreferencesRequest request,
    HttpContext context,
    UserManager<IdentityUser> userManager,
    FootballTrackerContext dbContext) =>
{
    var userId = userManager.GetUserId(context.User);

    if (userId == null)
    {
        return Results.Unauthorized();
    }

    string[] allowedLanguages = { "nl", "en", "de", "fr", "sp", "pt" };
    string[] allowedThemes = { "light", "dark" };

    if (!allowedLanguages.Contains(request.Language) ||
        !allowedThemes.Contains(request.Theme))
    {
        return Results.BadRequest("Invalid preferences.");
    }

    if (request.FavoriteTeamId.HasValue &&
        !await dbContext.Teams.AnyAsync(
            team => team.Id == request.FavoriteTeamId.Value))
    {
        return Results.BadRequest("Invalid team.");
    }

    var preferences = await dbContext.UserPreferences
        .FindAsync(userId);

    if (preferences == null)
    {
        preferences = new UserPreferences
        {
            UserId = userId
        };

        dbContext.UserPreferences.Add(preferences);
    }

    preferences.FavoriteTeamId = request.FavoriteTeamId;
    preferences.Language = request.Language;
    preferences.Theme = request.Theme;

    await dbContext.SaveChangesAsync();

    return Results.NoContent();
}).RequireAuthorization();

using (var scope = app.Services.CreateScope())
{
    var roleManager = scope.ServiceProvider
        .GetRequiredService<RoleManager<IdentityRole>>();

    string[] roles = { "Admin", "Player" };

    foreach (var role in roles)
    {
        if (!await roleManager.RoleExistsAsync(role))
        {
            var result = await roleManager.CreateAsync(new IdentityRole(role));

            if (!result.Succeeded)
            {
                var errors = string.Join("; ",
                    result.Errors.Select(error => error.Description));

                throw new InvalidOperationException(
                    $"Failed to create role '{role}': {errors}");
            }
        }
    }
}

app.Run();
public record UserPreferencesRequest(
    int? FavoriteTeamId,
    string Language,
    string Theme
);

public record UpdateProfileRequest(
    string? DisplayName
    );