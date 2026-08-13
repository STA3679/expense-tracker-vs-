# Smart Expense Tracker

A lightweight expense tracking web app built with Node.js, Express, MySQL, and vanilla HTML/CSS/JavaScript.

## Features

- Record expenses with title, amount, category, and date
- View total, monthly, and yearly spending summaries
- Category breakdown chart powered by Chart.js
- Export expenses as CSV
- View a printable bill/receipt by date
- Backend REST API powered by Express and MySQL

## Files

- `index.html` - Main app UI
- `bill.html` - Receipt/bill view for a selected date
- `style.css` - Main app styles
- `bill.css` - Receipt page styles
- `script.js` - Frontend logic for the dashboard
- `bill.js` - Frontend logic for receipt generation
- `server.js` - Express server and API routes
- `db.js` - MySQL connection/setup
- `package.json` - Node dependencies and start script

## Requirements

- Node.js
- MySQL

## Setup

1. Install dependencies:

```bash
npm install
```

2. Configure MySQL connection in `db.js` if needed:

- `host`
- `user`
- `password`
- `database`

The default configuration expects a MySQL database named `expense_tracker` on `localhost` with user `root` and no password.

3. Start the server:

```bash
npm start
```

4. Open the app in your browser:

- `http://localhost:3000/index.html`
- `http://localhost:3000/bill.html`

## MySQL Table

`db.js` automatically creates the `expenses` table if it does not exist. The table schema is:

- `id` VARCHAR(100) PRIMARY KEY
- `title` VARCHAR(255)
- `amount` DECIMAL(10, 2)
- `category` VARCHAR(100)
- `date` DATETIME

## API Endpoints

- `GET /api/expenses` - Fetch all expenses
- `POST /api/expenses` - Add a new expense
- `DELETE /api/expenses/:id` - Delete an expense by ID

## Notes

- The application stores theme preference in `localStorage`.
- The receipt page fetches expenses from the same backend and filters by date.
- If the server is not running, the frontend will not be able to load or save expenses.

## License

This project is available for personal use and modification.
