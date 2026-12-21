# JournalApplication

| Part      | Tech                                         | Tests                                   |
| --------- | -------------------------------------------- | --------------------------------------- |
| Backend   | Java 25, Spring Boot 4.1, Maven (`backend/`) | JUnit 5 + Testcontainers (real Postgres) |
| Database  | PostgreSQL 18, Flyway migrations             | —                                       |
| Frontend  | React Native + TypeScript via Expo (`frontend/`) | Playwright (web), Maestro (iOS/Android) |

Docker runs the database and the Playwright tests, so everyone gets the same versions regardless of OS. It can also build the deployment image (backend + built web version). During development the backend, the React Native dev server and the mobile apps run **outside** Docker. The backend needs the `dev` profile for example data, and Metro, simulators and emulators need direct access to your machine and devices.

```
.
├── compose.yaml            # db, backend, proxy (Caddy), pgadmin, e2e-web (Playwright)
├── Dockerfile              # builds the web export + backend into one image
├── docs/                   # guides (database.md: Java ↔ PostgreSQL)
├── backend/                # Spring Boot app (mvnw)
│   └── src/main/resources/db/migration/   # Flyway SQL migrations: V1__description.sql, ...
└── frontend/               # Expo app
    ├── e2e/                # Playwright tests (web)
    └── .maestro/           # Maestro flows (iOS/Android)
```

## 1. Install prerequisites

What you need depends on what you work on:

| Tool | Needed for |
| ---- | ---------- |
| Docker + Docker Compose | Everything (db, backend, Playwright, JUnit via Testcontainers) |
| JDK 25 | Running the backend or JUnit tests outside Docker / in your IDE |
| Node.js 24 LTS | Frontend development |
| Maestro | Mobile E2E tests |
| Xcode (macOS only) | iOS simulator and iOS builds |
| Android Studio | Android emulator and Android builds |

**iOS without a Mac:** install the *Expo Go* app on an iPhone and scan the QR code from `npm start`. Building and running the iOS simulator — and therefore running Maestro against iOS — requires macOS.

### macOS

```sh
brew install --cask docker          # Docker Desktop — start it once after installing
brew install openjdk@25 node@24
curl -fsSL "https://get.maestro.mobile.dev" | bash
```

Install Xcode from the App Store, then `xcode-select --install`. Add Android Studio if you also want Android.

### Windows

1. Install [Docker Desktop](https://docs.docker.com/desktop/setup/install/windows-install/) with the **WSL 2** backend.
2. Install JDK 25 and Node 24:
   ```powershell
   winget install EclipseAdoptium.Temurin.25.JDK OpenJS.NodeJS.LTS
   ```
3. Install Android Studio for the emulator.
4. Maestro: follow the [Windows instructions](https://docs.maestro.dev/getting-started/installing-maestro/windows). On Windows Maestro can only test Android.

Use `mvnw.cmd` instead of `./mvnw` in PowerShell. Line endings are handled by `.gitattributes`, so you don't need to change `core.autocrlf`.

### Arch Linux

```sh
sudo pacman -S docker docker-compose jdk25-openjdk nodejs-lts-jod npm
sudo systemctl enable --now docker
sudo usermod -aG docker "$USER"     # log out and in again afterwards
sudo archlinux-java set java-25-openjdk
curl -fsSL "https://get.maestro.mobile.dev" | bash
```

### NixOS

Enable Docker in your system config (`virtualisation.docker.enable = true;` and add yourself to the `docker` group), then use the dev shell from `flake.nix`, which provides JDK 25, Node 24 and Maestro:

```sh
nix develop
```

Playwright's downloaded browsers don't run on NixOS — use the Docker setup in step 4. All commands from steps 3 and 4, wrapped for the dev shell, are collected in [NixOS commands](#5-nixos-commands).

## 2. Configure

```sh
cp .env.example .env
```

Change `DB_PORT` / `HTTP_PORT` / `HTTPS_PORT` / `PGADMIN_PORT` in `.env` if 5432, 8080, 8443 or 5050 is already taken on your machine. The dev backend always listens on 8080.

## 3. Run

There are two ways to run the app. For everyday work, and for the Playwright and Maestro tests, use **development**. The full Docker setup only checks the deployment image.

### Development (the normal way)

The database runs in Docker. The backend and the Expo dev server run on your machine. Use two terminals and start both from the repository root.

macOS / Linux:

```sh
# Terminal 1: database + backend with example data (keep it running)
docker compose up -d db
cd backend
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev

# Terminal 2: Expo dev server, which reloads on every save
cd frontend
npm install
npm start
# press w for web (http://localhost:8081), a for Android, i for iOS simulator, or scan the QR code with Expo Go
```

Windows (PowerShell):

```powershell
# Terminal 1
docker compose up -d db
cd backend
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"

# Terminal 2
cd frontend
npm install
npm start
```

Log in as the clinic administrator `bruger@kliniknavn.dk` with the password `not-a-real-hash`, or as the system administrator `system@innowell.dk` with the password `Test1234!`. The `dev` profile loads `db/dev/R__dev_seed.sql`, which contains a patient with notes, findings and close-ups. It also serves files from `backend/dev-storage/`, allows the Expo dev server as a CORS origin and turns off the HTTPS requirement. The seed empties all tables before it inserts, so anything you create by hand disappears when the seed file changes.

The app calls the backend on port 8080 of the host it was loaded from, which also works from a tablet on the same network. Set `EXPO_PUBLIC_API_URL` to use another address.

To run the backend from your IDE instead, start only the database (`docker compose up -d db`) and run `BackendApplication` with the `dev` profile. Alternatively, run `TestBackendApplication` from `src/test`, which starts its own throwaway Postgres container via Testcontainers.

### Full Docker (deployment image)

```sh
docker compose down                    # stop the dev backend first, it also uses port 8080
docker compose up -d --build           # Postgres + backend + Caddy (HTTPS)
```

The image bundles a production build of the web version (`expo export`), and Caddy serves it together with the API on https://localhost:8443. Your browser will warn about Caddy's local certificate. Nothing is rebuilt unless you pass `--build`.

Without the `dev` profile there is no example data and **no users**, so you can't log in. Use this setup to check that the image builds and starts, not for development.

Both setups use the same database volume. After you have run the dev profile, the production backend refuses to start (`Detected applied migration not resolved locally: dev seed`). Reset the database with `docker compose down -v` before you switch.

### pgAdmin (database UI)

```sh
docker compose --profile tools up -d
```

Open http://localhost:5050. There's no login, and the `journal` database is already registered under *Servers* with its password. pgAdmin is behind the `tools` profile so it isn't part of a deployment, and it only listens on localhost because it has no login.

Stop everything with `docker compose down`. Add `-v` to also delete the database volume.

## 4. Test

### Backend — JUnit

```sh
cd backend
./mvnw test        # Windows: .\mvnw.cmd test
```

Integration tests start a real PostgreSQL container through Testcontainers, so Docker must be running. Tests therefore exercise the same database and Flyway migrations as production, rather than an in-memory substitute.

`release version 25 not supported` means Maven runs on a JDK older than 25. Check `java -version` and `JAVA_HOME`.

### Web — Playwright

The tests log in as the dev seed's user and run against its data. Start the database and the backend with the `dev` profile first, as in [Development](#development-the-normal-way) (terminal 1), and wait for `Started BackendApplication`. Then, in a second terminal from the repository root:

```sh
docker compose --profile test run --rm e2e-web
```

This is the recommended way on all OSes and the only one that works on NixOS. The container uses host networking, so the browser inside it reaches the backend on `localhost:8080`. Host networking works natively on Linux. Docker Desktop on macOS/Windows needs it turned on under *Settings → Resources → Network*.

Or locally on macOS/Windows/Arch:

```sh
cd frontend
npx playwright install --with-deps
npm run test:web
```

Playwright starts the Expo web server itself, so don't run `npm start` at the same time. The report ends up in `frontend/playwright-report/`. If every test that opens a patient fails while the login tests pass, the backend isn't running or can't be reached.

### Mobile — Maestro

The flows run the app in Expo Go, the same way we test by hand, so no native build is needed. Maestro drives the device over `adb`, so it runs on your machine and not in Docker. You need Android Studio for an emulator, or just `adb` for a physical phone.

Use three terminals, all from the repository root. Terminals 1 and 2 are the same as in [Development](#development-the-normal-way): the backend with the `dev` profile and `npm start` in `frontend`. In terminal 3, start an emulator or connect a phone with USB debugging (`adb devices` must list it), install Expo Go on it, and run the flows with the address Metro is reached on:

```sh
cd frontend
npm run test:mobile -- -e METRO_HOST=10.0.2.2       # Android emulator on this machine
npm run test:mobile -- -e METRO_HOST=192.168.1.20   # phone on the LAN: your machine's IP
```

`.maestro/subflows/open-app.yaml` opens `exp://$METRO_HOST:8081` in Expo Go and logs in as the dev seed's user (`bruger@kliniknavn.dk` / `not-a-real-hash`). `new-note.yaml` walks a note through steps 1–5 and deletes the draft again, so the seed is unchanged afterwards.

## 5. NixOS commands

The commands from steps 3 and 4, run in the dev shell from `flake.nix` so that JDK 25, Node 24 and Maestro are on the path. Run them from the repository root. You can also run `nix develop` once per terminal and then use the plain commands above.

```sh
# Development: terminal 1 (keep it running)
docker compose up -d db
nix develop -c bash -c 'cd backend && ./mvnw spring-boot:run -Dspring-boot.run.profiles=dev'

# Development: terminal 2
nix develop -c bash -c 'cd frontend && npm install && npm start'

# JUnit
nix develop -c bash -c 'cd backend && ./mvnw test'

# Playwright (backend from terminal 1 must be running)
docker compose --profile test run --rm e2e-web

# Maestro (terminals 1 and 2 running, emulator or phone connected)
nix develop -c bash -c 'cd frontend && npm run test:mobile -- -e METRO_HOST=10.0.2.2'
```

`nix develop` doesn't provide `adb` or an Android emulator. Install Android Studio or `android-tools` in your system config for Maestro. A shell outside `nix develop` may use an older system JDK, which fails with `release version 25 not supported`.

## 6. Code style

Tabs for indentation and camelCase names everywhere. Both are enforced by tools, and `.editorconfig` makes most editors (IntelliJ, VS Code, Neovim) use tabs automatically.

| | Formatter | Naming / lint | Check | Fix |
| --- | --- | --- | --- | --- |
| Java | Spotless (palantir-java-format, converted to tabs) | Checkstyle (`backend/checkstyle.xml`) | `./mvnw verify` | `./mvnw spotless:apply` |
| TypeScript | Biome | Biome `useNamingConvention` | `npm run lint` | `npm run format` |

`./mvnw verify` fails on formatting or naming violations, so run `spotless:apply` before committing. Naming follows each language's conventions on top of camelCase: classes, types and React components use PascalCase, Java constants use `UPPER_SNAKE_CASE`, and abbreviations are written as words (`userId`, `getUrl`, not `userID`).

**Database names are the exception:** tables and columns stay `snake_case` in the Flyway SQL. PostgreSQL lowercases unquoted identifiers, so `patientId` in SQL silently becomes `patientid`. Spring Boot maps a Java field `patientId` to the column `patient_id` automatically.

On NixOS the Biome binary from npm doesn't run — `nix develop` provides one and points `BIOME_BINARY` at it.

## Notes

- **Talking to the backend from a phone:** `localhost` on a phone or emulator is the device itself. Use your machine's LAN IP on physical devices and `10.0.2.2` on the Android emulator.
- **Database changes** are made only through new Flyway files in `backend/src/main/resources/db/migration/`. Hibernate runs with `ddl-auto=validate`, so it checks the schema against the entities instead of changing it. See [docs/database.md](docs/database.md) for the full guide.
