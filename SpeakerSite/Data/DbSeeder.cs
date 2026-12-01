using Microsoft.AspNetCore.Identity;
using SpeakerSite.Domain;

namespace SpeakerSite.Data;

public static class DbSeeder
{
    // Creates the admin account from Admin:Email / Admin:Password when none exists.
    //
    // With Admin:SyncPasswordOnStartup = true (set in production), the configured password is
    // the source of truth: if the admin's current password doesn't match it, it's replaced. To
    // reset the live admin password, update the ADMIN_PASSWORD secret and restart/redeploy.
    public static async Task SeedAdminAsync(IServiceProvider services)
    {
        var userManager = services.GetRequiredService<UserManager<AppUser>>();
        var config = services.GetRequiredService<IConfiguration>();
        var logger = services.GetRequiredService<ILogger<AppUser>>();

        var email = config["Admin:Email"];
        var password = config["Admin:Password"];
        var hasCredentials = !string.IsNullOrWhiteSpace(email) && !string.IsNullOrWhiteSpace(password);

        if (userManager.Users.Any())
        {
            if (hasCredentials && config.GetValue<bool>("Admin:SyncPasswordOnStartup"))
            {
                await SyncPasswordAsync(userManager, email!, password!, logger);
            }
            return;
        }

        if (!hasCredentials)
        {
            logger.LogWarning("No admin user exists and Admin:Email/Admin:Password are not configured; skipping seed.");
            return;
        }

        var user = new AppUser { UserName = email, Email = email, EmailConfirmed = true };
        var result = await userManager.CreateAsync(user, password!);

        if (!result.Succeeded)
        {
            throw new InvalidOperationException(
                $"Failed to seed admin user: {string.Join(", ", result.Errors.Select(e => e.Description))}");
        }
    }

    private static async Task SyncPasswordAsync(UserManager<AppUser> userManager, string email, string password, ILogger logger)
    {
        var user = await userManager.FindByEmailAsync(email);
        if (user is null)
        {
            logger.LogWarning("Admin password sync skipped: no user with the configured Admin:Email.");
            return;
        }

        if (await userManager.CheckPasswordAsync(user, password))
        {
            return; // already in sync
        }

        // Validate first, so a password that breaks the rules never leaves the account without one.
        foreach (var validator in userManager.PasswordValidators)
        {
            var check = await validator.ValidateAsync(userManager, user, password);
            if (!check.Succeeded)
            {
                logger.LogError("Admin password sync skipped: the configured password doesn't meet the rules ({Errors}).",
                    string.Join(" ", check.Errors.Select(e => e.Description)));
                return;
            }
        }

        // RemovePassword also rotates the security stamp, signing out any existing sessions.
        var removed = await userManager.RemovePasswordAsync(user);
        var added = removed.Succeeded ? await userManager.AddPasswordAsync(user, password) : removed;
        if (!added.Succeeded)
        {
            throw new InvalidOperationException(
                $"Failed to update the admin password: {string.Join(", ", added.Errors.Select(e => e.Description))}");
        }
        logger.LogInformation("Admin password updated from configuration.");
    }
}
