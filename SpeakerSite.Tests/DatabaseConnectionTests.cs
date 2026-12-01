using Microsoft.Extensions.Configuration;
using Npgsql;
using SpeakerSite.Data;

namespace SpeakerSite.Tests;

public class DatabaseConnectionTests
{
    private static IConfiguration Config(Dictionary<string, string?> values) =>
        new ConfigurationBuilder().AddInMemoryCollection(values).Build();

    [Fact]
    public void Neon_url_becomes_an_npgsql_connection_string()
    {
        var cs = DatabaseConnection.FromUrl(
            "\"postgresql://app_user:p%40ss%3Aword@ep-test-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require\"");
        var b = new NpgsqlConnectionStringBuilder(cs);

        Assert.Equal("ep-test-pooler.us-east-1.aws.neon.tech", b.Host);
        Assert.Equal(5432, b.Port);
        Assert.Equal("neondb", b.Database);
        Assert.Equal("app_user", b.Username);
        Assert.Equal("p@ss:word", b.Password);
        Assert.Equal(SslMode.Require, b.SslMode);
        Assert.Equal(ChannelBinding.Require, b.ChannelBinding);
    }

    [Fact]
    public void Explicit_connection_string_wins_over_url()
    {
        var config = Config(new()
        {
            ["ConnectionStrings:Default"] = "Host=localhost;Database=local",
            ["DATABASE_URL"] = "postgresql://u:p@remote/db",
        });
        Assert.Equal("Host=localhost;Database=local", DatabaseConnection.App(config));
    }

    [Fact]
    public void Migrations_use_the_unpooled_url_and_fall_back_to_the_app_connection()
    {
        var both = Config(new()
        {
            ["DATABASE_URL"] = "postgresql://u:p@ep-x-pooler.neon.tech/db?sslmode=require",
            ["DATABASE_URL_UNPOOLED"] = "postgresql://u:p@ep-x.neon.tech/db?sslmode=require",
        });
        Assert.Equal("ep-x.neon.tech", new NpgsqlConnectionStringBuilder(DatabaseConnection.Migrations(both)).Host);
        Assert.Equal("ep-x-pooler.neon.tech", new NpgsqlConnectionStringBuilder(DatabaseConnection.App(both)).Host);

        var pooledOnly = Config(new() { ["DATABASE_URL"] = "postgresql://u:p@ep-x-pooler.neon.tech/db" });
        Assert.Equal("ep-x-pooler.neon.tech", new NpgsqlConnectionStringBuilder(DatabaseConnection.Migrations(pooledOnly)).Host);
    }

    [Fact]
    public void Missing_configuration_fails_clearly()
    {
        var ex = Assert.Throws<InvalidOperationException>(() => DatabaseConnection.App(Config(new())));
        Assert.Contains("DATABASE_URL", ex.Message);
    }
}
