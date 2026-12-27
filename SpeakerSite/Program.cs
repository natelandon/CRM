using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using SpeakerSite.Data;
using SpeakerSite.Domain;
using SpeakerSite.Features.Auth;
using SpeakerSite.Features.Contacts;
using SpeakerSite.Features.Contracts;
using SpeakerSite.Features.Contracts.Drafting;
using SpeakerSite.Features.Events;
using SpeakerSite.Features.FollowUps;
using SpeakerSite.Features.Invoices;
using SpeakerSite.Features.Leads;
using SpeakerSite.Features.Notes;
using SpeakerSite.Features.Organizations;
using SpeakerSite.Features.Public;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenApi();
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton<CrmClock>();

// Contract drafting: Claude tailors clauses when an Anthropic API key is configured
// (user-secrets / env: Anthropic:ApiKey); otherwise drafts use the standard clauses.
builder.Services.Configure<ContractDraftingOptions>(builder.Configuration.GetSection("Contracts"));
builder.Services.AddScoped<ContractDraftService>();
builder.Services.AddSingleton<ContractDraftQueue>();
builder.Services.AddHostedService<ContractDraftWorker>();
if (builder.Configuration["Anthropic:ApiKey"] is { Length: > 0 } anthropicKey)
{
    builder.Services.AddSingleton(new Anthropic.AnthropicClient { ApiKey = anthropicKey });
    builder.Services.AddScoped<IContractClauseWriter, ClaudeClauseWriter>();
}
else
{
    builder.Services.AddScoped<IContractClauseWriter, StandardClauseWriter>();
}
builder.Services.ConfigureHttpJsonOptions(options =>
    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(DatabaseConnection.App(builder.Configuration)));

builder.Services
    .AddIdentityCore<AppUser>()
    .AddEntityFrameworkStores<AppDbContext>()
    .AddSignInManager();

builder.Services.AddAuthentication(IdentityConstants.ApplicationScheme)
    .AddCookie(IdentityConstants.ApplicationScheme, options =>
    {
        options.Cookie.Name = "SpeakerSite.Auth";
        options.Cookie.SameSite = SameSiteMode.Strict;
        options.Cookie.HttpOnly = true;
        // Production is HTTPS-only (Cloudflare terminates TLS), so the cookie must never travel over plain HTTP.
        options.Cookie.SecurePolicy = builder.Environment.IsDevelopment()
            ? CookieSecurePolicy.SameAsRequest
            : CookieSecurePolicy.Always;
        options.Events.OnRedirectToLogin = ctx =>
        {
            ctx.Response.StatusCode = StatusCodes.Status401Unauthorized;
            return Task.CompletedTask;
        };
        options.Events.OnRedirectToAccessDenied = ctx =>
        {
            ctx.Response.StatusCode = StatusCodes.Status403Forbidden;
            return Task.CompletedTask;
        };
    });

builder.Services.AddAuthorizationBuilder()
    .AddPolicy("AdminOnly", policy => policy.RequireAuthenticatedUser());

// Login cookies are encrypted with Data Protection keys. Store them in the database so a
// container restart or redeploy doesn't sign everyone out.
builder.Services.AddDataProtection()
    .SetApplicationName("SpeakerSite")
    .PersistKeysToDbContext<AppDbContext>();

// Behind Cloudflare: trust the forwarded scheme so the app knows the visitor used HTTPS.
// The container is only reachable through the Cloudflare Worker, so any proxy is trusted.
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedProto;
    options.KnownIPNetworks.Clear();
    options.KnownProxies.Clear();
});

// Inquiry form: 5 submissions per hour *per visitor*. Cloudflare sends the real client IP in
// CF-Connecting-IP; locally we fall back to the connection's address.
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("inquiry-form", context =>
    {
        var clientIp = context.Request.Headers["CF-Connecting-IP"].FirstOrDefault()
            ?? context.Connection.RemoteIpAddress?.ToString()
            ?? "unknown";
        return RateLimitPartition.GetFixedWindowLimiter(clientIp, _ => new FixedWindowRateLimiterOptions
        {
            Window = TimeSpan.FromHours(1),
            PermitLimit = 5,
            QueueLimit = 0,
        });
    });
});

var app = builder.Build();

app.UseForwardedHeaders();

// Apply database migrations and create the admin account on startup. Always in development;
// in production only when Database:MigrateOnStartup is true (set for the single API container).
if (app.Environment.IsDevelopment() || app.Configuration.GetValue<bool>("Database:MigrateOnStartup"))
{
    // Migrations use the direct (unpooled) connection when one is configured; see DatabaseConnection.
    var migrationOptions = new DbContextOptionsBuilder<AppDbContext>()
        .UseNpgsql(DatabaseConnection.Migrations(app.Configuration))
        .Options;
    await using (var migrationDb = new AppDbContext(migrationOptions))
    {
        await migrationDb.Database.MigrateAsync();
    }

    using var scope = app.Services.CreateScope();
    await DbSeeder.SeedAdminAsync(scope.ServiceProvider);
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

// For Cloudflare's container health checks and quick manual checks.
app.MapGet("/api/health", () => Results.Ok(new { status = "ok" })).ExcludeFromDescription();

app.MapAuth();
app.MapContacts();
app.MapOrganizations();
app.MapLeads();
app.MapEvents();
app.MapContracts();
app.MapInvoices();
app.MapFollowUps();
app.MapNotes();
app.MapPublic();

// The all-in-one image (root Dockerfile) bundles the website in wwwroot. The Cloudflare API
// image doesn't: there, Cloudflare serves the website itself.
if (Directory.Exists(Path.Combine(app.Environment.ContentRootPath, "wwwroot")))
{
    app.UseDefaultFiles();
    app.UseStaticFiles();
    // index.html is the prerendered home page; app-shell.html is the empty page for other routes.
    app.MapFallbackToFile("app-shell.html");
}

app.Run();
