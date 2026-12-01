using Npgsql;

namespace SpeakerSite.Data;

// Resolves the Postgres connection strings for the app.
//
// Local development uses ConnectionStrings:Default (appsettings.Development.json or user-secrets).
// On Neon, `neon env pull` (and the Cloudflare secrets) provide URLs instead:
//   DATABASE_URL           pooled (PgBouncer) for normal app traffic
//   DATABASE_URL_UNPOOLED  direct, for schema migrations (session-level work that a
//                          transaction-mode pooler doesn't support)
public static class DatabaseConnection
{
    public static string App(IConfiguration config) =>
        config.GetConnectionString("Default")
        ?? FromUrl(config["DATABASE_URL"])
        ?? throw new InvalidOperationException(
            "No database configured. Set ConnectionStrings:Default or DATABASE_URL.");

    public static string Migrations(IConfiguration config) =>
        config.GetConnectionString("Migrations")
        ?? FromUrl(config["DATABASE_URL_UNPOOLED"])
        ?? App(config);

    // Converts postgres://user:pass@host[:port]/db?sslmode=require&channel_binding=require
    // into an Npgsql connection string. Returns null when there's no URL.
    public static string? FromUrl(string? url)
    {
        if (string.IsNullOrWhiteSpace(url)) return null;
        var uri = new Uri(url.Trim().Trim('"'));
        if (uri.Scheme is not ("postgres" or "postgresql"))
            throw new InvalidOperationException($"Unsupported database URL scheme '{uri.Scheme}'.");

        var userInfo = uri.UserInfo.Split(':', 2);
        var builder = new NpgsqlConnectionStringBuilder
        {
            Host = uri.Host,
            Port = uri.IsDefaultPort || uri.Port <= 0 ? 5432 : uri.Port,
            Database = Uri.UnescapeDataString(uri.AbsolutePath.TrimStart('/')),
            Username = Uri.UnescapeDataString(userInfo[0]),
            Password = userInfo.Length > 1 ? Uri.UnescapeDataString(userInfo[1]) : null,
        };

        var query = System.Web.HttpUtility.ParseQueryString(uri.Query);
        builder.SslMode = query["sslmode"]?.ToLowerInvariant() switch
        {
            "disable" => SslMode.Disable,
            "allow" => SslMode.Allow,
            "prefer" => SslMode.Prefer,
            "verify-ca" => SslMode.VerifyCA,
            "verify-full" => SslMode.VerifyFull,
            null => SslMode.Prefer,
            _ => SslMode.Require,
        };
        if (query["channel_binding"]?.ToLowerInvariant() == "require")
            builder.ChannelBinding = ChannelBinding.Require;

        return builder.ConnectionString;
    }
}
