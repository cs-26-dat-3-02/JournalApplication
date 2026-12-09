# JournalApplication

| Part      | Tech                                         | Tests                                   |
| --------- | -------------------------------------------- | --------------------------------------- |
| Backend   | Java 25, Spring Boot 4.1, Maven (`backend/`) | JUnit 5 + Testcontainers (real Postgres) |
| Database  | PostgreSQL 18, Flyway migrations             | —                                       |
| Frontend  | React Native + TypeScript via Expo (`frontend/`) | Playwright (web), Maestro (iOS/Android) |

Docker runs the database, the backend (which also serves the built web version) and the Playwright tests, so everyone gets the same versions regardless of OS. The React Native dev server and the mobile apps run **outside** Docker, because Metro, simulators and emulators need direct access to your machine and devices.

```
.
├── compose.yaml            # db, backend, pgadmin, e2e-web (Playwright)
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

Playwright's downloaded browsers don't run on NixOS — use the Docker setup in step 4.

## 2. Configure

```sh
cp .env.example .env
```

Change `DB_PORT` / `BACKEND_PORT` / `PGADMIN_PORT` in `.env` if 5432, 8080 or 5050 is already taken on your machine.

## 3. Run

```sh
docker compose up -d --build          # Postgres + backend + built web version
curl localhost:8080/actuator/health   # → {"status":"UP"}
```

The image bundles a production build of the web version (`expo export`), so http://localhost:8080 serves the web app and the API from the same origin. This is the "deployment" setup — it is rebuilt only on `--build`.

For development, run the Expo dev server, which reloads on every save:

```sh
cd frontend
npm install
npm start          # press w for web, i for iOS simulator, a for Android, or scan the QR code with Expo Go
```

### pgAdmin (database UI)

```sh
docker compose --profile tools up -d
```

Open http://localhost:5050. There's no login, and the `journal` database is already registered under *Servers* with its password. pgAdmin is behind the `tools` profile so it isn't part of a deployment, and it only listens on localhost because it has no login.

Stop everything with `docker compose down`. Add `-v` to also delete the database volume.

### Example data (dev profile)

To develop against example data, start only the database and run the backend with the `dev` profile:

```sh
docker compose up -d db
cd backend
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
```

The profile loads `db/dev/R__dev_seed.sql` (a patient with notes, findings and close-ups), serves files from `backend/dev-storage/`, allows the Expo dev server as a CORS origin, opens the API without login and acts as user 1 until login exists. The seed empties all tables before inserting, so anything you create by hand disappears when the seed file changes. Then start Expo as above. The app calls the backend on port 8080 of the host it was loaded from, which also works from a tablet on the same network. Set `EXPO_PUBLIC_API_URL` to use another address.

The Playwright tests run against this data, so start the backend this way before `npm run test:web`.

To run the backend from your IDE instead, start only the database (`docker compose up -d db`) and run `BackendApplication` (add the `dev` profile for example data). Alternatively run `TestBackendApplication` from `src/test`, which starts its own throwaway Postgres container via Testcontainers.

## 4. Test

### Backend — JUnit

```sh
cd backend
./mvnw test        # Windows: mvnw.cmd test
```

Integration tests start a real PostgreSQL container through Testcontainers, so Docker must be running. Tests therefore exercise the same database and Flyway migrations as production, rather than an in-memory substitute.

### Web — Playwright

Recommended on all OSes (and the only option on NixOS):

```sh
docker compose --profile test run --rm e2e-web
```

Or locally on macOS/Windows/Arch:

```sh
cd frontend
npx playwright install --with-deps
npm run test:web
```

Playwright starts the Expo web server itself. The report ends up in `frontend/playwright-report/`.

### Mobile — Maestro

The flows run the app in Expo Go, the same way we test by hand, so no native build is needed. Start the backend with the dev seed (as for Playwright) and Metro, open an emulator or a phone with Expo Go installed, and give the flows the address Metro is reached on:

```sh
cd frontend
npm start
npm run test:mobile -- -e METRO_HOST=10.0.2.2       # Android emulator on this machine
npm run test:mobile -- -e METRO_HOST=192.168.1.20   # phone on the LAN: your machine's IP
```

`.maestro/subflows/open-app.yaml` opens `exp://$METRO_HOST:8081` in Expo Go and logs in as the dev seed's user (`bruger@kliniknavn.dk` / `not-a-real-hash`). `new-note.yaml` walks a note through steps 1–5 and deletes the draft again, so the seed is unchanged afterwards.

## 5. Code style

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
