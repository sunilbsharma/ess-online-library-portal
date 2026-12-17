using System.Text.Json;
using Npgsql;

public sealed class LibraryStore
{
    private readonly string _statePath;
    private readonly string? _databaseUrl;
    private readonly object _lock = new();
    private State _state;

    public LibraryStore()
    {
        _databaseUrl = Environment.GetEnvironmentVariable("DATABASE_URL")?.Trim();
        _statePath = Environment.GetEnvironmentVariable("LIBRARY_STATE_PATH")
            ?? Path.Combine(AppContext.BaseDirectory, "library-state.json");
        _state = Load();
    }

    public bool IsDatabaseConfigured => !string.IsNullOrEmpty(_databaseUrl);

    public IReadOnlyList<Dictionary<string, object?>> Books => _state.Books;
    public IReadOnlyList<Dictionary<string, object?>> Locations => _state.Locations;

    public Dictionary<string, object?> Member(string memberId)
    {
        var member = _state.Members.FirstOrDefault(item => item["id"]?.ToString() == memberId)
            ?? _state.Members[0];
        return member;
    }

    public object Search(string? query)
    {
        lock (_lock)
        {
            var items = _state.Books.Where(book =>
            {
                if (string.IsNullOrWhiteSpace(query)) return true;
                var text = $"{book["title"]} {book["author"]}";
                return text.Contains(query, StringComparison.OrdinalIgnoreCase);
            }).ToList();
            return new { items, total = items.Count };
        }
    }

    public object GetBook(string id)
    {
        lock (_lock)
        {
            var book = _state.Books.FirstOrDefault(item => item["id"]?.ToString() == id)
                ?? throw new KeyNotFoundException("Book not found");
            var copies = _state.Copies.Where(copy => copy["bookId"]?.ToString() == book["id"]?.ToString()).ToList();
            return new { book, copies };
        }
    }

    public Dictionary<string, object?> IssueLoan(string copyId, string memberId)
    {
        lock (_lock)
        {
            var member = Member(memberId);
            var activeCount = _state.Loans.Count(loan => loan["memberId"]?.ToString() == member["id"]?.ToString());
            if (activeCount >= 3) throw new InvalidOperationException("The three-loan limit has been reached.");

            var copy = _state.Copies.FirstOrDefault(item => item["id"]?.ToString() == copyId)
                ?? throw new KeyNotFoundException("Copy not found");
            if (copy["status"]?.ToString() == "Checked out") throw new InvalidOperationException("This copy is already checked out.");

            var book = _state.Books.First(item => item["id"]?.ToString() == copy["bookId"]?.ToString());
            var loan = new Dictionary<string, object?>
            {
                ["id"] = $"loan-{Guid.NewGuid():N}",
                ["memberId"] = member["id"],
                ["copyId"] = copyId,
                ["title"] = book["title"],
                ["author"] = book["author"],
                ["dueDate"] = DateTime.UtcNow.AddDays(21).ToString("yyyy-MM-dd"),
                ["status"] = "Checked out"
            };
            copy["status"] = "Checked out";
            _state.Loans.Add(loan);
            Save();
            return loan;
        }
    }

    public Dictionary<string, object?> RenewLoan(string loanId)
    {
        lock (_lock)
        {
            var loan = _state.Loans.FirstOrDefault(item => item["id"]?.ToString() == loanId)
                ?? throw new KeyNotFoundException("Loan not found");
            loan["dueDate"] = DateTime.UtcNow.AddDays(21).ToString("yyyy-MM-dd");
            loan["status"] = "Renewable";
            Save();
            return loan;
        }
    }

    public object ReturnLoan(string loanId)
    {
        lock (_lock)
        {
            var loan = _state.Loans.FirstOrDefault(item => item["id"]?.ToString() == loanId)
                ?? throw new KeyNotFoundException("Loan not found");
            var copy = _state.Copies.First(item => item["id"]?.ToString() == loan["copyId"]?.ToString());
            copy["status"] = "Available";
            _state.Loans.Remove(loan);
            Save();
            return new { loan, copy };
        }
    }

    public Dictionary<string, object?> PlaceHold(string memberId, string bookId, string pickupLocationId)
    {
        lock (_lock)
        {
            var member = Member(memberId);
            var book = _state.Books.FirstOrDefault(item => item["id"]?.ToString() == bookId)
                ?? throw new KeyNotFoundException("Book not found");
            var duplicate = _state.Holds.Any(item => item["memberId"]?.ToString() == member["id"]?.ToString() && item["bookId"]?.ToString() == bookId);
            if (duplicate) throw new InvalidOperationException("A hold already exists for this title.");

            var location = _state.Locations.First(item => item["id"]?.ToString() == pickupLocationId);
            var hold = new Dictionary<string, object?>
            {
                ["id"] = $"hold-{Guid.NewGuid():N}",
                ["memberId"] = member["id"],
                ["bookId"] = bookId,
                ["title"] = book["title"],
                ["author"] = book["author"],
                ["queuePosition"] = 1,
                ["queueLength"] = 1,
                ["pickupLocation"] = location["name"],
                ["pickupLocationId"] = pickupLocationId,
                ["status"] = "Waiting"
            };
            _state.Holds.Add(hold);
            Save();
            return hold;
        }
    }

    public Dictionary<string, object?> ChangeHold(string holdId, string pickupLocationId)
    {
        lock (_lock)
        {
            var hold = _state.Holds.FirstOrDefault(item => item["id"]?.ToString() == holdId)
                ?? throw new KeyNotFoundException("Hold not found");
            var location = _state.Locations.First(item => item["id"]?.ToString() == pickupLocationId);
            hold["pickupLocation"] = location["name"];
            hold["pickupLocationId"] = pickupLocationId;
            Save();
            return hold;
        }
    }

    public void CancelHold(string holdId)
    {
        lock (_lock)
        {
            var hold = _state.Holds.FirstOrDefault(item => item["id"]?.ToString() == holdId)
                ?? throw new KeyNotFoundException("Hold not found");
            _state.Holds.Remove(hold);
            Save();
        }
    }

    public object StaffMember(string memberId)
    {
        lock (_lock)
        {
            var member = Member(memberId);
            var loans = _state.Loans.Where(item => item["memberId"]?.ToString() == member["id"]?.ToString()).ToList();
            var holds = _state.Holds.Where(item => item["memberId"]?.ToString() == member["id"]?.ToString()).ToList();
            return new { member, loans, holds };
        }
    }

    public object MemberOverview(string memberId)
    {
        lock (_lock)
        {
            var member = Member(memberId);
            var loans = _state.Loans.Where(item => item["memberId"]?.ToString() == member["id"]?.ToString()).ToList();
            var holds = _state.Holds.Where(item => item["memberId"]?.ToString() == member["id"]?.ToString()).ToList();
            var recommendations = _state.Books.Skip(2).Take(2).ToList();
            return new { member, loans, holds, recommendations };
        }
    }

    private State Load()
    {
        if (!string.IsNullOrEmpty(_databaseUrl))
        {
            using var connection = OpenDatabase();
            using (var createCommand = connection.CreateCommand())
            {
                createCommand.CommandText = """
                    CREATE TABLE IF NOT EXISTS library_state (
                        id integer PRIMARY KEY,
                        data jsonb NOT NULL,
                        updated_at timestamptz NOT NULL DEFAULT now()
                    );
                    """;
                createCommand.ExecuteNonQuery();
            }

            using var readCommand = connection.CreateCommand();
            readCommand.CommandText = "SELECT data FROM library_state WHERE id = 1;";
            var storedValue = readCommand.ExecuteScalar();
            var stored = storedValue switch
            {
                string text => text,
                null => null,
                _ => storedValue.ToString()
            };
            if (!string.IsNullOrEmpty(stored))
            {
                return JsonSerializer.Deserialize<State>(stored, JsonOptions()) ?? Seed();
            }

            var state = Seed();
            Save(state);
            return state;
        }

        if (File.Exists(_statePath))
        {
            var json = File.ReadAllText(_statePath);
            return JsonSerializer.Deserialize<State>(json, JsonOptions()) ?? Seed();
        }
        var localState = Seed();
        Directory.CreateDirectory(Path.GetDirectoryName(_statePath)!);
        Save(localState);
        return localState;
    }

    private void Save() => Save(_state);

    private void Save(State state)
    {
        if (!string.IsNullOrEmpty(_databaseUrl))
        {
            using var connection = OpenDatabase();
            using var command = connection.CreateCommand();
            command.CommandText = """
                INSERT INTO library_state (id, data, updated_at)
                VALUES (1, $1::jsonb, now())
                ON CONFLICT (id) DO UPDATE
                SET data = EXCLUDED.data, updated_at = now();
                """;
            command.Parameters.AddWithValue(JsonSerializer.Serialize(state, JsonOptions()));
            command.ExecuteNonQuery();
            return;
        }

        Directory.CreateDirectory(Path.GetDirectoryName(_statePath)!);
        File.WriteAllText(_statePath, JsonSerializer.Serialize(state, JsonOptions()));
    }

    public bool CanReachDatabase()
    {
        if (!IsDatabaseConfigured) return false;
        try
        {
            using var connection = OpenDatabase();
            using var command = connection.CreateCommand();
            command.CommandText = "SELECT 1;";
            return command.ExecuteScalar() is not null;
        }
        catch (NpgsqlException)
        {
            return false;
        }
    }

    private NpgsqlConnection OpenDatabase()
    {
        var connectionString = BuildConnectionString(_databaseUrl!);
        var connection = new NpgsqlConnection(connectionString);
        connection.Open();
        return connection;
    }

    private static string BuildConnectionString(string databaseUrl)
    {
        if (databaseUrl.StartsWith("postgres://", StringComparison.OrdinalIgnoreCase)
            || databaseUrl.StartsWith("postgresql://", StringComparison.OrdinalIgnoreCase))
        {
            var uri = new Uri(databaseUrl);
            var userInfo = uri.UserInfo.Split(':', 2);
            var database = Uri.UnescapeDataString(uri.AbsolutePath.Trim('/'));
            var sslMode = "Require";
            foreach (var parameter in uri.Query.TrimStart('?').Split('&', StringSplitOptions.RemoveEmptyEntries))
            {
                var pair = parameter.Split('=', 2);
                if (pair.Length == 2 && pair[0].Equals("sslmode", StringComparison.OrdinalIgnoreCase))
                {
                    sslMode = Uri.UnescapeDataString(pair[1]);
                    break;
                }
            }
            return $"Host={uri.Host};Port={uri.Port};Database={database};Username={Uri.UnescapeDataString(userInfo[0])};Password={Uri.UnescapeDataString(userInfo.Length > 1 ? userInfo[1] : "")};SSL Mode={sslMode};Trust Server Certificate=true";
        }

        return databaseUrl;
    }

    private static JsonSerializerOptions JsonOptions() => new() { PropertyNameCaseInsensitive = true, WriteIndented = true };

    private static State Seed() => new()
    {
        Members = new List<Dictionary<string, object?>>
        {
            new()
            {
                ["id"] = "member-maya", ["name"] = "Maya Chen", ["memberId"] = "M-10482",
                ["activeLoans"] = 2, ["loanLimit"] = 3, ["role"] = "member",
                ["avatarUrl"] = "https://i.pravatar.cc/96?u=maya-chen"
            }
        },
        Books = new List<Dictionary<string, object?>>
        {
            new() { ["id"] = "midnight-library", ["title"] = "The Midnight Library", ["author"] = "Matt Haig", ["format"] = "Print", ["availability"] = "3 copies available", ["coverUrl"] = "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=500&q=85" },
            new() { ["id"] = "braiding-sweetgrass", ["title"] = "Braiding Sweetgrass", ["author"] = "Robin Wall Kimmerer", ["format"] = "Print", ["availability"] = "1 copy available", ["coverUrl"] = "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=500&q=85" },
            new() { ["id"] = "sapiens", ["title"] = "Sapiens: A Brief History of Humankind", ["author"] = "Yuval Noah Harari", ["format"] = "eBook", ["availability"] = "18 licenses available", ["coverUrl"] = "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=500&q=85" },
            new() { ["id"] = "anthropocene", ["title"] = "The Anthropocene Reviewed", ["author"] = "John Green", ["format"] = "Audiobook", ["availability"] = "6 copies available", ["coverUrl"] = "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=500&q=85" }
        },
        Copies = new List<Dictionary<string, object?>>
        {
            new() { ["id"] = "ML-20418", ["bookId"] = "midnight-library", ["status"] = "Checked out" },
            new() { ["id"] = "BS-11742", ["bookId"] = "braiding-sweetgrass", ["status"] = "Checked out" },
            new() { ["id"] = "SAP-1001", ["bookId"] = "sapiens", ["status"] = "Available" }
        },
        Loans = new List<Dictionary<string, object?>>
        {
            new() { ["id"] = "loan-midnight", ["memberId"] = "member-maya", ["copyId"] = "ML-20418", ["title"] = "The Midnight Library", ["author"] = "Matt Haig", ["dueDate"] = "2026-12-21", ["status"] = "Due in 8 days" },
            new() { ["id"] = "loan-braiding", ["memberId"] = "member-maya", ["copyId"] = "BS-11742", ["title"] = "Braiding Sweetgrass", ["author"] = "Robin Wall Kimmerer", ["dueDate"] = "2026-12-28", ["status"] = "Renewable" }
        },
        Holds = new List<Dictionary<string, object?>>
        {
            new() { ["id"] = "hold-anthropocene", ["memberId"] = "member-maya", ["bookId"] = "anthropocene", ["title"] = "The Anthropocene Reviewed", ["author"] = "John Green", ["queuePosition"] = 1, ["queueLength"] = 4, ["pickupLocation"] = "Central Library", ["pickupLocationId"] = "central", ["status"] = "Awaiting copy" },
            new() { ["id"] = "hold-sapiens", ["memberId"] = "member-maya", ["bookId"] = "sapiens", ["title"] = "Sapiens: A Brief History of Humankind", ["author"] = "Yuval Noah Harari", ["queuePosition"] = 2, ["queueLength"] = 3, ["pickupLocation"] = "Riverside Branch", ["pickupLocationId"] = "riverside", ["status"] = "Waiting" }
        },
        Locations = new List<Dictionary<string, object?>>
        {
            new() { ["id"] = "central", ["name"] = "Central Library" },
            new() { ["id"] = "riverside", ["name"] = "Riverside Branch" }
        }
    };
}

public sealed class State
{
    public List<Dictionary<string, object?>> Members { get; set; } = new();
    public List<Dictionary<string, object?>> Books { get; set; } = new();
    public List<Dictionary<string, object?>> Copies { get; set; } = new();
    public List<Dictionary<string, object?>> Loans { get; set; } = new();
    public List<Dictionary<string, object?>> Holds { get; set; } = new();
    public List<Dictionary<string, object?>> Locations { get; set; } = new();
}
