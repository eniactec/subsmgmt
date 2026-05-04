# TechServe Backend API

This is the production-ready modular backend for the TechServe service platform (Speedcart brand).

## Tech Stack
- **Node.js**: TypeScript + Express.js
- **Database**: PostgreSQL with Prisma ORM
- **Payments**: Razorpay
- **Background Jobs**: Node-Cron (with Nodemailer for reminders)

## Modules Included

1. **Authentication**: JWT-based with Role-Based Access Control (Admin vs Customer).
2. **Subscriptions**: Plans and subscription creation. Tracks recurring services via Razorpay. Webhooks update the end dates.
3. **Orders (Digital Products)**: Checkout one-time products. Seamless license generation and tracking upon successful Razorpay webhook triggers.
4. **AMC**: Link devices, create contracts, schedule service visits. Expiring AMC tracking.
5. **Reminders**: Node-cron automatically triggers 3/7 days before Subscriptions, Licenses, or AMCs expire. Drops an email using Nodemailer.
6. **Webhooks**: Verifies Razorpay signatures for idempotency. Triggers auto-provisioning rules.

## Setup Instructions

### 1. Configure the Environment
Copy `/.env.example` to `/.env` and fill the variables.
1. Provide a working **PostgreSQL** URL to `DATABASE_URL`.
2. Grab your keys from your Razorpay Dashboard, put them in `RAZORPAY_KEY_ID` & `RAZORPAY_KEY_SECRET`.
3. Set your webhook secret for endpoint verification: `RAZORPAY_WEBHOOK_SECRET`.
4. Configure SMTP settings for Nodemailer (e.g. Mailtrap or SendGrid credentials).

### 2. Install Dependencies
Dependencies are already configured. Ensure you run:
\`\`\`bash
npm install
\`\`\`

### 3. Database Migration
Populate the Postgres database with the newly minted schema by running:
\`\`\`bash
npx prisma db push
\`\`\`

*(Note: In a pure production env, use \`npx prisma migrate deploy\` instead)*

### 4. Start Development Server
Start your backend server via:
\`\`\`bash
npm run dev
\`\`\`
Which will spin up the server with \`tsx\`. Check \`http://localhost:3000/api/health\` to verify its standing.

## Deployment Notes
- Build process: \`npm run build\` handles Typescript builds & Vite frontend bundle. 
- Use \`npm start\` (pointing to \`node dist/server.js\`) inside your Docker image.
- Since it relies on system clock for Jobs, keep timezone settings consistent on your droplet/cloud run.
