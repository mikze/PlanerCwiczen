using System.Text.Json;
using PlanerCwiczen.Api.Models;

namespace PlanerCwiczen.Api.Storage;

/// <summary>
/// Magazyn danych oparty na plikach JSON:
///   {DataDirectory}/users.json           – lista użytkowników
///   {DataDirectory}/users/{id}.json      – dane (plany, diety, progres) danego użytkownika
/// Zapisy są atomowe (plik tymczasowy + przeniesienie) i chronione jednym semaforem.
/// </summary>
public sealed class DataStore
{
    public static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        WriteIndented = true,
        Converters = { new System.Text.Json.Serialization.JsonStringEnumConverter(JsonNamingPolicy.CamelCase) }
    };

    private readonly string _root;
    private readonly SemaphoreSlim _lock = new(1, 1);

    public DataStore(string dataDirectory)
    {
        _root = dataDirectory;
        Directory.CreateDirectory(Path.Combine(_root, "users"));
    }

    private string UsersFile => Path.Combine(_root, "users.json");
    private string UserDataFile(Guid userId) => Path.Combine(_root, "users", $"{userId:N}.json");

    // ----- Użytkownicy -----

    public Task<List<AppUser>> GetUsersAsync() =>
        WithLockAsync(() => ReadUsersUnlockedAsync());

    public Task<AppUser?> GetUserAsync(Guid userId) =>
        WithLockAsync(async () => (await ReadUsersUnlockedAsync()).FirstOrDefault(u => u.Id == userId));

    public Task<AppUser> AddUserAsync(string name) => WithLockAsync(async () =>
    {
        var users = await ReadUsersUnlockedAsync();
        var user = new AppUser { Id = Guid.NewGuid(), Name = name, CreatedAtUtc = DateTime.UtcNow };
        users.Add(user);
        await WriteJsonAsync(UsersFile, users);
        return user;
    });

    // ----- Dane użytkownika -----

    /// <summary>Zwraca dane użytkownika albo null, gdy użytkownik nie istnieje.</summary>
    public Task<UserData?> ReadUserDataAsync(Guid userId) => WithLockAsync(async () =>
    {
        if (!await UserExistsUnlockedAsync(userId)) return null;
        return await ReadJsonAsync<UserData>(UserDataFile(userId)) ?? new UserData();
    });

    /// <summary>
    /// Wykonuje modyfikację danych użytkownika w jednej, zablokowanej operacji.
    /// Zwraca null, gdy użytkownik nie istnieje.
    /// </summary>
    public Task<T?> UpdateUserDataAsync<T>(Guid userId, Func<UserData, T?> mutate) where T : class =>
        WithLockAsync(async () =>
        {
            if (!await UserExistsUnlockedAsync(userId)) return null;
            var data = await ReadJsonAsync<UserData>(UserDataFile(userId)) ?? new UserData();
            var result = mutate(data);
            await WriteJsonAsync(UserDataFile(userId), data);
            return result;
        });

    // ----- Wewnętrzne -----

    private async Task<bool> UserExistsUnlockedAsync(Guid userId) =>
        (await ReadUsersUnlockedAsync()).Any(u => u.Id == userId);

    private async Task<List<AppUser>> ReadUsersUnlockedAsync() =>
        await ReadJsonAsync<List<AppUser>>(UsersFile) ?? new List<AppUser>();

    private async Task<T> WithLockAsync<T>(Func<Task<T>> action)
    {
        await _lock.WaitAsync();
        try
        {
            return await action();
        }
        finally
        {
            _lock.Release();
        }
    }

    private static async Task<T?> ReadJsonAsync<T>(string path) where T : class
    {
        if (!File.Exists(path)) return null;
        await using var stream = File.OpenRead(path);
        return await JsonSerializer.DeserializeAsync<T>(stream, JsonOptions);
    }

    private static async Task WriteJsonAsync<T>(string path, T value)
    {
        var tmp = path + ".tmp";
        await using (var stream = File.Create(tmp))
        {
            await JsonSerializer.SerializeAsync(stream, value, JsonOptions);
        }
        File.Move(tmp, path, overwrite: true);
    }
}
