FROM node:22-slim AS frontend-build
WORKDIR /src/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM mcr.microsoft.com/dotnet/sdk:11.0 AS backend-build
WORKDIR /src
COPY SpeakerSite/SpeakerSite.csproj SpeakerSite/
RUN dotnet restore SpeakerSite/SpeakerSite.csproj
COPY SpeakerSite/ SpeakerSite/
COPY --from=frontend-build /src/frontend/dist SpeakerSite/wwwroot/
RUN dotnet publish SpeakerSite/SpeakerSite.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:11.0 AS runtime
WORKDIR /app
COPY --from=backend-build /app/publish .
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "SpeakerSite.dll"]
