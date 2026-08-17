using Microsoft.EntityFrameworkCore;

namespace SpeakerSite.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
}
