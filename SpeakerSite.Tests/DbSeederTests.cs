using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using SpeakerSite.Data;
using SpeakerSite.Domain;

namespace SpeakerSite.Tests;

public class DbSeederTests
{
    private const string Email = "admin@example.test";
    private readonly string _dbName = Guid.NewGuid().ToString();

    private ServiceProvider Services(string? password, bool sync)
    {
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["Admin:Email"] = Email,
            ["Admin:Password"] = password,
            ["Admin:SyncPasswordOnStartup"] = sync ? "true" : "false",
        }).Build();
        var services = new ServiceCollection();
        services.AddSingleton<IConfiguration>(config);
        services.AddLogging();
        services.AddDbContext<AppDbContext>(o => o.UseInMemoryDatabase(_dbName));
        services.AddIdentityCore<AppUser>().AddEntityFrameworkStores<AppDbContext>();
        return services.BuildServiceProvider();
    }

    private async Task<bool> PasswordWorks(string password)
    {
        using var scope = Services(password, false).CreateScope();
        var users = scope.ServiceProvider.GetRequiredService<UserManager<AppUser>>();
        var user = await users.FindByEmailAsync(Email);
        return user is not null && await users.CheckPasswordAsync(user, password);
    }

    private async Task Seed(string? password, bool sync)
    {
        using var scope = Services(password, sync).CreateScope();
        await DbSeeder.SeedAdminAsync(scope.ServiceProvider);
    }

    [Fact]
    public async Task Creates_the_admin_when_none_exists()
    {
        await Seed("Original!Pass1", sync: false);
        Assert.True(await PasswordWorks("Original!Pass1"));
    }

    [Fact]
    public async Task Without_sync_an_existing_admin_keeps_its_password()
    {
        await Seed("Original!Pass1", sync: false);
        await Seed("Changed!Pass2", sync: false);
        Assert.True(await PasswordWorks("Original!Pass1"));
        Assert.False(await PasswordWorks("Changed!Pass2"));
    }

    [Fact]
    public async Task With_sync_the_configured_password_replaces_the_old_one()
    {
        await Seed("Original!Pass1", sync: false);
        await Seed("Changed!Pass2", sync: true);
        Assert.True(await PasswordWorks("Changed!Pass2"));
        Assert.False(await PasswordWorks("Original!Pass1"));
    }

    [Fact]
    public async Task A_password_that_breaks_the_rules_never_removes_the_working_one()
    {
        await Seed("Original!Pass1", sync: false);
        await Seed("weak", sync: true);
        Assert.True(await PasswordWorks("Original!Pass1"));
    }
}
