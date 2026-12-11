# HouseFinder

HouseFinder is a web app that helps University of Zambia (UNZA) students find boarding houses and rooms near their campus. Property owners list their properties, and students search, compare, book a viewing and leave reviews.

It was built as a final year project for the Department of Computing and Informatics, University of Zambia. It is a working prototype, not a production service (see [Limitations](#limitations)).

## Features

**Students**
- Browse available properties grouped by campus
- Search with filters: campus, minimum and maximum price, property type and amenities
- **Find My Match**: a 0 to 100 score for each available property, based on campus, property type and amenities (price is a strict filter)
- Property pages showing rooms, amenities, rating and the owner's rental terms
- Book a viewing, with the rental terms acknowledged and consent to share contact details
- Leave one review per property, only after booking a viewing
- Notifications

**Property owners (landlords and agents)**
- Add, view and delete listings with rental terms (upfront rent, refundable deposit)
- Mark a listing occupied or available
- See viewing appointments with the student's name and phone number
- Notifications when a viewing is booked

**Security**
- Passwords stored with BCrypt
- Login returns a JWT (24 hours), and the server checks the user's role and ownership on protected endpoints
- Admin accounts cannot be registered from the public form

## Tech stack

| Part | Technology |
|---|---|
| Backend | Java 21, Spring Boot 3.5, Spring Security, Spring Data JPA |
| Database | MySQL 8 |
| Frontend | React 19 (Create React App) |
| Build tools | Maven (wrapper included), npm |

## Project structure

```
backend/               Spring Boot API (controller, service, repository, model, observer)
housefinder-frontend/  React app
```

## Running it locally

### Requirements
- JDK 21
- MySQL 8
- Node.js 18 or newer, and npm

### 1. Create the database

In MySQL, create an empty schema. The tables are created automatically on first run.

```sql
CREATE DATABASE property_db;
```

### 2. Set the secrets

The backend reads its secrets from environment variables. Nothing secret is stored in the code, and the app will not start without them.

| Variable | Meaning |
|---|---|
| `DB_PASSWORD` | Your MySQL password |
| `DB_USERNAME` | MySQL user (optional, defaults to `root`) |
| `JWT_SECRET` | A long random string used to sign login tokens |

Generate a JWT secret in PowerShell:

```powershell
-join ((1..64) | ForEach-Object { '{0:x}' -f (Get-Random -Max 16) })
```

### 3. Start the backend

PowerShell (Windows):

```powershell
cd backend
$env:DB_PASSWORD="your-mysql-password"
$env:JWT_SECRET="your-long-random-string"
.\mvnw spring-boot:run
```

macOS or Linux:

```bash
cd backend
export DB_PASSWORD="your-mysql-password"
export JWT_SECRET="your-long-random-string"
./mvnw spring-boot:run
```

The API runs at http://localhost:8080. Uploaded images are saved in `backend/uploads/` (this folder is not tracked by Git).

### 4. Start the frontend

In a second terminal:

```bash
cd housefinder-frontend
npm install
npm start
```

Open http://localhost:3000.

### 5. Try it

1. Register a **landlord** account and add a listing.
2. In a different browser window, register a **student** account.
3. Use one account per browser window, because the login token is stored in the browser.

## Testing

The system was tested manually: API calls with PowerShell (`Invoke-RestMethod`), checks in the browser, and security tests with missing, wrong-role and mismatched tokens. The results are in the project report. Automated unit and integration tests have not been written yet.

## Limitations

HouseFinder is a prototype and is **not ready for production use**. Known limitations:

- Login credentials are sent as URL parameters instead of in the request body
- The NRC or passport number is used as the user id
- Ownership checks are written in each controller instead of one central place
- Landlord and property verification, review moderation and an admin role are not built
- It has only been run on a development machine: no HTTPS, no hosting, no data retention or deletion procedures
- No user evaluation with students has been carried out, so usability is unknown
- The recommendation weights (campus 30, type 20, amenities 20) are reasonable judgement and were not tuned on real student choices

## Author

Mbaweme Liwakala, final year Computer Science project, University of Zambia, 2026.

## License

All rights reserved. Please contact the author before using this code outside of learning and evaluation.
