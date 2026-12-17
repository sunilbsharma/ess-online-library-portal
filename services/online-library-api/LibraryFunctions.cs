using System.Net.Http.Json;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Azure.Functions.Worker;

public sealed class LibraryFunctions
{
    private readonly LibraryStore _store;
    private readonly HttpClient _httpClient;

    public LibraryFunctions(LibraryStore store, IHttpClientFactory httpClientFactory)
    {
        _store = store;
        _httpClient = httpClientFactory.CreateClient("freemodel");
    }

    [Function("LibraryApi")]
    public async Task<IResult> Run(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", "post", "patch", "delete", Route = "{*path}")] HttpRequest request)
    {
        var path = (request.Path.Value ?? "").Trim('/');
        if (path.StartsWith("api/", StringComparison.OrdinalIgnoreCase)) path = path[4..];
        path = path.Trim('/');

        try
        {
            if (request.Method == "GET" && path == "health")
                return Results.Json(new
                {
                    status = "healthy",
                    services = new
                    {
                        catalogue = "online",
                        loans = "online",
                        assistant = "online",
                        database = _store.IsDatabaseConfigured
                            ? (_store.CanReachDatabase() ? "online" : "unreachable")
                            : "local-json"
                    }
                });

            if (request.Method == "GET" && path == "catalogue/search")
                return Results.Json(_store.Search(request.Query["q"].ToString()));

            if (request.Method == "GET" && path.StartsWith("catalogue/books/", StringComparison.OrdinalIgnoreCase))
            {
                var id = path.Split('/', StringSplitOptions.RemoveEmptyEntries).Last();
                return Results.Json(_store.GetBook(id));
            }

            if (request.Method == "POST" && path.StartsWith("member/loans/", StringComparison.OrdinalIgnoreCase) && path.EndsWith("/issue"))
            {
                var body = await ReadBody(request);
                var copyId = path.Split('/')[2];
                return Results.Json(new { loan = _store.IssueLoan(copyId, body["memberId"]?.GetValue<string>() ?? "member-maya") }, statusCode: StatusCodes.Status201Created);
            }

            if (request.Method == "POST" && path.StartsWith("member/loans/", StringComparison.OrdinalIgnoreCase) && path.EndsWith("/renew"))
            {
                var loanId = path.Split('/')[2];
                return Results.Json(new { loan = _store.RenewLoan(loanId) });
            }

            if (request.Method == "POST" && path.StartsWith("member/loans/", StringComparison.OrdinalIgnoreCase) && path.EndsWith("/return"))
            {
                var loanId = path.Split('/')[2];
                return Results.Json(_store.ReturnLoan(loanId));
            }

            if (request.Method == "POST" && path == "member/holds")
            {
                var body = await ReadBody(request);
                var hold = _store.PlaceHold(
                    body["memberId"]?.GetValue<string>() ?? "member-maya",
                    body["bookId"]?.GetValue<string>() ?? "",
                    body["pickupLocationId"]?.GetValue<string>() ?? "central");
                return Results.Json(new { hold }, statusCode: StatusCodes.Status201Created);
            }

            if (request.Method == "PATCH" && path.StartsWith("member/holds/", StringComparison.OrdinalIgnoreCase))
            {
                var holdId = path.Split('/')[2];
                var body = await ReadBody(request);
                return Results.Json(new { hold = _store.ChangeHold(holdId, body["pickupLocationId"]?.GetValue<string>() ?? "central") });
            }

            if (request.Method == "DELETE" && path.StartsWith("member/holds/", StringComparison.OrdinalIgnoreCase))
            {
                var holdId = path.Split('/')[2];
                _store.CancelHold(holdId);
                return Results.Json(new { status = "cancelled" });
            }

            if (request.Method == "POST" && path == "assistant/chat")
            {
                var body = await ReadBody(request);
                var message = body["message"]?.GetValue<string>() ?? "";
                var answer = await AskFreeModel(message);
                return Results.Json(new
                {
                    answer,
                    citations = new[]
                    {
                        new { label = "Catalogue availability", href = "/#catalogue-results" },
                        new { label = "Borrowing Policy", href = "/assistant#borrowing-policy" }
                    }
                });
            }

            if (request.Method == "POST" && path.StartsWith("staff/members/", StringComparison.OrdinalIgnoreCase) && path.EndsWith("/issue"))
            {
                var parts = path.Split('/');
                var memberId = parts[2];
                var copyId = parts[4];
                var body = await ReadBody(request);
                return Results.Json(new { loan = _store.IssueLoan(copyId, memberId) }, statusCode: StatusCodes.Status201Created);
            }

            if (request.Method == "GET" && path.StartsWith("staff/members/", StringComparison.OrdinalIgnoreCase))
            {
                var memberId = path.Split('/')[2];
                return Results.Json(_store.StaffMember(memberId));
            }

            if (request.Method == "POST" && path == "auth/login")
            {
                await ReadBody(request);
                return Results.Json(new
                {
                    member = _store.Member("member-maya"),
                    token = "library-local-token"
                });
            }

            if (request.Method == "POST" && path == "auth/logout")
                return Results.Json(new { status = "logged_out" });

            if (request.Method == "POST" && path == "auth/register")
            {
                var body = await ReadBody(request);
                var name = body["name"]?.GetValue<string>() ?? "Library Member";
                return Results.Json(new
                {
                    member = new { id = "member-maya", name, memberId = "M-10500", activeLoans = 0, loanLimit = 3, role = "member", avatarUrl = "https://i.pravatar.cc/96?u=" + Uri.EscapeDataString(name) },
                    token = "library-local-token"
                });
            }

            if (request.Method == "GET" && path == "auth/me")
                return Results.Json(_store.Member("member-maya"));

            if (request.Method == "GET" && path == "locations")
                return Results.Json(_store.Locations);

            if (request.Method == "GET" && path.StartsWith("member/", StringComparison.OrdinalIgnoreCase) && path.EndsWith("/overview"))
            {
                var memberId = path.Split('/')[1];
                return Results.Json(_store.MemberOverview(memberId));
            }

            return Results.NotFound(new { error = new { code = "NOT_FOUND", message = "Route not found." } });
        }
        catch (KeyNotFoundException exception)
        {
            return Results.NotFound(new { error = new { code = "NOT_FOUND", message = exception.Message } });
        }
        catch (InvalidOperationException exception)
        {
            return Results.Json(new { error = new { code = "CONFLICT", message = exception.Message } }, statusCode: StatusCodes.Status409Conflict);
        }
    }

    private async Task<string> AskFreeModel(string message)
    {
        var apiKey = Environment.GetEnvironmentVariable("FREEMODEL_API_KEY")?.Trim();
        if (string.IsNullOrEmpty(apiKey))
        {
            throw new InvalidOperationException("FREEMODEL_API_KEY is not configured.");
        }

        var endpoint = Environment.GetEnvironmentVariable("FREEMODEL_ENDPOINT")?.Trim()
            ?? "https://freemodel.in/v1/chat/completions";
        var model = Environment.GetEnvironmentVariable("FREEMODEL_MODEL")?.Trim()
            ?? "gpt-6-luna";

        using var request = new HttpRequestMessage(HttpMethod.Post, endpoint);
        request.Headers.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", apiKey);
        request.Content = JsonContent.Create(new
        {
            model,
            messages = new[] { new { role = "user", content = message } }
        });

        using var response = await _httpClient.SendAsync(request);
        var responseBody = await response.Content.ReadAsStringAsync();
        if (!response.IsSuccessStatusCode)
        {
            throw new InvalidOperationException("The chat model provider returned an error.");
        }

        var payload = JsonNode.Parse(responseBody)?.AsObject();
        var content = payload?["choices"]?[0]?["message"]?["content"]?.GetValue<string>();
        return string.IsNullOrWhiteSpace(content)
            ? "The assistant could not generate a response."
            : content;
    }

    private static async Task<JsonObject> ReadBody(HttpRequest request)
    {
        if (request.ContentLength == 0) return new JsonObject();
        var body = await JsonNode.ParseAsync(request.Body);
        return body as JsonObject ?? new JsonObject();
    }
}
