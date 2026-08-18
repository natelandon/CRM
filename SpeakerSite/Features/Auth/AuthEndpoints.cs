using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using SpeakerSite.Domain;

namespace SpeakerSite.Features.Auth;

public record LoginRequest(string Email, string Password);
public record MeResponse(string Email);

public static class AuthEndpoints
{
    public static RouteGroupBuilder MapAuth(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/auth");

        group.MapPost("/login", async (LoginRequest request, SignInManager<AppUser> signInManager) =>
        {
            var result = await signInManager.PasswordSignInAsync(
                request.Email, request.Password, isPersistent: true, lockoutOnFailure: false);

            return result.Succeeded ? Results.Ok() : Results.Unauthorized();
        })
        .Produces(StatusCodes.Status200OK)
        .Produces(StatusCodes.Status401Unauthorized);

        group.MapPost("/logout", async (SignInManager<AppUser> signInManager) =>
        {
            await signInManager.SignOutAsync();
            return Results.Ok();
        })
        .Produces(StatusCodes.Status200OK);

        group.MapGet("/me", (ClaimsPrincipal user) => Results.Ok(new MeResponse(user.Identity!.Name!)))
        .RequireAuthorization("AdminOnly")
        .Produces<MeResponse>(StatusCodes.Status200OK)
        .Produces(StatusCodes.Status401Unauthorized);

        return group;
    }
}
