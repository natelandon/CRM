using Microsoft.AspNetCore.Identity;
using SpeakerSite.Domain;

namespace SpeakerSite.Data;

public static class DbSeeder
{
    public static async Task SeedAdminAsync(IServiceProvider services)
    {
        var userManager = services.GetRequiredService<UserManager<AppUser>>();
        var config = services.GetRequiredService<IConfiguration>();

        if (userManager.Users.Any())
        {
            return;
        }

        var email = config["Admin:Email"];
        var password = config["Admin:Password"];

        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
        {
            var logger = services.GetRequiredService<ILogger<AppUser>>();
            logger.LogWarning("No admin user exists and Admin:Email/Admin:Password are not configured; skipping seed.");
            return;
        }

        var user = new AppUser { UserName = email, Email = email, EmailConfirmed = true };
        var result = await userManager.CreateAsync(user, password);

        if (!result.Succeeded)
        {
            throw new InvalidOperationException(
                $"Failed to seed admin user: {string.Join(", ", result.Errors.Select(e => e.Description))}");
        }
    }
}
