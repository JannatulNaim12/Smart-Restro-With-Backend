# SmartResto Full Stack Version

SmartResto is now upgraded from a frontend-only project to a beginner-friendly full stack app using:

- `HTML`
- `CSS`
- `Vanilla JavaScript`
- `Node.js`
- `Express`
- `MySQL`

The UI stays the same, but the data now comes from a real MySQL database instead of arrays inside `script.js`.

## Project Structure

```text
Smart-Restaurant-Management-System-with-Real-Time-Order-Processing-v3-main/
|-- index.html
|-- style.css
|-- script.js
|-- .gitignore
|-- README.md
|-- backend/
|   |-- package.json
|   |-- .env.example
|   |-- server.js
|   |-- db.js
|   |-- database.sql
|   |-- routes/
|   |   |-- users.js
|   |   |-- menu.js
|   |   |-- orders.js
```

## What Changed

1. Added a backend with `Node.js + Express`
2. Connected the backend to `MySQL`
3. Created database tables for:
   `users`
   `menu`
   `orders`
4. Moved the old hardcoded data into database seed logic
5. Added CRUD API routes for users, menu, and orders
6. Updated `script.js` to use `fetch()` and call the backend API
7. Kept the existing UI and layout mostly unchanged

## Database Tables

The app uses these tables:

1. `users`
   Stores login users like admin and waiter.

2. `menu`
   Stores restaurant menu items and categories.

3. `orders`
   Stores customer orders, quantity, price, notes, status, and time.

You can see the SQL version in:

[database.sql](</C:/Users/mmovi/OneDrive/Desktop/project suj/Smart-Restaurant-Management-System-with-Real-Time-Order-Processing-v3-main/backend/database.sql>)

## Important Note

The backend also creates the database tables automatically when the server starts.

That means:

- `database.sql` is included so you can study the SQL
- `db.js` is what actually creates tables and seeds starter data automatically

This is done to keep the setup beginner friendly.

## API Routes

### Users

- `GET /api/users`
- `POST /api/users/login`
- `POST /api/users`
- `PUT /api/users/:id`
- `DELETE /api/users/:id`

### Menu

- `GET /api/menu`
- `POST /api/menu`
- `PUT /api/menu/:id`
- `DELETE /api/menu/:id`

### Orders

- `GET /api/orders`
- `POST /api/orders`
- `PUT /api/orders/:id`
- `PATCH /api/orders/:id/status`
- `DELETE /api/orders/:id`

## How To Install

### 1. Install MySQL

Make sure MySQL Server is installed and running on your computer.

### 2. Open the project folder

Open terminal in:

```powershell
C:\Users\mmovi\OneDrive\Desktop\project suj\Smart-Restaurant-Management-System-with-Real-Time-Order-Processing-v3-main
```

### 3. Install backend dependencies

```powershell
cd backend
npm install
```

This installs:

- `express`
- `mysql2`
- `dotenv`

### 4. Create your environment file

Inside the `backend` folder:

1. Copy `.env.example`
2. Rename the copy to `.env`

Your `.env` should look like this:

```env
PORT=3000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=smartresto_db
```

Change `DB_PASSWORD` to your real MySQL password.

## How To Run

From the `backend` folder:

```powershell
npm start
```

Then open this in your browser:

[http://localhost:3000](http://localhost:3000)

The Express server serves both:

- the frontend files
- the backend API

So you only need one server.

## Default Login

These demo users are automatically inserted into MySQL the first time the backend runs:

- Manager
  Username: `admin`
  Password: `admin123`

- Waiter
  Username: `waiter`
  Password: `1234`

## Where Each File Goes

- `index.html`
  Main page and UI structure

- `style.css`
  Existing styling and layout

- `script.js`
  Frontend logic using `fetch()` to call backend APIs

- `backend/server.js`
  Starts Express server and connects routes

- `backend/db.js`
  Connects to MySQL, creates tables, and inserts starter data

- `backend/routes/users.js`
  User routes and login route

- `backend/routes/menu.js`
  Menu CRUD routes

- `backend/routes/orders.js`
  Orders CRUD routes

- `backend/database.sql`
  Plain SQL version of the database structure and starter data

## Beginner-Friendly Flow

Here is how the app works now:

1. User opens `http://localhost:3000`
2. Frontend loads in browser
3. Login form sends username and password to `/api/users/login`
4. Frontend loads menu and orders from MySQL using API routes
5. Creating or editing an order sends data to the backend
6. Backend saves the data in MySQL
7. Frontend refreshes the screen using the new database data

## Notes

- Passwords are stored as plain text because this is a beginner project.
- In a real production app, passwords should be hashed.
- The current UI was kept as close as possible to your original version.
- The frontend logic was updated only where needed to switch from arrays to API calls.

## If Something Does Not Work

Check these first:

1. MySQL is running
2. Your `.env` file has the correct username and password
3. You ran `npm install` inside `backend`
4. You started the server with `npm start`

## Main Files To Study First

If you want to understand the full stack upgrade step by step, read these in order:

1. [backend/server.js](</C:/Users/mmovi/OneDrive/Desktop/project suj/Smart-Restaurant-Management-System-with-Real-Time-Order-Processing-v3-main/backend/server.js>)
2. [backend/db.js](</C:/Users/mmovi/OneDrive/Desktop/project suj/Smart-Restaurant-Management-System-with-Real-Time-Order-Processing-v3-main/backend/db.js>)
3. [backend/routes/orders.js](</C:/Users/mmovi/OneDrive/Desktop/project suj/Smart-Restaurant-Management-System-with-Real-Time-Order-Processing-v3-main/backend/routes/orders.js>)
4. [script.js](</C:/Users/mmovi/OneDrive/Desktop/project suj/Smart-Restaurant-Management-System-with-Real-Time-Order-Processing-v3-main/script.js>)
