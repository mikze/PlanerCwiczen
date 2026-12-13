# Planer ćwiczeń

Aplikacja do planowania treningu siłowego i śledzenia progresu.

- **Plany treningowe** – dni treningowe, ćwiczenia, serie, powtórzenia, docelowy ciężar, przerwy.
- **Diety** – posiłki, produkty (gramy, kcal, białko, węglowodany, tłuszcz), cele dzienne i sumy na żywo.
- **Progres** – ciężary w ćwiczeniach (z szacowanym 1RM wg wzoru Epleya) oraz masa ciała, wykres i historia.
- **Użytkownicy** – wielu użytkowników w jednej instancji.
- **Eksport / import JSON** – każdy plan, dietę, progres albo całą kopię można pobrać jako plik JSON
  i zaimportować u innego użytkownika.

Dane są przechowywane w plikach JSON (bez bazy danych).

## Struktura

```
backend/    ASP.NET Core (.NET 10) – minimal API, magazyn oparty na plikach JSON
frontend/   React + TypeScript + Vite
data/       tworzony automatycznie: users.json oraz users/{id}.json (dane użytkowników)
```

## Uruchomienie

Wymagania: .NET 10 SDK, Node.js 20+.

1. Backend (port 5180):

   ```bash
   cd backend/PlanerCwiczen.Api
   dotnet run
   ```

2. Frontend (port 5173, `/api` jest proxy'owane do backendu):

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

Otwórz http://localhost:5173.

Katalog z danymi można zmienić w `appsettings.json` (`DataDirectory`) albo zmienną
`DataDirectory=/sciezka` przy uruchomieniu.

## Format pliku eksportu

Każdy plik eksportu ma tę samą kopertę:

```json
{
  "formatVersion": 1,
  "type": "workoutPlan",
  "exportedAtUtc": "2026-12-13T20:00:00Z",
  "sourceUserName": "Michał",
  "data": { "...": "..." }
}
```

`type` to jedno z: `workoutPlan`, `dietPlan`, `progress` (lista wpisów), `full` (cała kopia użytkownika).
Przy imporcie każdy element dostaje nowe `id`, więc import nigdy nie nadpisuje istniejących danych.

## Endpointy API (skrót)

| Metoda | Ścieżka | Opis |
|---|---|---|
| GET/POST | `/api/users` | lista / nowy użytkownik |
| GET/POST | `/api/users/{id}/workout-plans` | plany treningowe |
| PUT/DELETE | `/api/users/{id}/workout-plans/{planId}` | edycja / usunięcie |
| GET | `/api/users/{id}/workout-plans/{planId}/export` | eksport planu |
| GET/POST | `/api/users/{id}/diet-plans` | diety (analogicznie: PUT, DELETE, export) |
| GET/POST | `/api/users/{id}/progress?kind=lift\|bodyWeight&exercise=…` | wpisy progresu |
| PUT/DELETE | `/api/users/{id}/progress/{entryId}` | edycja / usunięcie wpisu |
| GET | `/api/users/{id}/export` | pełna kopia użytkownika |
| POST | `/api/users/{id}/import` | import dowolnego pliku eksportu |

Szczegółowy opis (OpenAPI) dostępny w trybie Development pod `/openapi/v1.json`.

## Uwagi

- Zapisy są atomowe (plik tymczasowy + przeniesienie) i chronione blokadą w procesie.
  Aplikacja jest przeznaczona dla jednej instancji serwera; przy większym ruchu warto przejść na bazę.
- Katalog `data/` jest w `.gitignore` – zawiera dane osobowe i pomiary.
