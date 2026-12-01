using System.Text.Json.Serialization;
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
    options.UseNpgsql(builder.Configuration.GetConnectionString("Default")));

builder.Services
    .AddIdentityCore<AppUser>()
    .AddEntityFrameworkStores<AppDbContext>()
    .AddSignInManager();

builder.Services.AddAuthentication(IdentityConstants.ApplicationScheme)
    .AddCookie(IdentityConstants.ApplicationScheme, options =>
    {
        options.Cookie.Name = "SpeakerSite.Auth";
        options.Cookie.SameSite = SameSiteMode.Strict;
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

builder.Services.AddRateLimiter(options =>
{
    options.AddFixedWindowLimiter("inquiry-form", opt =>
    {
        opt.Window = TimeSpan.FromHours(1);
        opt.PermitLimit = 5;
        opt.QueueLimit = 0;
    });
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    await db.Database.MigrateAsync();
    await DbSeeder.SeedAdminAsync(scope.ServiceProvider);
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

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

app.UseDefaultFiles();
app.UseStaticFiles();
app.MapFallbackToFile("index.html");

app.Run();
